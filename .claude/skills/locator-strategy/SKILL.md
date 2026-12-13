---
name: locator-strategy
description: Rules for choosing stable Playwright locators from an accessibility snapshot. Use whenever writing or reviewing locators in page objects or specs.
---

# Locator strategy

Choose a stable locator from the accessibility snapshot. Prefer the first option that is both meaningful and unique:

1. `getByRole(role, { name })` for buttons, links, headings, fields, tabs, dialogs, and rows.
2. `getByLabel` for labeled form fields.
3. `getByPlaceholder` only when there is no label.
4. `getByText` for static text. Use `{ exact: true }` if partial matches collide.
5. `getByTestId` when the app provides `data-testid`.
6. Scoped CSS only as a last resort, anchored to a semantic container (for example, `section.locator('.price')`).

## Make locators reliable

- Scope repeated controls to a semantic container. Example:
  `const card = page.getByRole('article').filter({ hasText: 'Pro plan' });`
  `card.getByRole('button', { name: 'Buy' })`
- For lists and tables, use a key-based method such as `rowFor(email)`, not a row index.
- For variable names, use a specific regular expression such as `{ name: /^Add to cart/i }`.
- If a locator matches multiple elements, narrow it. Do not use `.first()` to hide ambiguity; allow it only when duplicates are intentional and explain why.
- For localized apps, prefer test IDs or roles that do not depend on translated names.

## Test-id attribute

`getByTestId` reads `data-testid` by default. If the app uses another attribute (e.g. `data-test` on saucedemo), do not write raw CSS like `locator('[data-test="login-button"]')`. Configure the attribute once in `src/support/hooks.ts` `BeforeAll` with `selectors.setTestIdAttribute('data-test')` (from `@playwright/test`), and use `getByTestId('login-button')`. The manifest records `testId`, so a page object can switch without re-exploring.

## Avoid

XPath, `nth-child`, unexplained index-based `.nth()`, generated/hashed class names, text that changes per run, and `page.$`.

## Map snapshots to locators

`browser_snapshot` refs are session-specific. Never copy `ref=eNN` into code.

| Snapshot | Locator |
|---|---|
| `button "Sign in"` | `getByRole('button', { name: 'Sign in' })` |
| `textbox "Email"` | `getByLabel('Email')` or `getByRole('textbox', { name: 'Email' })` |
| `heading "Dashboard" [level=1]` | `getByRole('heading', { name: 'Dashboard', level: 1 })` |
| `link "About" [ref=e40]` inside `navigation` | `page.getByRole('navigation').getByRole('link', { name: 'About' })` |
| `row "jane@x.io Admin Edit"` | `rowFor(email)` → `page.getByRole('row').filter({ hasText: email })` |
| `button "Open Menu"` (icon only, no text) | `getByRole('button', { name: 'Open Menu' })`; the accessible name comes from aria-label/alt |
