# Prompt 7 – Step 6: checks + launch

Copy everything in the box below and paste it into Claude Code (run `claude` in the repo root `areazips.com/`).

```
Run every item in resources/docs/QA-CHECKLIST.md and give me the results in Urdu (pass/fail table). Fix what fails. Then give me step-by-step Urdu instructions to deploy on Cloudflare (Pages or Workers static assets), connect areazips.com, www → apex 301, turn on Web Analytics, verify Search Console + Bing Webmaster, submit the sitemap. Ask me before you deploy anything.
When each page/module in this step is done: lint + typecheck + tests + build, write its handoff file in resources/docs/handoff/ (use _TEMPLATE.md), update the status table in resources/docs/HANDOFF.md, then commit. Follow the code rules in CLAUDE.md §9 (readable, small files, no duplicate code, security guidance).
```

When Claude Code finishes: check the result, run the quality check in `98-quality-check.md`, then `/clear` and open the next prompt file.
