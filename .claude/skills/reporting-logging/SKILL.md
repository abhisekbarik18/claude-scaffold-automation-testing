---
name: reporting-logging
description: How reporting and logging work in the Cucumber framework and how to produce reports/REPORT.md. Use after any run, when adding logs, or when the user asks for results.
---

# Reporting and logging

## Artifacts from `npm test`

| File | Contents |
|---|---|
| `reports/cucumber.html` | Feature/scenario/step results, screenshots, console and network attachments |
| `reports/cucumber.json`, `reports/cucumber.xml` | Cucumber JSON and JUnit output for CI |
| `reports/summary.md`, `reports/summary.json` | Totals and failing/undefined scenarios, including failed step and first error lines |
| `reports/logs/run.log` | Timestamped, worker-tagged scenario events and page-object actions |
| `reports/traces/*.zip` | Playwright trace for failed scenarios; open with `npx playwright show-trace <zip>` |

## Logging

- Use `new Logger('<scope>')`; never use `console.log` (the hook rejects it).
- Use `info` for user actions, `debug` for details, `warn` for recoverable issues, and `error` for unexpected failures.
- Mark secret fields with `fill(..., { sensitive: true })`. The logger also masks `USER_PASSWORD`.

## Write `reports/REPORT.md`

The `report-analyst` reads `reports/summary.json`, `reports/HEAL_LOG.md` when present, and relevant failure context from `run.log`. Classify failures as `locator-drift`, `timing`, `test-data`, `environment`, `app-defect`, or `undefined-step`.

Keep the report to about 80 lines. Include:

1. Pass rate, duration, and run date.
2. Features, scenarios, pages, and step files covered.
3. A failure table: scenario, class, evidence, and next action.
4. Suspected app defects with reproduction evidence.
5. Open data/environment questions.
6. How to view `reports/cucumber.html`.
