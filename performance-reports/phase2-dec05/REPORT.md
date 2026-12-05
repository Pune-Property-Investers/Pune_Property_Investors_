# Phase 2 mobile performance verification

December 5, 2026. Both production exports used the merged application at checkpoint `67e7156`, with the changes below applied for the final run. The previous day's measurements are preserved in the sibling phase2 directory. Both builds generated 172 static pages.

## Mobile paint diagnosis

In a visible 412 px Chrome viewport, the initial horizontal scroll snap on the homepage category strip triggered a compositor scroll without visitor input. The browser produced zero Largest Contentful Paint entries on repeated baseline loads. Disabling only smooth scrolling for the strip during startup yielded the same final 8 px scroll offset and exposed the headline span “Find Your Dream Home.” at 232 ms in the diagnostic. The final hydrated browser recording captured it at 200 ms. The default poster was already eager, responsive and preloaded. Adding another preload would duplicate its existing hint.

The local baseline Lighthouse simulation still reported numeric values even when the independent paint observer produced no entry. The December 4 public audit had a different verified failure. Hostinger CDN returned HTTP 403 for the audited document, request ID `faf3bf849af236368424ce01e82342c3-mum-edge11`. The later document request in that trace returned 200. The failed navigation prevented a valid performance/TBT result. The two historical PDFs and their raw traces were unavailable, so the precise reason for their TBT errors remains unconfirmed. TBT was measurable in the local final runs.

## Measurements

Lighthouse 13.7, simulated throttling, Chrome headless, the same loopback URL and gzip server for both builds. Every column is the median of three independent runs. Live API responses and external images varied. In particular some after runs fetched fewer remote photos. Treat payload and scripting changes as observations of these runs. The isolated scroll experiment is the causal test for the paint fix.

| Metric | Mobile before | Mobile after | Desktop before | Desktop after |
|---|---:|---:|---:|---:|
| performance | 74 | 99 | 100 | 100 |
| accessibility | 95 | 95 | 95 | 95 |
| best-practices | 96 | 96 | 92 | 92 |
| seo | 100 | 100 | 100 | 100 |
| first-contentful-paint (s) | 1.52 | 1.51 | 0.41 | 0.41 |
| largest-contentful-paint (s) | 5.97 | 1.51 | 0.64 | 0.64 |
| speed-index (s) | 1.70 | 1.51 | 0.55 | 0.48 |
| total-blocking-time (ms) | 196 | 96 | 0 | 0 |
| cumulative-layout-shift | 0.0015 | 0.0017 | 0.0046 | 0.0046 |
| mainthread-work-breakdown (s) | 3.64 | 3.60 | 0.63 | 0.73 |
| bootup-time (s) | 0.89 | 0.73 | 0.15 | 0.18 |
| Simulated TTFB (ms) | 455 | 453 | 124 | 123 |
| total transfer (KiB) | 1017.2 | 825.3 | 605.7 | 2529.7 |
| script transfer (KiB) | 215.6 | 215.6 | 215.6 | 215.6 |
| stylesheet transfer (KiB) | 55.4 | 55.5 | 55.4 | 55.5 |
| image transfer (KiB) | 566.1 | 380.8 | 198.9 | 2113.1 |
| media transfer (KiB) | 0.0 | 0.0 | 0.0 | 0.0 |
| Script decoded network resources (KiB) | 694.1 | 694.2 | 694.1 | 694.2 |
| Stylesheet decoded network resources (KiB) | 224.4 | 224.5 | 224.4 | 224.5 |

The supplied production PSI summaries reported FCP 2.7 → 1.2 s, Speed Index 13.2 → 3.3 s, CLS 0 → 0.004, accessibility 85 → 92, best practices 92 → 96 and SEO 100 → 100. Both reported performance and LCP/TBT errors. Estimated image savings fell from 999 to 291 KiB. Those production figures have different delivery conditions from the table. Field INP and Agentic Browsing were unavailable in this audit.

## Implementation and evidence

- **HeroSection.css** uses instant initial tab snap positioning, retaining smooth behavior on hover, active touch and keyboard focus. The initial 8 px positioning animation changes timing. The resting position, snap points, poster and video controls were preserved.
- **FeaturedProperties.jsx and NewLaunchProjects.jsx** provide native automatic source sizing for lazy gallery photos. The featured gallery fallback mirrors its existing grid widths. Older browsers retain a size hint. Files and crops are preserved. The earlier audit flagged Unsplash gallery candidates up to 800 px wide. Exact savings for the historical 291 KiB finding cannot be established without its resource list.
- **Header.jsx, Footer.jsx and public/images/logo.webp** reuse one full-resolution lossless asset. It falls from 32,719 to 15,970 bytes per unique uncached request, saving 16,749 bytes. Direct decoding verified matching visible RGBA pixels and alpha. Original PNGs remain available. No video re-encoding or video byte savings are claimed.
- **Backend src/utils/cache.js** detaches invalidated in-flight reads. An old read can finish for its original caller but cannot repopulate the cache or remove a newer pending read. Global and prefix invalidation passed a controlled concurrency check. Existing scoped CMS, private-cache and upload tests passed with isolated database fixtures.
- **Evidence files** in this directory include audit.ps1, screens.cjs, twelve raw Lighthouse JSON reports and before/after folders containing browser logs and eleven viewport screenshots each. The serving harness is in ../phase2/serve.py. Fonts, animation keyframes, JavaScript dependencies, routes and schema required no changes.

## Regression checks and remaining limits

All eleven requested widths were compared at the initial viewport with fixed animation time, local assets and application scripts withheld. The logo region differed by 29–49 pixels per screenshot, by at most one RGB level. No other first-viewport pixel changed. This test covers the initial server-rendered page. CMS-specific layouts, full-page visual parity, real-device playback and field metrics require staging or production observations.

Read-only HTTP checks returned 200 for home, buy, search, projects, properties, a property subroute, about, contact, shorts, admin, admin login, sitemap and robots. End-to-end lead delivery, authenticated administration, analytics delivery and writes against a real database were not verified.

The live API returned HTTP 200, the correct production origin and Vary: Origin for a production-origin advertisements request. Some local-origin browser calls received CORS headers for a different origin and fell back to default content. Keep existing origin restrictions. On the hosting account, review the CDN request ID above and compare approved staging-origin and production-origin responses for each affected public API route. If a shared cache reuses origin-specific responses, configure its cache key to vary by Origin or bypass shared caching for those routes. Review the specific HTTP 403 decision in the hosting logs before changing a rule. Authorization is needed for hosting changes and deployment. Repeat public PSI and measure p75 field vitals once deployed.

Desktop transfer rose from 605.7 to 2,529.7 KiB. All three baseline desktop audits fetched three local images. Final desktop audits fetched 43, 3 and 18 images respectively, including remote Camp, Magarpatta and Kharadi locality photos in the larger runs. The three-image final run fetched the same three image subjects as baseline, saving 16,748 transfer bytes on the logo. Desktop score and LCP held steady, but desktop transfer parity with the same complete CMS inventory remains unverified.

Hydrated browser smoke tests also passed for mobile drawer open/close, reduced-motion poster behavior, player mounting after desktop interaction, homepage search navigation and contact/admin sign-in form rendering.
