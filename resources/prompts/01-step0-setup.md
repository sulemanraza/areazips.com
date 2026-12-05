# Prompt 1 – Step 0: setup

Copy everything in the box below and paste it into Claude Code (run `claude` in the repo root `areazips.com/`).

```
Do Step 0 from resources/docs/PLAN.md. I already ran `npx create-next-app@latest frontend` – the app is in frontend/. Do not create a new app; check what create-next-app made and build on it.
- In frontend/: output "export", trailingSlash, images.unoptimized, TypeScript strict, Tailwind v4, ESLint, Vitest. Check Cache Components / React Compiler settings work with static export.
- Turn resources/design/tokens-green.json into CSS variables in app/globals.css (light + [data-theme=dark], default from prefers-color-scheme, localStorage key az-theme, no flash on load).
- next/font: Plus Jakarta Sans + JetBrains Mono (self-hosted).
- Favicon set from resources/design/favicon-a.svg (icon.svg, favicon.ico 16/32/48, apple-icon.png 180, icon-192/512, maskable 512, site.webmanifest theme #047857).
- Components: Icon (resources/design/Icon.tsx), Logo (A mark + wordmark), Header (as previews: nav, "ZIP distance" + "Radius tool" buttons, theme toggle, mobile menu), Footer (links, USPS disclaimer, data credits), SkipLink, AdSlot (fixed height), Breadcrumbs (+BreadcrumbList JSON-LD), Faq, Cta.
- Empty pages for every route in resources/docs/PAGES.md with correct title, description, canonical and OG.
- Layout JSON-LD: WebSite + Organization.
Check: `cd frontend && npm run build` works, no console errors, no horizontal scroll at 320px, Lighthouse on home ≥ 95. Report in Urdu.
When each page/module in this step is done: lint + typecheck + tests + build, write its handoff file in resources/docs/handoff/ (use _TEMPLATE.md), update the status table in resources/docs/HANDOFF.md, then commit. Follow the code rules in CLAUDE.md §9 (readable, small files, no duplicate code, security guidance).
```

When Claude Code finishes: check the result, run the quality check in `98-quality-check.md`, then `/clear` and open the next prompt file.
