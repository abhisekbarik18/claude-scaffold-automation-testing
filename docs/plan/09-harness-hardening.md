# Chunk 09 — Harness hardening (skills review follow-up)

Source: the skills review of 2026-12-13. Items are numbered as in that review.

## Changes
| # | Problem | Fix |
|---|---|---|
| 1 | `manifest:validate` ignored `scenarioPlans` | Checks every scenario plan; plans still `planned`/`awaiting-exploration` only warn, explored plans must be fully bound |
| 2 | Plan had no schema; three shapes in one file | `scripts/validate-plan.js` (`npm run plan:validate`); `scenario-analysis` documents one `scenarioPlans` entry shape with `status` and `buildGaps[]`; TC_12 normalised to `feature` |
| 3 | `artifacts/` could be wiped or replaced | `PreToolUse` hook `.claude/hooks/guard-artifacts.mjs` blocks writes that drop pages/plans, break JSON, or recreate a file git still tracks; `npm run artifacts:backup` snapshots before stages |
| 4 | Healer and explorer both owned the manifest | Explorer owns pages/states; healer may only patch existing elements, with a `-heal.png` screenshot, a `healPatches[]` entry and `manifest:validate` |
| 5 | Healer ran `npm test -- --name` (TAGS still applied) | Uses `npm run test:scenario`, checks `total: 1`; auto-heal hook now also fires on env-prefixed commands and never on `test:unit` |
| 6 | Shell `mcp:check` passed while the session was disconnected | `/automate`, `/explore`, `mcp-browser-setup`, healer: load `mcp__playwright__browser_navigate` via ToolSearch before delegating |
| 7 | Raw `data-test` CSS in pages; lint too weak | `selectors.setTestIdAttribute(TEST_ID_ATTRIBUTE)` in `hooks.ts` (project sets `data-test` in `cucumber.js`); pages and manifest use `getByTestId`; lint adds raw test-id CSS, `.first()`, `page.evaluate`, `waitForSelector`, 10s+ timeouts |
| 8 | Lint only ran on Write/Edit | `node .claude/hooks/lint-locators.mjs --all` runs inside `npm run test:dry`; `lint-ignore` needs a 10+ character reason |
| 9 | Builder reviewed its own code | `/automate` runs an independent `general-purpose` review on `git diff`, findings sent back once |
| 10 | Templates drifted silently | `scripts/check-templates.js` (`npm run templates:check`) |
| 11 | Duplicate mapping / report tables | Mapping only in `manifest-to-code`; Allure contents only in `allure-reporting` |
| 12 | Weak skill triggers | `app-exploration`, `test-healing` descriptions gained "Use when…" |
| 13 | No step-collision guidance | "Avoid collisions" section in `step-definition-generation` |
| 14 | BUILD-GAPs lived only in ignored `reports/` | `buildGaps[]` in the committed plan; `reports/BUILD_GAPS.md` is a rendered copy |
| 15 | No tests for scripts/hooks | `tests/unit/*.test.js` (`npm run test:unit`, 14 tests, node:test) |
| extra | `test:dry` inherited `.env` `TAGS`, so filtered-out scenarios were never step-checked (TC_12 was invisible) | `check-steps.js` runs the dry run with `TAGS=''` |
| 16 | Vague `Then` steps | `scenario-analysis` rule: assert what exploration captures live; record in `decisions` |

## Verified
- `npm run test:unit`: 14/14 pass (guard, lint, auto-heal regex, find-scenario, validate-plan).
- `npm run typecheck`, `plan:validate`, `manifest:validate`, `templates:check`: pass. `test:dry`: lint clean; only the unexplored TC_10/TC_12 steps are undefined.
- NAVIGATION_TC_01, AUTHENTICATION_TC_01 and TC_08 pass with `getByTestId`.

## Not covered
- The guard hook does not see Bash writes (`sed`, `cp`); `artifacts:backup` and git are the fallback.
- `TEST_ID_ATTRIBUTE` could not be added to `.env.example` (reading `.env*` is denied); it is set in `cucumber.js` instead.

## Execute prompt
```
Apply docs/plan/09-harness-hardening.md: add validate-plan, guard-artifacts hook, backup-artifacts, check-templates,
unit tests, lint --all in test:dry, setTestIdAttribute, and the skill/agent/command edits. Then run
npm run test:unit, npm run typecheck, npm run test:dry, npm run plan:validate, npm run manifest:validate, npm run templates:check.
```
