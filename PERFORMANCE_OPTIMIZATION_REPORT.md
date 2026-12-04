# Pune Property Investors performance optimization

December 4, 2026 · Local production export and public production observations

## Executive summary

The updated homepage transferred a median of 1,990 KiB in three local mobile audits, down from 22,769 KiB in the original local run. The desktop median performance score was 99. Mobile performance reached 67 and simulated LCP reached 10.49 seconds. The LCP metric now returns a value in every updated run, but the 2.5-second mobile target remains open.

Initial load now uses a responsive still frame from the existing Gumlet hero video. The background video starts after visitor input, and property-tour players start when selected. The existing branding, search controls, listing links and homepage structure are visible in the screenshot pairs. The initial hero frame and promotional timing changed. The new behavior is documented below.

The live site and MySQL data were left untouched. Deployment, production user journeys and field Core Web Vitals still require verification.

## Stack and scope

| Area | Verified implementation |
| --- | --- |
| Frontend | Next.js 16.4.6 App Router, React 19, Tailwind CSS 4, webpack production build and static export |
| API | Node.js, Express 4, REST routes, JWT admin middleware, Helmet, CORS and rate limiting |
| Database | MySQL through mysql2 with connection pooling, parameterized query execution and application TTL caches |
| Media | Multer and Sharp. Express serves public files from the configured disk directory under `/media` and `/uploads`. `MEDIA_BASE_URL` can point newly generated URLs at a public media origin |
| Hosting | The public frontend responded via Hostinger CDN. The account tier, private settings and physical storage paths require hPanel access |
| Integrations | Gumlet, YouTube, Unsplash and external logo/thumbnail hosts. The existing fonts are now self-hosted |

The request included the December 3 PageSpeed Insights summary. The attachment available in the workspace was the request text. Its production figures were Performance and TBT errors, `NO_LCP`, FCP 2.7 s, Speed Index 13.2 s, transfer 13,099 KiB, scripting 11 s, main-thread work 19.9 s, CLS 0, Accessibility 85, Best Practices 92 and SEO 100. These are the supplied production baseline. The independent local measurements below use their own matching environment.

## Root causes and changes

1. **Eager video competed with the hero.** The baseline waterfall showed individual Gumlet video chunks up to 2,621 KiB and several YouTube video chunks above 1,500 KiB. The hero depended on a cross-origin streaming player and had no independently discoverable still image. Chrome identified the updated hero poster as a largest-paint candidate. The poster now appears in the initial HTML with high fetch priority, dimensions, and 768, 1280 and 1920 px sources. The mobile run requested the approximately 21 KiB source at high priority. The desktop player, popup players and reel players are mounted only when their respective triggers fire. Reduced-motion and Save-Data users keep the hero poster.
2. **Unrelated CSS and third-party scripts inflated startup.** Styles moved from global imports to the routes and components that own them. The single large baseline stylesheet was about 451 KiB. Total stylesheet transfer across requests fell from 798 to 228 KiB. JavaScript transfer fell from 2,441 to 696 KiB on the uncompressed local server. Gzipping each unique same-origin script file from the audited homepage locally produced about 208 KiB. That estimate excludes HTML Flight data and is separate from measured production transfer.
3. **Below-fold work continued during the critical render.** Long homepage sections use native off-screen containment while retaining HTML. Locality-carousel geometry reads run when its region is visible, and pause in a hidden tab. Visible slider indicators are bounded, and video cards use static posters until playback. The final DOM count is higher than the original local run, reflecting a mix of enabled content and live API variation. The DOM-size audit therefore does not establish a reduction across the full page.
4. **One CMS request served unrelated routes.** The backend now supports bounded `homepage`, `about`, `buy`, `shorts`, and `shell` scopes. It queries only the data groups needed for each scope and keeps the original unscoped response. Frontend requests share caches per scope, and the homepage skips rendering a new snapshot when no published homepage exists. A published hero can keep its component instance across the fallback transition. Published changes and disabled sections remain respected. The benchmark uses the existing public API, so reductions due to the updated backend scope were verified with an isolated test and are excluded from the measured live-data gains.
5. **Image formats and dimensions varied.** The contact background WebP is approximately 103 KiB, down from 478 KiB for the retained JPEG. Homepage galleries and listing cards support responsive sources for eligible Unsplash images and new managed uploads. Future eligible raster uploads generate up to five width variants and keep a private copy of the source. GIFs and multi-frame images retain their existing animation payload. Public versioned URLs can be cached for one year and prior replacement URLs stay readable.
6. **Keyboard and touch issues.** Closed mobile navigation uses React's boolean `inert`. Pagination controls have explicit state and larger hit areas. Some contrast, heading order, label and target-size findings remain. The median desktop Accessibility score is below the single checkpoint desktop run and needs review.

## Local Lighthouse results

Lighthouse 13.7.0 against the static production export served on loopback, using Chrome headless and simulated throttling. A local Python HTTP server served files without gzip. The baseline mobile column uses the original December 3 run. A second run from the Git checkpoint on December 4 reproduced the eager media issue with a 22.22 s LCP and 14,713 KiB transferred. The original and rebuilt baseline differ in live API state and third-party media timing. The updated columns are medians of three independent runs. The same public API and remote media were reachable subject to network and CORS conditions.

| Metric | Before · local mobile | After · local mobile | Improvement percentage | Status |
| --- | ---: | ---: | ---: | --- |
| Lighthouse performance | 53 | 67 | +26.4% (+14 points) | Below 90 |
| First Contentful Paint | 4.97 s | 2.87 s | 42.2% faster | Above 1.8 s |
| Largest Contentful Paint | 50.82 s | 10.49 s | 79.4% faster | Valid in 3/3 runs, above 2.5 s |
| Total Blocking Time | 337 ms | 198 ms | 41.2% lower | Meets 200 ms at the median |
| Speed Index | 6.09 s | 2.87 s | 52.8% faster | Meets 3.4 s |
| Cumulative Layout Shift | 0.005 | 0.002 | Both near zero | Meets 0.1 |
| Initial transfer | 22,769 KiB | 1,990 KiB | 91.3% lower | Meets approximately 2 MiB locally |
| Script transfer | 2,441 KiB | 696 KiB | 71.5% lower | Local server is uncompressed |
| Stylesheet transfer | 798 KiB | 228 KiB | 71.4% lower | Lower on all updated runs |
| Main-thread work | 11.53 s | 3.79 s | 67.2% lower | Meets approximately 4 s |
| Lighthouse script bootup | 1.11 s | 0.69 s | 37.5% lower | Separate from all main-thread work |
| Accessibility | 86 | 92 | +7.0% (+6 points) | Below the 95 median target |
| Best Practices | 92 | 96 | +4.3% (+4 points) | Below 100 |
| SEO | 100 | 100 | 0% | Preserved |

Mobile performance ran 67, 67 and 68, with LCP between 10.41 and 11.35 seconds. Chrome's observed unthrottled LCP was 1.91 to 2.14 seconds. Lighthouse's simulated number is the one used for the target. The exact trigger of the supplied production `NO_LCP` was unavailable to verify. The traces show a credible local bottleneck in eager video, and the updated local environment consistently produces a valid LCP.

| Metric | Checkpoint desktop run | Updated desktop median | Improvement percentage | Status |
| --- | ---: | ---: | ---: | --- |
| Lighthouse performance | 95 | 99 | +4.2% (+4 points) | Meets 95 |
| FCP | 0.97 s | 0.62 s | 36.3% faster | Meets 1.8 s |
| LCP | 0.97 s | 0.82 s | 15.6% faster | Meets 2.5 s |
| TBT | 0 ms | 0 ms | 0% | Meets 200 ms |
| CLS | 0.009 | 0.005 | Both near zero | Meets 0.1 |
| Initial transfer | 16,622 KiB | 2,289 KiB | 86.2% lower | Lower |
| Accessibility | 95 | 92 | −3.2% (−3 points) | Review remaining findings |
| Best Practices | 92 | 92 | 0% | Review local CORS and browser reports |
| SEO | 100 | 100 | 0% | Preserved |

The updated local mobile API console errors included CORS responses with an allowed origin different from loopback. The current source CORS policy allows loopback and returns origin-dependent headers. The behavior observed from the existing public endpoint needs origin and edge-cache testing after staging deployment. No source instrumentation using `performance.mark` or `performance.measure` was found in the audited app. The supplied 258 User Timing entries could not be assigned to specific production components. This work did not establish heap, real-user INP or production performance deltas.

### Reproduction and artifacts

- Run `npm run build` from `Pune_Property_Investors_Frontend`. Serve the generated `out` directory with `py -m http.server 4173 --bind 127.0.0.1 --directory out`.
- Run Lighthouse 13.7.0 against `http://127.0.0.1:4173/` with `--form-factor=mobile` and `--throttling-method=simulate`. Use `--preset=desktop` for desktop, and `--output=json --output=html` for both formats. Run each profile three times and use per-metric medians.
- Raw outputs are in [performance-reports](performance-reports/). The updated files use `verified-mobile-{1,2,3}.report.{json,html}` and `verified-desktop-{1,2,3}.report.{json,html}`. Baseline artifacts use `baseline-local-mobile.json`, `baseline-rebuilt-mobile.report.*`, and `baseline-local-desktop.report.*`.
- Visual comparison: [mobile before](performance-reports/homepage_before_mobile.jpg), [mobile after](performance-reports/homepage_after_mobile.jpg), [desktop before](performance-reports/homepage_before_desktop.jpg), [desktop after](performance-reports/homepage_after_desktop.jpg). The still image replaces a later frame of an autoplaying video in the before captures. Headlines, tabs, navigation, search and trust strip keep their positions.

## API, database and media verification

- The production export passed compilation and TypeScript checks and generated 169 pages in the latest run. A read-only comparison confirmed that all 53 slugs returned by the current production property API were present in the export. An earlier build generated 217 pages with a different live catalog. Compare deployment output to the then-current inventory and existing sitemap before replacing the live export.
- Local HTTP smoke checks returned 200 for home, buy, property listing, both property detail route formats, search, projects, about, blog, careers, contact, admin login, admin media, sitemap, robots and the new hero poster.
- Headless Chrome verified the mobile drawer opens and closes and is inert when closed, the hero stays on the poster under reduced motion, a desktop input mounts the player, homepage search navigates to the listing route, and the contact and admin sign-in forms render. The repeatable check is in [browser-smoke.cjs](performance-reports/browser-smoke.cjs). Playback buffering and form submission were outside this check.
- The isolated backend test uses a database module stub. It verified each CMS scope, auth-required calls returning 401 with `no-store`, generated 320/640/960 px WebP sizes, correct media type and cache rules, and that an archived original was byte-identical and unavailable through the public route. Run `node --experimental-test-module-mocks --test scripts/performance.test.mjs` from the backend.
- The batch command ran twice against 34 local logos and produced 59 reusable variants without changing the inputs. Run `node scripts/optimize-media.mjs <read-only-source-directory> <separate-output-directory> logo` from the backend. Other presets are `thumbnail`, `card`, `gallery`, `hero` and `general`. The manifest identifies the input, widths and byte sizes. Production objects still need a storage inventory, backup and a manifest-driven rollout. Floor-plan legibility and visual quality should be spot-checked at native resolution.
- No schema or index migrations ran. The contact-image path changed only in the initial schema defaults. The application still uses in-memory filtering for the general property list and reads the detail record on demand. Measuring MySQL execution plans for listing/filter queries and implementing DB-level pagination with parity checks remain open. The deployed database and candidate indexes were not measured.

## Hostinger configuration and production checks

On December 4 the live frontend responded over HTTPS with a 200, no redirect, gzip and `x-hcdn-cache-status: DYNAMIC` on HTML. One sampled request had 1.92 s TTFB. The sampled public properties API responded with gzip, a 60 s cache lifetime, `stale-while-revalidate=300`, about 9.2 KiB transferred and 1.34 s TTFB. These are individual pre-deployment samples. Hostinger documents `DYNAMIC` as expected for HTML under its default caching policy. The production Lighthouse navigation attempt returned HTTP 403 and has no usable metrics. [Hostinger CDN caching](https://www.hostinger.com/support/how-hostinger-cdn-caching-works/)

1. In hPanel go to **Websites → Manage site → Performance → CDN** on the frontend hostname. Verify the CDN is enabled, the target hostname is correct and Development mode is off. Verify plan entitlement and repeat for the media hostname if applicable. [Plan eligibility](https://www.hostinger.com/support/which-plans-include-hostinger-cdn/) · [CDN verification](https://www.hostinger.com/support/hostinger-cdn-how-to-confirm-its-active-and-what-it-speeds-up/)
2. On staging, deploy the Express scope and media changes before the frontend, using the existing Hostinger project configuration. Confirm `MEDIA_STORAGE_DIR` points at persistent public storage and `MEDIA_ORIGINALS_DIR` points at persistent private storage outside every web root. Leave the existing `MEDIA_BASE_URL` in place unless the chosen host already serves both existing and new URLs, including `_responsive/`.
3. Verify hashed `/_next/static/` and versioned media return `Cache-Control: public, max-age=31536000, immutable`. Use revalidation for mutable files and HTML. Keep authenticated routes, admin responses and lead data on `no-store`. Compare two GETs for the same asset using `curl -sD - -o NUL <asset-url>` on Windows and look for `x-hcdn-cache-status: HIT` after warmup.
4. Verify gzip or Brotli on text assets with `curl --compressed -sD - -o NUL <url>`. Check WebP MIME type, range requests for videos, authorization headers, and exact CORS values and `Vary: Origin` on API responses from both the production and staging frontends. Keep byte-range media available.
5. Review frontend security response headers in staging. Exercise the existing Gumlet, YouTube and map embeds under a report-only CSP before enforcing it. Enable HSTS following TLS and subdomain verification. Check `nosniff`, Referrer-Policy, and clickjacking protection on the frontend origin. The API retains its existing Helmet, auth and rate limits.
6. When authorized to promote the verified release, use **Performance → CDN → Flush cache**, then rerun PageSpeed Insights and three Lighthouse audits per device. If the production audit still receives 403, retain the request ID for Hostinger support or use an authorized staging URL. [Flush cache](https://www.hostinger.com/support/hostinger-cdn-how-to-clear-the-cache/) · [Hostinger troubleshooting](https://www.hostinger.com/support/hostinger-cdn-troubleshooting-website-errors/)

## Remaining work and rollout criteria

- Mobile LCP and FCP still miss their targets in the controlled benchmark. The next profiling pass should use a production-like, compressed staging origin, pin the CMS snapshot, and trace CSS and the server-rendered to hydrated transition. Verify application-render and media costs separately with the same API fixtures.
- Confirm production images and origin cache behavior with representative media URLs, measure SQL plans and query latency against staging data, then test full property filters, floor plans, media replacement and gallery playback. Full admin, enquiry delivery and contact submission checks require staging accounts and test recipients.
- Track p75 LCP, INP and CLS after sufficient production traffic. Add scheduled Lighthouse regression checks using a stable inventory and keep the approximately 2 MiB mobile transfer and 350 KiB compressed JS budgets.

## Rollback and backups

The completed checkpoint is `perf-optimization-baseline-20261203` at `a353d63`. For a separate rollback checkout use `git worktree add --detach ../ppi-perf-baseline perf-optimization-baseline-20261203`, build using the intended public API configuration and verify the property route inventory. Before promoting a release, retain the previous live artifacts, take a timestamped MySQL snapshot and back up both public and private media directories. If rollback is necessary, restore the previous app release from those artifacts and flush affected edge caches. Retain newly written public media and originals during rollback because data may reference those paths.

## Modified files

**Backend** under `Pune_Properties_Investors_Backend/`

- `src/app.js`, `src/config/db.js`, `src/config/mediaStorage.js`
- `src/controllers/contentController.js`, `src/controllers/uploadController.js`, `src/models/ContentModel.js`
- `src/utils/imageVariants.js`, `scripts/optimize-media.mjs`, `scripts/performance.test.mjs`

**Frontend** under `Pune_Property_Investors_Frontend/`

- `src/app/globals.css`, `src/app/layout.tsx`, `src/app/admin/layout.jsx`, `src/app/not-found.tsx`
- `src/components/common/AdvertisementPopup.jsx`, `AdvertisementSidebar.css`, `AdvertisementSidebar.jsx`, `FestivalOfferPopup.jsx`, `PageHeroBanner.jsx`, `PlaceholderPage.jsx`
- `src/components/home/BrowseLocations.jsx`, `FeaturedProjects.css`, `FeaturedProjects.jsx`, `FeaturedProperties.css`, `FeaturedProperties.jsx`, `HeroSection.css`, `HeroSection.jsx`, `HomeContact.jsx`, `HomeSectionHeader.jsx`, `NewLaunchProjects.css`, `NewLaunchProjects.jsx`, `UpcomingProjects.jsx`
- `src/components/layouts/Footer.jsx`, `Header.jsx`
- `src/components/pages/About.jsx`, `Blog.jsx`, `BuyProperties.jsx`, `Home.css`, `Home.jsx`, `Shorts.jsx`
- `src/components/properties/PropertyCard.css`, `PropertyListingCard.jsx`, `src/components/property-details/PropertyOverview.jsx`, `PropertyReels.jsx`
- `src/lib/responsiveMedia.js`, `src/services/api.js`, `src/services/liveContent.js`
- `public/images/hero-poster-768.webp`, `hero-poster-1280.webp`, `hero-poster-1920.webp`, `luxury-villa-bg.webp`
- `public/fonts/inter-latin.woff2`, `playfair-display-latin.woff2`, `playfair-display-italic-latin.woff2`, `inter-OFL.txt`, `playfair-display-OFL.txt`. [Inter license](https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt) · [Playfair Display license](https://raw.githubusercontent.com/google/fonts/main/ofl/playfairdisplay/OFL.txt)
