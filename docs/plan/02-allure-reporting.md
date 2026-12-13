# Chunk 02 — Allure: step screenshots, named hooks, generate & open

## 1. Screenshot on every step
**Cause:** only `After` attached a screenshot, and only on failure.
**Fix (`src/support/hooks.ts`):**
```ts
AfterStep(async function (this: CustomWorld, { pickleStep, result }) {
  const mode = shotMode();                       // SCREENSHOTS=every|failed|off (default every)
  const failed = result?.status === Status.FAILED;
  if (mode === 'off' || (mode === 'failed' && !failed) || !this.page || this.page.isClosed()) return;
  const png = await this.page.screenshot({ fullPage: failed });
  this.attach(png, { mediaType: 'image/png', fileName: `${failed ? 'FAILED_' : ''}${label}.png` });
});
```
`allure-cucumberjs` routes attachments made during a step (including its `AfterStep`) into that step. Skipped steps don't run → no screenshot (expected).

## 2. Hooks showing as empty rows
**Cause:** the reporter uses `hook.name` as the fixture name; unnamed `Before`/`After` → blank "Set up / Tear down" rows with no content.
**Fix:** name every hook and log what it did into the fixture:
```ts
BeforeAll({ name: 'Launch browser' }, …)
Before({ name: 'Open browser context and page' }, async function () { …; this.log(`Browser context opened (baseURL=…, viewport=1280x720, screenshots=every)`); })
After({ name: 'Collect evidence and close context' }, async function () { …; this.log('Scenario passed; trace discarded.'); })
AfterAll({ name: 'Close browser' }, …)
```
Notes: `AfterStep` accepts no `name` (TS error) and is not a fixture. A hook named `ALLURE_FIXTURE_IGNORE` is hidden from Allure.

## 3. Generate + open after every run
**Cause:** nothing invoked Allure; Allure 2 CLI (Java) clashed with Allure 3.
**Fix:**
- `npm uninstall allure-commandline`; keep `allure@3`, add `allure-js-commons` (used by `world.ts`).
- `scripts/run-tests.js`: clear `reports/allure-results` → run cucumber → summary → `allure generate reports/allure-results -o reports/allure-report --clean` → if `open`, start `allure open reports/allure-report --host 127.0.0.1` detached (so `npm test` returns).
- Mode: `--allure=open|generate|off` flag › `ALLURE_REPORT` (.env/shell) › default `open`; `CI=true` downgrades `open` → `generate`.

## 4. Tags & controls from `.env`
**Cause:** `cucumber.js` read `process.env.TAGS` before `.env` was loaded (dotenv only ran in `BeforeAll`).
**Fix:** `cucumber.js` calls `dotenv.config()` (and `.env.<TEST_ENV>`) at the top.

Add to your `.env` (you edit it — the agents never read it):
```dotenv
TAGS=@smoke
SCREENSHOTS=every
ALLURE_REPORT=open
```

## Commands
| Command | Does |
|---|---|
| `npm test` | Run (tags from `.env`), summary, Allure generate + open |
| `npm test -- --allure=generate` | Same, no browser/server |
| `npm run test:smoke` | `@smoke` only |
| `npm run test:allure` | Force open |
| `npm run allure:generate` / `allure:open` | Rebuild / reopen last report |

## Verified
Run of `features/sauce-demo-auth.feature` (+ navigation): every executed step has a PNG attachment; containers show `"Open browser context and page"` and `"Collect evidence and close context"` with log attachments; `reports/allure-report/` generated.

## Execute prompt
```
Apply docs/plan/02-allure-reporting.md: name all Cucumber hooks, add an AfterStep screenshot hook driven by
SCREENSHOTS, load .env in cucumber.js, make scripts/run-tests.js clear allure-results and generate/open the
Allure 3 report per ALLURE_REPORT/--allure/CI, remove allure-commandline, mirror into the bootstrap templates,
then verify with `npm test -- --allure=generate` and inspect reports/allure-results.
```
