# Quality check – run after every step (and after big pages)

Type these one by one in Claude Code (they are built-in commands):

1. `/simplify` – four review agents look at the changed code for reuse of existing helpers, simpler code, efficiency and the right level of abstraction, and apply the fixes. (It does not look for bugs.)
2. `/code-review` – checks the current changes for bugs. Add `--fix` to let it fix them: `/code-review --fix`
3. `/security-review` – checks the changes on your branch for security problems (needs the GitHub `origin` remote).

Then paste this:
```
Re-run lint, typecheck, tests and build. Update the handoff files in resources/docs/handoff/ and the status table in resources/docs/HANDOFF.md if anything changed after /simplify, /code-review or /security-review. Then commit and push with a clear message. Reply in Urdu with a short summary.
```
Finally type `/clear` and open the next prompt file.
