# Chunk 07 — Evidence on every outcome

Before: only passed steps (and `FAILED` steps) got a screenshot. Pending, skipped, undefined, ignored scenarios and retries had gaps.

## Changes
| File | Change |
|---|---|
| `src/support/hooks.ts` `AfterStep` | `FAILED`/`PENDING`/`AMBIGUOUS` steps get a full-page shot, even with `SCREENSHOTS=failed`. Counts `stepsRun`. |
| `src/support/hooks.ts` `After` | Any non-passed scenario: "state at stop" shot when steps were skipped, console errors, failed requests, trace. Trace name has `-attempt<N>` on retries. |
| `src/support/hooks.ts` `Before` | On error, attaches `before-hook-error.txt` and rethrows. |
| `src/support/world.ts` | `stepsRun` counter. |
| `scripts/run-tests.js` | `summary.md`/`summary.json` gain an Evidence table and a "Not run" list (from `find-scenario.js` `allScenarios()`); skipped for `--scenario` runs. |
| Templates | Mirrored: `hooks.ts`, `world.ts`, `run-tests.js`. |
| `allure-reporting` skill | "Evidence by outcome" table. |

## Not fixable
Undefined/ambiguous steps never execute, and ignored scenarios never open a browser, so no screenshot exists. They are reported, not faked.

## Verified (scratch feature, since removed)
- `SCREENSHOTS=failed`: failing scenario → failure shot + state-at-stop shot + trace; pending scenario → `PENDING_` shot + trace.
- `RETRIES=1`: two traces (`…zip`, `…-attempt2.zip`).
- Ignored scenarios listed with reason `@wip` or `filtered (TAGS)`.
- `npm run typecheck` clean.

## Execute prompt
```
Apply docs/plan/07-evidence-on-all-outcomes.md to hooks.ts, world.ts, scripts/run-tests.js and their bootstrap templates, then run npm run typecheck.
```
