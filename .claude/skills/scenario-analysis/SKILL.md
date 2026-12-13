---
name: scenario-analysis
description: Parses user-provided Gherkin (Scenarios, Scenario Outlines, Backgrounds) into a scenario plan — the unique step catalogue, the pages/states/elements the steps imply, and an ordered walkthrough — so the app can be explored ONCE. Use before any exploration, page-object or step-definition work.
---

# Scenario analysis

## Purpose and boundaries

Read the requested `.feature` files and create `artifacts/plan/scenario-plan.json`. Do not open the browser. If the user pasted Gherkin in chat, save it to `features/<slug>.feature` exactly as provided.

## Procedure

1. Read each target file, including its Background, Scenarios, Scenario Outlines, and Examples.
2. Convert each step to its Cucumber expression without changing feature text:
   - Quoted values become `{string}`; integers `{int}`; decimals `{float}`.
   - Outline placeholders such as `"<username>"` become `{string}`.
   - Mark attached tables with `dataTable: true` and docstrings with `docString: true`.
   - Deduplicate identical expressions and retain every source location in `examples`.
3. Classify each step as `navigation`, `action`, `assertion`, or `setup`.
4. Infer pages, states, and elements from the step intent:
   - Page references indicate pages.
   - Click, enter, and select actions indicate elements to capture and their likely roles.
   - Assertions indicate the element and state where it must be visible (for example, an error banner in `validation-error`).
   - Distinct error outcomes in Outline examples require distinct states.
5. Order a walkthrough that captures all required states with as few navigations as possible. Put destructive or irreversible actions last and mark them `destructive: true`.
6. Ask only questions that cannot be discovered from files or safely inferred: missing credentials, ambiguous pages, unknown safety of destructive actions, MFA, or CAPTCHA. Put all questions in `questions` for one batched user request.
7. Reuse existing work. Compare the plan with `artifacts/exploration/manifest.json` and `src/steps/**`. Mark existing pages, states, elements, and definitions as `covered: true`; only uncovered items should trigger new work. A step is reused only when an existing Cucumber expression matches the exact Gherkin text. Expressions are case-sensitive: `the user is on the sauce demo login page` does not match `…Sauce Demo login page {string}`.
8. Vague assertions. For a `Then` without a concrete value (for example "an appropriate error message"), plan to assert exactly what exploration captures live, and record that in `decisions`. Do not invent the expected text, and do not ask unless no live state could answer it.
9. Run `npm run plan:validate` and fix every error.

## Where the plan goes

`artifacts/plan/scenario-plan.json` is committed and shared by every scenario. Add or replace only your own entry under `scenarioPlans."<scenario name>"`; never remove other entries (the `guard-artifacts` hook blocks it). If the file is missing on disk but git tracks it, stop and report it; do not start a new file.

**Title run:** given `scenario: {file, line, name}`, plan only that scenario plus its `Background`. Its tags (for example `@wip`) do not exclude it.
**Feature run:** add one entry per scenario in the feature.

## Output shape (one entry)

```json
{
  "scenarioPlans": {
    "EAT_X_TC_12 - Accessing cart without authentication": {
      "feature": { "file": "features/shopping-cart.feature",
                   "scenarios": [{ "name": "EAT_X_TC_12 - Accessing cart without authentication", "outline": false, "tags": [],
                                   "steps": [{ "keyword": "Given", "text": "…", "line": 4 }] }] },
      "status": "awaiting-exploration",
      "steps": [{ "kind": "Then", "expression": "the user should see an appropriate error message",
                  "intent": "assertion", "examples": ["features/shopping-cart.feature:8"], "dataTable": false, "docString": false,
                  "page": "Login", "covered": false }],
      "pages": [{ "name": "Login", "pathHint": "/", "statesNeeded": ["unauthenticated-redirect"],
                  "elementsNeeded": ["error message banner"], "covered": false }],
      "walkthrough": [{ "n": 1, "page": "Login", "do": "fresh context; goto /cart.html; capture redirect + banner text", "destructive": false }],
      "dataNeeds": [],
      "questions": [],
      "decisions": ["'appropriate error message' = banner text exactly as captured live"],
      "buildGaps": []
    }
  }
}
```

Field rules (`plan:validate` enforces them): `kind` is `Given|When|Then`; `intent` is `navigation|action|assertion|setup`; `covered` is boolean; `status` moves `planned` → `awaiting-exploration` → `explored` (set by `app-explorer`) → `built` → `passing`. `buildGaps[]` entries are `{ step, missing, status: "open"|"resolved", source }`.

## Gherkin guidance

You may suggest declarative steps (for example, “When I log in…”) over click-by-click steps, one behavior per scenario, and Outlines for data variations. Never enforce these suggestions by rewriting the user's feature text. For test data, see `test-data-utilities` and its `{{env.X}}`, `{{json:…}}`, and `{{excel:…}}` tokens.
