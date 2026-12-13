# Playwright BDD

Write scenarios in `features/`. Keep user wording unchanged. Use project commands:
`npm test`, `npm run test:smoke`, `npm run test:dry`, `npm run typecheck`, `npm run mcp:check`, `npm run manifest:validate`, `npm run allure:open`, `npm run scenario:find -- "<title>"`, `npm run test:scenario -- "<title>"`, `npm run generate`, `npm run plan:validate`, `npm run artifacts:backup`, `npm run test:unit`, `npm run templates:check`, `npm run jira:preview`.
Jira: feature tag `@story:<KEY>` = user story, scenario tag `@test:<KEY>` = test case. Each test case gets a result comment and each story a roll-up, via the `atlassian` MCP (`jira-sync`, `/jira-sync`). Preview first; post only after the user says yes. Comments only.
`artifacts/` holds the reusable plan and manifest JSON (committed; merge, never overwrite; the `guard-artifacts` hook blocks drops). Screenshots, traces and run output go to `reports/` (git-ignored). Never write artifacts inside `.claude/`: it holds harness config only (agents, commands, skills, hooks, settings), and the `guard-artifacts` hook blocks anything else.
Run controls (`TAGS`, `SCREENSHOTS`, `ALLURE_REPORT`, `HEADED`) come from `.env` or the shell.

## Workflow
- `/automate <scenario title>`: look the title up in `features/`, run the pipeline for that scenario only (ignores `TAGS`/`@wip`). No match: stop; never invent Gherkin.
- `/automate`: plan → resolve blockers once → explore once → build/review → gate → run/heal → report.
- `/explore`: plan and explore; no code.
- `/steps`: build from a complete manifest.
- `/bootstrap`, `/heal`, `/report`: focused tasks.

## Hard rules
- Plan and manifest are source of truth. Explorer visits each needed state once; healer may inspect only a failing state.
- Exploration happens only in a live Playwright MCP browser (`mcp-browser-setup`). If the browser is unavailable, stop; never write a manifest from memory.
- Name every Cucumber hook; step evidence goes in `AfterStep` (`allure-reporting`).
- Use manifest-backed, accessible locators in page objects. Keep steps thin; reuse definitions.
- Never rewrite/delete scenarios, weaken assertions, or mask app defects.
- Use data tokens for secrets; never read or log `.env`.
- Gate generated code with `npm run typecheck` and `npm run test:dry`. Use `Logger`; no fixed sleeps.

Keep answers and diffs concise. Load details from the relevant `.claude/agents` and `.claude/skills` only when needed.
