# Preview audit – 5 Dec 2026

What was checked on the 12 preview pages, what was fixed in the previews, and what the Next.js build must still do.

## 1. How it was checked
| Check | Tool | Result |
|---|---|---|
| JavaScript errors | Chrome (Playwright), all pages, light + dark | 0 errors |
| Horizontal overflow | 320 / 375 / 768 / 1024 / 1440 px | 0 pages overflow (after fixes) |
| Tap targets & tiny text | script at 320 px | fixed labels to ≥ 12px; remaining small items are hidden radio inputs (their labels are the targets) and hub tiles (list below is the equal link) |
| HTML validity | `html-validate` recommended | only "inline style" left (preview only; build uses classes) |
| SEO basics | script: title, description, H1, canonical, OG, schema | all pages have 1 H1, canonical, OG; fixes below |
| Field validation | 10 test inputs × 4 forms + bulk junk/1,200 lines | all handled (table in `UX-RULES.md`) |
| Features | scripted clicks: modes, multi-center, km, exports, bulk, county split, filters | all pass |

## 2. Fixed in the previews
- Home: page overflow at 320 px (grid `1fr` and `minmax(320px…)`) → fixed.
- Tool grids on all pages: `1fr` → `minmax(0,1fr)` so tables cannot widen the page.
- Labels 11–11.5px → 12px; table sort buttons min 24px tall.
- Home meta description was 187 chars → 148. Distance and county titles shortened (≤ 60).
- Schema added: home (WebApplication + FAQPage), map (WebApplication + BreadcrumbList).
- Validation: ZIP+4 accepted, 4-digit hint ("Did you mean 0…?"), 6+ digits error, `aria-invalid` + `aria-describedby`, numeric keyboard on ZIP-only fields, bulk 1,000 limit message.
- Ads: `<aside>` with unique labels; comparison icons get `role="img"`; misc ARIA fixes.

## 3. Must do in the build (not fixable in previews)
| Area | Item |
|---|---|
| Data | Replace demo data (Houston Voronoi shapes, fake population, fake county splits) with the real pipeline. |
| Performance | Self-host fonts (next/font), split JS per page, lazy-load xlsx/MapLibre/boundary chunks, virtualize big state tables. Run Lighthouse on home, one tool, one state, one city. |
| Map | Pinch-zoom + touch pan; keyboard path via table; chunked rendering for big states. |
| SEO | WebSite + Organization schema in layout, sitemap, robots, llms.txt, OG image (green brand), unique titles from data. |
| AI search | Static HTML facts + tables, sources/dates near numbers, allow AI search crawlers. |
| Content | Verify the home comparison table against real competitor sites or remove it. FAQ answers from data. |
| Legal | Real mailbox; SR reviews Privacy/Terms; CMP for EEA/UK/CH before AdSense. |
| Code quality | No inline styles; W3C + html-validate clean; Vitest for geo, inclusion modes, exports, URL state, ZIP input. |
