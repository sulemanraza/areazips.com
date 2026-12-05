# Prompt 5 – Step 4: location pages

Copy everything in the box below and paste it into Claude Code (run `claude` in the repo root `areazips.com/`).

```
Do Step 4: /zip-codes/ hub, 5 state pages and 15 city pages from resources/previews/ files 05–07, using generateStaticParams and data/pages/*.json.
All numbers and FAQ answers must come from data (no repeated template text). Put the answer box, facts and at least the first 100 table rows in static HTML (for SEO and AI search). Big states: virtualize or paginate the table and chunk-render the map. Pages without enough data → noindex. Report in Urdu with a table of each page's ZIP count.
When each page/module in this step is done: lint + typecheck + tests + build, write its handoff file in resources/docs/handoff/ (use _TEMPLATE.md), update the status table in resources/docs/HANDOFF.md, then commit. Follow the code rules in CLAUDE.md §9 (readable, small files, no duplicate code, security guidance).
```

When Claude Code finishes: check the result, run the quality check in `98-quality-check.md`, then `/clear` and open the next prompt file.
