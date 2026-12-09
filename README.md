# Claude Code scaffold — BDD (Cucumber.js + Playwright) automation

1. Copy `.claude/`, `.mcp.json`, `CLAUDE.md`, `.gitignore` into your project folder and open it in Claude Code (approve the `playwright` MCP server when prompted; Node ≥ 18).
2. Write scenarios in `features/*.feature` (Scenario or Scenario Outline), or paste them into the prompt.
3. Run: `/automate features/login.feature https://your-app.example.com`

```gherkin
@smoke
Feature: Login
  Scenario Outline: Login outcomes
    Given I open the "Login" page
    When I log in as "<user>" with password "<password>"
    Then I should see the message "<message>"
    Examples:
      | user                   | password                 | message             |
      | {{env.USER_NAME}}      | {{env.USER_PASSWORD}}    | Welcome             |
      | {{json:users.json#invalid.username}} | wrong      | Invalid credentials |
```

## What happens
```
features/*.feature
  → scenario-analyst   plan: unique steps, pages/states needed, walkthrough, questions
  → (you answer any questions — once, batched)
  → app-explorer       ONE pass in the live app via Playwright MCP → exploration/manifest.json
  → automation-builder    page objects + PageManager + step definitions in ONE pass (no browser;
                          reuse, no duplicates, code-reviewer-architect review, typecheck + step gate)
  → test-runner-healer    run → AUTO-HEAL loop (browser only for one failing locator)
  → report-analyst        reports/REPORT.md
```

The `.claude/` setup is modular: `CLAUDE.md` holds brief project-wide rules; commands orchestrate tasks; agents own bounded phases; skills hold detailed, on-demand procedures. See [.claude/README.md](.claude/README.md) before extending it.

## Data utilities (`src/utils`)
`Env` (.env, `.env.<TEST_ENV>`) · `JsonData` · `ExcelData` (.xlsx via exceljs) · `TestData` tokens usable in any step string:
`{{env.X}}` `{{json:users.json#admin.username}}` `{{excel:login.xlsx#Sheet1#TestCase=TC01#Password}}` `{{uuid}}` `{{random.email}}`.
Generate an Outline table from a sheet: `npx ts-node scripts/examples-from-data.ts login.xlsx Sheet1`.

## Auto-heal
- **In Claude Code:** a hook runs after every `npm test`. If scenarios fail, Claude is told "AUTO-HEAL attempt n/3" and starts the healer by itself. Same failures 3× (or 10 total) ⇒ it stops and reports.
- **Headless / CI / nightly:** `npm run test:autoheal` → run, on failure call `claude -p` to heal, re-run (`HEAL_ATTEMPTS`, default 3). Needs the Claude Code CLI installed and logged in.
- To reset the auto-heal counter manually, delete `.claude/artifacts/heal-state.json` (a green run also resets it).
- Heals fix locators, waits, test data and missing steps. App defects are reported, never masked; assertions and `.feature` files are never changed.

## Run manually
`npm test` · `npm run test:smoke` · `TAGS="@login and not @wip" PARALLEL=3 HEADED=1 npm test` · `npm run test:dry` (step gate)
Reports: `reports/cucumber.html`, `reports/summary.md`, `reports/REPORT.md`, `reports/logs/run.log`, `reports/traces/`.

## Notes
- TypeScript is pinned to 5.x (ts-node does not work with TS 6/7).
- Pin `@playwright/mcp@latest` in `.mcp.json` for reproducible runs.
- Only automate systems you're allowed to test; exploration is read-only unless you confirm the environment is safe.
