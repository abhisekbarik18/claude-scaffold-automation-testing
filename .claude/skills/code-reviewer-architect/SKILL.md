---
name: code-reviewer-architect
description: Review generated Cucumber and Playwright code for correctness, reuse, maintainability, and framework fit. Use after generation and before typecheck or test gates.
---

# Code reviewer and architect

## Purpose

Review generated code against the scenario plan, exploration manifest, and existing framework. Catch concrete defects and unnecessary duplication before the code is accepted. Review only generated or directly affected files; do not audit the whole repository.

## Read first

1. `artifacts/plan/scenario-plan.json`
2. `artifacts/exploration/manifest.json`
3. Newly generated or changed files, plus the nearest related examples in `src/pages`, `src/components`, `src/steps`, and `src/support`
4. `git diff` when available; otherwise compare the task's changed-file list and current file contents

Do not read secrets or overwrite unrelated user changes. Do not open the browser; app facts come from the manifest.

## Review checklist

### Evidence and coverage

- Every generated page, component, locator, action, getter, and step has support in the manifest or existing framework.
- Each uncovered plan step is implemented or documented as a `BUILD-GAP`; reused steps are not duplicated.
- Feature wording and scenario intent remain unchanged.

### Framework correctness

- Page objects own locators, user actions, and state getters. Steps stay thin and call page-object methods.
- `Then` steps own scenario assertions. Page objects do not encode Gherkin or assert business outcomes.
- Steps use `function` with `this: CustomWorld`; `{string}` values pass through `await this.data(arg)`.
- New pages are registered at the existing `PageManager` markers. Imports, types, return values, and async calls are valid.
- Follow `locator-strategy`: use manifest-backed, unique, semantic locators. Do not add XPath, unstable selectors, unexplained `.nth()`, `.first()`, or `force: true`.
- Reuse existing helpers and patterns. Add an abstraction only when it removes real duplication or clarifies ownership.

### Reliability and safety

- Wait for a meaningful readiness signal; do not use fixed sleeps.
- No actionability bypasses: `page.evaluate(...click())`, `dispatchEvent`, `force: true`, or raw `document.querySelector` in page objects. No `page.waitForSelector` with raw CSS when a manifest locator exists; use `expect(locator).toBeVisible()`.
- New Cucumber hooks have a `name` (see `allure-reporting`).
- Do not hard-code credentials, log secrets, read `.env` directly, or introduce broad catches and silent fallbacks.
- Do not weaken assertions, change user features, bypass hooks, or modify unrelated files.
- Avoid unnecessary dependencies, casts, configuration, and speculative code.

## Fix and verify

1. Report each concrete finding with severity (`blocker`, `major`, `minor`), file/line, evidence, and a focused fix.
2. Fix findings that are caused by the generated code and fit the task. Do not make speculative refactors; leave unrelated or ambiguous issues unchanged and explain them.
3. Run `npm run typecheck` and `npm run test:dry`. Fix failures introduced by the generated code and rerun both gates until clean.
4. Do not run the full suite here; `test-runner-healer` owns scenario execution and failure repair.

## Completion

Return the reviewed files, fixes made, any remaining findings, and both gate results. If no issues remain, say so plainly. This review complements tests; it is not a claim of exhaustive correctness or a security audit.
