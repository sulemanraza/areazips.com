# Security guidance for areazips.com

Static Next.js site (`output: "export"`) on Cloudflare. No backend, no accounts, no database.

- Never commit secrets. Census API key and HUD token live only in `.env.local` (git-ignored) and are used only by `resources/scripts/`. They must never reach `frontend/`.
- User input (ZIP fields, pasted lists, URL hash/query state, share links) is untrusted: validate with `lib/us/zip-input.ts`, cap list sizes (1,000), and never insert it as HTML. No `dangerouslySetInnerHTML` except JSON-LD built with `JSON.stringify` from our own data, with `<` escaped.
- No `eval`, `new Function`, `innerHTML =`, or `document.write`.
- External links: `rel="noopener"` (and `noreferrer` where no referrer is needed).
- Third-party scripts only: Cloudflare Web Analytics, Google AdSense + its CMP, SheetJS (lazy), MapLibre + OpenFreeMap tiles (lazy). Nothing else without SR's approval.
- Security headers via `frontend/public/_headers` (Cloudflare): Content-Security-Policy (allow only the services above), X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy (geolocation=(self) only), frame-ancestors for the embed page only.
- `npm audit` must show no high/critical issues before each release; keep dependencies few.
- The embed page must not expose anything beyond the public map.
