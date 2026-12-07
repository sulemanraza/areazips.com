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
