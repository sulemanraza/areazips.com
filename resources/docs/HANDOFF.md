# AreaZips – handoff for Claude Code (5 Dec 2026)

## Where we are
| Phase | Status |
|---|---|
| Research + go decision | Done (GO with changes, medium risk). See `resources/research/plan.md`. |
| Domain | areazips.com on Cloudflare Registrar (bought 4 Dec 2026). |
| Brand phase (teal "Map teal", Ring pin logo) | **Replaced.** Do not use the old teal brand kit colors. |
| Design (frontend previews) | **Done and approved direction:** green "emerald" design, 12 HTML preview pages in `resources/previews/`. |
| Keyword check | Done 5 Dec 2026 with Semrush (US). See `resources/docs/SEO-KEYWORDS.md`. |
| Build (Next.js) | **Next step.** Start with Step 0 in `resources/docs/PLAN.md` after SR approves. |

## Final decisions
| Item | Decision |
|---|---|
| Name | AreaZips (wordmark in previews: "AreaZips.com" – SR to confirm) |
| Tagline | Explore ZIP Codes. Map Your Area. |
| Look | Green design from the Gemini-made home page SR liked, fixed for contrast/bugs. Light gray-white background, white cards, dark ink, green accents, yellow only for Excel + map center. |
| Colors | `resources/design/tokens-green.json`. Primary green `#047857` (hover `#065F46`), map green `#059669`, ink `#090D16`, surface `#F8FAFC`, yellow `#F59E0B`. Dark theme included. |
| Fonts | Plus Jakarta Sans + JetBrains Mono (self-host with next/font). |
| Icon / favicon | "A" monogram (`resources/design/favicon-a.svg`). 6 variants in `resources/design/a-variants/`; Claude suggests #1 Classic dot (default) or #5 Folded map. SR to choose. Same mark in favicon, header, footer, social. |
| Logo text | Plus Jakarta Sans 800, "AreaZips" ink + ".com" green (if kept). |
| Map | Interactive SVG by default; street map (MapLibre + OpenFreeMap) only on click. |
| Pages for launch | 12 templates → ~26 URLs (5 states, 15 cities). See `resources/docs/PAGES.md`. |

## What the previews are (and are not)
- `resources/previews/*.html` are **design + behavior references**, single files with inline CSS/JS and **demo data** (Houston area only, Voronoi shapes, fake population and county splits). Port the layout, components and logic; **replace all data** with the real pipeline.
- The JS in previews works (tested in Chrome): radius modes, multi-center, rings, exports (CSV, KML, GeoJSON, PNG, Excel via SheetJS), share link, paste list, map zoom/pan, tooltips, county splits, location tables. Reuse the logic in typed `lib/` modules.
- Known preview shortcuts to fix in the build: inline styles, Google-hosted fonts, demo data, the comparison table claims, `hello@areazips.com` mailbox not created yet.

## Files the owner may still upload
- `AreaZips-build-kit.zip` (older research chat: original RadiusZIP prototypes + Python scripts `make_data.py`, `make_city.py`, `app.js`, `city.js`). Useful for the data pipeline; the look is replaced by `resources/previews/`.
- `AreaZips-brand-kit.zip` (old teal brand) – **not needed** any more except the 92-icon set (`Icon.tsx` is in `resources/design/Icon.tsx`).

## Open items for SR
1. Choose A-icon variant (1–6).
2. "AreaZips" or "AreaZips.com" in the logo.
3. Create mailbox `hello@areazips.com` (Cloudflare Email Routing, free) or give another email.
4. Census API key, HUD API token, GitHub repo, Cloudflare auto-renew + WHOIS privacy.
5. Keep or remove the About page credit "Built by Suleman Raza" (LinkedIn).
6. Read Privacy/Terms text before launch (template, not legal advice).

## Build progress (Claude Code updates this after each page/module)
| # | Page / module | Status | Handoff file |
|---|---|---|---|
| 0 | Setup (Next.js, tokens, fonts, favicon, layout) | not started | `handoff/00-setup.md` |
| 1 | Data pipeline | not started | `handoff/02-data-pipeline.md` |
| 2 | Home – radius tool | not started | `handoff/10-home-radius-tool.md` |
| 3 | ZIP code map | not started | `handoff/11-zip-code-map.md` |
| 3 | ZIP code distance | not started | `handoff/12-zip-code-distance.md` |
| 3 | County by ZIP | not started | `handoff/13-county-by-zip-code.md` |
| 4 | Hub / state / city pages | not started | `handoff/20-…`, `21-…`, `22-…` |
| 5 | Text pages, SEO, sitemap, robots, llms.txt | not started | `handoff/30-…`, `40-…` |
| 6 | Checks + deploy | not started | `handoff/50-deploy.md` |
