---
name: test-data-utilities
description: How to read test data from JSON, Excel (.xlsx) and .env files and reference it from feature files via {{tokens}}. Use when a scenario needs credentials, data tables, or data-driven rows.
---

# Test data utilities

Use the helpers in `src/utils` to resolve scenario data. Step definitions call `await this.data(arg)` for every `{string}` argument.

## Available helpers

| Helper | Use |
|---|---|
| `Env` (`env.ts`) | `get('X', fallback)`, `require('X')`, `number`, `bool`, `readFile('.env.qa')`. Loads `.env`, then `.env.<TEST_ENV>`. |
| `JsonData` (`jsonReader.ts`) | `read(file)`, `get(file, 'admin.username' \| 'list[1].username')`, `rows(file, 'list')`. |
| `ExcelData` (`excelReader.ts`, async) | `rows(file, sheet?)`, `find(file, sheet, {Col:'v'})`, `value(file, sheet, {Col:'v'}, 'Column')`, `cell(file, sheet, 'B2')`, `sheetNames(file)`. Row 1 is headers; formulas use cached results. |
| `TestData` (`testData.ts`) | `resolve(text)` replaces tokens; `toExamples(rows)` creates a Gherkin table. |

Data file lookup order: absolute path, `data/<file>`, then `./<file>`.

## Supported tokens

Use tokens inside any `{string}` step argument:
```
{{env.USER_NAME}}                                    .env value (error if missing)
{{json:users.json#admin.username}}                   JSON path
{{excel:login.xlsx#Sheet1#TestCase=TC01#Password}}   file#sheet#keyColumn=keyValue#returnColumn
{{uuid}} {{timestamp}} {{random.email}} {{random.number:6}} {{random.string:8}}
```
```gherkin
When I log in as "{{env.USER_NAME}}" with password "{{env.USER_PASSWORD}}"
When I log in as "{{json:users.json#invalid.username}}" with password "{{excel:login.xlsx#Sheet1#TestCase=TC02#Password}}"
```

## Scenario Outline data

Gherkin `Examples` tables are static. Generate a table from a spreadsheet or JSON file, then place it under `Examples:`:

```text
npx ts-node scripts/examples-from-data.ts login.xlsx Sheet1
npx ts-node scripts/examples-from-data.ts users.json list
```

For dynamic lookup, key each row and reference it from the cell:

```gherkin
Examples:
  | case |
  | TC01 |
```

For example, use `{{excel:login.xlsx#Sheet1#TestCase=<case>#Username}}` in the relevant step.

## Data safety and placement

- Never hard-code secrets in features or code. Use `{{env.X}}`.
- Never read `.env` directly in tool calls; the framework loads it at runtime.
- Keep data files in `data/`: `.env` for environment values/secrets, JSON for nested fixtures, and Excel for tabular sets.

## Run-control keys in `.env` (not secrets)

`cucumber.js` and `scripts/run-tests.js` load `.env` themselves, so these work without exporting anything:

```dotenv
BASE_URL=https://www.saucedemo.com
TAGS=@smoke and not @wip     # empty = all scenarios
SCREENSHOTS=every            # every | failed | off
ALLURE_REPORT=open           # open | generate | off (CI=true never opens)
HEADED=0
PARALLEL=1
RETRIES=0
```

A shell value overrides `.env`, e.g. `TAGS=@regression npm test`. Ask the user to add new keys; never read `.env` yourself.
