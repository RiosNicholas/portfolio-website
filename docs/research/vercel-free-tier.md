# Does a $0 Vercel Hobby setup cover Preview images and Blob overrides?

Research for #91 (map #90). Sources read on 2026-12-10. Next.js is 15.5 in this repo.

## Short answer

Yes. On Hobby the bill cannot go above $0: Vercel never charges a Hobby account for overage. The real risk is breakage, not cost. Past the image limits, new images fail with a 402. Past the Blob limits, Blob is locked for 30 days. About 5 Preview images, the existing Mention previews and a few Blob overrides sit far below every limit, as long as the optimizer cache TTL is raised and the optimizer is not opened to every host.

## Hobby limits that matter

### Image Optimization (next/image)

| Usage | Hobby included / month |
| --- | --- |
| Image transformations | 5,000 |
| Image cache reads | 300,000 (8 KB units) |
| Image cache writes | 100,000 (8 KB units) |

Source: [Image Optimization limits and pricing](https://vercel.com/docs/image-optimization/limits-and-pricing), [Hobby plan](https://vercel.com/docs/plans/hobby).

- A transformation, plus a cache write, is billed on every cache MISS and every STALE. A cache read is billed only when the image comes from the shared global cache, not on a regional hit. ([pricing](https://vercel.com/docs/image-optimization/limits-and-pricing), [how it works](https://vercel.com/docs/image-optimization#how-image-optimization-works))
- The remote cache key is project, `url`, `w`, `q` and the normalized `Accept` header. Each width, quality and output format of an image is its own transformation. ([remote images cache key](https://vercel.com/docs/image-optimization#remote-images-cache-key))
- Remote TTL is the larger of the upstream `Cache-Control` max-age and `minimumCacheTTL`. Redeploying does not clear the image cache. ([same section](https://vercel.com/docs/image-optimization#remote-images-cache-key))
- Over the limit on Hobby: "New images will fail to optimize and instead return a runtime error response with 402 status code", which shows the `alt` text. Images already cached keep working. "You will not be charged for exceeding the usage limits." ([Hobby section](https://vercel.com/docs/image-optimization/limits-and-pricing#hobby))
- `unoptimized` images skip transformations, cache reads and cache writes entirely. ([managing costs](https://vercel.com/docs/image-optimization/managing-image-optimization-costs))
- No "source images" limit applies any more. That was the legacy pricing model. ([pricing note](https://vercel.com/docs/image-optimization/limits-and-pricing#pricing))

### Vercel Blob

| Usage | Hobby included / month |
| --- | --- |
| Storage | 1 GB |
| Simple operations | 10,000 |
| Advanced operations | 2,000 |
| Blob data transfer | 10 GB |

Source: [Blob usage and pricing](https://vercel.com/docs/vercel-blob/usage-and-pricing).

- Simple operation: a URL read that is a cache MISS, or a metadata read (`head`). Cache HITs are free.
- Advanced operation: upload, copy, list, setting a TTL, creating a store. Deletes are free. Browsing or uploading in the Vercel dashboard also counts as advanced operations.
- Each URL access is one CDN Request (hit or miss). Fast Origin Transfer applies only on a miss. Both draw from the shared Hobby pool (1,000,000 CDN Requests, 10 GB Fast Origin Transfer, 100 GB Fast Data Transfer per the [Hobby plan](https://vercel.com/docs/plans/hobby)).
- Server uploads add Fast Data Transfer for the request body. Client uploads do not.
- Public blobs live at `https://<store-id>.public.blob.vercel-storage.com/<pathname>` and are cached on the CDN and in the browser for up to 1 month by default. ([public storage](https://vercel.com/docs/vercel-blob/public-storage))
- Over the limit on Hobby: "You will not pay for any additional usage. However, you will not be able to access Vercel Blob if limits are exceeded", for 30 days. ([Hobby section](https://vercel.com/docs/vercel-blob/usage-and-pricing#hobby))

## Where this site stands today

- Mention previews already render with `unoptimized` (`src/components/features/writing-feed.tsx`, `src/app/admin/mentions/page.tsx`). They are hotlinked straight from the source site, so they use no Image Optimization quota and no Vercel bandwidth.
- `next.config.js` allows only `i.ytimg.com` in `remotePatterns` (YouTube facade thumbnails). Its comment notes the optimizer is deliberately not opened to every host (#63).
- No `minimumCacheTTL` is set, so the TTL falls back to the default.

## Estimate for the planned setup

Assume 5 Preview images on `/projects`, a few Blob overrides and low traffic (a few thousand page views a month).

- **Hotlinked Preview images rendered `unoptimized`:** 0 image usage, 0 Blob usage. Same as Mentions today.
- **Preview images through the optimizer:** worst case per image is every srcset width (8 `deviceSizes` + 8 `imageSizes` by default) times one output format, so about 16 cache keys. Real traffic hits far fewer widths. 5 images x 16 = 80 transformations per TTL window. With a 31 day TTL that is roughly 80 a month against 5,000.
- **The trap is the default TTL.** The Next.js 15 docs give a `minimumCacheTTL` default of 60 seconds ([Next.js 15 Image](https://nextjs.org/docs/15/app/api-reference/components/image#minimumcachettl)). Vercel's page says 3600 seconds ([remote cache key](https://vercel.com/docs/image-optimization#remote-images-cache-key)). Either way, og:images often send a short or missing max-age, so a cached image goes STALE within an hour and the next visit re-transforms it. With 5 images and a few thousand visits, that alone could approach 5,000 a month. Setting the TTL explicitly removes the doubt.
- **Blob overrides:** a few images of a few hundred KB use well under 1 GB of storage. Each upload is 1 advanced operation. Reads are CDN-cached for a month, so simple operations and data transfer stay tiny. The 2,000 advanced operations are the only cap worth watching, and only if someone browses the store in the dashboard a lot.

## Recommended config

1. **Keep hotlinked og:images `unoptimized`**, like Mentions. Their hosts are arbitrary, so optimizing them would mean a `remotePatterns` wildcard. A wildcard lets anyone use `/_next/image` to transform any URL on the internet and burn the 5,000 transformations, after which new images fail with 402.
2. **Optimize only Blob overrides**, if at all, by pinning the store hostname:
   ```js
   remotePatterns: [
     { protocol: "https", hostname: "i.ytimg.com" },
     { protocol: "https", hostname: "<store-id>.public.blob.vercel-storage.com" },
   ],
   ```
   Alternatively, resize overrides to WebP at upload (`putImage()` costs 1 transformation per write, then serving it uses no Image Optimization) and render them `unoptimized` too. ([image optimization from the CLI](https://vercel.com/docs/image-optimization#image-optimization-from-the-cli))
3. **Set `minimumCacheTTL: 2678400` (31 days)**. Vercel recommends this for images that change less than monthly ([managing costs](https://vercel.com/docs/image-optimization/managing-image-optimization-costs)). Upload a new override under a new pathname so the change shows up without waiting out the TTL. Pass `addRandomSuffix: true` to `put()`: it defaults to `false`, and reusing a pathname throws unless `allowOverwrite` is set ([Blob SDK `put()`](https://vercel.com/docs/vercel-blob/using-blob-sdk)).
4. **Keep `formats` at the default `['image/webp']`**. Adding AVIF doubles transformations.
5. **Use a public Blob store and client uploads** from admin. Public URLs work with `next/image` and with a plain `<img>`. Client uploads avoid Fast Data Transfer on the upload.
6. Optional: a `qualities` allowlist (for example `[75]`, available since Next.js 14.2.23) stops arbitrary `q` values from creating extra cache keys.

## Open points

- The 60 vs 3600 second default disagreement between the Next.js and Vercel docs. Moot once `minimumCacheTTL` is set.
- Hobby usage can be checked in the dashboard under Usage and Observability. Worth a look a month after launch.
