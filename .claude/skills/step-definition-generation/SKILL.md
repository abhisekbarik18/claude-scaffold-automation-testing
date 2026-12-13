---
name: step-definition-generation
description: Generates Cucumber step definitions (TypeScript) for the lines of user-provided features using scenario-plan.json, the exploration manifest, and existing steps; reuses existing steps, keeps steps thin, and gates on zero undefined/ambiguous steps. Used by automation-builder in the same pass that creates the page objects.
---

# Step-definition generation

Generate step definitions in the same pass as page objects. Do not start a separate generation round.

## Inputs

- `artifacts/plan/scenario-plan.json`: unique planned steps.
- `artifacts/exploration/manifest.json`: `stepBindings`, actions, and getters.
- Existing `src/steps/**` and page objects in `src/pages`.

## Procedure

1. For each uncovered step, search existing definitions and reuse a match. Never create duplicates. If needed, broaden a compatible expression with optional text `(the )` or alternatives `(click|press)` instead of adding a near-duplicate that could be ambiguous.
2. Put app-agnostic definitions in `common.steps.ts`; put feature-specific definitions in `src/steps/<feature-slug>.steps.ts`. Shared domain steps may use `<domain>.steps.ts`.
3. Match the user's feature wording with a Cucumber expression. Example:
```ts
import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { CustomWorld } from '../support/world';

When('I log in as {string} with password {string}', async function (this: CustomWorld, user: string, pass: string) {
  await this.pages.loginPage.login(await this.data(user), await this.data(pass));
});

Then('I should see the error {string}', async function (this: CustomWorld, text: string) {
  expect(await this.pages.loginPage.errorMessage()).toContain(await this.data(text));
});
```

Data table example (feature: `Then the following menu items should be displayed:` + `| All Items |` rows):
```ts
Then('the following menu items should be displayed:', async function (this: CustomWorld, table: DataTable) {
  const expected = table.raw().map(([item]) => item);
  expect(await this.pages.inventoryPage.menuItemNames()).toEqual(expect.arrayContaining(expected));
});
```
(`import type { DataTable } from '@cucumber/cucumber'`. The page object returns the data; the step asserts.)

## Avoid collisions

Cucumber expressions are case-sensitive and must match exactly one definition.
- Same intent, different case or article: widen the existing expression instead of adding one. Example: `the user is on the (sauce demo|Sauce Demo) login page` covers both spellings.
- Same words, different parameter: `…login page` and `…login page {string}` are two distinct expressions; both may exist, but never let an optional group make them overlap.
- Before adding a step, run `npm run test:dry`; "ambiguous" means two expressions match one line. Fix by narrowing, never by deleting a step another scenario uses.

## Rules

- Use `function`, not an arrow, so Cucumber can bind `this` to `CustomWorld`. The lint hook rejects arrows.
- Keep each step thin (1–5 lines). Call the page-object action/getter named by `stepBindings`.
- Keep locators out of steps. Do not call `getBy…` or `locator()` there. Assertions may use a page object's exposed `readonly` locator.
- Resolve every `{string}` with `await this.data(arg)` so environment, JSON, Excel, and generated-value tokens work.
- Put assertions in `Then`; use `Given` and `When` for setup and actions.
- Supported parameters: `{string}`, `{int}`, `{float}`, `{word}`; use `dataTable.hashes()` for tables and a trailing `string` parameter for docstrings.
- Store cross-step state in `this.scenario.<key>`, not module variables; scenarios may run in parallel.
- Create the page-object method and step together. If the manifest does not support a step, emit a pending step with a `// BUILD-GAP: <missing evidence>` comment and add `{ "step", "missing", "status": "open", "source": "builder" }` to that scenario plan's `buildGaps[]` (committed; `reports/BUILD_GAPS.md` is only a rendered copy). The healer resolves it with one targeted inspection.
- Never edit feature files to fit a step. Adapt the step expression to the user's wording.

## Gate

Before running scenarios, pass both `npm run typecheck` and `npm run test:dry`. The step check must report exactly one definition for every feature step. Fix and rerun the gate if any step is undefined or ambiguous.
