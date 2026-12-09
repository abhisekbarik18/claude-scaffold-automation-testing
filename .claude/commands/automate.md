---
description: Run the BDD pipeline from scenarios through report
argument-hint: <feature file/folder | pasted Gherkin> [base-url]
---
Orchestrate `$ARGUMENTS`. Keep this order; delegate to named agents:

1. Find feature input. Save pasted Gherkin verbatim. Resolve `BASE_URL`; bootstrap only if framework files are missing.
2. Run `scenario-analyst`; ask all returned blocking questions once. Skip questions answerable from the repo.
3. Run `app-explorer` only for uncovered plan items. Never revisit captured states. Resolve blockers once; don't generate code here.
4. Run `automation-builder` once for pages, components, PageManager, and steps. It must apply `code-reviewer-architect` before `npm run typecheck` and `npm run test:dry`. Leave unsupported steps as documented `BUILD-GAP`s.
5. Run `test-runner-healer`; respect the hook's retry limit. No assertion weakening or feature edits; report app defects.
6. Run `report-analyst` → `reports/REPORT.md`.

Keep user scenarios unchanged, secrets private, and reports concise. End with scenario counts, changed files, gate/run results, heals, defects, blockers, and run commands. Follow each agent's skill for details.
