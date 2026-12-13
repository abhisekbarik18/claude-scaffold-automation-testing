---
name: app-exploration
description: Explore the app once from the scenario plan and produce a complete manifest with verified locators, actions, and step bindings. Use when the plan has uncovered pages or states, for /explore, or in /automate after scenario analysis.
---

# App exploration

## Goal

Capture every planned page, state, and element in one browser pass. The manifest is the source of truth for code generation. Only `test-healing` may revisit the app, and then only to inspect a failing locator.

## Before opening the browser

- If `artifacts/exploration/manifest.json` is missing but git tracks it, stop and report it; never start a new manifest (the `guard-artifacts` hook blocks it too).
- Run the `mcp-browser-setup` preflight: `npm run mcp:check`, then `browser_navigate` to `BASE_URL` and take a snapshot. If it fails, return `BLOCKED: Playwright MCP unavailable` and write nothing. A manifest that was not captured in a live browser is worse than none, because code generation trusts it blindly.
- Read `artifacts/plan/scenario-plan.json`. If it is missing, run `scenario-analysis` first.
- Explore only items marked `covered: false`. If all items are covered, stop.
- Use `USER_NAME` and `USER_PASSWORD` from the environment. Never print credentials. Mark missing credentials as `unresolved`; do not guess.

## Capture procedure

1. Navigate to `BASE_URL` and follow the plan's walkthrough in order.
2. Take one snapshot per required state. From it, record every planned element and all interactive controls on that page, so later scenarios do not require another visit.
3. Trigger each planned next state (for example, empty-form validation or invalid credentials) and capture it once. Do not return to a captured state to collect missed details; record gaps as `unresolved`.
4. Record actions as ordered element interactions and their destination. Capture network requests for the main page action and existing console errors.
5. Choose locators using `locator-strategy`. When the only stable hook is the app's test-id attribute, record `getByTestId('<id>')`, never raw `locator('[data-test=…]')` CSS (the lint hook rejects it in page objects). Count matches in the captured state. Set `unique: true` only for one match; otherwise scope to a semantic container and count again. If still ambiguous, set `unique: false` and explain why.
6. Save a screenshot to `reports/exploration/<page>-<state>.png` (`browser_take_screenshot` with `filename`), and add the path to `pages[].screenshots`.
7. Save the manifest after each page. Merge into the existing `manifest.json`, keeping pages that are already captured. Never create per-feature manifest files. Add a `stepBindings` entry for every plan step, mapping it to a page and action, element, or assertion.
8. Before closing, check every planned page, state, element, walkthrough step, and binding. Capture it or list it under `unresolved` with a reason. Set `status: "complete"` only when all items are captured or explained.
9. Set the plan's `scenarioPlans.<name>.status` to `explored`, then run `npm run manifest:validate` (it only enforces full step binding for explored plans). Fix every error it prints; it rejects missing screenshots, missing `session`, snapshot refs in locators, and unbound plan steps.
10. Close the browser.

## Worked example: snapshot to manifest element

Snapshot excerpt (Login, state `default`):
```
- textbox "Username" [ref=e12]
- textbox "Password" [ref=e13]
- button "Login" [ref=e14]
```
Manifest elements (drop the refs, and keep the role and accessible name):
```json
{ "key": "usernameInput", "kind": "input", "role": "textbox", "name": "Username", "testId": "username",
  "locator": "getByRole('textbox', { name: 'Username' })", "unique": true, "states": ["default"] },
{ "key": "loginButton", "kind": "button", "role": "button", "name": "Login", "testId": "login-button",
  "locator": "getByRole('button', { name: 'Login' })", "unique": true, "states": ["default"] }
```
Record `testId` when the app exposes one (`data-testid`/`data-test`). It is the healer's fallback if roles drift.

Triggering a state: click `loginButton` with empty fields, then snapshot. The new error text is captured under state `validation-error` with its exact text, and saved as screenshot `login-validation-error.png`.

## Safety and scope

- Do not submit destructive actions (such as delete, pay, or send) unless the plan or user confirms the environment is safe. Run them last.
- Stop if blocked by MFA, CAPTCHA, or missing credentials; record what is needed.
- Do not edit `src/` or `features/`.

## Manifest shape

Write `artifacts/exploration/manifest.json`:

```json
{
  "status": "complete", "capturedAt": "2026-12-13T14:05:31.204Z", "baseUrl": "https://…",
  "session": { "tool": "playwright-mcp@0.0.86", "browser": "chromium", "headed": true },
  "pages": [{
    "name": "Login", "className": "LoginPage", "path": "/login", "authRequired": false,
    "readyIndicator": { "key": "heading", "locator": "getByRole('heading', { name: 'Sign in' })" },
    "frames": [],
    "screenshots": ["reports/exploration/login-default.png", "reports/exploration/login-invalid-credentials.png"],
    "states": ["default", "validation-error", "invalid-credentials"],
    "elements": [
      { "key": "emailInput", "kind": "input", "role": "textbox", "name": "Email",
        "locator": "getByLabel('Email')", "unique": true, "container": null, "states": ["default"] },
      { "key": "errorBanner", "kind": "text", "role": "alert", "name": "",
        "locator": "getByRole('alert')", "unique": true, "states": ["invalid-credentials"], "text": "Invalid credentials" }
    ],
    "actions": [
      { "name": "login", "params": ["email", "password"],
        "sequence": ["fill emailInput <- email", "fill passwordInput <- password (sensitive)", "click signInButton"],
        "navigatesTo": "Dashboard" }
    ],
    "getters": [{ "name": "errorMessage", "element": "errorBanner", "returns": "string" }],
    "network": [{ "action": "login", "request": "POST /api/login", "status": 401 }],
    "notes": []
  }],
  "components": [{ "name": "Header", "className": "HeaderComponent", "root": "getByRole('banner')", "elements": [] }],
  "stepBindings": [{ "step": "I log in as {string} with password {string}", "page": "Login", "action": "login" }],
  "unresolved": [{ "item": "MFA code field", "reason": "requires OTP not provided" }]
}
```
