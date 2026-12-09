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
2. The script installs Cucumber, Playwright, TypeScript 5, ts-node, Node types, dotenv, and ExcelJS; installs Chromium; copies templates without overwriting; creates `.env` from `.env.example`; adds npm scripts; and runs the typecheck and step gate.
3. If the user gave a base URL, set `BASE_URL` in `.env` using Edit. Do not read or print other secrets.
4. Verify `npm run typecheck` and `npm run test:dry`.

TypeScript must stay on version 5.x: ts-node is incompatible with TypeScript 6/7.

## Generated project layout

| Path | Responsibility |
|---|---|
| `cucumber.js` | Feature/support paths, reporters, dry profile, and `TAGS`, `PARALLEL`, `RETRIES` settings |
| `features/` | User-owned Gherkin scenarios |
| `src/support/world.ts` | `CustomWorld`: browser page, PageManager, data resolver, scenario state |
| `src/support/hooks.ts` | Browser/context lifecycle and failure attachments (screenshots, traces, console, network) |
| `src/pages/` | `BasePage`, `PageManager`, and page objects |
| `src/steps/` | Generic `common.steps.ts` and feature/domain step definitions |
| `src/utils/` | Environment, JSON/Excel readers, test-data resolver, logger, data paths |
| `scripts/run-tests.js` | Run Cucumber and write summary reports |
| `scripts/check-steps.js` | Fail on undefined or ambiguous steps |
| `scripts/examples-from-data.ts` | Generate a Gherkin Examples table from Excel/JSON |

Edit generated project files for project-specific changes, not the templates. Remove example files only after real equivalents exist.
