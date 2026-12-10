# GUI audit – live site https://areazips.com (2026-12-09)

Audit 2026-12-09/10, fixes 2026-12-10 (Fixed column = commit; before/after screenshots `resources/audit/gui/*-{issue}-before / after.png`, made with `resources/audit/scripts/verify.mjs`). Headed Chrome (Playwright `channel: "chrome"`, not headless) against the live site (noindex still on).
Scripts: `resources/audit/scripts/` (run with `node <script>.mjs`; `HEADLESS=1` for headless). Screenshots: `resources/audit/gui/`.

## Summary
**Status 2026-12-10:** fixed #1, #2, #3, #5, #6, #8, #9, #11, #12, #13, #14, #15, #16, #18, #20, #21, #22, #24, #26 + A, B (SR review). Backlog: #4, #7, #10, #17, #19, #23, #25, #27.

**27 issues: 2 high · 7 medium · 18 low.** No crash, no console error, no failed request, no horizontal page scroll, nothing off screen, and the tool fits the screen height at every size from 1024 px up (558 page loads: 31 pages × 9 sizes × light/dark). Every export opened and checked: Excel keeps ZIPs as text with leading zeros (02108, 01905, 07001 …) on all tools; CSV (with BOM), KML, GeoJSON and PNG (all 4 sizes, title, map key off, QR) are correct. Share links restore their state in a new tab (except the distance unit, #15).

**Top 10 (fix before launch: 1–2; soon after: 3–7)**
1. **#8 high** – Radius tool, wide screens: the center-field error ("ZIP 00000 was not found", "Add the state …") is hidden inside a 48 px scroll box → red border + 0 results, no reason shown.
2. **#1 high** – County tool on phones: the shares box scrolls inside a ~96 px box, the 2nd county row is cut, the ZIP map / radius / distance links are hidden under the export bar.
3. **#13 medium** – Distance + county: after a wrong input the old result stays on screen (Copy / Share still use it).
4. **#3 medium** – Radius tool at 1024 px: left panel scrolls sideways, "Use my location" button cut off.
5. **#21 medium** – Phone menu: the 5 menu links cannot be reached with Tab after opening the menu (nav before the button in the DOM).
6. **#11 medium** – Radius "Paste ZIP list": the distance column is off to the right in the narrow panel; center shown as lat/lng.
7. **#14 medium** – Distance: "Springfield" / "Portland" silently become Springfield, MO / Portland, OR (no "also in" hint like the ZIP map).
8. **#2 medium** – County tool on tablet (768): same inner-scroll shares box as #1.
9. **#5 medium** – ZIP codes hub tile map: 10–11 px labels (below the 12 px minimum).
10. **#9 low** – Name without state: the hint always suggests "…, TX" ("Portland, TX", "abcde, TX").

## Progress
(A new session: skip what is marked done; continue with the first open item.)

| Part | Status |
|---|---|
| 0. Setup (scripts, sitemap = 30 URLs + 404) | done |
| 1. Layout sweep: 31 pages × 9 sizes × light/dark (`sweep.mjs`, results `sweep-results-*.json`) | done – 558 page loads, 0 horizontal scroll, 0 elements off screen, tool fits the height at every ≥ 1024 size, 0 console errors / failed requests (except the expected 404 status on the 404 page) |
| 2. Radius tool (home) interactions (`radius.mjs`, `radius2.mjs`, 1440×900) | done |
| 3. ZIP code map interactions (`zipmap.mjs`, 1440×900) | done |
| 4. Distance interactions (`tools2.mjs`, 1440×900) | done |
| 5. County interactions (`tools2.mjs`, 1440×900) | done |
| 6. State / city pages interactions (`location.mjs`: Houston, TX, NYC, NJ at 1440×900) | done |
| 7. Hub, text pages, 404 (`misc.mjs`) | done |
| 8. Consent banner (US / DE / Europe time zone), privacy links, theme, back-to-top, menu (`misc.mjs`) | done |
| 9. Keyboard / focus pass (`keyboard.mjs`, 7 pages × light/dark) | done |
| 10. Edge inputs (all tools) | done |
| 11. Downloads (Excel, CSV, KML, GeoJSON, PNG) checked (`files.mjs`) | done |
| 12. Popovers at 8 sizes (`popsizes.mjs`) | done |
| 13. Radius, distance, county flows again at 390×844 (`radius2.mjs`, `tools2.mjs` with `W=390 H=844`) | done |
| 14. Street map PNG (radius + ZIP map, screen + Letter landscape; `extra.mjs`, 2026-12-10) | done – #26 |
| 15. Touch: one-finger drag, two-finger pinch, tap, page swipe outside the map – SVG + street map on radius, ZIP map, Chicago page at 390×844 (CDP touch events, `extra.mjs`) | done – all OK |
| 16. Safari engine (Playwright WebKit, headed; `webkit-live.mjs`, `wk-share.mjs`): 31 pages × iPhone 13 + Safari 1440×900 × light/dark, then the 4 tools on iPhone | done – #27 |
| Not done | Real iPhone hardware (WebKit engine only); screen reader pass. |

## Assumptions / choices made without asking
- Fixes (2026-12-10): "Did you mean" lists the 6 states with the most people for that name, sorted by ZIP count, plus "Also in N more states – type “Name, ST”"; no data rebuild (the name index has no ZIP counts, so the choices load up to 6 state ZIP files). The county field keeps the numeric phone keyboard (a city still works with a typed keyboard switch). #19 kept as is (sideways scroll reaches the column).
- Each high / medium fix has a check in `frontend/tests/e2e/gui-audit.mjs` (+ updated distance, ZIP map and county suites).
- Consent country: the live `/cdn-cgi/trace` is answered by the script (`loc=US` for most runs, `loc=DE` + time zone `Europe/Berlin` for the consent check), because the PC is in Spain and would otherwise always get the banner.
- GA stays off in automated browsers (by design: `navigator.webdriver`), so no test traffic is sent to GA4, except the consent check where Google hosts are answered locally (no real hit).
- "Text ≥ 13 px, labels ≥ 12 px": text under 12 px is reported as an issue; 12 px text that is not a label is listed as low. Map drawing labels (SVG map / street map, 11 px by SR decision) are skipped.
- Allowed inner scroll boxes = `lib/ui/fit-rules.json` `scrollOk`; any other visible scroll box is reported.

## Issues
| # | Issue | Page | Size / theme | Severity | Screenshot | Proposed fix | Fixed |
|---|---|---|---|---|---|---|---|
| 1 | County tool on phones: the result card has a fixed height; "Share of addresses by county" becomes a ~96 px inner scroll box, the second county row is cut in half, and the link buttons (ZIP map / 10 mi radius / Distance) sit hidden under the export bar. Default ZIP 77083 has only 2 counties, so this is not the allowed "4+ counties" scroll. | `/county-by-zip-code/` | 390×844, 360×740, light + dark | high | `county-by-zip-code-390x844-light-shares-cut-links-hidden.png`, `county-by-zip-code-390x844-light-inner-scroll.png`, `…-360x740-…` | Below 1024 px let the result card grow with its content (no fixed height / `overflow` on `.share-box` unless `[data-many]`); keep the export bar after the links, not over them. | 2564a90 |
| 2 | County tool on tablet: the same share box scrolls inside (209 px box, 2 counties). | `/county-by-zip-code/` | 768×1024 light + dark | medium | `county-by-zip-code-768x1024-light-inner-scroll.png` | Same fix as #1 (stacked layout = natural height). | 2564a90 |
| 3 | Radius tool at 1024 px: the left panel scrolls sideways – the "Use my location" button next to "Add another center (1/10)" is cut off at the right edge, a horizontal scrollbar shows at the bottom of the panel. | `/` | 1024×768 light + dark | medium | `home-1024x768-light-inner-scroll.png` | At the narrow 3-column width let "Add another center" shrink (`min-width: 0`, shorter label "Add center (1/10)") or put the location button on its own line; panel `overflow-x: hidden` is not enough – the button must fit. | 7340d4e |
| 4 | Results tables at 1024 px scroll sideways; the last column is cut at the right edge (radius "ST", city page list "MI") (rule: one line per row, no sideways scroll – checked only 1280–1920). | `/`, state / city pages | 1024×768 light + dark | low | `home-1024x768-light-inner-scroll.png`, `zip-codes_tx_houston-1024x768-dark-list-mi-cut-help-wrap.png` | Drop the County column to "Harris" width / hide "ST" below 1280 px, or let the City column ellipsis earlier. | backlog |
| 5 | ZIP codes hub tile map: state labels are 10 px on desktop ("Texas", "New York" under the live tiles) and 11 px on phones (all 2-letter tiles) – below the 12 px minimum. | `/zip-codes/` | all sizes, light + dark | medium | (sweep data; visible on any hub screenshot) | Tile text ≥ 12 px (live tiles: drop the small state name on desktop or make the tile bigger); on phones 12 px fits a 2-letter code. | 3751baa |
| 6 | Data sources table scrolls sideways inside its card at 1024 px (wide table in a text page). | `/data-sources/` | 1024×768 light + dark | low | `data-sources-1024x768-light-inner-scroll.png` | Allow the long URL / licence cells to wrap (`overflow-wrap:anywhere` on links only), or stack the table below 1100 px. | 59b47f2 |
| 8 | Radius tool: the center-field error ("ZIP 00000 was not found.", "Add the state, e.g. …", "ZIP codes have 5 digits. Did you mean 01234?") is **not visible** on wide screens: it renders inside the `.center-list` box (48 px tall, content 72 px), so it is clipped and only a tiny scrollbar appears next to the field. The user sees a red border, zero results and no reason. Phones (390) show it. | `/` | 1440×900 (all ≥ 1024 widths), light + dark | high | `home-1440x900-light-center-error-hidden.png` | Let `.center-list` grow with one center (scroll only with 2+ centers, as the rule says), or place the `.err` line outside the scroll box. | 403989c |
| 9 | Center "Portland" / "Springfield" / "Kansas City" (name without state): the hint always suggests TX ("Add the state, e.g. “Portland, TX”"), even when the name does not exist in TX; for junk ("abcde") it also says "abcde, TX". | `/` | all | low | `home-1440x900-light-center-error-hidden.png` | Use the name index: suggest the real matches ("Portland, OR or Portland, ME"); for unknown names say "No place found – type a ZIP or “City, ST”". | 7e1113f (A) |
| 10 | When the center is invalid all export buttons stay active with 0 results (Excel, CSV, Ads copy, KML …). | `/` | all | low | `home-1440x900-light-center-error-hidden.png` | Disable the export bar (or show "Nothing to export") while the list is empty. | backlog |
| 11 | Radius "Paste ZIP list" results: in the narrow left panel the result table shows ZIP / City / "NEAREST C…" (center as long coordinates) and the **distance column is off to the right** – the user has to scroll the small box sideways to see the one number they asked for. Box scrolls both ways. | `/` | 1440×900 (all ≥ 1024) | medium | `home-1440x900-light-paste-results-distance-hidden.png` | Order columns ZIP · distance · city; show the nearest center as its ZIP / short label (or "Center 1"), not lat/lng; no sideways scroll at 1280+. | 70c7250 + 7e1113f (B) |
| 12 | Paste list: 1,000 lines with repeats → "600 ZIP codes checked. 195 not found." – the 400 duplicates are dropped silently. | `/` | all | low | – | Add "400 duplicates skipped" to the summary line. | 70c7250 |
| 13 | Distance + county (single): after a wrong input ("00000", "1234", empty "To") the error shows under the field, but the **previous result stays on screen** (stats bar, map, result card, Copy result / Share link still work on the old pair). The user can copy or share a result that does not match the fields. | `/zip-code-distance/`, `/county-by-zip-code/` | all sizes | medium | `zip-code-distance-1440x900-light-error-with-stale-result.png`, `county-by-zip-code-1440x900-light-error-with-stale-result.png` | On a failed lookup dim / clear the result panel (or mark it "Result for 77252 → 77002 (previous)") and disable Copy / Share until a valid search. | 5fa64c1 |
| 14 | Distance: a city name without state ("Springfield", "Portland") is silently taken as one place (Springfield, **MO**; Portland, **OR**); the field keeps "Springfield". The ZIP map shows "Also in: MA IL …" for the same search, distance does not. | `/zip-code-distance/` | all | medium | `zip-code-distance-1440x900-light-ambiguous-city-picked-silently.png` | Write the chosen place back into the field ("Springfield, MO") and show "Also in: IL, MA … – add the state" under it, like the ZIP map. | dd7648b, replaced by 7e1113f (A) |
| 15 | Distance single share link drops the unit: km chosen → link `?from=90210&to=02108` → opens in miles. | `/zip-code-distance/` | all | low | – | Add `&u=km` to the share link (radius links already carry `u=`). | dd7648b |
| 16 | Distance result button text "All ZIPs within **1 miles** of 77252" (singular); for a 1,617 mi pair the button offers "within 500 miles" (radius cap) without saying it is capped. | `/zip-code-distance/` | all | low | `zip-code-distance-1440x900-light-error-with-stale-result.png` | "1 mile"; for capped values say "within 500 miles (max)". | dd7648b |
| 17 | Distance map: the line label ("0.5 mi") and the ZIP label ("77002") overlap for short distances. | `/zip-code-distance/` | 1440×900 | low | `zip-code-distance-1440x900-light-error-with-stale-result.png` | Hide the ZIP label under the line label (same collision rule as ring labels). | backlog |
| 18 | County tool: empty field says "Enter a ZIP code **or city**." but a city ("Houston, TX") is refused ("Enter a 5-digit ZIP code"). | `/county-by-zip-code/` | all | low | – | Use "Enter a 5-digit ZIP code, like 77083." for the empty case too. | 5fa64c1 |
| 19 | County bulk with a long list (1,000 ZIPs): the vertical scrollbar of the table eats the width and the "SHARE" column is cut ("SHA…", "100.") – no sideways scroll to reach it. | `/county-by-zip-code/#bulk` | 1440×900 | low | `county-by-zip-code-1440x900-light-bulk-1000-share-column-cut.png` | Reserve the scrollbar width (`scrollbar-gutter: stable`) on `.tbl-wrap`, or let the County column shrink with ellipsis. | backlog |
| 20 | County bulk map note says "Many ZIPs: shown as points" even for 8 ZIPs. | `/county-by-zip-code/#bulk` | 1440×900 | low | – | Show this note only above the point threshold, or word it "ZIPs shown as points". | 5fa64c1 |
| 21 | Phone menu: the nav (`#main-nav`) comes **before** the menu button in the DOM. After opening the menu with the keyboard, Tab goes to the theme switch and then into the page – the 5 menu links are only reachable with Shift+Tab. | all pages | 390×844, 360×740, 768 | medium | `about-390x844-light-menu-tab-order.png` | Put the nav after the button in the DOM (or move focus to the first link on open and back to the button on close/Esc). | 1a4a9ff |
| 22 | Back-to-top button: after the click the page is at the top but focus stays on `<body>` (keyboard users lose their place; the next Tab starts somewhere random). | long pages | all | low | – | Move focus to the skip link / `<main>` (tabindex -1) after scrolling up. | 1a4a9ff |
| 23 | Hub search with an empty box does nothing (no hint); "zzz" sends the user to the ZIP map, which then says "Not found". | `/zip-codes/` | all | low | – | Validate on the hub: empty → "Type a ZIP code, city or state"; unknown text → show the hint on the hub instead of leaving the page. | backlog |
| 24 | Stats bar at 1024 px: the "?" of "POPULATION" / "DOWNTOWN ZIP" wraps onto its own line between the label and the value (label, "?", value on 3 lines). | `/`, city pages | 1024×768 light + dark | low | `zip-codes_tx_houston-1024x768-dark-list-mi-cut-help-wrap.png`, `home-1024x768-light-inner-scroll.png` | Keep "?" on the label line (`white-space: nowrap` on label + "?", or shrink the label). | 7340d4e |
| 25 | ZIP map: the "ZIP details" tab has no "Share link" (only the "ZIPs in view" list has one), so sharing one ZIP needs a tab switch. | `/zip-code-map/` | all | low | – | Add Share link to the detail card actions. | backlog |
| 7 | Distance page: the static example table ("From / To / City / Miles / Km / Direction") scrolls sideways on phones. | `/zip-code-distance/` | 390×844, 360×740 | low | `zip-code-distance-390x844-light-inner-scroll.png` | Acceptable for a data table; or hide the Km / Direction columns under 480 px. | backlog |
| 26 | Map PNG while the street map is on: the picture shows the same area but only the ZIP shapes, no streets, and the PNG popover does not say so (by design: "Map PNG shows the area on screen", SR 2026-12-05). | `/`, `/zip-code-map/` (street map on) | all | low | – | One line in the PNG popover when the street map is on: "Streets are not included in the picture." | 59b47f2 |
| 27 | Safari only: console warning "window.styleMedia is a deprecated draft version of window.matchMedia API" on the home page (light + dark, iPhone + desktop); source not traced (some script enumerates `window`). Not seen in Chrome. | `/` | Safari | low | – | Find which script reads `window.styleMedia` (WebKit Web Inspector, break on warning). | backlog |
| A | Ambiguous place names (SR review): "Springfield" / "Portland" without state were picked silently (distance) or gave only a red border (radius, county). Now all 4 tools show a "Did you mean" list (City, ST + ZIP count, largest first); "City, ST" gives no list; county shows the ZIPs of the place. | `/`, `/zip-code-map/`, `/zip-code-distance/`, `/county-by-zip-code/` | all | medium | `*-A-did-you-mean-before / after.png` | – | 7e1113f |
| B | Paste list (SR review): nearest center as raw coordinates; distance column cut at 1024. Now "Center 1 · 77002" / "Map point 1" under the city, distance next to the ZIP at 1440 and 1024. | `/` | 1440×900, 1024×768 | medium | `home-*-B-paste-centers-before / after.png` | – | 7e1113f |

## Post-launch backlog
| # | Why later |
|---|---|
| 4 | Table columns at 1024 px: needs a column-hiding rule per table (radius + location lists); sideways scroll still works, 1280+ is clean. |
| 7 | Static distance example table on phones: a wide data table may scroll sideways; hiding columns changes page content. |
| 10 | Disable exports with 0 results: behaviour change across the shared export bar (every tool), not only CSS. |
| 17 | Distance map label overlap: needs a label-collision rule in the shared map engine (both maps). |
| 19 | County bulk "Share" column: by design – the table scrolls sideways to reach it; `scrollbar-gutter` would shift other tables. |
| 23 | Hub search validation: new behaviour on the hub (messages + not leaving the page). |
| 25 | Share link on the ZIP details tab: new button + URL state on the ZIP map. |
| 27 | Safari `window.styleMedia` warning: needs WebKit Web Inspector to find the script; only a warning, Safari only. |

## Notes (checked, OK)
- **Layout sweep:** 0 horizontal page scroll, 0 elements outside the screen, one `h1` on every page, theme follows `prefers-color-scheme` on all 558 loads, tool height ≤ screen at 1920/1536/1440/1366/1280/1024. Only inner scroll boxes outside the allowed list: #1, #2, #3, #6, #7.
- **Console / network:** 0 errors or warnings, 0 failed requests on every page and flow (404 page: only its own 404 status, expected).
- **Radius:** 1–3 rings, slider + number, mi/km, 3 modes (counts change 146 / 160 / 126), state filter, 2 centers, my location (mocked), move center on map click, PO tab, include/exclude + header checkbox, sort (all 5 columns, `aria-sort`), zoom/fit, map key, full screen on/off, street map on/off + theme switch while on (dark tiles, no error), panels closed/open without moving the page, near me (hero + 5 / 50 mi buttons, denied → "Location is off…" + focus on the field), 500 mi radius = 4,207 area ZIPs, 9999 / −5 / 0 are clamped to 500, `77002-1234` and `  77002  ` accepted, PO Box ZIP 77252 works as center.
- **ZIP map:** ZIP, PO Box ZIP, county, "City, ST", bare "Springfield" (shows "Also in" states), invalid / empty with clear messages; state pick (TX 2,600 in ~0.3 s); 4 color modes with legends; labels / PO toggles; neighbor chips; detail links; list sort + row → details; exports + share (`#zip=`).
- **Distance / county:** same-ZIP (0.0, "same place"), PO Box, Hawaii / Puerto Rico not-found messages with closest ZIP, swap, 1,000-line bulk (6 s) and 1,001 ("only the first 1,000 lines were used"), junk lines explained per line, columns menu, bulk share links (`#bulk&list=`) restore tab + list + From. County: 3-county ZIP 77546, CT planning region 06103, 57717, 20500, other-ZIPs tab + exports, "?" tips always shown.
- **Location pages:** search / type / county filters, Clear filters, no-match message, Columns menu, sort, Show more (300 → 600), county card `#c=` links jump to the tool, `#t=area&c=…` share link restores, folds + FAQ, all internal links 200.
- **Popovers:** "?" tips, Map PNG options and Columns open next to their button, fully inside the screen and close on scroll at all 8 sizes (34 checks).
- **Keyboard:** visible focus ring on every stop (7 pages × light/dark, up to 160 Tab stops each), no focus trap, skip link first.
- **Consent:** DE (trace) and Europe/Madrid time zone (trace failing) show the banner, nothing goes to Google before Accept; Accept loads GA, "Cookie settings" reopens, Reject stores `denied`. US: no banner, "Your privacy choices" → "Analytics is off for this browser." Banner on 360×740 covers ~40 % of the screen (non-modal, acceptable).
- **External links:** huduser.gov answers 403 and LinkedIn 999 to the script – bot blocking, not broken links (open fine in a browser).
- **Street map PNG:** radius (77083) + ZIP map (02108), street map on and zoomed in: PNG made (screen 1223×1604 / 1347×1644, Letter landscape 1650×1275), same area as on screen, legend + footer + QR, street map stays on afterwards.
- **Touch (390×844):** one-finger drag pans and two-finger pinch zooms both maps without moving or zooming the page; tap selects a ZIP; a swipe outside the map scrolls the page normally (radius, ZIP map, Chicago city page).
- **Safari engine (WebKit):** 31 pages × iPhone 13 / 1440×900 × light/dark: 0 page errors, 0 failed requests (404 page: own status), 0 sideways scroll, one `h1`, theme follows the system. iPhone tools: radius (78 ZIPs at 02108), street map on/off, Excel (78 ZIPs as text, leading zeros), CSV (BOM), PNG, Share link (`#c=02108&r=5,10&u=mi&m=center` restores in a new tab), ZIP map + street map, distance 77002→10001 = 1,419.1 mi, county 77083 = Harris + Fort Bend, theme switch. The CSP "report-only … does not specify report-to" note on every page is the known Safari note (gone when CSP is enforced).
- **Hub:** search goes to the ZIP map (`#zip=` / `#q=`); coming-soon tiles have a title tooltip.
