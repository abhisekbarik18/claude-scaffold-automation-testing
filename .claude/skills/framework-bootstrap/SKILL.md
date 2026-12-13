---
name: framework-bootstrap
description: Create the Cucumber.js and Playwright TypeScript framework when its configuration or support files are missing, or when the user runs /bootstrap.
---

# Framework bootstrap

## Preconditions

- Require Node.js 18 or newer. If unavailable, stop and explain the requirement.
- Bootstrap only when needed. The script preserves existing files.

## Procedure

1. Run `bash .claude/skills/framework-bootstrap/scripts/bootstrap.sh`.
2. The script does the following:
   - installs Cucumber, Playwright, TypeScript 5, ts-node, Node types, dotenv, ExcelJS, Allure 3 (`allure`, `allure-cucumberjs`, `allure-js-commons`), and a pinned `@playwright/mcp`;
   - installs Chromium for both the test runner and the MCP;
   - copies templates without overwriting;
   - creates `.env` from `.env.example`;
   - adds npm scripts;
   - runs the typecheck and step gate.
3. If the user gave a base URL, set `BASE_URL` in `.env` using Edit. Do not read or print other secrets.
4. Verify with `npm run typecheck`, `npm run test:dry`, and `npm run mcp:check`.
5. Make sure `.mcp.json` matches the config in `mcp-browser-setup` (`node` + local `cli.js`, not `npx`). Tell the user to restart Claude Code so the `playwright` server connects.

TypeScript must stay on version 5.x: ts-node is incompatible with TypeScript 6/7.

## Generated project layout

| Path | Responsibility |
|---|---|
| `cucumber.js` | Loads `.env`; feature/support paths, reporters (incl. `allure-cucumberjs`), dry profile, and `TAGS`, `PARALLEL`, `RETRIES` settings |
| `.mcp.json` | Playwright MCP server for exploration/healing (headed Chromium) |
| `features/` | User-owned Gherkin scenarios |
| `src/support/world.ts` | `CustomWorld`: browser page, PageManager, data resolver, scenario state |
| `src/support/hooks.ts` | Named browser/context lifecycle hooks, per-step screenshots (`AfterStep`, `SCREENSHOTS`), and failure evidence (traces, console, network) |
| `src/pages/` | `BasePage`, `PageManager`, and page objects |
| `src/steps/` | Generic `common.steps.ts` and feature/domain step definitions |
| `src/utils/` | Environment, JSON/Excel readers, test-data resolver, logger, data paths |
| `scripts/run-tests.js` | Run Cucumber, write summary reports, then generate/open Allure (`ALLURE_REPORT`) |
| `scripts/check-mcp.js` | `npm run mcp:check`: Playwright MCP preflight (config, pinned package, browser build, live tools/list) |
| `scripts/find-scenario.js` | `npm run scenario:find -- "<title>"` resolves a title to `{file,line,name}`; `npm run test:scenario -- "<title>"` runs only it |
| `scripts/generate-from-manifest.js`, `scripts/paths.js` | `npm run generate`: manifest → page objects (never overwrites); `paths.js` is the single source for `artifacts/` and `reports/` paths |
| `scripts/validate-manifest.js` | `npm run manifest:validate`: manifest schema check plus the fabrication guard |
| `scripts/check-steps.js` | Fail on undefined or ambiguous steps |
| `scripts/examples-from-data.ts` | Generate a Gherkin Examples table from Excel/JSON |

Edit generated project files for project-specific changes, not the templates. Remove example files only after real equivalents exist.
