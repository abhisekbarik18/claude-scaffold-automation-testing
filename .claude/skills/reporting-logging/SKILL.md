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
| `reports/traces/*.zip` | Playwright trace for every non-passed scenario (`-attemptN` on retries); open with `npx playwright show-trace <zip>` |
| `reports/allure-results/` | Raw Allure results (cleared at the start of each `npm test`) |
| `reports/allure-report/index.html` | Allure 3 report. What it contains per outcome, and the run controls, are in `allure-reporting` (single source). |

Run controls (`TAGS`, `SCREENSHOTS`, `ALLURE_REPORT`, `HEADED`, `PARALLEL`, `RETRIES`) can be set in `.env` or the shell. The table is in `allure-reporting`.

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
6. How to view the reports: `npm run allure:open` (Allure) or open `reports/cucumber.html`.

Classification hints:
- A `FAILED_*.png` screenshot that shows the target missing or covered points to timing or an app defect, not locator drift.
- A strict-mode violation ("resolved to N elements") is locator drift.
- A navigation timeout or 5xx in `failed-requests.txt` is environment.
