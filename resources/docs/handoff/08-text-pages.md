# Handoff – Text pages, 404, sitemap, robots, llms.txt, OG images (Step 5)

| | |
|---|---|
| Route / scope | `/data-sources/`, `/about/`, `/contact/`, `/privacy/`, `/terms/`, 404, `/sitemap.xml`, `/robots.txt`, `/llms.txt`, `/og-image.png`, `/og/{name}.png`; Organization schema; county "?" share tips |
| Status | done (not pushed) |
| Last updated | 2026-12-07, step 5 |

## What it does (2–4 lines, plain English)
Five text pages ported from previews 08–12 on one frame (`TextPage`: breadcrumb, H1, article, optional tools side card). `/data-sources/` is the only page with full credits: sources table straight from `data/us/sources.json`, the rules we use, a names glossary, limits, map / software / font credits and a copy-ready credit line. The 404 page has a ZIP / city search (→ ZIP code map) and links to the tools, the hub and the states. sitemap, robots, llms.txt and every OG image are made at build time (static files in `out/`).

## Files
| File | Purpose |
|---|---|
| `frontend/app/(us)/{data-sources,about,contact,privacy,terms}/page.tsx` | page copy (copy stays with the page, CLAUDE.md §3c) |
| `frontend/app/not-found.tsx` | 404: message, `HubSearch`, tool + state links, noindex |
| `frontend/app/sitemap.ts`, `app/robots.ts` | Next.js metadata routes, `force-static` |
| `frontend/app/llms.txt/route.ts` | builds `/llms.txt` from data (text in `lib/llms.ts`) |
| `frontend/app/og-image.png/route.tsx`, `app/og/[name]/route.tsx` | default OG image + one per tool / state / city (`/og/tx-houston.png`) |
| `frontend/components/text/TextPage.tsx` | frame + `UpdatedOn` ("Last updated: …") |
| `frontend/components/text/ToolsAside.tsx` | "Free tools" side card (about, contact) |
| `frontend/components/text/SourcesTable.tsx` | sources table (cards on ≤ 860 px via `data-label`) |
| `frontend/components/text/DataRules.tsx` | rules list from `sources.json → rules` (+ CT note) |
| `frontend/components/text/CopyLine.tsx` | credit line + Copy button (toast) |
| `frontend/components/og/OgImage.tsx` | 1200×630 template (next/og, Plus Jakarta Sans TTF from `assets/fonts/`) |
| `frontend/lib/og/og-pages.ts` | OG title + line per image name (ZIP counts from data) |
| `frontend/lib/site-pages.ts` | `launchLocationPages`, `indexablePaths` (sitemap, llms.txt) |
| `frontend/lib/llms.ts` | `llmsText`, `placeAnswer` |
| `frontend/lib/json-ld.ts` | Organization (+ `@id`, email), `aboutJsonLd` (AboutPage + Person), `contactJsonLd` |
| `frontend/lib/seo.ts` | `PageMeta.og`, `ogImagePath` |
| `frontend/lib/data/build-data.ts` | `sourcesFile()` (typed whole file), `dataDate()` |
| `frontend/lib/site.ts` | `CONTACT_EMAIL`, `FOUNDER`, `LEGAL_UPDATED`, `ANSWER_CRAWLERS`, `ROBOTS_DISALLOW`, `CREDIT_LINE` |
| `frontend/styles/pages-text.css` | text pages + 404 (new, imported after `pages-hub.css`; pages.css would pass 300 lines) |
| `frontend/styles/pages.css` | `.dtable` moved here from `distance.css` (now 2 pages use it) |
| `frontend/assets/fonts/` | Plus Jakarta Sans ExtraBold + SemiBold TTF, `OFL.txt` (build only, not shipped) |
| `frontend/components/us/CountyShareBars.tsx`, `components/ui/HelpTip.tsx` | county "?" tips (`always` prop) |
| `frontend/tests/unit/text-pages.test.ts`, `tests/e2e/textpages.mjs` | tests |

## Data it uses
`data/us/sources.json` (sources, rules, limits, state_notes, `generated_at` → sitemap lastmod and "Data updated"), `public/data/us/states.json` (total ZIPs), `data/us/pages/*.json` (llms.txt answers, OG ZIP counts).

## How it works (key logic only)
- Static export writes route handlers as files: `out/og-image.png`, `out/og/*.png` (23), `out/llms.txt`, `out/sitemap.xml`, `out/robots.txt` – real extensions, so Cloudflare serves the right type.
- Sitemap = `PAGE_META` paths (10) + launch states / cities with data and not noindex (20) = 30 URLs, `lastmod` = `sources.json generated_at`.
- robots: `*` and a group of answer crawlers (Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot); every group has `Allow: /` + `Disallow: /data/` (a named group ignores `*`). Training crawlers fall under `*` (allowed, SEO-KEYWORDS §5 default).
- OG: home, hub and text pages use `/og-image.png` ("ZIP codes inside any radius"); tools, states and cities their own title + ZIP count line.
- Rule texts on `/data-sources/` come from `sources.json`, so page and pipeline cannot disagree; Chicago's sentence is written on the page (data's reason has an internal note), coordinates from data.
- County tool: "?" after "Share of addresses by county" and "Share of land by county" is always shown (`HelpTip always` → `.help-q.always`); each tip says what it measures and how it differs from the other.

## Decisions and why
- `llms.txt` is a build-time route, not a hand-written `public/llms.txt`: its counts (40,977 ZIPs, each place's answer) then follow every data rebuild (data honesty). Served at the same URL.
- `pages-text.css` instead of growing `pages.css` (300-line rule; same pattern as `pages-hub.css`).
- Contact: no reply-time promise ("We read every message."), no "business or press" line.
- About: "no account" instead of the preview's "no export limits" (bulk input is limited to 1,000 lines).
- Privacy: ads written as "if and when shown"; localStorage keys listed in plain words (theme, panels, map key, columns); no cookies set today.
- Terms: OpenFreeMap named as a third-party service; the OpenStreetMap credit stays only on `/data-sources/` and the street map (credits rule).

## Tests and checks
- `npm run check`: Prettier, ESLint, typecheck, 324 Vitest (new `text-pages.test.ts` 8), build, html-validate 0 errors.
- e2e `textpages` (new): static HTML per page (one H1, unique title, description, canonical, OG image, BreadcrumbList + Organization email, footer 2 lines, no OSM/ODbL outside /data-sources/), all internal links 200, sources table rows = sources.json, rules / glossary / limits present, LinkedIn `rel="me noopener"`, AboutPage + Person, mailto exact, ContactPage, no form, privacy / terms words + date, sitemap (30 URLs, all 200, lastmod), robots groups, llms.txt (20 answers), OG PNG 1200×630, 404 (status, noindex, links, search → map), 360 / 1440 light + dark no sideways scroll, copy button, TOC jump below header, console clean.
- `popovers`: county "?" tips at 1440 and 390 px (visible, text, inside screen). `edges` + `devcheck` include the 5 text pages and the 404.
- Schema: all JSON-LD parses; types WebSite, Organization, BreadcrumbList, AboutPage, Person, ContactPage. **Run Google Rich Results Test after deploy** (needs a public URL).

## Known issues / TODO
- **SR must read Privacy and Terms** (template, not legal advice) and create the `hello@areazips.com` mailbox before launch.
- Privacy describes Cloudflare Web Analytics; the beacon itself is added at deploy (Step 6).
- When AdSense starts: update the privacy "Ads" section (and `LEGAL_UPDATED`).

## How to change common things
- Privacy / terms text: edit the page, then `LEGAL_UPDATED` in `lib/site.ts`.
- New source or rule: pipeline `write_sources.py` → `sources.json`; the table updates itself (a new rule needs a line in `DataRules.tsx`).
- OG text: `lib/og/og-pages.ts`; look: `components/og/OgImage.tsx`.
- Allowed crawlers: `ANSWER_CRAWLERS` in `lib/site.ts`.

## 2026-12-07 Follow-up: Google Analytics 4 + consent (SR)
**What:** GA4 via `@next/third-parties` `GoogleAnalytics` (gtag.js with the Measurement ID only – never Google Tag Manager), Consent Mode v2 by country, a consent banner only for the EEA / UK / CH, footer "Cookie settings" + "Your privacy choices", privacy page update, one typed `track()` helper.

| File | Purpose |
|---|---|
| `lib/analytics/config.ts` | `GA_ID` (from `NEXT_PUBLIC_GA_ID`, must match `G-…`), `GA_ENABLED` = production build + ID |
| `lib/analytics/consent.ts` | pure rules: `CONSENT_COUNTRIES` (EU 27 + IS, NO, LI, GB, CH), `countryFromTrace`, `needsConsent` (country, else time zone Europe/*), `consentUpdate` |
| `lib/analytics/consent-state.ts` | browser: stored choice (`az-consent`, localStorage), country (`/cdn-cgi/trace`, cached in sessionStorage `az-country`, 3 s timeout), `saveConsent` (Consent Mode update; "denied" also deletes `_ga*` cookies), `analyticsAllowed`, store for banner + footer |
| `lib/analytics/track.ts` | typed events, `safeParams` (drops anything that looks like a ZIP / coordinate), `linesBucket`, `toolOf` (tool box id → tool), `cleanUrl`, `trackPageView` |
| `public/js/consent-init.js` | `<head>`, before gtag.js: consent default granted + denied for the region list, stored choice applied, `page_location` / `page_referrer` without query and hash; shows the banner at first paint (`<html data-consent="ask">`) for a Europe/* time zone without a choice |
| `components/analytics/Analytics.tsx` | loads GA after `load` + idle (not in automated browsers: `navigator.webdriver`), page view per new path |
| `components/analytics/ConsentBanner.tsx` | banner (always in the HTML, shown by `data-consent`), Reject / Accept, reopened by "Cookie settings" with focus |
| `components/analytics/PrivacyLinks.tsx` | footer items in the AreaZips column (GA builds only) |
| `components/ui/useTrackChange.ts` | counts a changed search once it rests 1.5 s, never the first (example / link) |
| `styles/consent.css` | banner + footer buttons (new file: layout.css / components.css near 300 lines) |
| `tests/unit/analytics.test.ts`, `tests/e2e/consent.mjs` | tests |

**How it works**
- GA is built in only when `GA_ENABLED` (prod build + ID); never in `next dev` or Vitest. At runtime it also stays off when `navigator.webdriver` is true (Playwright e2e, plain Lighthouse) – tests never send data.
- Consent Mode v2: `default` granted for all 4 storages; `default` denied with `region` = the 32 countries (Google decides by IP). Accept = `analytics_storage` granted (ad storages wait for the AdSense CMP); Reject / "Your privacy choices" = all 4 denied + `_ga` cookies deleted.
- Banner: shown when the country (Cloudflare trace) is in the list, or – trace failed – the time zone is Europe/*, and there is no choice yet. The head script pre-shows it for Europe/* time zones (so it can be the LCP at first paint); the trace then keeps or hides it (e.g. Europe/Istanbul → hidden after the check). Fixed at the bottom: CLS 0.
- Page views: the first from GA's `config` (with the clean `page_location` / `page_referrer` that `setCleanPage()` in `consent-state.ts` sets just before gtag.js loads); later ones only when the **path** changes (`usePathname`), so `replaceState` / hash changes send none. GA's "history events" are off (SR).
- `track()` is a no-op when GA is off, before the country check, or when analytics storage is denied.

**Decisions**
- GA loads after `load` + idle: gtag.js never competes with the first paint.
- `@next/third-parties/google` also bundles its (unused) Tag Manager component code; it is never rendered, so `gtm.js` is never requested (e2e checks).
- `.env.example`: Claude may not edit `.env*` files (settings) – **SR adds the line `NEXT_PUBLIC_GA_ID=` (empty) to the env example file**.
- GA enhanced measurement: SR may switch off "Form interactions" and "Site search" in GA (we already strip query strings, so site search finds nothing).

**Tests and checks**
- Unit: `analytics.test.ts` (10): country list = head-script list, trace parsing, time zone fallback, choices, buckets, `safeParams`, `cleanUrl`.
- e2e `consent` (33): DE → banner + denied default (before `config`), gtag.js with `id=G-…` only (no GTM), no events before a choice, Reject / Accept stored + remembered, Cookie settings reopens with focus; no trace + Europe/Berlin → banner, America/Chicago → none; US → no banner, Cookie settings hidden (place kept), CLS 0, `street_map` + `export` events (`{tool, format}` only), one `page_view` for a new page and none for a hash change, no `?` / `#` in page_location / page_referrer, nothing sent matches a ZIP or coordinate; "Your privacy choices" → denied + no more events; webdriver → no request to Google; FR at 360 px → no sideways scroll, no shift. gtag.js is replaced by a stub in this suite (nothing reaches Google).
- `serve.mjs` answers `/cdn-cgi/trace` like Cloudflare (`TRACE_LOC`, default US).
- Lighthouse mobile `/`, production build with the real ID, GA really loading (`--disable-blink-features=AutomationControlled`; real hits from localhost reached the GA property): US visitor 81 / 82 / 89 / 97 / 98 / 98 (median 93), DE visitor (banner) 94 / 93 / 97; A11y 100, BP 100, CLS 0. GA adds ~85 ms TBT. The low runs (LCP 3.6 s) also happen with GA off on this PC (GA-off runs: 82 / 98 / 98 / 98) – simulation noise from the home page's own data fetches, not GA.

### 2026-12-07 Security review fix (opt-out fail-open)
Automated security review: after Reject / "Your privacy choices", page views still went to Google as cookieless pings. Now a stored "denied" means: `<GoogleAnalytics>` is not rendered (no gtag.js), `window["ga-disable-G-…"] = true` (Google's off switch), and `trackPageView` returns early (`optedOut()` in `consent-state.ts`). Accept later loads GA again. Before any choice in the EEA / UK / CH, Consent Mode still sends cookieless pings (as asked). Privacy text updated. e2e `consent` 36 (new: no gtag.js / page_view after Reject + reload; ga-disable set; no page_view on a new page after opting out).

### 2026-12-07 Consent Mode basic mode (SR)
- **EEA / UK / CH:** gtag.js does not load at all until the visitor presses Accept – no request to googletagmanager.com or google-analytics.com before a choice (no cookieless pings). The head script still sets the Consent Mode defaults (denied for the region) in `dataLayer`, which sends nothing by itself.
- **Elsewhere:** unchanged (granted, GA loads once the country check is done – after load + idle).
- **Reject / "Your privacy choices":** unchanged (no gtag.js, ga-disable switch, no page views, `_ga` cookies deleted).
- Code: `gaMayLoad(state)` in `lib/analytics/consent-state.ts` = Accept, or no choice + country known + not a consent country. `Analytics.tsx` renders `<GoogleAnalytics>` only then; `analyticsAllowed()` uses the same rule, and `trackPageView` now needs it (replaces `optedOut()`). On Accept, `saveConsent` sets `page_location` to the current clean URL so GA's first page view is the page the visitor is on. `cleanUrl` moved to `consent.ts` (pure; re-exported from `track.ts`).
- Privacy page: Europe bullet + short version say GA loads only after Accept, nothing is sent before a choice.
- Tests: unit +3 (`gaMayLoad`: outside / before Accept / after Reject). e2e `consent` 39: new "DE: no choice → no request to googletagmanager.com or google-analytics.com" and "no gtag.js script, no config"; "gtag.js with the Measurement ID only (no GTM)" and "defaults before config" now checked after Accept; new "US: gtag.js loads without a choice".
- Checks: `npm run check` green (337 Vitest, lint, typecheck, Prettier, build, html-validate 0); full `npm run test:e2e`: 28 suites, 1411 checks, 0 failed.

### 2026-12-07 /simplify after basic mode
- Clean `page_location` / `page_referrer` now set in one place, `setCleanPage()` (consent-state.ts), right before gtag.js may load (after the country check or Accept) – also fixes a stale URL when a visitor changed page before GA loaded. Head script no longer sets them and lost its dead "denied" update (gtag.js never loads for a stored "denied").
- `startConsent` no longer sets the ga-disable switch (nothing loads for a stored "denied"); `saveConsent` still sets it for Reject after Accept on the same page.
- `cleanUrl` only exported from `consent.ts` (re-export in `track.ts` removed). e2e `consent`: helpers `gaConfigured` + `GTAG_JS`, fixed waits 2 s → 0.5 s and 0.6 s → none.
- Skipped: `gtag() !== null` in `analyticsAllowed` stays (no head script when GA is off); `!g` in `trackPageView` stays (type narrowing); region default in the head script stays (Google's own region check as a second guard).

### 2026-12-07 Security review fix (returning visitor, raw URL)
Automated security review: a visitor with a stored Accept got GA at once (`choice` known before the country check), but `setCleanPage()` only ran after the country check – GA's first page view could carry the raw URL (query string with typed ZIPs). Fix at the root: the store's `set()` calls `setCleanPage()` whenever `gaMayLoad` turns true, so every path (stored Accept, country check, Accept click) sets the clean page before gtag.js can load. e2e `consent` 40: new "DE: after Accept, clean page_location is set before GA's config" (returning visitor on `/zip-code-distance/?from=77002…`; fails on the old code, checked).

### 2026-12-07 Code review fixes (`/code-review --fix`) + SR decisions
- **Storage blocked** (cookies off): `storageGet` / `storageSet` take the store's name and read `window[store]` inside the try – reading `window.localStorage` itself throws a SecurityError there. Before: `startConsent` and the banner buttons threw, the banner stayed forever.
- **Early click:** a saved choice now counts as decided in `ConsentBanner`, so Accept / Reject close the banner at once even before the country check (which runs after load + idle).
- **Search counting (SR):** `calc()` / `swap()` (`useDistanceTool`) and `runQuery()` (`useMapTool`) resolve `true` only when the input was found; `tool_search` is sent only then. The validation itself is `resolveMapQuery` (lib, unit-tested).
- Location search: no `location_filter` event when the box is cleared. `trackExport` moved above `ExportBar`'s JSDoc.
- **Kept (SR):** referrer of GA's first page view = outside referrer; trace failure + non-Europe time zone → no banner (HANDOFF Decisions).
- Tests: e2e `consent` 52 (new: early Accept with a slow trace → banner closes at once and stays closed; storage blocked → Accept / Reject close the banner, no errors; distance empty / wrong Find + Swap → no `tool_search`, valid → 2; ZIP map empty / "1234" → none, 77002 → 1). All new checks fail on the old code (checked).
- Checks: `npm run check` green (337 Vitest, html-validate 0); full e2e 28 suites / 1424 checks, 0 failed.

### 2026-12-08 SEO audit fixes – step 1 (high, no design change)
Audit: `resources/docs/SEO-AUDIT.md` (SR approved all fixes).
- **BreadcrumbList:** `breadcrumbJsonLd` leaves out crumbs without a path except the last one and renumbers (Google needs an `item` URL on every item but the last). Cities in states without a state page (Chicago, Atlanta, Nashville, Las Vegas, Phoenix, Seattle) now list Home › ZIP codes › City; the visible trail still shows the state as plain text. Text pages pass their `path` to `TextPage`, so their last crumb has its URL too.
- **Home near-me:** H2 "ZIP codes near me: within 5, 10 or 20 miles" (`EXAMPLE_MILES`, no Oxford comma) + one sentence with "ZIP codes near me".
- **404:** Next.js always adds `<meta name="robots" content="noindex">` to its not-found page; ours is `noindex, follow`. `scripts/fix-404-pages.mjs` (postbuild, after `fix-export-paths.mjs`) removes Next's tag from `404.html` and deletes `out/404/` + `out/_not-found/` (Step 6, 2026-12-08), so Cloudflare Pages answers `/404/`, `/_not-found/` and every unknown URL with `404.html` + status 404. e2e `textpages`: exactly one robots meta; `npm run smoke`: status 404.
- **Not headings:** consent banner title (`p.consent-title`) and footer column labels (`p.ftr-label`) are `<p>` with the same look, so the page outline is content only.

### 2026-12-08 SEO audit fixes – step 2 (titles, descriptions, keywords; SR approved)
- `PAGE_META` (`lib/seo.ts`) + `PAGES.md`: home title "ZIP Code Radius Map – Find ZIP Codes Near Me | AreaZips"; data sources "Data Sources – Where Our ZIP Code Data Comes From | AreaZips"; every description 140–160 (distance, county "County by ZIP code lookup: …", hub "A list of ZIP codes by state: …", data sources, contact, privacy, terms). Limits `TITLE_MAX`, `DESCRIPTION_MIN/MAX` in `lib/site.ts`.
- Keywords in visible text: distance lead "Find the distance between ZIP codes: …" + FAQ "How do you calculate the distance between ZIP codes?"; county lead "A free ZIP code to county lookup: …" + FAQ "What county is this ZIP code in?"; map lead "A ZIP code map of the USA and a ZIP code boundary map in one …ZIP code population…", FAQ "Is there a ZIP code map of the USA?", "This is a ZCTA map", "Where does the ZIP code population come from?"; hub lead "A list of ZIP codes by state: …".
- The repeated "ZIP code maps for popular cities" heading now differs: home "City ZIP code maps and lists", ZIP map "ZIP code maps of big cities", hub H2 "Cities with a full ZIP code list".

### 2026-12-08 SEO audit fixes – step 3 (answer-first + data dates)
- **Data sources** lead = the answer: "AreaZips covers {N} US ZIP codes with data from the US Census Bureau (2020 ZCTAs, {ACS label}), HUD (ZIP–county file {version}) and GeoNames – updated {month year}." (`sourceVersion(id)` new in `build-data.ts`).

### 2026-12-08 SEO audit fixes – step 4 (About links)
- `/data-sources/` ends with "AreaZips is built and maintained by {FOUNDER.name}; read why and how on the About AreaZips page." Home hero trust check: "Data: US Census, HUD & GeoNames · About AreaZips" (link).

### 2026-12-08 SEO audit fixes – step 5 (schema, llms.txt, sitemap lastmod)
- **FAQPage** JSON-LD now also on `/zip-code-map/`, `/zip-code-distance/`, `/county-by-zip-code/`, `/zip-codes/` (`<Faq withSchema>`, same items the FAQ renders). SEO-KEYWORDS.md §4 updated.
- **WebApplication:** `description` (= meta description), `featureList`, `provider` → Organization `@id` (`webApplicationJsonLd(name, path, { description, featureList })`). Feature lists = what the page shows: home = the 6 feature card titles; map / distance / county = the 4 hero checks. The checks are now strings with `**bold**` marks (`MAP_CHECKS`, `distanceChecks`, `countyChecks` in each tool's `content.ts`), rendered by `components/ui/BoldText.tsx`, stripped for JSON-LD by `stripBold` (`lib/ui/bold-marks.ts`) – one source, same look.
- **Organization** `founder` → `https://areazips.com/about/#founder` (the Person). **AboutPage / ContactPage** carry `name` (= H1).
- **llms.txt:** new line "Updates and units: the data is rebuilt at most once a quarter … miles … square miles … ACS 5-year … HUD shares of addresses."
- **sitemap lastmod:** `lastModifiedOf(path, dataDay)` in `lib/site-pages.ts`: text pages their own date from `TEXT_PAGE_UPDATED` (`lib/site.ts`; privacy / terms = `LEGAL_UPDATED`), `/data-sources/` the later of its text date and the data day (`DATA_TEXT_PAGES`), all other pages the data day. **Change `TEXT_PAGE_UPDATED` with the text.**

### 2026-12-08 SEO audit fixes – step 6 (text pages, SR visual review)
- **Privacy (GDPR Art. 13):** new sections in `components/text/PrivacyLegal.tsx` – "Who is responsible" (data controller `FOUNDER.name`, `LEGAL_COUNTRY` = Spain, contact email), "Legal basis" (GA = consent Art. 6(1)(a); Cloudflare logs / security = legitimate interest Art. 6(1)(f); emails = to answer you), "How long we keep data" (GA `GA_RETENTION_MONTHS` = 14; emails deleted when no longer needed, at most `EMAIL_RETENTION_MONTHS` = 12), "Transfers outside the EU" (Google + Cloudflare in the US under the EU-US Data Privacy Framework); "Your rights" adds the complaint to the data protection authority (Spain: AEPD, `DPA` in `lib/site.ts`). TOC updated. `LEGAL_UPDATED` = 2026-12-08.
- **SR to do:** GA4 keeps data only **2 months by default** – set GA Admin → Data collection and modification → Data retention → **14 months**, so the policy is true.
- **Terms:** "9. Governing law: These terms are governed by Spanish law. If you are a consumer, you keep the rights your own country's law gives you." (`LEGAL_LAW`); Contact is now 10.
- **Privacy + Terms** show the same "Free tools" side box as About / Contact (`TextPage aside`).
- **Data sources:** the sources table uses the full container width (`.prose.is-wide` has no max width; its other children stay ≤ 1040 px), table text 15 px / headers 12.5 px.
- **Contact:** email in the normal font (Plus Jakarta Sans 700, 19 px), not monospace.

## 2026-12-08 /simplify
- `PrivacyController` reads `FOUNDER` / `LEGAL_COUNTRY` itself (only `mail` is a prop); `DPA.fullName` in `lib/site.ts` (complaint line built from `LEGAL_COUNTRY` + `DPA`). About / Contact: one `TITLE` constant for H1 + JSON-LD name. Same page text.

### 2026-12-10 GUI audit fixes (`resources/docs/GUI-AUDIT.md`)
- #6: the data sources table no longer scrolls sideways at 1024 px: the link host ("download.geonames.org") may wrap after its dots only (`<wbr>` in `HostName`, `components/text/SourcesTable.tsx`); words never break.
