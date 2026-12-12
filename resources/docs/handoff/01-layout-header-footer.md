# Handoff – Layout, header, footer and shared page blocks

| | |
|---|---|
| Route / scope | `frontend/app/layout.tsx`, `frontend/components/layout/*`, `frontend/components/ui/Icon.tsx`, `frontend/components/ui/JsonLd.tsx` |
| Status | done |
| Last updated | 2026-12-05, step 0 |

## What it does (2–4 lines, plain English)
The frame of every page, ported from `resources/previews/`: skip link, sticky header (logo, nav, "ZIP distance" + "Radius tool" buttons, mobile menu, theme toggle), `<main>`, and footer (link columns, USPS disclaimer, ZCTA note, data credits). Plus the blocks pages reuse: page intro (H1), breadcrumbs, FAQ, CTA band and ad slot.

## Files
| File | Purpose |
|---|---|
| `frontend/app/layout.tsx` | `<html lang="en">`, fonts, theme script, WebSite + Organization JSON-LD, SkipLink/Header/main/Footer |
| `components/layout/SkipLink.tsx` | "Skip to content" → `#main` |
| `components/layout/Header.tsx` | server component: Logo + MainNav + buttons + ThemeToggle, inside `SmartHeader` |
| `components/layout/SmartHeader.tsx`, `BackToTop.tsx`, `onScrollFrame.ts`, `lib/ui/scroll-ui.ts` | smart header + back-to-top button; rules are pure functions in `lib/ui/scroll-ui.ts` (tests `scroll-ui.test.ts`) |
| `components/layout/MainNav.tsx` | client: nav links with `aria-current`, mobile menu (≤1060px), Esc closes and returns focus |
| `components/layout/ThemeToggle.tsx` | client: switches `data-theme`, saves `az-theme` |
| `components/layout/Logo.tsx` | `LogoMark` (A variant 1) + wordmark "AreaZips" |
| `components/layout/Footer.tsx` | 4 columns + legal block (required text on every page) |
| `components/layout/PageIntro.tsx` | the page's one `<h1>` (+ gradient highlight) and lead |
| `components/ui/Breadcrumbs.tsx` | visible trail + BreadcrumbList JSON-LD |
| `components/ui/Faq.tsx` | `<details>` cards, optional FAQPage JSON-LD |
| `components/ui/Cta.tsx` | dark CTA band with one link |
| `components/ui/AdSlot.tsx` | fixed-height `<aside aria-label="Advertisement N">`, hidden while `ADS_ENABLED=false` |
| `components/ui/JsonLd.tsx` | the only `dangerouslySetInnerHTML` (JSON-LD, `<` escaped) |
| `components/ui/Icon.tsx` + `LICENSE-lucide.txt` | 92 SVG icons (`currentColor`), Lucide ISC licence |
| `lib/ui/nav.ts` | `isCurrentPath()` for `aria-current` |
| `lib/site.ts` | `MAIN_NAV`, `FOOTER_TOOLS`, `FOOTER_SITE` link lists |

## Data it uses
Footer "Directory" column = hub + launch states from `lib/us/locations.ts` (list in `data/us/launch.json`).

## How it works (key logic only)
- Header buttons are passed into `MainNav` as `actions` so the order matches the design (nav · buttons · menu) while the buttons stay server-rendered.
- Theme icons: both sun and moon are rendered; CSS shows one based on `data-theme` → no hydration mismatch.
- Breadcrumb crumbs without `path` are plain text (e.g. "Georgia" on the Atlanta page: GA has no state page at launch).
- Ad slot heights: `content` 280px, `banner` 100px (reserved → CLS 0 when ads load).

## Decisions and why
- **Layout + header (SR 2026-12-05):** one container `.wrap` (`--container: 1400px`, `--gutter`, text `--measure: 720px`) for header, main and footer – edges line up at every width (Playwright edges test). Header background solid (`--surface-raised`; the blur was dropped by the CSS minifier). Header logo mark 28px + wordmark 19px (both centered on one line; yellow dot 5.7px, visible light + dark); footer logo unchanged (36px / 20px).
- Wordmark is **"AreaZips"** (no ".com") and icon is **variant 1, Classic dot** – SR decision 2026-12-05.
- Ad slots render nothing until AdSense is approved, so visitors never see empty dashed boxes. Flip `ADS_ENABLED` in `lib/site.ts`.
- Links are underlined by default (Tailwind preflight removes it): links inside text must not rely on color only (Lighthouse `link-in-text-block`). Nav, buttons, breadcrumbs and footer columns remove it on purpose.
- Footer adds the line "Map shapes are Census ZCTAs, not official USPS delivery areas. Distances are straight-line." (CLAUDE.md §6).
- The menu button uses `.icon-btn.menu-btn` selectors, because `.icon-btn` (later file) would otherwise show it on desktop.

- **Smart header (SR 2026-12-05):** still `position: sticky`, but slides up (`data-hidden`, transform, 200 ms, none with reduced motion) when scrolling down and comes back when scrolling up (8px slack). It never appears while a tool box (`[data-tool]`) is on screen and never sits over one; focus inside the header (Tab, open menu) always shows it. A header already shown stays until a tool box reaches it (it does not hide just because a tool enters the screen from below) – SR confirmed 2026-12-05.
- **Back to top (SR 2026-12-05):** round 44px button bottom-right on every page (in `app/layout.tsx`), shown after ~0.9 screen of scrolling, hidden (visibility, so out of the tab order) while it would overlap a `[data-tool]` box (map buttons, street map switch, exports, table). Smooth scroll, instant with reduced motion.

## Tests and checks
- `chrome.mjs` (Playwright, 41/41): panels keep scrollY (±2px, 1280 + 1100, click and keyboard); header never over the tool (scroll down/up through the page, inside the tool, panels open/close), returns on scroll up away from the tool, focus shows it; back-to-top shown far down, never over the tool, scrolls to 0; 1280 + 390, light + dark; reduced motion.
- `tests/unit/nav.test.ts` (aria-current), `tests/unit/json-ld.test.ts` (escaping, breadcrumbs, FAQ).
- Playwright: menu visible only ≤1060px, opens, `aria-expanded`, Esc closes; skip link first tab stop; no overflow 320–1440; light + dark.
- Lighthouse Accessibility 100 (home, city, about).

## Known issues / TODO
- Toast component (copy/download feedback) comes with the tools in Step 2.
- `/embed/` minimal layout: Phase 1.5.

## How to change common things
- Add/rename a nav link: `MAIN_NAV` in `frontend/lib/site.ts`.
- Footer links: `FOOTER_TOOLS` / `FOOTER_SITE` in `lib/site.ts`; directory links follow `lib/us/locations.ts`.
- Use the blocks on a page: `<Breadcrumbs crumbs=[...]/>`, `<PageIntro title highlight lead/>`, `<Faq id title items withSchema/>`, `<Cta id title highlight href label/>`, `<AdSlot index={1}/>`.

## 2026-12-07 Credits rule (SR)
- Footer legal block = 2 lines (`FOOTER_DISCLAIMER`, `FOOTER_DATA` + Data sources link + © year). The "Map shapes…" and "Street map tiles…" lines are gone: the street map shows its own attribution, and each tool has `components/ui/ToolNote.tsx` ("Shapes: Census 2020 ZCTAs, not USPS delivery areas · Data sources"). Full credits on `/data-sources/`.

## 2026-12-08 Prefetch only in the header nav (SR)
- `<Link prefetch={false}>` everywhere except `Header.tsx`, `MainNav.tsx`, `Logo.tsx` (they only point at the 5 tools). Before, long link lists prefetched each target's RSC data when scrolled into view (~1 MB per city / state page on mobile).
- Measured on the static build (Pixel 7, scroll to the bottom): `/zip-codes/tx/houston/` 3,004 → 1,819 KB, prefetch 44 files / 1,080 KB → 3 files / 40 KB; `/zip-codes/tx/` 3,378 → 2,267 KB, 40 files / 1,007 KB → 3 files / 40 KB.
- New links: add `prefetch={false}` (unit test `tests/unit/link-prefetch.test.ts` fails otherwise).

### 2026-12-10 GUI audit fixes (`resources/docs/GUI-AUDIT.md`)
- #21: the nav comes before the menu button in the DOM (desktop order), so opening the phone / tablet menu now moves focus to its first link (`useEffect` on `open` in `MainNav`); Tab walks the links, Esc closes and returns focus to the button. Mouse / touch opening shows no focus ring (programmatic focus after a pointer click is not `:focus-visible`). e2e `gui-audit.mjs` #21 (390, 768).
- #22: "Back to top" pressed with the keyboard (`click` with `detail === 0`) moves focus to the skip link at the top (no scroll jump); a mouse click keeps focus where it is, because `.skip:focus` shows the link.

## 2026-12-10 Social profiles + Organization schema (SR)
- One list `SOCIAL_PROFILES` in `lib/site.ts` (LinkedIn, X, Facebook, YouTube, Pinterest, GitHub – official AreaZips profiles only, no Product Hunt). The footer icons and the Organization `sameAs` both read it: change a profile there, nowhere else.
- `components/layout/SocialLinks.tsx`: one row under the footer tagline. Inline SVG glyphs (Simple Icons, CC0), `currentColor`, no icon library / CDN, CSP unchanged. Plain `<a>` (external, no prefetch), `aria-label="AreaZips on X"`, `title`, `target="_blank"`, `rel="noopener me"`. CSS in `styles/layout.css` (`.ftr-social`): 20px glyph in a 40px touch target (visual gap 20px), row pulled −10px so the first glyph lines up with the tagline; muted → `--brand` on hover / focus, base focus ring. The column text links are scoped to their own list (`.ftr-links` on the `LinkColumn` `<ul>`), so the icon row needs no overrides.
- `siteJsonLd()` (root layout): one Organization, stable `@id` `https://areazips.com/#organization`, `alternateName` `SITE_ALT_NAME` ("AreaZips.com"), `sameAs` = the 6 URLs, `founder` = `{ "@id": …/about/#founder }` only. The full Person node stays on `/about/` (one node per id).
- Tests: `tests/unit/json-ld.test.ts` (one Organization, stable id, 6 sameAs, founder by id; Person on /about/); `tests/e2e/footer.mjs` (every HTML page in `out/`: footer links = Organization `sameAs`, one Organization, Person only on /about/; JSON-LD parser `schemas()` shared in `helpers.mjs`; 360 / 390 / 1440 light + dark: 40px targets, one row, aligned, hover / focus green + ring, no sideways scroll). `devcheck.mjs` now also opens /zip-codes/ca/, /fl/, /ny/ (all launch states).
- A wrong name in `lib/json-ld.ts` (e.g. an undefined constant) is caught twice before production: `npm run typecheck` (TS2304) and the json-ld unit test (ReferenceError) – both in `npm run check`.

## 2026-12-12 Footer bottom bar (SR)
- `.ftr-legal`: line 1 = "© {year} AreaZips · {FOOTER_DATA} · Data sources" (left), line 2 = `FOOTER_DISCLAIMER` (right). Text unchanged, only the order.
- From 768px: `display: flex; flex-wrap: wrap; justify-content: space-between`. Both lines need ~1000px, so one row only from ~1060px; narrower they wrap and stay left-aligned (same look as phones), never squeezed.
- Back-to-top clearance: `--to-top-clear: 72px` (tokens.css: 16px offset + 44px button + 12px gap). The last line gets `padding-right: max(0, clear − page margin − gutter)`; the page margin uses `100cqw` (`.ftr` has `container-type: inline-size`), so 1920 gets 0, 1440 20px, 1280 / 1024 40px. Change it with the button size.
- Tests: `footer.mjs` bottom bar block (390, 767, 768, 1024, 1280, 1440, 1920 · light + dark: one row ≥ 1280, stacked + left-aligned below, the USPS note ≥ 8px left of the shown back-to-top button, no sideways scroll); `popovers.mjs` credits text in the new order.

## 2026-12-12 Schema-only listings (SR)
- `SCHEMA_ONLY_PROFILES` in `lib/site.ts`: G2 reviews page + Crunchbase organization. `siteJsonLd()` puts them in the Organization `sameAs` after the 6 `SOCIAL_PROFILES` (8 in all); the footer still renders only `SOCIAL_PROFILES`.
- Tests: unit (exact `sameAs` order; no listing in the footer list); `footer.mjs` (every page: 8 `sameAs`, footer links = the first 6).
