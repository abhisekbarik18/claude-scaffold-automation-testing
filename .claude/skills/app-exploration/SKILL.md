---
name: app-exploration
description: Explore the app once from the scenario plan and produce a complete manifest with verified locators, actions, and step bindings.
---

# App exploration

## Goal

Capture every planned page, state, and element in one browser pass. The manifest is the source of truth for code generation. Only `test-healing` may revisit the app, and then only to inspect a failing locator.

## Before opening the browser

- Read `.claude/artifacts/plan/scenario-plan.json`. If it is missing, run `scenario-analysis` first.
- Explore only items marked `covered: false`. If all items are covered, stop.
- Use `USER_NAME` and `USER_PASSWORD` from the environment. Never print credentials. Mark missing credentials as `unresolved`; do not guess.

## Capture procedure

1. Navigate to `BASE_URL` and follow the plan's walkthrough in order.
2. Take one snapshot per required state. From it, record every planned element and all interactive controls on that page, so later scenarios do not require another visit.
3. Trigger each planned next state (for example, empty-form validation or invalid credentials) and capture it once. Do not return to a captured state to collect missed details; record gaps as `unresolved`.
4. Record actions as ordered element interactions and their destination. Capture network requests for the main page action and existing console errors.
5. Choose locators using `locator-strategy`. Count matches in the captured state. Set `unique: true` only for one match; otherwise scope to a semantic container and count again. If still ambiguous, set `unique: false` and explain why.
6. Save a screenshot to `.claude/artifacts/exploration/<page>-<state>.png`.
7. Save the manifest after each page. Add a `stepBindings` entry for every plan step, mapping it to a page and action, element, or assertion.
8. Before closing, check every planned page, state, element, walkthrough step, and binding. Capture it or list it under `unresolved` with a reason. Set `status: "complete"` only when all items are captured or explained.
9. Close the browser.

## Safety and scope

- Do not submit destructive actions (such as delete, pay, or send) unless the plan or user confirms the environment is safe. Run them last.
- Stop if blocked by MFA, CAPTCHA, or missing credentials; record what is needed.
- Do not edit `src/` or `features/`.

## Manifest shape

Write `.claude/artifacts/exploration/manifest.json`:

```json
{
  "status": "complete", "capturedAt": "ISO-8601", "baseUrl": "https://…",
  "pages": [{
    "name": "Login", "className": "LoginPage", "path": "/login", "authRequired": false,
    "readyIndicator": { "key": "heading", "locator": "getByRole('heading', { name: 'Sign in' })" },
    "frames": [],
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
