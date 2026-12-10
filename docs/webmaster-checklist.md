# Webmaster checklist

Check first: as of 2026-12-10, nrios.dev has no verification TXT record and no verification meta tag, so neither tool was set up through DNS or HTML. If a Domain property already exists in Search Console, skip to step 4.

1. In Google Search Console, add a Domain property for `nrios.dev` and copy the TXT value it shows.
2. In Vercel, open the nrios.dev project's DNS records (DNS is hosted at Vercel) and add a TXT record on `@` with that value.
3. Back in Search Console, click Verify. DNS can take a while to propagate, so retry if it fails.
4. Under Sitemaps, submit `https://nrios.dev/sitemap.xml` and confirm the status reads Success.
5. Open Bing Webmaster Tools and sign in.
6. Choose Import from Google Search Console and select nrios.dev. This carries over the verification and sitemap.
7. In Bing, confirm `https://nrios.dev/sitemap.xml` is listed under Sitemaps.
