---
name: page-object-derivation
description: Generates Playwright page objects/components OFFLINE from artifacts/exploration/manifest.json and registers them in PageManager. Use after exploration is complete. Does not open the browser.
---

# Page-object derivation

Generate page objects and components from the exploration manifest. Do not open the browser or infer missing app behavior. If the manifest lacks a required fact, report a build gap for `test-healing`.

`npm run generate` produces the baseline classes. The field-to-code mapping lives in one place: `manifest-to-code`. This skill holds the rules for what the generator cannot do (frames, components, non-unique elements) and for reviewing its output.

The `automation-builder` creates page objects and step definitions together in one pass. See `step-definition-generation` for step rules.

## Hand-written parts

| Manifest data | Code |
|---|---|
| `frames[]` | `readonly <name> = page.frameLocator(...)`; define contained element locators under it |
| `components[]` | `src/components/<Name>Component.ts` receives a root `Locator`; pages compose components |
| `unique: false` elements | A key-based accessor such as `rowFor(name)` scoped to a container |
| Action that downloads a file | Return `this.clickAndDownload(locator, what)` (a `Download`); the step attaches it with `this.attachDownload` (`allure-reporting`) |

## Implementation rules

- Copy locators exactly from the manifest. They were selected using `locator-strategy`; never guess or silently replace them.
- For `unique: false`, scope to a container or add a key-based accessor such as `rowFor(name)`. Never use `.first()` to hide ambiguity.
- Name methods for user intent (`login`, `searchFor`, `addToCart`). Add one concise JSDoc line per method.
- If an action navigates, return the destination page object and await `waitUntilLoaded()`.
- Register each page in `src/pages/PageManager.ts` at `// <pages:imports>` and `// <pages:getters>`. Preserve markers; use the existing lazy-getter pattern.
- Keep Gherkin wording and scenario assertions out of page objects. `Then` steps own assertions.
- Fix locator-lint feedback; do not bypass the hook.

- Never use `page.evaluate` to click/fill, `page.waitForSelector` with raw CSS, or per-call timeouts above the defaults. Use the `BasePage` helpers and web-first `expect`.

## Example: manifest page to class

Manifest (abridged): `{ "className": "LoginPage", "path": "/", "readyIndicator": { "locator": "getByRole('button', { name: 'Login' })" }, "elements": [usernameInput, passwordInput, loginButton, errorBanner], "actions": [{ "name": "login", "sequence": ["fill usernameInput <- username", "fill passwordInput <- password (sensitive)", "click loginButton"], "navigatesTo": "Inventory" }], "getters": [{ "name": "errorMessage", "element": "errorBanner" }] }`

```ts
import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { InventoryPage } from './InventoryPage';

/** Login page — generated from manifest (Login). */
export class LoginPage extends BasePage {
  readonly path = '/';
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorBanner: Locator;
  protected readonly readyIndicator: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByRole('textbox', { name: 'Username' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorBanner = page.getByTestId('error');
    this.readyIndicator = this.loginButton;
  }

  /** Log in; resolves when the inventory page has loaded. */
  async login(username: string, password: string): Promise<InventoryPage> {
    await this.fill(this.usernameInput, username, 'username');
    await this.fill(this.passwordInput, password, 'password', { sensitive: true });
    await this.click(this.loginButton, 'login');
    const next = new InventoryPage(this.page);
    await next.waitUntilLoaded();
    return next;
  }

  /** Visible error text. */
  async errorMessage(): Promise<string> { return (await this.errorBanner.textContent())?.trim() ?? ''; }
}
```

## Completion check

`npm run typecheck` passes, and every manifest page/component has its class and required PageManager registration.
