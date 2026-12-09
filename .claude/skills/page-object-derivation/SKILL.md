---
name: page-object-derivation
description: Generates Playwright page objects/components OFFLINE from .claude/artifacts/exploration/manifest.json and registers them in PageManager. Use after exploration is complete. Does not open the browser.
---

# Page-object derivation

Generate page objects and components from the exploration manifest. Do not open the browser or infer missing app behavior. If the manifest lacks a required fact, report a build gap for `test-healing`.

The `automation-builder` creates page objects and step definitions together in one pass. See `step-definition-generation` for step rules.

## Manifest mapping

| Manifest data | Generated code |
|---|---|
| `pages[].className`, `path` | `src/pages/<ClassName>.ts` extends `BasePage`; define `readonly path` |
| `readyIndicator` | `protected readonly readyIndicator` |
| `elements[]` | `readonly <key>: Locator` initialized in the constructor from the manifest locator |
| `frames[]` | `readonly <name> = page.frameLocator(...)`; define contained element locators under it |
| `actions[]` | Async intent methods using `this.click`, `fill`, `select`, or `check`; preserve built-in logging/waits and mark secret input `{ sensitive: true }` |
| `getters[]` | Async getters for visible text/state; do not assert business outcomes here |
| `components[]` | `src/components/<Name>Component.ts` receives a root `Locator`; pages compose components |

## Implementation rules

- Copy locators exactly from the manifest. They were selected using `locator-strategy`; never guess or silently replace them.
- For `unique: false`, scope to a container or add a key-based accessor such as `rowFor(name)`. Never use `.first()` to hide ambiguity.
- Name methods for user intent (`login`, `searchFor`, `addToCart`). Add one concise JSDoc line per method.
- If an action navigates, return the destination page object and await `waitUntilLoaded()`.
- Register each page in `src/pages/PageManager.ts` at `// <pages:imports>` and `// <pages:getters>`. Preserve markers; use the existing lazy-getter pattern.
- Keep Gherkin wording and scenario assertions out of page objects. `Then` steps own assertions.
- Fix locator-lint feedback; do not bypass the hook.

## Completion check

`npm run typecheck` passes, and every manifest page/component has its class and required PageManager registration.
