# AreaZips – QA checklist (before each release)

## Build
- [ ] `npm run lint`, `npm run typecheck`, `npm test` pass
- [ ] `npm run build` → `out/`, file count < 20,000 (`find out -type f | wc -l`)
- [ ] No console errors on any page (light + dark)

## Validity & accessibility
- [ ] W3C Nu validator: 0 errors (home, map, distance, county, hub, 1 state, 1 city, data sources)
- [ ] `npx html-validate "out/**/*.html"` passes (no inline styles)
- [ ] One H1 per page; skip link works; keyboard can use every tool; focus visible
- [ ] Contrast AA light + dark; `prefers-reduced-motion` respected

## Lighthouse (mobile)
- [ ] Performance ≥ 95, Accessibility 100, Best Practices ≥ 95, SEO 100, CLS 0 – on home, `/zip-code-map/`, `/zip-codes/tx/`, `/zip-codes/tx/houston/`

## Responsive (real devices or DevTools)
- [ ] 320, 375, 414, 768, 1024, 1366, 1920 px: no horizontal scroll, nothing cut off
- [ ] iPhone Safari + Android Chrome: map pinch/pan, buttons ≥ 40px, keyboard type correct on ZIP fields

## Forms (see `UX-RULES.md` table)
- [ ] ZIP+4, 4-digit hint, 6+ digits, empty, text, unknown ZIP, script text – on every input
- [ ] Bulk: separators, duplicates, > 1,000 lines message

## Tools
- [ ] Radius: 3 modes give different counts; 10 centers; rings ordered; km/mi; include/exclude affects exports; share link restores state
- [ ] Exports: Excel opens in Windows Excel + Google Sheets with **leading zeros** (test 02108, 07030, 00501); CSV; KML opens in Google Earth; GeoJSON valid (geojson.io); PNG has brand + credits
- [ ] Copy for Ads format matches current Google Ads + Meta bulk location help pages
- [ ] Street map loads only on click; tile URL from config
- [ ] Distance + county single/bulk; county HUD vs Census shares shown separately

## Data & content
- [ ] 20 random ZIPs spot-checked against GeoNames/Census/HUD
- [ ] Every location page: numbers from data, FAQ from data, "Updated {month year}", sources
- [ ] Footer disclaimer + data credits on every page; ZCTA note near every map
- [ ] No unverified claims (comparison table checked)

## SEO / AI
- [ ] Unique titles + descriptions; canonical with trailing slash; OG image
- [ ] Schema valid (Rich Results Test); sitemap lists only launch URLs; robots.txt + llms.txt live
- [ ] `www` → apex 301, HTTPS, 404 page works

## Ads & privacy
- [ ] Ad slots fixed size, not inside tools; CMP shows for EEA/UK visitors (VPN test)
- [ ] Privacy page matches what the site really does
