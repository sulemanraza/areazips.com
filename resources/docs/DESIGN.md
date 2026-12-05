# AreaZips – design system (green)

Source of truth: `resources/previews/` + `resources/design/tokens-green.json` (CSS variable values copied from the approved home preview).

## Colors (light → dark)
| Token | Light | Dark | Use |
|---|---|---|---|
| `--surface` | #F8FAFC | #090D16 | page background (+ faint green radial glow at top) |
| `--surface-raised` | #FFFFFF | #111827 | cards, panels |
| `--surface-sunken` | #F1F5F9 | #060910 | table heads, wells |
| `--ink` | #090D16 | #F8FAFC | text, dark buttons |
| `--ink-muted` / `--ink-subtle` | #475569 / #5B6B80 | #94A3B8 / #8A97AD | secondary text (AA checked) |
| `--line` / `--line-strong` | #E2E8F0 / #CBD5E1 | #1E293B / #334155 | borders |
| `--teal` (brand green) | **#047857** | #10B981 | links, primary buttons, eyebrows, focus |
| `--teal-hover` | #065F46 | #34D399 | hover |
| `--teal-soft` / `--teal-ink` | #ECFDF5 / #065F46 | #064E3B / #6EE7B7 | badges, selected states |
| `--amber` | #F59E0B | #FBBF24 | **only** Excel button, center marker, selected ZIP outline |
| `--indigo` | #6366F1 | #818CF8 | H1 gradient end, PO Box dots (`--map-pobox`) |
| map | land #EEF2F6, zip #FFF, line #CBD5E1, selected #A7F3D0 / #059669 | dark equivalents | SVG map |
| `--c1…c10` | ring / multi-center series | | rings 1–3 use c1–c3 |
Note: the variable names still say "teal" (from the old system); keep or rename to `--brand` in the build – but keep the values.

## Type
- Plus Jakarta Sans 400–800 (UI, headings: 800, tracking −0.025 to −0.035em). JetBrains Mono 400–700 (ZIP codes, numbers, totals).
- H1 clamp(34px, 4.8vw, 52px), H2 clamp(26px, 3.4vw, 36px), body 16px/1.65, labels 12px uppercase 700 tracking .06–.07em.
- H1 highlight: `<em>` with green→indigo gradient text (fallback solid in forced-colors mode).

## Shape and space
- Max width 1340px, padding clamp(16px, 4vw, 32px). Radius 6 / 10 / 14 / 18 (tool frame) / pill. Card shadow light; tool shadow larger.
- Sections 88px apart. Cards 18–26px padding.

## Components (see previews)
Header (sticky, blur), nav pills, "ZIP distance" outline + "Radius tool" green button, theme toggle, mobile menu · badge · hero-meta check card · tool frame (panel | totals | map | results) · segmented controls · mode cards · ring rows · map overlays (zoom buttons, key, note, street map) · tooltip · tabs with counts · results table (sticky head, sortable, checkboxes) · export bar (yellow Excel first) · data note · ad slot (dashed, fixed height) · feature cards with icon tile + "New" tag · comparison table · use-case cards (green top border) · tool cards · city pills · FAQ 2-column cards · dark CTA band (gradient ink → green) · footer 4 columns + legal.

## Icon / logo
- Mark: "A" monogram on green square (`resources/design/favicon-a.svg`, 64×64, rx 14). Variants in `resources/design/a-variants/` (SR picks). Same mark: favicon, header (36px), footer, social, OG.
- Wordmark: Plus Jakarta Sans 800, "AreaZips" ink + ".com" green (pending SR: with or without ".com").
- Favicon set to generate: `favicon.ico` (16/32/48), `icon.svg`, `apple-icon.png` 180, `icon-192/512.png`, maskable 512 (A inside safe zone), `site.webmanifest` (theme #047857).
- 92 UI icons: `resources/design/Icon.tsx` (24px grid, 2px stroke, currentColor; 7 custom + Lucide-based, ISC).
