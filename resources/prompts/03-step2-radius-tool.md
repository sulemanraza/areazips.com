# Prompt 3 – Step 2: radius tool (home)

Copy everything in the box below and paste it into Claude Code (run `claude` in the repo root `areazips.com/`).

```
Do Step 2: build the home page from resources/previews/01-home.html with real data.
Port the logic into typed modules in lib/ (geo.ts, inclusion.ts, exports/*, url-state.ts, zip-input.ts) with Vitest tests. Load boundary chunks only for "any part" / "entire" modes, xlsx only on Excel click, MapLibre only on "Street map".
Follow resources/docs/UX-RULES.md (validation table, pinch-zoom, responsive, a11y). Check the current Google Ads and Meta bulk ZIP formats before building "Copy for Ads" and tell me what you found.
Check: all features in resources/docs/PAGES.md §1, tests pass, Lighthouse targets, no overflow at 320px. Report in Urdu.
When each page/module in this step is done: lint + typecheck + tests + build, write its handoff file in resources/docs/handoff/ (use _TEMPLATE.md), update the status table in resources/docs/HANDOFF.md, then commit. Follow the code rules in CLAUDE.md §9 (readable, small files, no duplicate code, security guidance).
```

When Claude Code finishes: check the result, run the quality check in `98-quality-check.md`, then `/clear` and open the next prompt file.
