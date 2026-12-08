# AreaZips – SEO, content, keyword and AI-search audit

Date: 2026-12-08 · Build: fresh `npm run build` of `main` @ 81ab09c · Scope: the 30 URLs in `out/sitemap.xml` + `404.html`, `robots.txt`, `llms.txt`.
Method: static HTML in `out/` parsed by a script (titles, meta, headings, JSON-LD, links, text), keyword list `keywords-semrush-us-2026-12.csv` (70 rows) matched against each page. Fixes applied 2026-12-08 in 6 steps – see the "After" column in the summary.

Severity: **high** = hurts ranking / rich results or a big keyword now · **medium** = clear gain, do before launch · **low** = polish.

## Summary
"After" = re-run of the same audit script on the build after fix steps 1–6 (commits c8d5445 … 4b81648, 2026-12-08).

| | Before | After |
|---|---|---|
| Pages checked | 30 (4 tools, hub, 5 states, 15 cities, 5 text pages) + 404 | same |
| Broken internal links | 0 · trailing slash consistent · no orphan pages · every page ≤ 1 click from home | same |
| One H1 per page, no skipped heading levels | 30 / 30 | 30 / 30 (consent / footer labels no longer headings) |
| Canonical (absolute, trailing slash) | 30 / 30 | 30 / 30 |
| OG + Twitter tags, OG image file exists | 30 / 30 | 30 / 30 |
| JSON-LD parses | 30 / 30 · **1 error type** (breadcrumb without URL on 6 city pages) | 30 / 30 · 0 breadcrumb items without URL |
| Images without alt | 0 (maps are SVG with `aria-label`) | 0 |
| Titles 50–60 chars | 5 / 30 (21 too long, 4 short) | 26 / 30 · 0 too long · 4 short on purpose (Privacy, Terms, Contact, About) |
| Descriptions 140–160 chars | 6 / 30 (23 short, 1 long) | 30 / 30 · 0 duplicate titles or descriptions |
| Visible FAQ without FAQPage schema | 4 (map, distance, county, hub) | 0 |
| 404 robots tags | 2 (`noindex` + `noindex, follow`) | 1 (`noindex, follow`) |
| City page: links in from other pages | 3–4 | 6–16 (new "More city ZIP code pages") |
| City page: own data sentences ("What stands out") | 0 | 2–4 per city (Houston 4, Los Angeles 2) |
| Pages linking /about/ in main content | 0 | 2 (home hero, data sources) |
| Target keywords in title or H1 | – | 39 / 61 |
| Pre-launch `noindex, nofollow` | on every page – intended, must be switched off at launch | unchanged (launch step) |

Keywords still not found word-for-word (the audit matches exact words): mostly word-order variants we have in another form ("ZIP code to county lookup" vs "zip code county lookup", "distance between ZIP codes" vs "distance between two zip codes", "ZIP codes inside a radius" vs "zip codes within radius"), plus low-volume long tails ("zip codes within 10 miles of me", "zip code radius excel"). Left as is – forcing exact phrases would read badly.

Top 5 to fix first:
1. **City pages in states without a state page** (Chicago, Atlanta, Nashville, Las Vegas, Phoenix, Seattle): BreadcrumbList item 3 has no `item` URL → Google Rich Results error.
2. **"zip codes near me" (9,900/mo) is not in any heading or text on `/`** (only on a button).
3. **"{city} zip code map" is the bigger keyword** (Houston 3,600 vs 2,400) but titles say "ZIP Codes – Map and Full List"; titles are 60–70 chars.
4. **City page prose is 100 % template** with swapped numbers; only the data rows differ.
5. **Tool pages give no data date** (distance, county) and the home / map / hub openings are not answer-first (no key number).

---

## 1. Keywords vs pages

### 1a. Primary keyword per page
T = title · H = H1 · D = meta description · P = first paragraph · U = URL (✔ = exact phrase, case and punctuation ignored, ", ST" ignored).

| Page | Main keyword (vol/mo · KD) | T | H | D | P | U | Note |
|---|---|---|---|---|---|---|---|
| `/` | zip code radius (1,000 · 25) | – | – | – | – | – | Title/H1 say "ZIP codes within a radius" / "inside any radius"; exact phrase only in body |
| `/` | zip codes near me (9,900 · 27) | – | – | – | – | – | Only button text; H2 says "…within 5, 10, or 20 miles of me" |
| `/zip-code-map/` | zip code map (14,800 · 28) | ✔ | ✔ | ✔ | – | ✔ | Good |
| `/zip-code-distance/` | zip code distance calculator (390 · 6) | ✔ | ✔ | ✔ | – | – | "distance between zip codes" (480, biggest of the group) is nowhere on the page |
| `/county-by-zip-code/` | county by zip code (2,400 · 29) | ✔ | ✔ | – | – | ✔ | Description starts "Find the county for any ZIP code" |
| `/zip-codes/` | zip codes by state (590 · 56) | ✔ | ✔ | ✔ | – | – | |
| `/zip-codes/{st}/` (5) | {state} zip codes (12,100 TX/CA/FL) | ✔ | ✔ | ✔ | – | – | "{state} zip code map" (TX 1,600, FL 1,900, CA 1,300) not exact in T/H/D |
| `/zip-codes/{st}/{city}/` (15) | {city} zip codes (1,300–2,400) | ✔ | ✔ | ✔ | – | – | "{city} zip code map" (Houston 3,600, Dallas/Chicago 2,400, LA 1,900, NYC 1,900) not exact in T/H/D |
| `/zip-codes/ny/new-york/` | nyc zip code map (1,900 · 28) | – | – | – | – | – | "NYC" appears nowhere on the page |

First paragraph (P) never repeats the exact keyword; the answer boxes say "Texas has 2,600 ZIP codes", which is fine semantically. Low priority.

### 1b. Secondary keywords missing from the page body
| Issue | Page | Severity | Proposed fix |
|---|---|---|---|
| "zip codes near me" (9,900) not in any heading/text | `/` | **high** | H2 of the near-me section → "ZIP codes near me: within 5, 10 or 20 miles"; one sentence in that section using the phrase |
| "zip code radius" / "zip code radius map" (1,000 + 720) not in title or H1 | `/` | medium | Title e.g. "ZIP Code Radius Map – Find ZIPs Within Any Radius \| AreaZips"; H2 of tool "ZIP code radius map" (needs SR OK: title is in PAGES.md) |
| "zip code radius excel", "zip codes within radius", "zip code radius list" absent | `/` | low | Use them naturally in the features / FAQ text (e.g. Excel export H3) |
| "{city} zip code map" not exact in title/H1 (~16,000/mo over 15 cities) | city pages | medium | Title pattern "Houston ZIP Code Map & List – All 178 ZIP Codes \| AreaZips" (57 chars) – also fixes length |
| "{state} zip code map" not exact in title/H1 | state pages | medium | Title pattern "Texas ZIP Code Map & List – All 2,600 ZIP Codes \| AreaZips" (58) |
| "nyc zip code map" (1,900) – "NYC" absent | `/zip-codes/ny/new-york/` | medium | Add "NYC" to title ("NYC ZIP Code Map & List – All 311 ZIP Codes") and the answer box ("New York City (NYC) has…") |
| "distance between zip codes" (480), "miles between zip codes" (140) absent from body | `/zip-code-distance/` | medium | Use in intro + one FAQ question ("How do I find the distance between two ZIP codes?") |
| "zip code county lookup" (1,600), "county zip code lookup" (1,600), "zip code to county" (880), "what county is this zip code in" (70) absent | `/county-by-zip-code/` | medium | Meta description starting "County by ZIP code lookup…"; intro "ZIP code to county lookup"; FAQ "What county is this ZIP code in?" |
| "map zip codes" (720), "zip code map usa" (590), "zip code boundary map" (260), "zip code map maker" / "plot zip codes on a map" (140 / 70), "zcta map" absent | `/zip-code-map/` | low | Weave 2–3 of them into the intro + "How to read the map" + FAQ (e.g. "Is this a ZCTA map?") |
| "zip code population" (110) – no page targets it | `/zip-code-map/` | low | One FAQ / sentence: "Color the map by population to see ZIP code population (ACS 5-year)" |
| "list of zip codes by state" (260) absent | `/zip-codes/` | low | Use in the intro sentence |

### 1c. Cannibalization (pages competing for one keyword)
| Issue | Pages | Severity | Proposed fix |
|---|---|---|---|
| "new york zip codes" (2,900) – most searchers mean NYC; state page and NYC page both match "New York … ZIP Codes" | `/zip-codes/ny/` vs `/zip-codes/ny/new-york/` | medium | Keep the state page as target; make the NYC link the first thing after its answer box ("Looking for New York City? 311 ZIPs in the 5 boroughs →"); NYC title uses "NYC"/"New York City" only |
| Same H2/H3 "ZIP code maps for popular cities" on 3 pages | `/`, `/zip-code-map/`, `/zip-codes/` | low | Vary the wording per page (e.g. home "City ZIP code pages", hub "Cities with a full ZIP list") |
| "zip codes by county" – target is the county tool, but each state page has H2 "{State} ZIP codes by county" | `/county-by-zip-code/` vs states | low | No change needed (state-qualified); link the state H2 section to the county tool |
| No title duplicates, no description duplicates, no H1 duplicates | all | – | OK |

---

## 2. On-page

| Issue | Page(s) | Severity | Proposed fix |
|---|---|---|---|
| Title > 60 chars: states 65–70 (CA 70, NJ 70, NY 68, FL 67, TX 65) | 5 state pages | medium | Pattern in 1b ("{State} ZIP Code Map & List – All {N} ZIP Codes"); CA/NJ: "…– {N} ZIPs" to stay ≤ 60 |
| Title > 60 chars: cities 61–69 (NYC 69, LA 66, San Antonio 66, Nashville / Las Vegas / San Diego 64, Houston 63, others 61–62; only Miami = 60) | 14 city pages | medium | Pattern in 1b; long names drop "All" |
| Title 65 chars | `/data-sources/` | low | "Data Sources – Where Our ZIP Code Data Comes From \| AreaZips" (58) |
| Title 61 chars | `/` | low | Fixed by the 1b home title |
| Titles short (16 / 25 / 23 chars) and contact has no brand suffix | `/contact/`, `/privacy/`, `/terms/` | low | "Contact AreaZips – Report a Data Error or Bug" etc. Legal pages may stay short |
| `/about/` title has no "\| AreaZips" suffix (brand is inside) | `/about/` | low | OK as is, or "About AreaZips – Free US ZIP Code Maps and Tools" stays |
| Description < 140: states 128–133 | 5 state pages | medium | Add the key number: "Texas has 2,600 ZIP codes. See them on a map and in a full list with city, county, land area and population. Filter by county, download to Excel." (~150) |
| Description < 140: cities 129–138 | 15 city pages | medium | Add one data fact: "…in {N} counties. Largest: {zip}." or the downtown ZIP |
| Description < 140 | `/contact/` 105, `/privacy/` 134, `/terms/` 133 | low | Extend to 140+ |
| Description 162 | `/data-sources/` | low | Trim 2+ chars |
| Description 142 / 140 | `/zip-code-distance/`, `/zip-codes/` | – | OK (at the limit) |
| H1 order / single H1 / no skipped levels | all 30 | – | OK |
| Consent banner H2 "Cookies for statistics" is in every page's static HTML (hidden) | all | low | Make it a `<p class="h2-like">` or `aria-labelledby` on a non-heading, so it is not part of the outline |
| Footer columns are H2 ("Tools", "Directory", "AreaZips") | all | low | Fine for a11y; optional: `<p>` labels so the page outline is content only |
| `og:type` = `website` everywhere | all | low | OK; optional `article` for text pages |
| OG / Twitter: title, description, image (1200×630), alt present; images exist | all 30 | – | OK |
| Image alt | all | – | OK (no `<img>` without alt) |

---

## 3. Content quality (helpful content + E-E-A-T)

Word counts = visible words in `<main>` (tools/tables included). "Template" = paragraph text identical on ≥ half the pages of the group after numbers and place names are masked.

| Page group | Main words | Prose that is unique | Verdict |
|---|---|---|---|
| Tools (4) | 634–1,124 | all hand-written, different per tool | OK |
| States (5) | 3,215–7,273 | real data (county cards, city lists, table rows) – 2,200–5,400 unique words; prose is template | OK (data-rich) |
| Cities (15) | 897–1,645 | unique words 123–274, **all from data rows/chips**; every sentence of prose is the same template | **risk** |
| Hub | 579 | hand-written | thin-ish |
| About / Contact / Terms | 334 / 154 / 364 | – | OK for page type |

| Issue | Page(s) | Severity | Proposed fix |
|---|---|---|---|
| City prose is 100 % template (answer box, FAQ, notes – only numbers/names change). Data rows are unique, but Google's "scaled content" check looks at the text | 15 city pages | medium | Add 2–3 sentences per city **computed from data** that differ in kind, not only in numbers: e.g. share of PO Box ZIPs vs. the state average, ZIP3 prefixes used (770/772 for Houston), split-county ZIPs named, biggest vs smallest by population, ZIPs shared with a neighbour city. Each sentence only when the fact is notable (rule in code, no invented data) |
| City pages with the smallest unique text: LA (123), Dallas (175), San Diego (157), Nashville (177) | 4 city pages | medium | Same as above; LA/SD/Nashville are one-county cities, so the county section is one card – add the "nearest other city pages" block (see §6) |
| Hub says "the first 5 are ready" and lists 46 states as "soon" – a big part of the page is placeholders | `/zip-codes/` | medium | Lead with the facts of the 5 live states (9,543 ZIP codes in CA, TX, FL, NY, NJ), make the live states visually first; keep "soon" states but as plain text (already not linked) |
| State FAQ / answer box are template too | 5 state pages | low | Same data-driven variety as cities, lower priority (pages already rich) |
| Contact 154 words | `/contact/` | low | Fine for a contact page; no action |
| About page reachable only from the footer (0 in-content links) | `/about/` | low | Link "Who builds AreaZips" from `/data-sources/` and the home FAQ / trust line |
| `/data-sources/` linked in-content on 27 pages ("Data sources") | – | – | OK – good E-E-A-T signal |
| Author / founder: About page has Person + LinkedIn | `/about/` | – | OK |
| "Data updated December 2026" shown on location pages only | tools | medium | See §4 |

---

## 4. AI search readiness

| Issue | Page(s) | Severity | Proposed fix |
|---|---|---|---|
| Home opening is not answer-first and has no number ("Draw up to 3 rings…") | `/` | medium | First sentence: "AreaZips finds every US ZIP code within a radius of any ZIP, city or point – 40,977 ZIP codes, Census 2020 shapes, free and in your browser." Keep the rest after it |
| Map opening has no key number | `/zip-code-map/` | medium | "Interactive map of all 33,642 US ZIP code areas (2020 ZCTAs) and 7,335 PO Box / unique ZIPs…" |
| Hub opening has no key number | `/zip-codes/` | medium | "Full ZIP code lists for 5 states – 9,543 ZIP codes…" |
| Distance / county pages show no data date or source version near the tool (county uses HUD 2026 Q2, map uses ACS 2020–2024) | `/zip-code-distance/`, `/county-by-zip-code/` | medium | One line under the intro / tool: "Data: HUD-USPS 2026 Q2, Census 2020 ZCTAs · updated December 2026 · Data sources" (values from `sources.json`) |
| Text pages open with a slogan, not the fact ("Where our ZIP code data comes from…") | `/data-sources/`, `/about/` | low | Data sources: first sentence lists the 3 sources + dates |
| Visible FAQ without FAQPage schema (6, 6, 6, 4 questions) | `/zip-code-map/`, `/zip-code-distance/`, `/county-by-zip-code/`, `/zip-codes/` | low | Add FAQPage JSON-LD from the same data the FAQ renders (Google shows FAQ rich results only for few sites since 2023, but AI engines read it). Needs SEO-KEYWORDS §4 update (SR) |
| FAQPage schema questions match the visible FAQ | `/`, states, cities | – | OK (checked all 21) |
| Facts carry units + source dates on location pages ("110,217 people (ACS 5-year 2020–2024)", "HUD 2026 Q2", "sq mi", "straight line") | states, cities | – | OK |
| `llms.txt`: built from data at build time, 40,977 ZIPs, December 2026, all tools, 5 states, 15 cities, data / about / contact | `/llms.txt` | – | OK, up to date |
| `llms.txt` has no line on update cadence / units | `/llms.txt` | low | Add "Data is refreshed each quarter (ACS, HUD); distances in miles, straight-line; land in square miles" |
| robots.txt names the answer crawlers (OAI-SearchBot, ChatGPT-User, Claude-SearchBot, Claude-User, PerplexityBot) | `robots.txt` | – | OK |

---

## 5. Schema (JSON-LD)

Present: WebSite + Organization (all pages), WebApplication + Offer (4 tools), BreadcrumbList (all but home), FAQPage (home, states, cities), AboutPage + Person (`/about/`), ContactPage (`/contact/`). All 30 pages parse.

| Issue | Page(s) | Severity | Proposed fix |
|---|---|---|---|
| **BreadcrumbList item 3 (state) has no `item` URL** – Google requires a URL for every item except the last → "Missing field 'item'" error | Chicago, Atlanta, Nashville, Las Vegas, Phoenix, Seattle | **high** | Leave the state out of the JSON-LD for states without a page (Home › ZIP codes › Chicago), keep it as plain text in the visible crumbs; or point it to `/zip-codes/#il` – recommend leaving it out |
| Text pages: last breadcrumb item has no `item` | `/about/`, `/contact/`, `/data-sources/`, `/privacy/`, `/terms/` | – | Valid (last item may omit it); optional: add the URL for consistency with tool/location pages |
| No Place / AdministrativeArea schema on state / city pages | 20 location pages | low | Optional: `WebPage` with `about: {"@type": "City" / "State", name, containedInPlace}` – only facts that are visible. Or `Dataset` (name, description, license, `isBasedOn` sources, temporalCoverage) for the ZIP list – could appear in Google Dataset Search |
| WebApplication has no `description`, `featureList`, `provider` | 4 tools | low | Add `description` (= meta description), `provider: {"@id": "…/#organization"}`, `featureList` from the visible features |
| Organization has no `founder` / `sameAs` | all | low | `founder: {"@id": "https://areazips.com/about/#founder"}`; `sameAs` only when AreaZips has its own profiles |
| AboutPage / ContactPage have no `name` | `/about/`, `/contact/` | low | Add `name` (= H1) |
| No schema for invisible content | all | – | OK (FAQ, crumbs, Person all visible) |

---

## 6. Internal links

Graph from all `<a href>` in the static HTML (header, footer, main). 0 broken, 0 missing trailing slashes, 0 orphans, every page at depth 1 from home (header/footer + home city pills).

| Issue | Page(s) | Severity | Proposed fix |
|---|---|---|---|
| City pages get links only from home, hub and their state (3–4 pages); "Cities near {city}" links only to `/zip-code-map/#q=` searches, never to other city pages | 15 city pages | medium | Add "More city ZIP code pages" (launch cities in the same state first, then nearest by distance; e.g. Houston → Austin, San Antonio, Dallas) |
| City pages in states without a state page link to no state at all (crumb is plain text) | Chicago, Atlanta, Nashville, Las Vegas, Phoenix, Seattle | low | OK for now; when the state page launches the crumb becomes a link (code already does this) |
| Distance and county tools get in-content links from only 3 pages each (rest is nav/footer) | `/zip-code-distance/`, `/county-by-zip-code/` | medium | From location pages: county cards → "Look up ZIPs in {county}" (`/county-by-zip-code/?zip=`); "miles from downtown" note → distance tool prefilled; from home use cases |
| State pages do not link to the other 4 state pages in content (footer only) | 5 state pages | low | Small "Other states" line near the end |
| `/about/` has 0 in-content links | `/about/` | low | See §3 |
| County tool links ~290 `?zip=` URLs, distance tool 12 `?from=&to=` URLs | tools | low | Fine: canonical points to the clean URL; keep (useful for users). Watch "Duplicate, Google chose canonical" in Search Console |
| Anchor text descriptive ("Texas ZIPs", "Houston, TX", "US ZIP code map"); no "click here" / "read more" | all | – | OK |
| Breadcrumbs visible on all inner pages | all | – | OK |

---

## 7. Technical

| Issue | Page(s) | Severity | Proposed fix |
|---|---|---|---|
| **Pre-launch `noindex, nofollow` on every page** (flag in `lib/site.ts`) – intended for now | all 30 | high at launch (note only now) | Switch the flag at launch (Step 6). Remember it is also **nofollow**; after launch keep `noindex` only on pages that need it (< 5 ZIPs) |
| `sitemap.xml` lists 30 URLs that are currently `noindex` | sitemap | – | Intended pre-launch; fine once the flag flips. Submit sitemap only after launch |
| All `lastmod` = 2026-12-06 (data date), also for text pages | sitemap | low | Text pages: use their own date (`LEGAL_UPDATED` for privacy/terms, last edit for about/contact); tools/location: data date |
| `404.html` has **two** robots meta tags (`noindex` and `noindex, follow`) | 404 | low | Keep one (`noindex, follow`) |
| `/404/index.html` exists → `/404/` would be served as a normal page (200) | 404 | low | Check on the Cloudflare preview that `/404/` returns 404 (or exclude the folder in `fix-export-paths.mjs`) |
| 404 has no canonical | 404 | – | Correct (no canonical on error pages) |
| robots.txt: all allowed, `Disallow: /data/` in each group, answer crawlers named, sitemap line | `robots.txt` | – | OK |
| `/data/*` has `X-Robots-Tag: noindex` | `_headers` | – | OK |
| Trailing slash consistent in canonicals, sitemap, internal links | all | – | OK (check `www` → apex 301 and `/page` → `/page/` 308 on Cloudflare after deploy) |
| Broken links | all | – | 0 |

---

## Done (2026-12-08)
Applied in 6 commits on `main` (not pushed): (1) breadcrumb schema + 404 robots + near-me heading · (2) titles + descriptions (`PAGES.md`, `lib/seo.ts` limits 60 / 140–160) · (3) answer-first openings + data dates on tools · (4) data-driven city sentences, more city pages, county / other-state / About links · (5) FAQPage on tools + hub, richer WebApplication / Organization, llms.txt units line, per-page sitemap lastmod · (6) privacy GDPR sections, governing law, tools aside on legal pages, wide sources table.
Not done (optional, low): Place / Dataset schema on location pages, Organization `sameAs` (no own profiles yet).
