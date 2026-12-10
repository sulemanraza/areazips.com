# AreaZips – roadmap (after launch)

**Launched 2026-12-10:** indexing on, CSP enforcing, sitemap submitted next (DEPLOY.md part D steps 8–9). Batch 2 waits for Search Console data.

## Launch set (Phase 1) – ~26 URLs
Home, ZIP map, distance, county, hub, 5 states (CA, TX, FL, NY, NJ), 15 cities, data sources, about, contact, privacy, terms (+ 404, llms.txt).

## Batch 2 – when > 80% of launch location pages are indexed (about month 3)
**More states, by Semrush/Ahrefs volume ("{state} zip codes"):** check volumes first with one bulk keyword export (SR's Ahrefs: 1 search, export, then filter). Suggested order to check: Arizona (Ahrefs ~10k), Georgia, Illinois, Pennsylvania, Ohio, North Carolina, Michigan, Virginia, Washington, Massachusetts, Tennessee, Colorado, Maryland, Nevada.
**Next 30 cities** from `resources/research/city-ranking.csv` (top 50 cities ≈ 539k searches/month in Ahrefs).

## Batch 3 – month 4–6
- Remaining states (all 50 + DC) once batch 2 indexes well.
- County pages `/zip-codes/{st}/county/{county}/` (zip codes by county: 480/mo, CPC $6.47) – only for counties with enough ZIPs.
- "ZIP codes within X miles of {city}" is a tool use, not new pages (avoid thin pages).

## Phase 2 tools (pick by Search Console data and user feedback)
| Idea | Why |
|---|---|
| Territory Builder (2–10 locations, side-by-side summary, multi-tab Excel) | Business users; strong differentiator |
| Lasso / draw area on map | Requested in competitor reviews |
| Drive-time rings | "Coming later" in comparison table; needs routing service – check free options |
| Full address search | Needs a geocoder (cost check) |
| ZIPs by income / demographics page | ACS data already in pipeline |
| Embed widget page `/embed/` | Free backlinks ("Map by AreaZips") |
| Data pack / API (paid) | Only after traffic proves demand |

## Growth (not code)
- Bing Webmaster + IndexNow; Search Console.
- Submit to free tool directories; answer Reddit/Quora questions about ZIP radius lists with the tool (no spam).
- Embed snippet for local businesses and agencies.
- Faceless YouTube shorts / how-to videos (SR style: AI voice, screen recordings) – optional.

## Other countries (later, not planned yet)
- Possible subfolders `/uk/`, `/ca/` with their own postal-code data. **US stays at the root** (no `/us/`, no redirects).
- Ready for it (2026-12-05): US pages in `app/(us)/` route group; country values in `frontend/lib/data/country.ts` + `resources/scripts/config.py` (`COUNTRY = "US"`); local terms in `LABELS`. A new country = new route group + data folder + labels, after SR decides; hreflang/i18n only then.
- Data is already per country: `frontend/public/data/us/`, `frontend/data/us/` (paths from `COUNTRY`).
- US-only UI parts (e.g. HUD county split) → `components/us/`; shared map/table/exports stay in `components/`.
- Pipeline: another country → `resources/scripts/{cc}/`, shared helpers stay common (scripts not moved yet).

## Decision rules
M1 accuracy/indexing · M2 impressions/queries · M3 >80% indexed → next batch, else pause pages and build tools · M6 < ~1,000 visits → find cause (SEO / product / promotion) before stopping · M12 long-term decision.
