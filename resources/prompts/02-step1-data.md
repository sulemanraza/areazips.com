# Prompt 2 – Step 1: data pipeline

Copy everything in the box below and paste it into Claude Code (run `claude` in the repo root `areazips.com/`).

```
Do Step 1 from resources/docs/PLAN.md following resources/docs/DATA.md.
Write the Python scripts in resources/scripts/ (repo root) with a README. Output goes to frontend/public/data/ and frontend/data/. Secrets only in .env.local (git-ignored). If you cannot download a source here, tell me in Urdu exactly which files to download and where to put them (resources/scripts/raw/), or which command to run on my computer.
Output the files listed in resources/docs/DATA.md, fill data/sources.json, and spot-check 20 random ZIPs (show me the table).
When each page/module in this step is done: lint + typecheck + tests + build, write its handoff file in resources/docs/handoff/ (use _TEMPLATE.md), update the status table in resources/docs/HANDOFF.md, then commit. Follow the code rules in CLAUDE.md §9 (readable, small files, no duplicate code, security guidance).
```

When Claude Code finishes: check the result, run the quality check in `98-quality-check.md`, then `/clear` and open the next prompt file.
