# Handoff – Setup (Next.js config, tooling, tokens, fonts, favicon, SEO helpers)

| | |
|---|---|
| Route / scope | `frontend/` config, `lib/site.ts`, `lib/us/locations.ts`, `lib/seo.ts`, `lib/json-ld.ts`, `styles/`, favicon set, empty pages for all launch routes |
| Status | done |
| Last updated | 2026-12-05, step 0 |

## What it does (2–4 lines, plain English)
Turns the fresh create-next-app project into a fully static site (`out/`) with the approved green design tokens, self-hosted fonts, the "A" favicon set, shared SEO helpers and an empty page for every launch URL (35 HTML pages incl. 5 states and 15 cities). Real content comes in Steps 1–5.

## Files
| File | Purpose |
|---|---|
| `frontend/next.config.ts` | `output: "export"`, `trailingSlash`, `images.unoptimized`; Tailwind via `@tailwindcss/turbopack` |
| `frontend/package.json` | scripts: `dev`, `build` (+ `postbuild`), `lint`, `typecheck`, `test`, `format`, `check` (all in one) |
| `frontend/scripts/fix-export-paths.mjs` | Windows-only workaround for a Next.js 16.5 export bug (see Decisions) |
| `frontend/vitest.config.mts`, `tests/*.test.ts` | Vitest (node), `@/` alias |
| `frontend/.prettierrc.json`, `.prettierignore` | Prettier defaults |
| `frontend/styles/tokens.css` | CSS variables from `resources/design/tokens-green.json`, light + `[data-theme=dark]` |
| `frontend/styles/base.css` | element styles, focus ring, reduced motion, `.wrap` |
| `frontend/styles/layout.css` / `components.css` | header/footer/nav; buttons, cards, intro, crumbs, ad slot, FAQ, CTA |
| `frontend/app/globals.css` | imports the above + Tailwind `@theme inline` (utilities like `bg-surface-raised`, `text-ink-muted`) |
| `frontend/public/js/theme-init.js` | sets `data-theme` before first paint (no flash) |
| `frontend/app/icon.svg`, `favicon.ico`, `apple-icon.png`, `public/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `public/site.webmanifest` | favicon set (A variant 1, Classic dot) |
| `resources/scripts/make_icons.py` | regenerates the PNG/ICO icons from the same shapes (`python resources/scripts/make_icons.py`) |
| `frontend/public/_headers` | Cloudflare security + cache headers (CSP still TODO) |
| `frontend/lib/site.ts` | site URL, name, nav links, `INDEXING_ENABLED`, `ADS_ENABLED` |
| `frontend/lib/us/locations.ts` | launch states (CA, TX, FL, NY, NJ) and 15 cities from `frontend/data/us/launch.json`, path helpers |
| `frontend/lib/seo.ts` | `pageMetadata()` (title, description, canonical, OG), `PAGE_META`, `stateMeta()`, `cityMeta()` |
| `frontend/lib/json-ld.ts` | safe JSON-LD serializer + WebSite, Organization, BreadcrumbList, FAQPage, WebApplication |
| `frontend/app/**/page.tsx`, `not-found.tsx` | empty pages with H1, lead, breadcrumbs, CTA, correct metadata |

## Data it uses
`frontend/data/us/launch.json` – the one list of launch states/cities, shared with the data pipeline (`resources/scripts/config.py`).

## How it works (key logic only)
- Theme: `theme-init.js` (blocking, in `<head>`) reads `localStorage["az-theme"]`, else `prefers-color-scheme`, and sets `<html data-theme>`. `ThemeToggle` flips it and saves. `<html suppressHydrationWarning>` because the attribute is added before React.
- Fonts: `next/font/google` (Plus Jakarta Sans, JetBrains Mono) downloads at build time and serves from our domain; CSS vars `--font-jakarta`, `--font-jetbrains` → `--sans`, `--mono`.
- Metadata: every page calls `pageMetadata(...)`; canonical = `SITE_URL` + path with trailing slash. State/city pages use `generateStaticParams` + `dynamicParams = false`.
- While `INDEXING_ENABLED = false`, the root layout sets `noindex, nofollow` on every page (so a test deploy is never indexed).

## Decisions and why
- **Browser support + no Next.js polyfills (2026-12-09, PageSpeed "Legacy JavaScript"):** `package.json` `browserslist` = Next.js' own modern targets: Chrome / Edge / Firefox ≥ 111, Safari / iOS ≥ 16.4. Not "last 2 versions": that drops `-webkit-background-clip:text`, and Chrome < 120 would show the hero gradient headings as a colored box with invisible text (checked: our CSS file is byte-identical to the live one). Next.js bundles `polyfill-module.js` whatever the browserslist; `next.config.ts` `turbopack.resolveAlias` maps its request (`../build/polyfills/polyfill-module`, inside `next/dist/client/app-globals.js`) to the empty `lib/no-polyfills.js`. Everything it added is built into our targets (`URL.canParse` = Safari 17 is used nowhere in our bundles). The `noModule` core-js chunk for very old browsers stays (modern browsers never load it). After a Next.js upgrade: check the alias still matches (main chunk must not contain `trimLeft`). e2e `webkit` (iPhone + desktop Safari engine) runs the 4 tools + a city page.
- **Turned off** `cacheComponents` and `partialPrefetching` (not supported with `output: "export"`, per Next.js docs) and `experimental.agentFeedback` (not wanted); its block was removed from `AGENTS.md`.
- Token names: `teal*` from the JSON is renamed `brand*` in CSS (same values), as DESIGN.md allowed.
- Reusable patterns are small CSS classes (`.btn`, `.card`, `.faq-grid` …) in `styles/`; one-off spacing uses Tailwind utilities. No inline styles.
- Theme script is a file, not inline, so no `dangerouslySetInnerHTML` is needed and a strict CSP stays possible.
- `@types/node` set to ^24 (Node 24 is installed; Vitest 5 needs ≥ 22).
- **Next.js 16.5 bug on Windows:** `next build` writes prefetch files as folders (`__next.zip-code-map/__PAGE__.txt`) instead of `__next.zip-code-map.__PAGE__.txt` → 404s on link prefetch. `postbuild` flattens them. On Linux (Cloudflare/CI) the script finds nothing and does nothing. Remove it when Next.js fixes the bug.
- `Icon.tsx` is ~640 lines after Prettier: it is one icon data map copied from `resources/design/Icon.tsx`, so the file-size rule is not applied to it.

## Tests and checks
- `npm run check` → Prettier, ESLint, typecheck, 20 Vitest tests (`nav`, `locations`, `seo`, `json-ld`), build: all pass.
- Playwright + Chrome on 13 pages × 6 widths (320–1440) × light/dark: no horizontal scroll, one H1, theme correct, no console errors, theme toggle persists, mobile menu opens/closes with Esc, skip link is first tab stop.
- Lighthouse mobile (home, Atlanta city, About): Performance 99–100, Accessibility 100, Best Practices 100, CLS 0. SEO 63 only because of the intended `noindex` (becomes 100 when `INDEXING_ENABLED = true`).
- html-validate (recommended): 0 real errors. Only React output style rules fire (`<meta/>`, `charSet`, boolean attribute values) – turn these off in the Step 6 config: `void-style`, `attribute-boolean-style`, `attribute-empty-style`, `attr-case`, `valid-id` relaxed.
- `npm audit`: 0 vulnerabilities.

## Known issues / TODO
- `public/_headers`: add Content-Security-Policy in Step 6 (Next.js pages include inline scripts; AdSense/CMP domains needed). Test on a preview deploy.
- `og-image.png` is referenced but made in Step 5.
- City titles get the ZIP count `({N} ZIPs)` in Step 4.
- `sitemap.xml`, `robots.txt`, `llms.txt`, 404 search box: Step 5.

## How to change common things
- New launch state/city: add a row in `frontend/data/us/launch.json`, run `build_pages.py` (resources/scripts) → `npm run build`.
- Change a page title/description: `PAGE_META` in `frontend/lib/seo.ts` (tests check uniqueness and length).
- Change a color: `frontend/styles/tokens.css` (light and dark block) and keep `resources/design/tokens-green.json` in sync.
- Allow indexing at launch: `INDEXING_ENABLED = true` in `frontend/lib/site.ts`. Show ads: `ADS_ENABLED = true`.

## 2026-12-08 Dev server and unknown URLs
- `next.config.ts` is a function of the phase: `output: "export"` for build, not for `next dev`. With "export", the dev server throws a 500 for any URL whose params are not in `generateStaticParams` (Next.js `next-dev-server.js`), even with `dynamicParams = false`; now dev shows the 404 page like the live site. The build is unchanged.
- `app/layout.tsx`: `<html data-scroll-behavior="smooth">` (base.css scrolls smoothly; Next.js turns it off during route changes, no dev warning).
