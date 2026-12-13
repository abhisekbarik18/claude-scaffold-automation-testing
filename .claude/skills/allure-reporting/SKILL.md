---
name: allure-reporting
description: How Allure 3 reporting works with allure-cucumberjs — per-step screenshots, named hooks (no blank fixtures), labels/severity, env flags, and generating/opening the report after every run. Use when changing hooks or reporting, when a report looks wrong, or when the user asks for the Allure report.
---

# Allure reporting (Allure 3 + allure-cucumberjs)

## Pipeline

1. The `npm test` script starts `scripts/run-tests.js`.
2. `run-tests.js` clears `reports/allure-results/` and runs `cucumber-js`. The `allure-cucumberjs/reporter` format is in `cucumber.js`.
3. It writes `reports/summary.{md,json}`.
4. It runs `allure generate reports/allure-results -o reports/allure-report --clean`.
5. It runs `allure open reports/allure-report --host 127.0.0.1` (detached) when `ALLURE_REPORT=open`.

Allure 3 is the `allure` npm package. It is pure Node and needs no Java. Do not add `allure-commandline` (Allure 2, Java): it fights over the `allure` bin, and its flags differ.

## Run controls (`.env` or the shell; the shell wins)

| Variable | Values | Default | Effect |
|---|---|---|---|
| `TAGS` | Cucumber tag expression | (all) | e.g. `@smoke and not @wip`. `cucumber.js` loads `.env` itself, so this works from `.env`. |
| `SCREENSHOTS` | `every` \| `failed` \| `off` | `every` | Screenshot after each step. A failed step gets a full-page shot. |
| `ALLURE_REPORT` | `open` \| `generate` \| `off` | `open` | Report step after the run. `CI=true` downgrades `open` to `generate`. |
| `HEADED` | `1`/`0` | `0` | Show the test browser. |
| `PARALLEL`, `RETRIES` | numbers | 1, 0 | Workers / retries. |

Per run: `npm test -- --allure=generate`, or `npm run test:allure` (always opens).
Reopen the last report: `npm run allure:open`.

## How attachments land (allure-cucumberjs 3.x)

| Attached from | Appears in Allure as |
|---|---|
| A step definition or `AfterStep` hook (`this.attach`) | Inside that step. This is how per-step screenshots work. |
| `Before`/`After` hook | Inside that hook's **Set up / Tear down** fixture. |
| `this.log(text)` in a hook | A text attachment on the fixture. Use it so fixtures are never empty. |
| `BeforeAll`/`AfterAll` | Not per-test. Errors become global errors. |

## Evidence by outcome

| Outcome | Evidence |
|---|---|
| Passed | One shot per step (`SCREENSHOTS=every`) |
| Failed / pending / ambiguous step | Full-page shot named `<STATUS>_<step>.png` (also in `failed` mode), plus trace, console errors, failed requests |
| Steps skipped after a failure | No step hook runs, so the scenario gets one `state-at-stop_after_step_N_of_M.png` |
| Undefined step | Nothing executes: no evidence. Shown as `none (not executed)` in `reports/summary.md` |
| Ignored (`@wip`, `TAGS`) | No browser opens. Listed under "Not run" in `reports/summary.md` |
| Before hook fails | No page, so `before-hook-error.txt` instead of a screenshot |
| Retry | Traces named `<scenario>-attempt<N>.zip` so none are overwritten |
| File downloaded by a step | Saved to `reports/downloads/<scenario>/` and attached to that step with its media type (files over 20 MB: path note only) |

## Attaching downloaded files

Page object: start the download with `BasePage.clickAndDownload(locator, what)` and return the `Download`.
Step: pass it to `this.attachDownload(download, label?)` (CustomWorld). It saves the file, attaches it to the current step, and returns `{ fileName, filePath, mediaType, bytes }` for assertions.
```ts
// page object
async exportCsv(): Promise<Download> { return this.clickAndDownload(this.exportButton, 'Export CSV'); }
// step
When('the user exports the report', async function (this: CustomWorld) {
  this.scenario.export = await this.attachDownload(await this.pages.reportsPage.exportCsv(), 'Exported report');
});
```
In Allure the file shows as a child entry inside the step (allure-cucumberjs nests attachments), next to the step screenshot.

## Rules

- **Name every `Before`/`After`/`BeforeAll`/`AfterAll` hook.** The reporter takes the fixture name from `hook.name`, so an unnamed hook renders as a blank row. Name it after what it does:
  ```ts
  Before({ name: 'Open browser context and page' }, async function (this: CustomWorld) { … log.info('context opened (…)'); });
  After({ name: 'Collect evidence and close context' }, async function (this: CustomWorld, { result }) { … });
  ```
- **No `this.log()` in hooks.** Each call becomes an unnamed "Attachment" on the Set up / Tear down fixture of every scenario. Use `Logger` (run log) instead. Attach in hooks only when evidence is needed (non-passed scenario), always with a `fileName` (e.g. `trace-path.txt`).
- To hide a purely technical hook from Allure, name it `ALLURE_FIXTURE_IGNORE`.
- `AfterStep` takes no `name` option (TS error). It is not a fixture, so it adds no row.
- Screenshot per step, in `AfterStep`, guarded:
  ```ts
  AfterStep(async function (this: CustomWorld, { pickleStep, result }) {
    const failed = result?.status === Status.FAILED;
    if (mode === 'off' || (mode === 'failed' && !failed) || !this.page || this.page.isClosed()) return;
    this.attach(await this.page.screenshot({ fullPage: failed }), { mediaType: 'image/png', fileName: `${pickleStep.text}.png` });
  });
  ```
  Skipped steps do not run, so they have no screenshot. That is expected.
- Always pass `{ mediaType, fileName }` to `this.attach` so attachments have readable names.
- Never attach secrets. Logger masking does not apply to attachments.
- Labels: use `this.setAllureSeverity('critical')`, `this.setAllureEpic('Checkout')` and similar (`CustomWorld`). Feature tags map to Allure tags automatically.

## Verify a change (no UI needed)

Run `npm test -- --allure=generate`, then inspect `reports/allure-results`. Check:
- each `*-result.json` step has `attachments` (image/png);
- each `*-container.json` `befores`/`afters` has a non-empty `name`.

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Blank "Set up"/"Tear down" rows | The hook has no `name`. Add one. |
| No step screenshots | `SCREENSHOTS=off`/`failed`, the `AfterStep` hook was removed, or the page closed. |
| `allure: command not found` / Java errors | Allure 2 CLI is in use. Remove `allure-commandline`; use `npx allure` (v3). |
| `open` hangs a terminal/CI | Use `ALLURE_REPORT=generate` or `CI=true`. |
| Old tests in the report | Results are cleared per run by `run-tests.js`. Running `cucumber-js` directly appends. |
