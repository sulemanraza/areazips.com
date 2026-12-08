# AreaZips – SEO, keywords and AI search

Data: Semrush, US database, pulled 5 Dec 2026 (62 keywords). Full table: `keywords-semrush-us-2026-12.csv`. Older research (Ahrefs, Nov–Dec 2026) is in `../research/plan.md`. Volumes are monthly estimates; KD = Semrush keyword difficulty (0–100).

## 1. What the numbers say
| Group | Biggest keywords (volume · KD) | What it means |
|---|---|---|
| **State lists** | texas / california / florida zip codes **12,100 each** (KD 17 / 34 / 23); new york 2,900; new jersey 2,400 | The largest, easiest traffic. State pages must be the best pages on the site. |
| **ZIP map** | zip code map **14,800** (KD 28); us zip code map 1,300 (KD 48); map zip codes 720; zip code map usa 590; boundary map 260 | `/zip-code-map/` is the second most important page. |
| **Near me** | zip codes near me **9,900** (KD 27, intent transactional) | Home "near me" section + "My location" button must be prominent. |
| **City lists/maps** | houston zip code map 3,600; houston zip codes 2,400; dallas / chicago / atlanta / san antonio 2,400; most others 1,300–1,900; KD 8–26 | 15 city pages ≈ 30,000+ searches/month combined, mostly easy. |
| **County** | county by zip code 2,400 (**CPC $6.45**); zip code county lookup 1,600; county zip code lookup 1,600; zip code to county 880; zip codes by county 480 (CPC $6.47) | Best ad value. Make the county tool fast and complete. |
| **Radius** | zip code radius 1,000 (KD 25); radius map 720 (CPC $2.31); radius tool 390; within radius 90; "within X miles" variants 0–20 | Core tool, smaller search. Win with features + links. |
| **Distance** | distance between zip codes 480; zip code distance calculator 390 (KD 6); zip code distance 390; miles between 140; between two 140 (KD 6) | Small but very easy. |
| **Hub** | zip codes by state 590 (KD 56); list of zip codes by state 260 | Hard; the hub mainly passes links to state pages. |
| Skip | "zip code lookup" (USPS owns it), ZIP+4, off-topic | Not targeted. |

## 2. Keyword → page map (primary first)
| Page | Primary | Secondary |
|---|---|---|
| `/` | zip code radius | zip code radius map, zip code radius tool, zip codes near me, zip codes within radius, zip codes within 5/10/20 miles of me, zip code radius excel, zip codes within a radius excel |
| `/zip-code-map/` | zip code map | us zip code map, zip code map usa, map zip codes, zip code boundary map, zip code boundaries, plot zip codes on a map free, zip code map maker, zip code population |
| `/zip-code-distance/` | zip code distance calculator | distance between zip codes, zip code distance, miles between zip codes, distance between two zip codes |
| `/county-by-zip-code/` | county by zip code | zip code county lookup, county zip code lookup, zip code to county, what county is this zip code in, zip codes by county |
| `/zip-codes/` | zip codes by state | list of zip codes by state |
| `/zip-codes/{st}/` | {state} zip codes | {state} zip code map |
| `/zip-codes/{st}/{city}/` | {city} zip codes | {city} zip code map, {city} zip codes map |

## 3. On-page rules
- Title ≤ 60 characters where possible, primary keyword first, brand last: "Texas ZIP Codes – Map and Full List | AreaZips".
- Meta description 120–160 characters, includes primary keyword and one action word (map, list, Excel, download).
- H1 = primary keyword in natural words. One H1.
- First 100 words answer the query directly (answer box on location pages).
- URL as in `PAGES.md`, lowercase, trailing slash.
- Internal links: every city ↔ its state ↔ hub; every tool page links to the other tools and the radius tool; location pages link to radius tool prefilled (`/#c={city}&r=10`).
- Images: none needed besides OG; maps are SVG with `role="img"` and an `aria-label`.

## 4. Structured data
| Page | Schema |
|---|---|
| Home, map, distance, county | `WebApplication` (free offer, `description` = meta description, `featureList` = visible hero checks / feature cards, `provider` → Organization `@id`) |
| All inner pages | `BreadcrumbList` (crumbs without a page – a state with no page yet – are left out; every item has a URL) |
| Home, map, distance, county, hub, state and city pages | `FAQPage` (visible FAQ only, built from the same data the FAQ renders) – SR 2026-12-08 |
| About / Contact | `AboutPage` + `Person` (founder) / `ContactPage`, each with `name` |
| Site-wide (layout) | `WebSite` + `Organization` (name, url, logo, email, `founder` → Person `@id`) |
Validate with Google Rich Results Test and Schema.org validator.

## 5. AI search (ChatGPT, Claude, Perplexity, Google AI Overviews)
AI answers already take traffic from simple ZIP lookups. To be **cited**, pages must hold facts an AI can quote and tools it cannot replace.
- **Answer-first text:** each location page starts with one sentence of hard facts (count, range, counties, largest ZIP). Keep these numbers in plain HTML text, not only in JS.
- **Server-rendered data:** counts, tables (first 50 rows at least) and FAQ answers must be in the static HTML. Tools can hydrate later.
- **Clear sourcing:** "Source: Census 2020 ZCTA, ACS 5-year {years}, HUD {quarter}" near numbers + `/data-sources/`. AIs prefer pages that show sources and dates ("Updated {month year}").
- **Stable, specific facts:** pattern "Houston has {N} ZIP codes: {A} area ZIPs and {P} PO Box or unique ZIPs" filled from real data. Avoid vague marketing text.
- **FAQ written from data** (no generic questions repeated on every page).
- **`/llms.txt`** at the root: short description of AreaZips, list of tools and key pages, data sources. Optional `/llms-full.txt` later.
- **robots.txt – allow search/answer crawlers:** Googlebot, Bingbot, OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot. Training crawlers (GPTBot, ClaudeBot, Google-Extended, Applebot-Extended, CCBot) are SR's choice – default: allow (more brand mentions). Check Cloudflare "AI bots" / bot-fight settings do not block the allowed ones.
- **Bing Webmaster Tools** + IndexNow (Copilot and ChatGPT search use Bing's index).
- Track: Search Console queries, Bing, and referrals from chatgpt.com / perplexity.ai / claude.ai in Cloudflare Web Analytics.

Example `robots.txt`:
```
User-agent: *
Allow: /

# AI search and answer crawlers (keep allowed)
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: Claude-SearchBot
Allow: /
User-agent: Claude-User
Allow: /
User-agent: PerplexityBot
Allow: /

Sitemap: https://areazips.com/sitemap.xml
```

## 6. Measuring
- Month 1–3: impressions per page group (states, cities, tools). Target: state + city pages indexed > 80%.
- Watch "zip codes near me" and "zip code map" positions weekly.
- If state pages rank, add the next states by search volume (see `ROADMAP.md`).
