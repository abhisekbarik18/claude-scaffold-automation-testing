---
name: test-healing
description: Run Cucumber tests, diagnose failures from evidence, and fix locator, timing, data, or step issues. Only skill allowed to inspect a failing browser state.
---

# Test healing

## Repair loop

Allow at most three repair attempts per failing scenario.

1. Run only the failed scenario or line with retries disabled:
   `npm test -- --name "<scenario name>"` or `npm test -- features/x.feature:LINE`; set `RETRIES=0`.
2. Review `reports/summary.md`, relevant `reports/logs/run.log` lines, screenshots and attachments in the HTML report, and traces in `reports/traces/`.
3. Classify the failure and make the narrowest evidence-based fix:

| Failure | Evidence and response |
|---|---|
| Undefined or ambiguous step | Follow `step-definition-generation`; never edit the feature. |
| Build gap | For a pending `// BUILD-GAP` in `reports/BUILD_GAPS.md`, inspect only the needed state with one snapshot. Add the supported locator/action to both the page object and manifest, replace the pending step, then remove the resolved gap. |
| Locator drift | For strict-mode or not-found errors, navigate directly to the failing state and take one snapshot. Update that locator in both the page object and manifest. Do not inspect other pages or elements. |
| Timing | Wait for a readiness signal (`waitUntilLoaded`, web-first `expect`, or `page.waitForResponse`). Never use `waitForTimeout`. |
| Test data | Fix duplicate, stale, or order-dependent data with generated values such as `{{uuid}}` or `{{random.email}}`, and independent `Given` setup. |
| Environment | For a 5xx or navigation timeout, retry once. If it persists, stop and report it. |
| App defect | Do not change the feature or assertion. Report evidence. Add `@bug` and `@wip` only with the user's agreement. |

4. After a fix, rerun the scenario, its feature, then the full suite once.
5. After three failed attempts, stop. Leave the failure intact and report evidence and likely causes.

## Non-negotiable rules

- Never delete scenarios or steps, weaken assertions, or use `.first()`/`force: true` to hide a failure.
- Do not raise global retries to conceal flakiness.
- Log each repair in `reports/HEAL_LOG.md`: scenario, failure class, changed file, and result.
- Only the healer may reopen the browser, and only for one targeted failing state.

## Automatic healing

- In Claude Code, `.claude/hooks/auto-heal-trigger.mjs` checks `reports/summary.json` after `npm test` or `cucumber-js`. On failure, continue as the healer without asking the user or delegating to yourself.
- The hook stops after the same failure set appears three times or ten total triggers. On `AUTO-HEAL LIMIT REACHED`, stop, run `report-analyst`, and report remaining failures. A green run resets `.claude/artifacts/heal-state.json`.
- Outside an interactive session, `npm run test:autoheal` runs the suite and invokes `claude -p` for up to `HEAL_ATTEMPTS` (default: 3).
