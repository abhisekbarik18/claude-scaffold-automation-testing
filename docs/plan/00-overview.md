# Scaffold Enhancement Plan — Overview

Role: automation architect. Scope: the Claude Code harness in `.claude/` (agents, skills, commands, hooks), the Cucumber + Playwright framework it generates, and the reporting pipeline.

## Goals
1. Exploration really launches a (headed) browser through Playwright MCP — and refuses to fabricate when it can't.
2. Allure: a screenshot on every step, no blank hook rows, report generated (and opened) after every run.
3. Every agent/skill reviewed against best practice: clear ownership, failure/blocked formats, worked examples, no duplicated rules.
4. Run controls (tags, screenshots, report mode) driven from `.env`.

## Decisions (confirmed with the user)
| Topic | Decision |
|---|---|
| Explorer browser | Headed, bundled Playwright Chromium |
| Allure | Allure 3 (`allure` npm, no Java); remove `allure-commandline` |
| Run controls | From `.env` (`TAGS`, `SCREENSHOTS`, `ALLURE_REPORT`, …); shell overrides |
| Step screenshots | Every step by default, `SCREENSHOTS=every|failed|off`, failures full-page |
| New skills | `allure-reporting`, `mcp-browser-setup` |
| Plan location | `docs/plan/` |

## Current-state map
| Layer | Files | Role |
|---|---|---|
| Commands | `automate`, `explore`, `steps`, `heal`, `report`, `bootstrap` | Orchestrate phases |
| Agents | `scenario-analyst` → `app-explorer` → `automation-builder` → `test-runner-healer` → `report-analyst`; `framework-architect` | Execute one phase each |
| Skills | 11 existing + 2 new | Define "how" |
| Hooks | `lint-locators.mjs` (PostToolUse Write/Edit), `auto-heal-trigger.mjs` (PostToolUse Bash) | Deterministic guards |
| Framework | `cucumber.js`, `src/support/{world,hooks}.ts`, `src/pages`, `src/steps`, `scripts/*` | Runtime |

## Findings (evidence)
| # | Finding | Evidence | Severity |
|---|---|---|---|
| F1 | Playwright MCP never connects on Windows | `.mcp.json` used bare `npx` → session shows `playwright (CONNECTION_CLOSED)` | Blocker |
| F2 | `@playwright/mcp@latest` + `--save-trace` | Flag removed in current MCP → server exits at start; unpinned version re-resolves every start | Blocker |
| F3 | MCP's Chromium build missing | MCP bundles playwright-core needing `chromium-1255`; only 1254 installed | Blocker |
| F4 | Explorer fabricated manifests | `manifest-navigation.json`: round `00:00:00.000Z` timestamp, wrong schema, no screenshots, side file | Critical |
| F5 | No per-step screenshots | `hooks.ts` attached a screenshot only in `After` on failure | Major |
| F6 | Blank hook rows in Allure | `allure-cucumberjs` names fixtures from `hook.name`; hooks were unnamed | Major |
| F7 | Allure never generated; CLI conflict | Both Allure 3 and Allure 2 (`allure-commandline`, needs Java — not installed) installed; scripts used v2 flags | Major |
| F8 | `TAGS` in `.env` ignored | `cucumber.js` read `process.env.TAGS` before anything loaded `.env` | Major |
| F9 | Auto-heal hook false positives | Regex matched any command *mentioning* `run-tests.js`/`cucumber-js` (e.g. `cp`) and incremented heal counters | Minor |
| F10 | Healed code masked a real failure | `InventoryPage.clickHamburgerMenu` clicked via `page.evaluate(document.querySelector…click())`; real cause = fabricated `data-test` menu locators | Major — fixed with live-verified role locators |
| F11 | Bootstrap templates out of sync | Templates lacked Allure reporter, `allure-js-commons` world helpers | Minor |

## Chunks
| File | Contents | Status |
|---|---|---|
| [01-mcp-browser-fix.md](01-mcp-browser-fix.md) | F1–F4 | Implemented |
| [02-allure-reporting.md](02-allure-reporting.md) | F5–F8 | Implemented |
| [03-agents-skills-audit.md](03-agents-skills-audit.md) | Per-file audit + changes, F9–F11 | Implemented |
| [04-new-skills.md](04-new-skills.md) | `mcp-browser-setup`, `allure-reporting` specs | Implemented |
| [05-verification-rollout.md](05-verification-rollout.md) | Gates, E2E checks, rollback, open items | Ready |
| [06-scenario-by-title.md](06-scenario-by-title.md) | `/automate <scenario title>` lookup + single-scenario run | Implemented |
| [07-evidence-on-all-outcomes.md](07-evidence-on-all-outcomes.md) | Screenshots/traces for pending, skipped, retried runs; "Not run" list | Implemented |
| [08-artifacts-and-codegen.md](08-artifacts-and-codegen.md) | Root `artifacts/`, evidence in `reports/`, `npm run generate` page-object generator | Implemented |
| [09-harness-hardening.md](09-harness-hardening.md) | Skills review fixes: plan schema, artifacts guard, lint, unit tests, MCP session check | Implemented |
| [10-jira-sync.md](10-jira-sync.md) | `@JIRA:<KEY>` tags → result comments via the Atlassian MCP, preview + approval | Implemented (posting untested) |

Each chunk ends with an **Execute prompt** you can paste into Claude Code to (re)apply that chunk on another copy of the scaffold.
