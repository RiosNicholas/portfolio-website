# Which SEO and AI discoverability changes actually help?

Research for issue #92 (map #90), feeding #96. Date of checks: 2026-12-10.

## Answer

The site is already in good shape. robots.txt allows everything, canonicals are correct on every page, and every AI crawler user agent gets a 200. The changes with evidence behind them are boring: register the site with Google Search Console and Bing Webmaster Tools, make sitemap `lastmod` honest, and add two small JSON-LD types Google documents a use for (`WebSite`, `ProfilePage`). llms.txt, naming every AI crawler and JSON-LD on Case study anchors have no first-party evidence of helping. Google, OpenAI, Anthropic and Perplexity all say the same thing: be crawlable and indexable in normal search, and the AI products follow.

## Ranked by impact per effort

| # | Change | Verdict | Effort | Why |
| --- | --- | --- | --- | --- |
| 1 | Verify nrios.dev in Google Search Console and Bing Webmaster Tools, submit the sitemap | Do | ~15 min, no code (DNS TXT or meta tag) | Only source of real data on indexing, queries and errors. Bing's own posts tie its index to AI search. |
| 2 | Make sitemap `lastmod` real, drop `changefreq` and `priority` | Do | Small, `src/app/sitemap.ts` only | Google and Bing both say they use `lastmod` only when it's accurate and ignore the other two tags. Today it's wrong on every static page. |
| 3 | Add `WebSite` JSON-LD (name, url) on the home page | Do | Tiny | Google's documented way to set the site name shown in results. |
| 4 | Add `ProfilePage` JSON-LD on /about, give the Person an `@id`, and point BlogPosting `author` at it | Do | Small | Google lists an "About me" page as a valid ProfilePage. Article docs recommend that `author.url` point to a profile page. |
| 5 | Add `image` to BlogPosting once Article Share cards exist | Do, with the Share card work | Tiny | A recommended Article property. Articles already have BlogPosting markup. |
| 6 | Explicit `User-agent: Google-Extended` / `Allow: /` group | Optional hedge | One rule | Google's 2026 post says sites that "specifically allow" it are eligible for Gemini grounding. It's unclear whether `*` counts. One line removes the doubt. |
| 7 | Name GPTBot, OAI-SearchBot, ClaudeBot, Claude-SearchBot, PerplexityBot etc. in robots.txt | Skip | - | No-op. `User-agent: *` / `Allow: /` already allows them, and every vendor documents robots.txt as opt-out. |
| 8 | IndexNow | Skip for now | Small (key file + one POST on publish) | Google doesn't participate. With 5 pages and rare Articles, the sitemap plus Bing Webmaster Tools' manual URL submit covers it. Revisit if Writing gets regular posts. |
| 9 | llms.txt | Skip (hype) | Tiny | Google says it doesn't use it. No AI vendor documents reading it for answers or search. |
| 10 | CreativeWork / SoftwareApplication JSON-LD on Case study anchors | Skip | Medium | No Google feature for CreativeWork. SoftwareApplication rich results require ratings or reviews, which we'd have to invent. Fragments don't get their own search results. |

## Current setup (checked live)

- `robots.txt`: `User-agent: *`, `Allow: /`, `Disallow: /api/`, plus a sitemap link. Source is `src/app/robots.ts`.
- Canonicals: `/`, `/about`, `/projects`, `/writing` and `/resume` each point to themselves, and `og:url` matches. The root layout's `canonical: "/"` doesn't leak.
- Bot access: `curl -A` with GPTBot, OAI-SearchBot, ClaudeBot, Claude-SearchBot, PerplexityBot and Googlebot user agents all returned 200. The Vercel firewall isn't blocking AI bots.
- Sitemap: five static pages, plus published Articles (none yet). Every static page has the same `lastmod` (`2026-12-10T01:34:11.480Z`), and the response came from cache (`x-vercel-cache: HIT`, `age` ~12 h). So `lastmod` is the time the cached sitemap was last regenerated, not when the page changed. Articles already use their real `updatedAt`.
- JSON-LD: a `Person` on every page from the root layout, and `BlogPosting` on `/writing/[slug]` with the Person inlined as `author`. No `WebSite`, no `ProfilePage`.
- No `/llms.txt` (404). No `google-site-verification` or `msvalidate.01` meta tag on the home page and no TXT record on nrios.dev. Search Console may still be verified another way (e.g. a domain property via the registrar), so check before redoing it.
- `keywords` metadata is set in `src/app/layout.tsx`. Google ignores the meta keywords tag. It's harmless, just inert.

## Findings by topic

### Webmaster tools (rank 1)

- Sitemaps are a hint, not a guarantee. Google: a sitemap "doesn't guarantee that all the items in your sitemap will be crawled and indexed", and sites of "about 500 pages or fewer" that are well linked "might not need" one. [Google: Learn about sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview)
- The value of registering is visibility: Search Console's indexing and query reports, and Bing Webmaster Tools' URL inspection and IndexNow status. Bing's July 2025 post says sitemaps "remain a foundational signal" for coverage in AI-powered search. [Bing Webmaster Blog, July 2025](https://blogs.bing.com/webmaster/2025/7/Keeping-Content-Discoverable-with-Sitemaps-in-AI-Powered-Search/)
- Bing Webmaster Tools can import a site from Search Console, so do Google first.

### Sitemap lastmod (rank 2)

- Google: "Google uses the `<lastmod>` value if it's consistently and verifiably (for example by comparing to the last modification of the page) accurate", and "Google ignores `<priority>` and `<changefreq>` values." [Google: Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- Bing: `lastmod` "should reflect the true last modification time of the page content". Don't stamp the generation time on unchanged pages. Bing also says `changefreq` and `priority` "are ignored". [Bing Webmaster Blog, July 2025](https://blogs.bing.com/webmaster/2025/7/Keeping-Content-Discoverable-with-Sitemaps-in-AI-Powered-Search/)
- "Consistently" matters. A sitemap with lying dates teaches Google to ignore that sitemap's dates, including the honest Article dates.
- Fix options, both small:
  - Derive each page's date from content it shows. Every Prisma model has `updatedAt`. For example, `/projects` = max `CaseStudy.updatedAt`, `/about` = max over Profile, CvEntry, Skill, Language and Endorsement, `/writing` = latest Article, `/` = max of what the home page renders.
  - Or omit `lastModified` on static pages and keep it on Articles. Omitting is valid. A missing date is better than a wrong one.
- The repo is on Next 15 (`"next": "^15.2.3"`). The Next docs' `use cache` / `cacheLife` sitemap pattern is for Cache Components and doesn't apply here. [Next.js: sitemap.xml](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap)

### JSON-LD (ranks 3-5, 10)

- Google is explicit that AI features need no special markup: "Structured data isn't required for generative AI search, and there's no special schema.org markup you need to add." It still recommends structured data for rich result eligibility. [Google: AI features and your website](https://developers.google.com/search/docs/appearance/ai-features)
- `WebSite`: add it to the home page with `name` and `url` to set the preferred site name. "You only need to add this markup to the home page." [Google: Site names](https://developers.google.com/search/docs/appearance/site-names)
- `ProfilePage`: `mainEntity` (a Person with `name`) is required. `sameAs`, `image`, `description` and `dateModified` are recommended. Google lists "An 'About Me' page on a blog site" as valid, as long as the page is mainly about one person. Fits /about. [Google: Profile page](https://developers.google.com/search/docs/appearance/structured-data/profile-page)
- Article / BlogPosting has no required properties. Recommended: `headline`, `image`, `datePublished`, `dateModified`, `author.name`, `author.url`. For `author.url`, "use profile page markup" for an internal profile. The current BlogPosting is missing `image` and an `author.url` to /about. [Google: Article](https://developers.google.com/search/docs/appearance/structured-data/article)
- Link the pieces with `@id`, e.g. `"@id": "https://nrios.dev/#person"` on the Person, referenced from `WebSite.publisher`, `ProfilePage.mainEntity` and `BlogPosting.author`. Google's policies recommend `@id` to tie related items together. [Google: Structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)
- Case study anchors, skip:
  - SoftwareApplication rich results require `name`, `offers.price` and one of `aggregateRating` or `review`. [Google: Software app](https://developers.google.com/search/docs/appearance/structured-data/software-app) Portfolio projects have neither, and inventing them breaks the structured data policies.
  - Google lists no search feature for plain `CreativeWork`.
  - "Google Search generally doesn't support URL fragments", so `/projects#voyager` won't rank as its own result. [Google: URL structure](https://developers.google.com/search/docs/crawling-indexing/url-structure)
  - Markup must describe visible content ("Don't mark up content that is not visible to readers of the page"), and markup doesn't guarantee a rich result. [Google: Structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)

### AI crawlers in robots.txt (ranks 6, 7)

All of these crawlers are opt-out, so `User-agent: *` / `Allow: /` already welcomes them.

- OpenAI: OAI-SearchBot decides ChatGPT search inclusion, GPTBot is training, and ChatGPT-User is user-triggered (robots.txt "may not apply"). OpenAI asks only that you allow OAI-SearchBot and don't block its published IPs. [OpenAI: Overview of OpenAI crawlers](https://developers.openai.com/api/docs/bots)
- Anthropic: ClaudeBot is training, Claude-User is user-triggered fetches, and Claude-SearchBot is search indexing. All honor robots.txt, and the article describes only opt-out rules. [Anthropic: Does Anthropic crawl data from the web?](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler)
- Perplexity: PerplexityBot is search, and Perplexity-User is user-triggered and generally ignores robots.txt. Its main extra advice is about WAFs and IP allow lists. That doesn't apply here, since all the user agents got 200s. [Perplexity: Perplexity crawlers](https://docs.perplexity.ai/guides/bots)
- Google-Extended controls Gemini training and non-Search grounding only. It "doesn't affect a site's inclusion in Search". AI Overviews and AI Mode follow normal Search eligibility, plus a Search Console control and `nosnippet`. [Google: Generative AI controls](https://developers.google.com/search/docs/fundamentals/gen-ai-controls)
- One open wording point. Google's Oct 2026 post says "Websites that specifically allow Google-Extended are eligible to appear in responses" in Gemini apps. It doesn't say whether `*` counts. It also announces a shared AI-training "policy token" for 2027: a site that uses it without naming Google-Extended is treated as disallowing Google-Extended. An explicit Google-Extended allow group is a one-line hedge against both. [Google Search Central Blog, Oct 2026](https://developers.google.com/search/blog/2026/10/ai-training-control)
- Don't list the others. A named group replaces the `*` group for that bot, so each one would need its own `Disallow: /api/` to keep current behavior. That's more surface for no gain.

### IndexNow (rank 8)

- How it works: host a key file and POST changed URLs to `api.indexnow.org/IndexNow`. It's only for new, updated or deleted URLs, and submission "doesn't guarantee crawling or indexing". [Bing: IndexNow get started](https://www.bing.com/indexnow/getstarted)
- Participants: Amazon, Bing, Naver, Seznam.cz, Yandex and Yep. Submissions are shared across all of them. Google isn't listed. [IndexNow FAQ](https://www.indexnow.org/faq)
- Bing recommends sitemaps plus IndexNow together. [Bing Webmaster Blog, July 2025](https://blogs.bing.com/webmaster/2025/7/Keeping-Content-Discoverable-with-Sitemaps-in-AI-Powered-Search/) For a handful of pages that rarely change, the payoff is small. If Writing starts publishing often, the hook is one POST in the Article publish mutation next to `revalidateTag()`.

### llms.txt (rank 9)

- It's a Sept 2024 proposal by Jeremy Howard: a Markdown file at `/llms.txt` with an H1, an optional summary and link lists. The site itself calls the spec "open for community input". [llmstxt.org](https://llmstxt.org/)
- No consumer is documented. llmstxt.org notes that AI labs publish llms.txt files for their own docs, but names no search engine or assistant that reads them to rank or cite sites.
- Google: "You don't need to create new machine readable files, AI text files, markup, or Markdown to appear in Google Search", because "Google Search itself doesn't use them". Making one "will neither harm nor help". [Google: AI features and your website](https://developers.google.com/search/docs/appearance/ai-features)
- None of the OpenAI, Anthropic or Perplexity crawler docs above mention it. They point to robots.txt only.
- Verdict: hype for discoverability. It's cheap enough that adding it isn't harmful, but #96 shouldn't expect any effect, and it's one more thing to keep in sync with the database.

## Hype flags

- "Optimize for AI / GEO needs special files or schema." Google says that optimizing for AI search "is still SEO" and needs no special files or markup. [Google: AI features](https://developers.google.com/search/docs/appearance/ai-features)
- `changefreq` and `priority`. Both Google and Bing ignore them.
- Listing every AI bot in robots.txt to "invite" them. They're already allowed.
- Meta keywords. Ignored by Google.

## Sources

- [Google: AI features and your website](https://developers.google.com/search/docs/appearance/ai-features)
- [Google: Generative AI controls](https://developers.google.com/search/docs/fundamentals/gen-ai-controls)
- [Google Search Central Blog: shared AI training control, Oct 2026](https://developers.google.com/search/blog/2026/10/ai-training-control)
- [Google: Learn about sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview)
- [Google: Build and submit a sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- [Google: Site names](https://developers.google.com/search/docs/appearance/site-names)
- [Google: Profile page structured data](https://developers.google.com/search/docs/appearance/structured-data/profile-page)
- [Google: Article structured data](https://developers.google.com/search/docs/appearance/structured-data/article)
- [Google: Software app structured data](https://developers.google.com/search/docs/appearance/structured-data/software-app)
- [Google: Structured data policies](https://developers.google.com/search/docs/appearance/structured-data/sd-policies)
- [Google: URL structure](https://developers.google.com/search/docs/crawling-indexing/url-structure)
- [Bing Webmaster Blog: Sitemaps in AI-powered search, July 2025](https://blogs.bing.com/webmaster/2025/7/Keeping-Content-Discoverable-with-Sitemaps-in-AI-Powered-Search/)
- [Bing: IndexNow get started](https://www.bing.com/indexnow/getstarted)
- [IndexNow FAQ](https://www.indexnow.org/faq)
- [OpenAI: Overview of OpenAI crawlers](https://developers.openai.com/api/docs/bots)
- [Anthropic: Does Anthropic crawl data from the web?](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler)
- [Perplexity: Perplexity crawlers](https://docs.perplexity.ai/guides/bots)
- [llmstxt.org](https://llmstxt.org/)
- [Next.js: sitemap.xml](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap)
