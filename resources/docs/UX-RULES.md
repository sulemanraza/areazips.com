# AreaZips – UX, forms, map and responsive rules

## 1. Field validation (all ZIP / city inputs)
Shared helper `lib/us/zip-input.ts` – same behavior everywhere.

| Input | Result |
|---|---|
| `77005`, ` 77005 ` | OK (trim spaces) |
| `77005-1234` (ZIP+4) | OK → use `77005` |
| `2108` (4 digits) | Error: "ZIP codes have 5 digits. Did you mean 02108?" (common after Excel drops the zero) |
| `770051` (6+ digits) | Error: "ZIP codes have 5 digits – check for an extra number." |
| empty | Error: "Enter a ZIP code or city." (only after submit, not while typing) |
| `abcde`, random text | Try city/county match → else "Not found. Try a ZIP code or a city like …" |
| valid ZIP not in data | "ZIP 99999 was not found." (real data: suggest nearest valid ZIP if possible) |
| HTML / script text | Shown as plain text (always escape output) |

Rules:
- Error text in a `<p id="…Err" role="alert">` under the field; input gets `aria-invalid="true"` and `aria-describedby` pointing to it. Remove both when fixed.
- Pure ZIP fields: `inputmode="numeric"`, `autocomplete="off"`, `enterkeyhint="search"`; allow up to 10 characters (ZIP+4). City-or-ZIP fields: normal text keyboard.
- Validate on submit / Enter / blur, never block typing.
- Bulk fields: accept any separator (comma, space, semicolon, new line, tab), ZIP+4, duplicates removed (county) or kept per line (distance pairs). Limit 1,000; if more, say "only the first 1,000 were used". Show "N not found" count and list them in the table.
- Numbers (radius): min 0.5, max 500, step 0.5; keep rings ordered; slider and number box stay in sync.
- Never lose the user's input on error.

## 2. Map UX
- Default: interactive SVG (fast). Street map only on click (lazy MapLibre).
- Controls: zoom in/out, fit/reset, drag, mouse wheel, **pinch-zoom and one-finger pan on touch** (pointer events; previews only have buttons + wheel – add pinch in the build), Esc resets.
- Click ZIP → select (yellow outline) + detail/table row highlight; click again or Esc to clear. Hover tooltip (desktop) / tap shows detail (mobile).
- Smooth zoom 250 ms; jump with `prefers-reduced-motion`.
- Labels only when zoomed in enough; PO Box ZIPs as small squares in their own neutral color `--map-pobox` (not a ring or center color; shape makes them clear without color – SR decision 2026-12-05).
- **Keyboard / screen reader:** the map has `role="img"` + label; the results table is the accessible equivalent (every map action is possible from the table: select, include/exclude, zoom to ZIP). Map buttons are real `<button>`s with labels.
- Colors from tokens; recolor on theme change. Legend always visible.
- Large states: load simplified boundary chunk for the state; never block the main thread > 100 ms (use `requestIdleCallback` / chunked rendering for 2,000+ paths).

## 3. Responsive design
Breakpoints tested: **320, 375, 414 (phones), 768 (tablet), 1024 (small laptop), 1366/1440 (desktop), 1920**.
- No horizontal page scroll at any width. Wide tables scroll inside their own box.
- Grids must use `minmax(0,1fr)` (not `1fr`) when they hold tables, and `minmax(min(320px,100%),1fr)` for auto-fit cards – both bugs were found and fixed in previews.
- Tool layout: desktop 3 columns (panel | map | results) → ≤1200px map + panel, results below → ≤820px one column (panel, totals, map 420px tall, results).
- Tap targets ≥ 24×24px (WCAG 2.2), main buttons ≥ 40px tall. Table sort buttons min 24px.
- Text: body 16–17px; small labels ≥ 12px; nothing below 12px except ad placeholder text.
- Sticky header 68px; `scroll-padding-top` set so anchors are not hidden.
- Images/maps keep aspect; map min-height 420px on phones so it is usable.
- Test in Chrome, Safari (iOS), Firefox, Edge; Android Chrome. Check dark mode on each.

## 4. General UX
- Results update live; the "Find ZIP codes" submit exists for keyboard users.
- Empty states with a short hint (no blank boxes).
- Toast for copy/download feedback (`role="status"`).
- Share link restores the full state.
- Exports name files clearly: `areazips-{zip-or-city}-{radius}{unit}.xlsx`.
- Excel: ZIP column as text (leading zeros), an "About" sheet with source + ZCTA note.
- Never put ads between results and export buttons or inside the tool.
- Loading heavy things (xlsx, MapLibre, chunks): show a small "Preparing…" toast.

## 5. Accessibility checklist (per page)
Skip link · one H1 · landmarks (header, nav, main, aside for ads with unique labels, footer) · labels for all inputs · `aria-live` for result counts · focus visible · color contrast AA (light + dark) · `lang="en"` · no keyboard traps · tables with `<th scope>` and `aria-sort` · reduced motion.
