# CLAUDE.md – rules for building AreaZips

Read this file first, every session. Then `resources/docs/HANDOFF.md`, `resources/docs/PLAN.md`, and the doc for the step you are on.

## 1. Talking to the owner (SR)
- Reply in **Pakistani Urdu (Urdu script, right-to-left)**. Never Hindi.
- Short and to the point. Tables and bullet lists. Western digits (1, 2, 3).
- Use simple English only for technical words (Next.js, build, deploy). Keep code, file names and commands in English.
- **Ask before** big or hard-to-undo steps: deleting files, changing the design, adding a paid service, deploying, changing URLs.
- At the end of each step: say what was done, what was checked, and what SR must do (if anything). No long recaps.

## 2. Product in one line
AreaZips (areazips.com) – free, fast, static US ZIP code toolkit: radius search, ZIP map, distance, county lookup, and state/city ZIP pages with Excel export. Money: Google AdSense. No login, no backend, no database server.

## 3. Repo layout (important)
```
areazips.com/          ← repo root
├─ CLAUDE.md           ← these rules
├─ README.md
├─ .claude/           ← settings.json (security-guidance plugin), claude-security-guidance.md
├─ frontend/           ← Next.js app (SR creates it: npx create-next-app@latest frontend)
├─ backend/            ← empty for now (only README.md); Django later, only if needed and approved by SR
└─ resources/          ← everything else
   ├─ docs/            ← HANDOFF (+ handoff/ one file per page/module), PLAN, PAGES, DESIGN, UX-RULES, DATA, SEO-KEYWORDS, AUDIT, QA-CHECKLIST, ROADMAP
   ├─ prompts/         ← one prompt file per step
   ├─ design/          ← tokens-green.json, favicon-a.svg, a-variants/, Icon.tsx
   ├─ previews/        ← 12 approved HTML pages (demo data)
   ├─ brief/  research/
   └─ scripts/         ← Python data pipeline (not shipped)
```
- Keep the root clean: only `CLAUDE.md`, `README.md`, `.claude/`, `frontend/`, `backend/`, `resources/` (plus `.gitignore`, `.github/` if needed).
- **The Next.js app lives in `frontend/`.** Do not run create-next-app again and do not move the app. Run npm commands inside `frontend/` (`cd frontend && npm run build`).
- Data scripts live in `resources/scripts/` and write to `frontend/public/data/{cc}/` and `frontend/data/{cc}/` (`{cc}` = lowercase country code, `us` today; launch list `frontend/data/us/launch.json`).
- `backend/` stays empty (the site is fully static, no server). Do not add backend code unless SR asks.
- Do not delete or rewrite files in `resources/docs/`, `resources/prompts/`, `resources/design/`, `resources/previews/` unless SR asks. At the end of each step add a short note to `resources/docs/HANDOFF.md` (done / next).
- `frontend/AGENTS.md` (made by create-next-app) has Next.js-specific hints – follow it for Next.js APIs; this `CLAUDE.md` wins for project rules.
- If create-next-app enabled Cache Components or React Compiler, check they work with `output: "export"`; if not, turn them off and tell SR.

## 3b. Stack (do not change without asking)
- Next.js App Router, `output: "export"` (fully static), TypeScript (strict), Tailwind CSS v4 (`@theme` tokens in `app/globals.css`).
- Host: Cloudflare (Pages or Workers static assets). `www` → apex 301. Trailing slashes on (`trailingSlash: true`).
- Cloudflare free plan: **max 20,000 files per deploy** → data in few chunked files (by state), never one file per ZIP.
- All radius / distance / export work runs **in the browser**.
- Fonts with `next/font`, self-hosted: **Plus Jakarta Sans** (UI/text) + **JetBrains Mono** (ZIP codes, numbers). No Google Fonts `<link>`.
- Analytics: Cloudflare Web Analytics (cookie-free) + Google Analytics 4 (gtag.js with the Measurement ID only, never Google Tag Manager; `NEXT_PUBLIC_GA_ID`, production builds only, off in automated browsers; Consent Mode v2 + banner for EEA/UK/CH, basic mode there: no gtag.js before Accept; events only through `lib/analytics/track.ts`, never typed ZIPs, places, coordinates or personal data) – SR 2026-12-07.
- Excel export: `write-excel-file` loaded **only on click** (dynamic import). Not SheetJS `xlsx` 0.18.x: known vulnerabilities (SR approved 2026-12-05). Street map: MapLibre GL + OpenFreeMap, loaded **only on click** (tile URL in one config value).
- No UI library. Small own components. Icons from `components/ui/Icon.tsx` (SVG, `currentColor`).

## 3c. Other countries later (SR 2026-12-05)
- AreaZips may add other countries later as subfolders (`/uk/`, `/ca/`). **The US stays at the root – do not move it**, do not add `/us/` or i18n routing now.
- Country is a config value, not hard-coded: `frontend/lib/data/country.ts` (`COUNTRY`: code, locale, URL prefix, data folder, default unit) and `COUNTRY` in `resources/scripts/config.py`.
- Local words (ZIP code, state, county …) for shared UI labels and export headers live in `LABELS` in `frontend/lib/data/country.ts`, not spread through components. Page copy (titles, prose) stays with the page.
- Data by country: `frontend/public/data/{cc}/` (browser) and `frontend/data/{cc}/` (build time). Paths come only from `COUNTRY` (`DATA_URL_BASE`, `PUBLIC_DATA_DIR`, `BUILD_DATA_DIR` in `lib/data/country.ts`, read on disk via `lib/data/country-files.ts`) and `COUNTRY_DIR` in `config.py` – never write `"us"` in a path. Only exception: `lib/data/country-launch.ts`, the one registry that statically imports each country's `launch.json` (bundlers need a fixed path; client code uses it).
- Components: shared parts (map engine, table, exports, ZIP input) stay in `components/` and must stay country-neutral. **US-only parts (e.g. HUD county split) go in `components/us/` when we build them.** Pipeline: another country → `resources/scripts/{cc}/`, shared helpers stay common.
- US pages live in the route group `frontend/app/(us)/` (folder name is not in the URL). Shared code stays in `components/` and `lib/`; `layout.tsx`, `not-found.tsx`, icons and (later) sitemap/robots/manifest stay at the `app/` root.

**Where new files go** (all under `frontend/` unless noted; SR 2026-12-05)
| What | Where |
|---|---|
| US page | `app/(us)/{route}/page.tsx` (only composes components + lib) |
| Site-wide app files | `app/` root: `layout.tsx`, `not-found.tsx`, icons, `globals.css`, sitemap/robots (Step 5) |
| Header, footer, nav, back-to-top, panel layout | `components/layout/` |
| Shared map (SVG + street map, controls, tooltip, `MapHandle`) | `components/map/` |
| Radius tool (home) | `components/radius/`; home page sections `components/home/`; next tools get their own folder (e.g. `components/zip-map/`) |
| Small shared UI (Icon, Faq, Cta, AdSlot, Breadcrumbs, JsonLd, Tabs, Toast) | `components/ui/` |
| Analytics + consent UI (GA loader, consent banner, footer privacy buttons) | `components/analytics/`; logic in `lib/analytics/` (config, consent, consent-state, track); head script `public/js/consent-init.js` |
| Text pages frame + parts (TextPage, ToolsAside, SourcesTable, DataRules, CopyLine) | `components/text/` |
| Open Graph image template (build time, next/og) | `components/og/`; text per page in `lib/og/og-pages.ts`; routes `app/og-image.png/`, `app/og/[name]/` |
| Build-only assets (OG fonts, OFL) | `assets/fonts/` |
| US-only UI (e.g. HUD county split) | `components/us/` |
| Pure logic (no React) | `lib/map/` (map math, style, labels, PNG) · `lib/search/` (geo, inclusion, tool + URL state, centers, totals) · `lib/exports/` (rows, CSV/KML/Excel, download, clipboard) · `lib/data/` (loaders, country config + labels, build-time files) · `lib/ui/` (browser prefs, scroll, nav, events) · `lib/us/` (US-only: ZIP input rules, county names, launch states/cities) |
| Site-wide config, SEO, JSON-LD | `lib/site.ts`, `lib/seo.ts`, `lib/json-ld.ts` |
| Browser data | `public/data/{cc}/` (written by the pipeline only) |
| Build-time data, launch list | `data/{cc}/` |
| Our own static scripts / workers | `public/js/` (`theme-init.js`; MapLibre worker in `public/js/vendor/`, copied by `scripts/copy-vendor.mjs`) |
| Root-only public files | `public/` root: icons, `site.webmanifest`, `_headers`, `_redirects` (Cloudflare static assets; Worker config in `frontend/wrangler.jsonc`) |
| Unit tests (Vitest) | `tests/unit/*.test.ts` → `npm test` |
| Browser tests (Playwright) | `tests/e2e/*.mjs` → `npm run build && npm run test:e2e` (all suites; output in `tests/e2e/output/`, git-ignored) |
| Build helper scripts | `scripts/` |
| Data pipeline | `resources/scripts/` (another country later → `resources/scripts/{cc}/`) |

**Which CSS goes where** (`frontend/styles/`, imported in this order by `app/globals.css`; SR 2026-12-06)
| File | What goes in it |
|---|---|
| `tokens.css` | Design tokens only: colors (light + dark), spacing, radius, shadows, fonts, tool-height tokens |
| `base.css` | Element defaults (html, body, headings, links, focus, reduced motion) |
| `layout.css` | Site frame: header, nav, footer, `.wrap` |
| `consent.css` | Consent banner + footer privacy buttons (imported right after `layout.css`) |
| `components.css` | Small site-wide parts: buttons, cards, inputs, FAQ, CTA, breadcrumbs |
| `tool-layout/` (folder, files ≤ ~300 lines, imported in this order: panels, forms, map-shapes, map-ui, tables, exports, side-panels, detail-card, bulk, help-smart) | Everything **2 or more tools share**: panel layout (PanelLayout), stats bar, panel forms, map engine (SVG + street map, controls, key, tooltip, paint classes), tables, export bar + PNG popover, toast, result card, ZIP detail card (ZIP map + location pages), bulk tables, Columns menu |
| `radius.css` | Radius tool only (home tool, `components/radius`) |
| `zip-map.css` | ZIP code map tool + its page sections only |
| `distance.css` | ZIP distance tool + its page sections only |
| `county.css` | County by ZIP tool + its page sections only (incl. `components/us` share bars); its compact-by-need steps in `county-fit.css` (imported right after) |
| `home.css` | Home page sections (not the radius tool) |
| `location.css` | State / city page tool (`components/location`: filters, list, map) |
| `pages.css` | Location + text pages (hub, answer box, facts, places, about …) and page sections shared with tool pages (ZIP chip lists, county cards, static `.dtable`); the hub's tile map + A–Z list in `pages-hub.css`, the text pages (about, contact, data sources, privacy, terms) + 404 in `pages-text.css` (both imported right after) |
- A rule used by one tool goes in that tool's file; as soon as a second tool uses it, move it to the matching `tool-layout/` file (never copy it).
- No other CSS files. A new tool gets its own `{tool}.css`, imported after `county.css`.

## 4. Design (approved, keep it)
- The approved look is in `resources/previews/` (green "emerald" design). Port it; do not redesign.
- Tokens: `resources/design/tokens-green.json` → CSS variables (light + `[data-theme=dark]`, default from `prefers-color-scheme`, saved in localStorage key `az-theme`).
- Brand: name **AreaZips** (wordmark currently shows "AreaZips.com" – SR will confirm). Icon/favicon: **"A" monogram** (`resources/design/favicon-a.svg`): white A, yellow dot as crossbar, on green `#047857`. Final variant pending SR choice (see `resources/design/a-variants/`).
- Text/buttons green is `#047857` (WCAG AA). Map strokes may use `#059669`. Yellow `#F59E0B` only for Excel button and map center marker / selected ZIP outline.
- Content max width 1400px (`--container`), side padding `clamp(16px,4vw,32px)` (`--gutter`), long text ~720px (`--measure`), radius 6/10/14/pill. Header, every section and footer use the one `.wrap` container (SR 2026-12-05).

## 5. Quality bar (must pass before launch)
- W3C Nu validator: 0 errors. `html-validate`: pass (no inline styles in final code).
- Lighthouse mobile: Performance ≥ 95, Accessibility 100, Best Practices ≥ 95, SEO 100, CLS 0.
- Text never breaks inside words (`overflow-wrap:break-word; word-break:normal; hyphens:manual`), headings `text-wrap:balance`.
- Body 16–17px, line-height ~1.65; min 14px on mobile; all text WCAG AA in light and dark.
- Keyboard usable, visible focus, skip link, `prefers-reduced-motion` respected, one `<h1>` per page.
- No horizontal scroll at 360px width.

## 6. Data honesty (very important)
- Never invent data. Every number comes from the pipeline in `resources/docs/DATA.md` and is listed in `data/us/sources.json`.
- Names on the site: "ZIP code" (USPS 5-digit) · "2020 ZCTA boundary" (Census shape) · "ZCTA population estimate" (ACS) · "ZIP location" (Census 2020 ZCTA internal point for ZIPs with a boundary; GeoNames point for PO Box / unique ZIPs).
- Under every tool, one short line (`components/ui/ToolNote.tsx`): "Shapes: Census 2020 ZCTAs, not USPS delivery areas · Data sources". Distances are straight-line (said in the distance tool and the location lists).
- Footer on every page, exactly 2 short lines in the bottom bar: "© {year} AreaZips · Data: US Census, HUD, GeoNames (CC BY 4.0) · Data sources" (left) and "AreaZips is not affiliated with USPS. ZIP Code™ is a USPS trademark." (right). One row with space between when both fit (≥ ~1060px), otherwise stacked and left-aligned; the right line never sits under the back-to-top button (SR 2026-12-12). OpenStreetMap / OpenFreeMap attribution only on the street map itself; full credits and licences only on `/data-sources/` (SR 2026-12-07). The footer brand column also has one row of 6 monochrome social icons (official AreaZips profiles from `SOCIAL_PROFILES` in `lib/site.ts`; SR 2026-12-10). The Organization `sameAs` = these 6 + `SCHEMA_ONLY_PROFILES` (G2, Crunchbase listings – schema only, never in the footer; SR 2026-12-12).
- No unverifiable marketing claims (no "verified", "industry-standard", "EDDM", made-up competitor facts). The comparison table on home must be checked against real competitor sites before launch, or removed.
- Plain English for normal users. Avoid jargon (geodesic, centroid, isochrone).
- If a location page does not have enough real data → `noindex`.

## 7. SEO rules
- Unique `<title>` + meta description per page (see `resources/docs/PAGES.md`). Canonical absolute with trailing slash. Open Graph + `og-image.png`.
- Schema: `WebApplication` on tools, `BreadcrumbList` on location pages, `FAQPage` allowed.
- `sitemap.xml`, `robots.txt`. Internal links: home ↔ tools ↔ states ↔ cities ↔ nearby.
- Launch only the pages in `resources/docs/PAGES.md`. More states/cities only after Search Console shows >80% indexed.

## 8. Ads
- Fixed-size ad slots (no CLS). Never inside tool controls or between results and export buttons.
- EEA/UK/CH: Google-certified CMP (AdSense "Privacy & messaging") before ad cookies.

## 9. Code rules – readable, scalable, safe
**Readability (a human must understand it fast)**
- TypeScript strict. No `any` without a comment saying why.
- Clear names: `findZipsInRadius`, not `calc2`. Files and folders named after what they do.
- Small pieces: functions ≤ ~40 lines, components ≤ ~200 lines, files ≤ ~300 lines. Split when bigger.
- One job per file. Pure logic in `frontend/lib/` (no React), UI in `frontend/components/`, pages only compose.
- Comments explain **why**, not what. Every exported function in `lib/` gets a 1–2 line JSDoc.
- No magic numbers: constants in `frontend/lib/site.ts` (e.g. `MAX_CENTERS = 10`, `BULK_LIMIT = 1000`).
- No duplicate code: reuse helpers (ZIP input, exports, map) across pages.
- **Every map feature must work on BOTH maps** (SVG map and street map): hover, highlight, click, zoom, buttons, labels, markers, full screen. Build it once behind the shared `MapHandle` / `MapEvents` (`components/map/mapHandle.ts`) and test the same list on both (SR 2026-12-05).
- **Tool boxes carry `data-tool`** (set by `PanelLayout`; add it by hand if a tool does not use it). The smart header and the back-to-top button never cover a `[data-tool]` box. Opening/closing panels must never move the page (SR 2026-12-05).
- No inline styles; Tailwind classes or tokens in `globals.css`. Exception: dynamic positions (map transforms, tooltip position) may use style/CSS variables set from code.
- Format with Prettier (default settings) and lint clean before every commit.

**Scalability**
- Data loading through one module (`lib/data/loaders.ts`) with per-state chunks and an in-memory cache – pages never fetch files directly.
- Page content from data + templates, so adding a state or city = adding data, not code.
- Heavy things lazy-loaded (xlsx, MapLibre, boundary chunks). Keep each page's JS small.
- **Prefetch only in the header nav** (SR 2026-12-08): every `next/link` `<Link>` outside `components/layout/Header.tsx`, `MainNav.tsx`, `Logo.tsx` sets `prefetch={false}` (city / state lists, county cards, footer, pills, breadcrumbs, text links). Checked by `tests/unit/link-prefetch.test.ts`.
- Config in one place (`lib/site.ts`: site URL, tile URL, limits; launch list: `data/us/launch.json`).

**Security**
- Follow `.claude/claude-security-guidance.md` (input handling, no secrets in frontend, CSP headers, allowed third-party scripts).
- Never read, print or log secrets. Scripts load keys with python-dotenv from `resources/scripts/.env.local`. To check a key, only test whether it is set (True/False), never show it. Key names are exactly `CENSUS_API_KEY` and `HUD_API_TOKEN` (template: `resources/scripts/.env.example`). Never open any `.env` file.
- The `security-guidance` plugin is enabled in `.claude/settings.json`; fix its findings in the same session.

**Tests**
- Vitest for everything in `lib/` (geo math, inclusion modes, exports, URL state, ZIP input) in `tests/unit/`. Playwright suites in `tests/e2e/` (`npm run test:e2e` after a build). Both must pass before commit.

**After every page / tool / shared module is finished**
1. Run lint, typecheck, tests, build.
2. Write or update its handoff file in `resources/docs/handoff/` (template `_TEMPLATE.md`) and the status table in `resources/docs/HANDOFF.md`.
3. Tell SR in Urdu what was done and remind him he can run `/simplify`, `/code-review` and `/security-review` before the commit.
4. Commit with a clear message (small commits). Ask before force-push or deleting branches.

**Handoff rule (permanent, SR 2026-12-06):** every change updates, **in the same commit**, the matching handoff file in `resources/docs/handoff/` and – if SR decided something – the "Final decisions" table in `resources/docs/HANDOFF.md` (what, values, date). A cleanup (e.g. `/simplify`) must not undo a recorded decision.

**Quality checklist for every step (permanent, SR 2026-12-06)** – all must pass before the commit:
| Check | How |
|---|---|
| HTML valid | `npm run validate:html` (html-validate on every page in `out/`): 0 errors |
| TypeScript + ESLint | `npm run typecheck`, `npm run lint`: clean (both in `npm run check`) |
| Semantic HTML | `main` / `nav` / `section` / `header` / `footer`, exactly one `h1`, headings in order (no skipped levels) |
| SEO | unique title + meta description, absolute canonical with trailing slash, JSON-LD schema (CLAUDE.md §7) |
| Static answers | key answers (numbers, ZIP lists, FAQ) in the static HTML, not only after JavaScript – for AI answers and bots |
| Accessibility | Lighthouse Accessibility 100; everything works with the keyboard; visible focus |
| Console | no console errors or warnings (e2e suites check this) |
| Tests | `npm run check` and `npm run test:e2e` green |

## 10. When unsure
Check `resources/previews/` (how it should look and behave), `resources/docs/PAGES.md` (what each page contains), `resources/brief/BRIEF.md` (original spec). If still unsure, ask SR one short question in Urdu.
