# Deploy AreaZips on Cloudflare Pages (for SR)

Simple steps. Cloudflare builds the site from GitHub by itself after every push to `main`.
You do not need wrangler or any command line for deploys.
Technical details (headers, CSP sources, why): `handoff/50-deploy.md`.

**Now (before launch):** do parts A, B and C. Do **not** attach areazips.com yet.
**Launch day:** part D.

---

## A. Create the Pages project (one time, ~10 minutes)

1. Open https://dash.cloudflare.com and log in.
2. Left menu: **Compute (Workers) → Workers & Pages** (older menu: "Workers & Pages").
3. Click **Create** (blue button, top right).
4. Choose the **Pages** tab. (Cloudflare shows "Workers" first. If you see no Pages tab, look for the link "Looking to deploy Pages? Get started".)
5. Click **Connect to Git** → **GitHub** → **Connect GitHub**.
   - GitHub asks to install "Cloudflare Workers and Pages".
   - Pick **Only select repositories** → `sulemanraza/areazips.com` → **Install & Authorize**.
6. Back in Cloudflare: select the repo `areazips.com` → **Begin setup**.
7. Fill in exactly:

| Field | Value |
|---|---|
| Project name | `areazips` (gives `areazips.pages.dev`; if taken, Cloudflare adds a few letters) |
| Production branch | `main` |
| Framework preset | **None** (not "Next.js") |
| Build command | `npm run build` |
| Build output directory | `out` |
| Root directory (open "Root directory (advanced)") | `frontend` |

8. Open **Environment variables (advanced)** → add 2 variables:

| Variable name | Value | Note |
|---|---|---|
| `NODE_VERSION` | `24` | Same Node version as on your PC (the repo also has `frontend/.nvmrc`) |
| `NEXT_PUBLIC_GA_ID` | your GA4 Measurement ID, e.g. `G-XXXXXXXXXX` | Read at build time. Changing it later needs a new deploy (Deployments → ⋯ → Retry deployment) |

9. Click **Save and Deploy**. The first build takes about 3–6 minutes.
10. Green "Success" → you see the address, e.g. `https://areazips.pages.dev`.

**Good to set after the first deploy (optional):**
- Project → **Settings → Build → Branch control → Preview branches: None** (we only use `main`; saves build minutes).
- Project → **Settings → Build → Build watch paths → Include paths: `frontend/*`** (a change only in `resources/` docs then does not start a build).

**If the build fails:** Project → Deployments → click the failed deploy → **View details** → copy the last 30 lines of the log and send them to Claude.

---

## B. After the first deploy: send the address to Claude

Send Claude the `*.pages.dev` address. Claude runs:

```
cd frontend
npm run smoke -- https://areazips.pages.dev
```

It checks: every sitemap page answers 200, wrong addresses answer 404, all security and cache headers, robots.txt and sitemap, 0 CSP problems on the 4 tools, Google Analytics loads for a US visitor and **not** before "Accept" for a German visitor. It never sends data to your GA reports.

The site stays hidden from Google: the pre-launch `noindex` flag is ON, and `*.pages.dev` always sends `X-Robots-Tag: noindex`.

---

## C. Security and analytics settings in the dashboard

Parts C1–C5 are settings of the **areazips.com zone** (dashboard → click **areazips.com**). They work only for visitors on areazips.com, not on `*.pages.dev`. You can set them now; they start to matter on launch day.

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
| Rule name | `www to apex` |
| If incoming requests match | **Custom filter expression** · Field **Hostname** · Operator **equals** · Value `www.areazips.com` |
| Then – Type | **Dynamic** |
| Expression | `concat("https://areazips.com", http.request.uri.path)` |
| Status code | **301** |
| Preserve query string | ✔ on |

→ **Deploy**. (The www DNS record is created on launch day when you add www as a custom domain, part D.)
2. **SSL/TLS → Edge Certificates**: **Always Use HTTPS → On** (http → https), **Minimum TLS Version → TLS 1.2**. Leave the dashboard "HSTS" setting off – our site already sends HSTS itself.

### C5. Cloudflare Web Analytics
**Workers & Pages → areazips (project) → Metrics → Web Analytics → Enable.** Cloudflare then adds its small cookie-free script to the site on the next deploy. The CSP already allows it.

### C6. Email Routing
Already done (`hello@areazips.com`). Nothing to do.

---

## D. Launch day checklist

Do these in order. Ask Claude for steps 2–3 (code changes).

| # | Step | Where |
|---|---|---|
| 1 | Last smoke test on `*.pages.dev`: all PASS, **0 CSP violations** | Claude: `npm run smoke -- https://areazips.pages.dev` |
| 2 | Turn the pre-launch flag off: `INDEXING_ENABLED = true` in `frontend/lib/site.ts` | Claude |
| 3 | Switch CSP to enforcing: `Content-Security-Policy-Report-Only` becomes part of `Content-Security-Policy` in `frontend/public/_headers` (+ unit test) | Claude |
| 4 | `npm run check` + full e2e green → commit → push to `main` → Pages builds by itself (~5 min) | Claude, then check Deployments = Success |
| 5 | Attach the domain: project → **Custom domains → Set up a custom domain** → `areazips.com` → Continue → **Activate domain**. Repeat for `www.areazips.com`. Wait until both say **Active** (SSL can take up to 15 minutes) | Dashboard |
| 6 | Check the redirects: `https://www.areazips.com/about/` → 301 to `https://areazips.com/about/`; `http://areazips.com/` → `https://areazips.com/` | Browser or Claude |
| 7 | Smoke test on the real domain: all PASS, no "noindex" warning | Claude: `npm run smoke -- https://areazips.com` |
| 8 | **Google Search Console**: Add property → **Domain** → `areazips.com` → verify (choose "Cloudflare" for automatic DNS verification) → **Sitemaps** → submit `https://areazips.com/sitemap.xml` → URL inspection on the home page → **Request indexing** | search.google.com/search-console |
| 9 | **Bing Webmaster Tools**: Add site → **Import from Google Search Console** → check the sitemap is listed (else submit `https://areazips.com/sitemap.xml`) | bing.com/webmasters |
| 10 | **Rich Results Test** + Schema.org validator on `/`, `/about/`, `/contact/`, `/zip-codes/tx/`, `/zip-codes/tx/houston/`, `/zip-code-map/` | search.google.com/test/rich-results, validator.schema.org |
| 11 | **PageSpeed Insights** (mobile) on `/`, the 4 tools, a state + a city page. Goal: Performance ≥ 95, Accessibility 100, Best Practices ≥ 95, SEO 100 | pagespeed.web.dev |
| 12 | **GA4**: Realtime shows your visit (from Spain you get the banner → Accept). Admin → Data retention → **14 months** | analytics.google.com |
| 13 | After launch: watch Search Console → Pages. Add more states/cities only when > 80% are indexed | Search Console |

**Not now (needs your OK first):** HSTS `preload` (very hard to undo), AdSense (needs a CMP and new CSP sources).
