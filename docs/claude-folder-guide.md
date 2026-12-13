# `.claude/` folder guide

What each part of the `.claude/` folder is, when Claude uses it, and which files it produces. For flow diagrams and current status, see [claude-folder-flow.md](claude-folder-flow.md).

## How Claude uses each part

| Part | When it loads | Role |
|---|---|---|
| `CLAUDE.md` (project root) | Always, every session | Hard rules, commands, workflow summary |
| `.claude/settings.json` | Always | Allow and deny permissions, hook wiring, enables the `playwright` MCP server |
| `.claude/commands/*.md` | When you type `/automate`, `/explore` and so on | The orchestrator script. It tells the main Claude which agents to call and in what order |
| `.claude/agents/*.md` | When a command delegates to one | A subagent with its own tools and a single job. It starts with no memory of the chat |
| `.claude/skills/*/SKILL.md` | When an agent or command loads or follows one | Reference rules for how to do a job. A skill does not run anything itself |
| `.claude/hooks/*.mjs` | Automatically, by the harness, after a tool call | Deterministic guards that do not depend on Claude remembering |
| `.claude/README.md` | Never automatically | Human documentation |

## Commands (entry points)

| Command | What it does |
|---|---|
| `/automate` | The whole pipeline. Accepts a feature file, a folder, pasted Gherkin or a scenario title |
| `/explore` | Plan and explore the live app. Writes no code |
| `/steps` | Build page objects and steps from an existing manifest. Opens no browser |
| `/heal` | Run scenarios, diagnose failures, fix them |
| `/report` | Write `reports/REPORT.md` from the latest run |
| `/bootstrap` | Create the Cucumber and Playwright framework skeleton |

A scenario title (for example `/automate EAT_SAUCE_DEMO_SHOPPING_CART_TC_10 - Verify cart total calculation`) is looked up in `features/` with `npm run scenario:find`. If nothing matches, the pipeline stops and lists the closest titles. It never invents Gherkin. A title run ignores `TAGS` and `@wip`.

## Agents

| Agent | Reads | Writes |
|---|---|---|
| `scenario-analyst` | `features/`, the manifest, `src/steps` | `artifacts/plan/scenario-plan.json`: step catalogue, pages and states needed, walkthrough, blocking questions |
| `app-explorer` | The plan, then the live app through the Playwright MCP | `artifacts/exploration/manifest.json` and screenshots in `reports/exploration/`. Refuses to write a manifest if the browser is unavailable |
| `automation-builder` | Manifest and plan | `src/pages/*`, `PageManager` registration, `src/steps/*`. Runs `npm run generate`, finishes the gaps, then typecheck and `test:dry`. No browser |
| `test-runner-healer` | Run results, traces, logs | Fixes to page objects or steps. The only agent allowed to reopen the browser, and only for a failing locator |
| `report-analyst` | `reports/summary.json`, logs | `reports/REPORT.md` |
| `framework-architect` | The repo | Framework skeleton: `cucumber.js`, `world.ts`, `hooks.ts`, scripts |

## Skills

| Group | Skills |
|---|---|
| Planning and exploring | `scenario-analysis`, `app-exploration`, `mcp-browser-setup`, `locator-strategy` |
| Building | `manifest-to-code`, `page-object-derivation`, `step-definition-generation`, `test-data-utilities`, `code-reviewer-architect` |
| Running and reporting | `test-healing`, `reporting-logging`, `allure-reporting` |
| Setup | `framework-bootstrap` (holds `bootstrap.sh` and the templates that create the project files) |

## Hooks

| Hook | Runs after | Behaviour |
|---|---|---|
| `lint-locators.mjs` | Write or Edit | Rejects bad locators in page objects. Claude must fix the cited lines |
| `auto-heal-trigger.mjs` | Bash | If the command ran tests and `reports/summary.json` shows failures, it tells Claude to hand off to `test-runner-healer`. It stops after the same failure set three times or 10 triggers in total, then asks for `report-analyst`. A green run resets `reports/heal-state.json` |

## What generates what

```
features/*.feature  (yours; never edited)
   │  scenario-analyst
   ▼
artifacts/plan/scenario-plan.json
   │  app-explorer (live browser)
   ▼
artifacts/exploration/manifest.json  +  reports/exploration/*.png
   │  npm run generate            │ automation-builder (by hand)
   ▼                              ▼
src/pages/*.ts + PageManager      src/steps/*.steps.ts
   │  npm test / npm run test:scenario
   ▼
reports/cucumber.json, summary.json, summary.md, traces/*.zip, allure-results
   │  scripts/run-tests.js            │ report-analyst
   ▼                                  ▼
reports/allure-report                 reports/REPORT.md
```

## Where files live

| Folder | Holds | In git |
|---|---|---|
| `features/` | Your Gherkin scenarios | Yes |
| `artifacts/` | `plan/scenario-plan.json` and `exploration/manifest.json`. Reusable by every scenario. New scenarios merge into them and never overwrite | Yes |
| `src/pages`, `src/steps` | Page objects and step definitions | Yes |
| `reports/` | Screenshots, traces, summaries, Allure output, heal state, MCP output | No (ignored) |

## Gates that stop bad output

- `npm run manifest:validate` rejects a fabricated or incomplete manifest.
- `npm run typecheck` and `npm run test:dry` reject broken code and undefined or ambiguous steps.
- The two hooks above guard locators and failing runs.
- The `playwright` MCP must be connected for exploration. If it is not, `/automate` stops with `BLOCKED` and writes no manifest.

## Commands you will use

| Command | Purpose |
|---|---|
| `npm test`, `npm run test:smoke` | Run scenarios and build the Allure report |
| `npm run test:scenario -- "<title>"` | Run one scenario by title |
| `npm run scenario:find -- "<title>"` | Resolve a title to file and line |
| `npm run generate` | Generate page objects from the manifest |
| `npm run manifest:validate` | Validate the manifest |
| `npm run mcp:check` | Check the Playwright MCP server |
| `npm run allure:generate`, `npm run allure:open` | Build or open the Allure report |
