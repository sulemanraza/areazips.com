# Deploy AreaZips on Cloudflare Workers (for SR)

Simple steps. The site runs as a **Cloudflare Worker with static assets only** (no server code): Cloudflare builds it from GitHub after every push to `main` (Workers Builds) and serves the files in `frontend/out/`.
Config in the repo: `frontend/wrangler.jsonc` (name `areazips-com`, assets `./out`, 404 page, trailing slashes). Headers: `frontend/public/_headers`, redirects: `frontend/public/_redirects`.
Technical details (headers, CSP sources, why): `handoff/50-deploy.md`.

**Now (before launch):** parts A, B and C. Do **not** attach areazips.com yet.
**Launch day:** part D – **launched 2026-12-10** (index on, CSP enforcing; see the note under the part D table).

---

## A. Workers project settings (one time)

You already created the Worker **`areazips-com`** and connected the GitHub repo (Workers & Pages → Create → Import a repository). Check these settings:

1. https://dash.cloudflare.com → **Compute (Workers) → Workers & Pages** → click **areazips-com**.
2. **Settings → Build** (section "Build configuration" → Edit):

| Field | Value |
|---|---|
| Git repository | `sulemanraza/areazips.com` |
| Production branch (Branch control) | `main` |
| Root directory (Path) | `frontend` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Non-production branch deploy command | `npx wrangler versions upload` |
| Builds for non-production branches | on or off (we only use `main`; off saves build minutes) |

3. **Settings → Build → Variables and secrets** (these are **build** variables, read while `npm run build` runs – not the Worker's runtime "Variables and Secrets"):

| Variable name | Value | Note |
|---|---|---|
| `NEXT_PUBLIC_GA_ID` | your GA4 Measurement ID, e.g. `G-XXXXXXXXXX` | Built into the pages. Changing it needs a new build (Deployments → latest build → **Retry build**, or push) |
| `NODE_VERSION` | `24` | Optional: the repo has `frontend/.nvmrc` (24) too |

4. Optional: **Settings → Build → Build watch paths → Include: `frontend/*`** (a change only in `resources/` docs then does not start a build).
5. **Settings → Domains & Routes**: **workers.dev** = Enabled. The address is `https://areazips-com.<your-account-subdomain>.workers.dev` (shown there and on the Worker's overview page). **Preview URLs** may stay on (they get `noindex` too).

The Worker name in the dashboard must stay `areazips-com` – it must match `"name"` in `frontend/wrangler.jsonc`. If you ever rename the Worker, tell Claude.

**Why the first build failed:** without `wrangler.jsonc`, `npx wrangler deploy` guessed "Next.js app" and tried to set up OpenNext (a server). We are a static site, so the repo now has `frontend/wrangler.jsonc` with static assets only. Every push to `main` starts a new build.

**If a build fails:** Worker → **Deployments** (or **Builds**) → click the failed build → copy the last 30 lines of the log and send them to Claude.

---

## B. After a green build: send the address to Claude

Send Claude the `*.workers.dev` address. Claude runs:

```
cd frontend
npm run smoke -- https://areazips-com.<account>.workers.dev
```

It checks: every sitemap page answers 200, wrong addresses (also `/404/`) end with status 404 and our 404 page, `/about` (and every page without its `/`) answers a **permanent 301** to `/about/` (query kept), every header equals `public/_headers`, robots.txt and sitemap, `/cdn-cgi/trace`, 0 CSP problems on the 4 tools + a city page, Google Analytics loads for a US visitor and **not** before "Accept" for a German visitor. It never sends data to your GA reports.

Since launch (2026-12-10) every sitemap page is `index, follow` (smoke requires it); the 404 page stays `noindex`, `/data/*` sends `X-Robots-Tag: noindex`, and every `*.workers.dev` address (also preview URLs) sends `X-Robots-Tag: noindex`.

Claude can also test locally before a push: `cd frontend && npm run build && npx wrangler dev`, then `npm run smoke -- http://127.0.0.1:8787` (`/cdn-cgi/trace` is only checked on Cloudflare).

---

## C. Security and analytics settings in the dashboard

Parts C1–C5 are settings of the **areazips.com zone** (dashboard → click **areazips.com**). They work only for visitors on areazips.com, not on `*.workers.dev`. You can set them now; they start to matter on launch day.

### C1. Bot Fight Mode
**Security → Bots → Bot Fight Mode → On.**
- Google, Bing and other verified bots are not blocked.
- Keep **"Block AI bots" / AI Crawl Control OFF** and do not turn on Cloudflare's "managed robots.txt": our own `robots.txt` allows answer crawlers on purpose (SEO-KEYWORDS §5).

### C2. Rate limit for the data files
**Security → WAF → Rate limiting rules → Create rule.** (Free plan: 1 rule, period 10 seconds.)

| Field | Value |
|---|---|
| Rule name | `Limit /data/ requests` |
| If incoming requests match | Field **URI Path** · Operator **starts with** · Value `/data/` |
| With the same characteristics | **IP** |
| When rate exceeds | Requests **50** · Period **10 seconds** (= 300 per minute) |
| Then take action | **Block** |
| For duration | **10 seconds** |

→ **Deploy**. Normal use (even panning the street map) should stay below this (not measured yet); scrapers that download many files fast are blocked for 10 seconds. If real visitors ever get blocked (Security → Events), raise the number.

### C3. Hotlink protection for /data/ (idea – test before you turn it on)
Stops other websites from loading our JSON from their pages. It does not stop scripts that fake the referer – it only makes copying harder.
**Security → WAF → Custom rules → Create rule → Edit expression**:

```
(starts_with(http.request.uri.path, "/data/") and http.referer ne "" and not http.referer contains "areazips.com")
```
Action: **Block** → Deploy. After launch, open the 4 tools on areazips.com and check the maps still load. If anything breaks, turn the rule off.

**Never block `/cdn-cgi/trace`** in any rule: the cookie banner needs it to know the visitor's country.

### C4. www → areazips.com (301) and http → https
1. **Rules → Redirect Rules → Create rule** (or Rules → Overview → Create rule → Redirect Rule):

| Field | Value |
|---|---|
| Rule name | `www to apex` (also http → https) |
| If incoming requests match | **Custom filter expression** → **Edit expression**: `(http.host eq "www.areazips.com") or (not ssl)` |
| Then – Type | **Dynamic** |
| Expression | `concat("https://areazips.com", http.request.uri.path)` |
| Status code | **301** |
| Preserve query string | ✔ on |

→ **Deploy**. (The www DNS record is created on launch day when you add www as a custom domain, part D.)
2. **SSL/TLS → Edge Certificates**: **Always Use HTTPS → Off** (the rule above already sends http to https in **one** 301; with Always Use HTTPS on, `http://www` took 2 hops), **Minimum TLS Version → TLS 1.2**. Leave the dashboard "HSTS" setting off – our site already sends HSTS itself.

### C5. Cloudflare Web Analytics (after the domain is attached, part D)
**Analytics & Logs → Web Analytics → Add a site** → `areazips.com` → choose **automatic setup** (Cloudflare adds its small cookie-free script to our pages at the edge; the CSP already allows it). If Cloudflare offers only the "JS snippet" way, tell Claude – it adds the snippet to the site.

### C6. Email Routing
Already done (`hello@areazips.com`). Nothing to do.

---

## D. Launch day checklist

Do these in order. Ask Claude for steps 2–3 (code changes).

| # | Step | Where |
|---|---|---|
| 1 | Last smoke test on `*.workers.dev`: all PASS, **0 CSP violations** | Claude: `npm run smoke -- https://areazips-com.<account>.workers.dev` |
| 2 | Turn the pre-launch flag off: `INDEXING_ENABLED = true` in `frontend/lib/site.ts` | Claude |
| 3 | Switch CSP to enforcing: `Content-Security-Policy-Report-Only` becomes part of `Content-Security-Policy` in `frontend/public/_headers` (+ unit test) | Claude |
| 4 | `npm run check` + full e2e green → commit → push to `main` → Workers Builds builds and deploys by itself (~5 min) | Claude, then check the build is green |
| 5 | Attach the domain: Worker `areazips-com` → **Settings → Domains & Routes → Add → Custom domain** → `areazips.com` → **Add domain**. Repeat for `www.areazips.com`. Cloudflare creates the DNS records and the certificate (can take up to 15 minutes) | Dashboard |
| 6 | Check the redirects: `https://www.areazips.com/about/` → 301 to `https://areazips.com/about/`; `http://areazips.com/` → `https://areazips.com/` | Browser or Claude |
| 7 | Smoke test on the real domain: all PASS, no "noindex" warning | Claude: `npm run smoke -- https://areazips.com` |
| 8 | **Google Search Console**: Add property → **Domain** → `areazips.com` → verify (choose "Cloudflare" for automatic DNS verification) → **Sitemaps** → submit `https://areazips.com/sitemap.xml` → URL inspection on the home page → **Request indexing** | search.google.com/search-console |
| 9 | **Bing Webmaster Tools**: Add site → **Import from Google Search Console** → check the sitemap is listed (else submit `https://areazips.com/sitemap.xml`) | bing.com/webmasters |
| 10 | **Rich Results Test** + Schema.org validator on `/`, `/about/`, `/contact/`, `/zip-codes/tx/`, `/zip-codes/tx/houston/`, `/zip-code-map/` | search.google.com/test/rich-results, validator.schema.org |
| 11 | **PageSpeed Insights** (mobile) on `/`, the 4 tools, a state + a city page. Goal: Performance ≥ 95, Accessibility 100, Best Practices ≥ 95, SEO 100 | pagespeed.web.dev |
| 12 | **GA4**: Realtime shows your visit (from Spain you get the banner → Accept). Admin → Data retention → **14 months** | analytics.google.com |
| 13 | After launch: watch Search Console → Pages. Add more states/cities only when > 80% are indexed | Search Console |

**Part D code steps done 2026-12-10 (Claude):** step 2 `INDEXING_ENABLED = true` (every public page `index, follow`, 404 `noindex, follow`, `/data/*` `X-Robots-Tag: noindex`); step 3 one enforcing `Content-Security-Policy` (same sources + `frame-ancestors 'none'`), Report-Only header removed; step 4 `npm run check` + full e2e, commit "Launch: index on, CSP enforcing", pushed to `main`; step 7 `npm run smoke -- https://areazips.com` all PASS – smoke now **requires** `index, follow` on all 30 sitemap URLs, a lastmod on each, llms.txt, the enforcing CSP with 0 violations on the 4 tools + Houston and no Report-Only header. Steps 5–6 (domain + redirects) were done 2026-12-09. **SR next:** steps 8–12 (Search Console, Bing, Rich Results, PageSpeed, GA4 retention).

**Redirects checked 2026-12-09 on areazips.com:** `http://areazips.com`, `http://www.areazips.com`, `https://www.areazips.com` and `https://www.areazips.com/zip-code-map/?x=1` → one **301** each to `https://areazips.com/…` (path + query kept). Redirect Rule "www to apex": expression `(http.host eq "www.areazips.com") or (not ssl)`, Dynamic `concat("https://areazips.com", http.request.uri.path)`, 301, preserve query string; Always Use HTTPS off (the rule does http → https in one hop).

**Not now (needs your OK first):** HSTS `preload` (very hard to undo), AdSense (needs a CMP and new CSP sources).
