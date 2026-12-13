---
name: test-healing
description: Run Cucumber tests, diagnose failures from evidence, and fix locator, timing, data, or step issues. Only skill allowed to inspect a failing browser state. Use when a run fails, when the auto-heal hook fires, or for /heal.
---

# Test healing

## Repair loop

Allow at most three repair attempts per failing scenario.

1. Run only the failed scenario with retries disabled: `RETRIES=0 npm run test:scenario -- "<scenario name>" --allure=off`.
   This resolves the title and ignores `TAGS` and `@wip`. Do not use `npm test -- --name …`: `.env` `TAGS` still apply, so a `@wip` or untagged scenario runs 0 times and looks green. Check that `reports/summary.json` shows `total: 1`.
2. Review `reports/summary.md`, relevant `reports/logs/run.log` lines, screenshots and attachments in the HTML report, and traces in `reports/traces/`.
3. Classify the failure and make the narrowest evidence-based fix:

| Failure | Evidence and response |
|---|---|
| Undefined or ambiguous step | Follow `step-definition-generation`; never edit the feature. |
| Build gap | For an open gap in the plan's `buildGaps[]`, inspect only the needed state with one snapshot. Apply a manifest patch (below), add the locator/action to the page object, replace the pending step, and set the gap `status: "resolved"`. |
| Locator drift | For strict-mode or not-found errors, navigate directly to the failing state and take one snapshot. Apply a manifest patch (below) and update the page object. Do not inspect other pages or elements. |
| Timing | Wait for a readiness signal (`waitUntilLoaded`, web-first `expect`, or `page.waitForResponse`). Never use `waitForTimeout`. |
| Test data | Fix duplicate, stale, or order-dependent data with generated values such as `{{uuid}}` or `{{random.email}}`, and independent `Given` setup. |
| Environment | For a 5xx or navigation timeout, retry once. If it persists, stop and report it. |
| App defect | Do not change the feature or assertion. Report evidence. Add `@bug` and `@wip` only with the user's agreement. |

4. After a fix, rerun the scenario, its feature, then the full suite once.

## Manifest patches (the healer's only manifest write)

`app-explorer` owns new pages and states. The healer may only patch an element or action on a page/state that already exists:
1. Change only the affected `elements[]` / `actions[]` / `stepBindings[]` entries. Never remove a page or a scenario plan (the `guard-artifacts` hook blocks it).
2. Save one screenshot of the inspected state to `reports/exploration/<page>-<state>-heal.png` and add it to that page's `screenshots`.
3. Add `{ "element": "<key>", "reason": "<evidence>", "at": "<ISO time>" }` to the manifest's top-level `healPatches[]`.
4. Run `npm run manifest:validate`; fix every error before rerunning tests.
5. After three failed attempts, stop. Leave the failure intact and report evidence and likely causes.

## Non-negotiable rules

- Never delete scenarios or steps, weaken assertions, or use `.first()`/`force: true` to hide a failure.
- Never bypass actionability with `page.evaluate(() => el.click())`, `dispatchEvent('click')`, or raw `document.querySelector`. If Playwright says an element is not visible, not stable, or intercepted, find out why: an animation, an overlay, the wrong element, or an app defect.
  Example, wrong: `await page.evaluate(() => document.querySelector('[data-test="open-menu"]')?.click())`.
  Example, right: `await this.click(this.menuButton, 'open menu')`, and then `await expect(this.sideMenu).toBeVisible()`. If the menu still never shows, report an app defect with the `FAILED_*.png` screenshot and trace.
- Do not add long per-call timeouts (`{ timeout: 15000 }`) to make a step pass. Fix the readiness signal, or report it.
- Do not raise global retries to conceal flakiness.
- Log each repair in `reports/HEAL_LOG.md`: scenario, failure class, changed file, and result.
- Only the healer may reopen the browser, and only for one targeted failing state.

## Automatic healing

- In Claude Code, `.claude/hooks/auto-heal-trigger.mjs` checks `reports/summary.json` after `npm test` or `cucumber-js`. On failure, continue as the healer without asking the user or delegating to yourself.
- The hook stops after the same failure set appears three times or ten total triggers. On `AUTO-HEAL LIMIT REACHED`, stop, run `report-analyst`, and report remaining failures. A green run resets `reports/heal-state.json`.
- The hook fires only on commands that execute a run (`npm test`, `npm run test:smoke|test:allure|test:scenario`, `node scripts/run-tests.js`, `npx cucumber-js`), not on commands that merely mention them or on `test:dry` / `test:unit`.
- During heal loops, run with `--allure=off`. Only the final full run builds and opens the Allure report.
- Outside an interactive session, `npm run test:autoheal` runs the suite and invokes `claude -p` for up to `HEAL_ATTEMPTS` (default: 3).
