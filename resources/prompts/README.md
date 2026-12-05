# Prompts – start here

## Before the first prompt
1. Create an empty GitHub repo `areazips.com` and clone it (`git clone …` → `C:\Projects\areazips.com`).
2. Copy the contents of this kit into the repo root: `CLAUDE.md`, `README.md`, `.claude/`, `backend/`, `resources/` (do not create `frontend/` yourself). `.claude/` is a hidden folder – make sure it is copied too.
3. In the repo root run **`npx create-next-app@latest frontend`** and choose "No, customize settings": TypeScript **Yes** · Linter **ESLint** · React Compiler **No** · Tailwind CSS **Yes** · `src/` directory **No** · Cache Components **No** · customize import alias **No** · AGENTS.md **Yes** · agent feedback **No**.
4. Still in the repo root, run `claude`. Claude Code reads `CLAUDE.md` automatically.
5. One time only, inside Claude Code: `/plugin install security-guidance@claude-plugins-official` (choose **project** scope). It reviews Claude's code for security problems while it works. If it says the marketplace is missing: `/plugin marketplace add anthropics/claude-plugins-official`, then try again.

## Order
| File | Step |
|---|---|
| `00-read-and-plan.md` | Prompt 0 – read and plan |
| `01-step0-setup.md` | Prompt 1 – Step 0: setup |
| `02-step1-data.md` | Prompt 2 – Step 1: data pipeline |
| `03-step2-radius-tool.md` | Prompt 3 – Step 2: radius tool (home) |
| `04-step3-other-tools.md` | Prompt 4 – Step 3: other tools |
| `05-step4-location-pages.md` | Prompt 5 – Step 4: location pages |
| `06-step5-legal-seo.md` | Prompt 6 – Step 5: legal + SEO |
| `07-step6-checks-launch.md` | Prompt 7 – Step 6: checks + launch |
| `98-quality-check.md` | Run after every step: /simplify, /code-review, /security-review, update handoff, commit |
| `99-small-prompts.md` | Small changes, checks, new cities |

One prompt at a time. After each step run `98-quality-check.md`. Wait for Claude Code to finish and report (in Urdu) before the next one.
