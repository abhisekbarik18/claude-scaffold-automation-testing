---
description: Run the BDD pipeline from scenarios through report
argument-hint: <scenario title | feature file/folder | pasted Gherkin> [base-url]
---
Orchestrate `$ARGUMENTS`. Keep this order; delegate to named agents:

1. Find feature input. Save pasted Gherkin verbatim. **Title input:** if the argument is not an existing path and has no `Feature:`/`Given` lines, treat it as a scenario title. Run `npm run scenario:find -- "<title>"`. Exit 1 = no match or several matches: show its list, ask the user once, never invent Gherkin. On success pass `{file,line,name}` to every later step and work on that one scenario only. Resolve `BASE_URL`; bootstrap only if framework files are missing.
   Before any agent writes, check `artifacts/plan/scenario-plan.json` and `artifacts/exploration/manifest.json` exist when git tracks them (`git ls-files artifacts`). If one is missing, stop and ask the user to restore it; never let an agent start from an empty file. Then run `npm run artifacts:backup`.
2. Run `scenario-analyst`; ask all returned blocking questions once. Skip questions answerable from the repo. Gate: `npm run plan:validate`.
3. **Browser check in this session:** load `mcp__playwright__browser_navigate` with ToolSearch. If it is not available (server failed / CONNECTION_CLOSED), stop here and tell the user to restart Claude Code and approve the `playwright` server; `npm run mcp:check` passing in the shell does not prove the session is connected. Otherwise run `npm run mcp:check`, then `app-explorer`, only for uncovered plan items. Never revisit captured states. If the explorer returns `BLOCKED: Playwright MCP unavailable`, stop the pipeline and relay the fix. Never continue on a manifest that was not captured live. Gate: `npm run manifest:validate`. Resolve blockers once; don't generate code here.
4. Run `automation-builder` once for pages, components, PageManager, and steps (it runs `npm run generate` first). Then run an **independent review**: a fresh `general-purpose` agent applies `code-reviewer-architect` to `git diff` and returns findings only. Send blocker/major findings back to `automation-builder` once to fix. Gates: `npm run typecheck` and `npm run test:dry` (includes the locator lint). Leave unsupported steps as `buildGaps[]` entries in the plan, with a `// BUILD-GAP` pending step.
5. Run `test-runner-healer` (title runs use `npm run test:scenario -- "<title>"`, which ignores `TAGS` and `@wip`); respect the hook's retry limit. No assertion weakening or feature edits; report app defects. Its final `npm test` generates the Allure report, and opens it unless `ALLURE_REPORT`/`CI` says otherwise (`allure-reporting`).
6. Run `report-analyst` → `reports/REPORT.md`.
7. **Jira (optional):** run `npm run jira:preview`. If it previews any comments (feature `@story:<KEY>`, scenario `@test:<KEY>`), show them and ask the user once whether to post; on yes follow `jira-sync`. Never post without that yes.

Keep user scenarios unchanged, secrets private, and reports concise. End with scenario counts, changed files, gate/run results, heals, defects, blockers, and run commands. Follow each agent's skill for details.
