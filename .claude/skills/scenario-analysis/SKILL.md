---
name: scenario-analysis
description: Parses user-provided Gherkin (Scenarios, Scenario Outlines, Backgrounds) into a scenario plan — the unique step catalogue, the pages/states/elements the steps imply, and an ordered walkthrough — so the app can be explored ONCE. Use before any exploration, page-object or step-definition work.
---

# Scenario analysis

## Purpose and boundaries

Read the requested `.feature` files and create `.claude/artifacts/plan/scenario-plan.json`. Do not open the browser. If the user pasted Gherkin in chat, save it to `features/<slug>.feature` exactly as provided.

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
7. Reuse existing work. Compare the plan with `.claude/artifacts/exploration/manifest.json` and `src/steps/**`. Mark existing pages, states, elements, and definitions as `covered: true`; only uncovered items should trigger new work.

## Output shape

```json
{
  "features": [{ "file": "features/login.feature", "scenarios": [
    { "name": "…", "outline": true, "tags": ["@smoke"], "steps": [{ "keyword": "Given", "text": "…", "line": 6 }] } ] }],
  "steps": [{ "kind": "Given|When|Then", "expression": "I log in as {string} with password {string}",
              "intent": "action", "examples": ["features/login.feature:7"], "dataTable": false, "docString": false,
              "page": "Login", "covered": false }],
  "pages": [{ "name": "Login", "pathHint": "/login", "statesNeeded": ["default","validation-error","invalid-credentials"],
              "elementsNeeded": ["email field","password field","Sign in button","error message"], "covered": false }],
  "walkthrough": [{ "n": 1, "page": "Login", "do": "open /login; capture default", "destructive": false }],
  "dataNeeds": ["USER_NAME","USER_PASSWORD"],
  "questions": []
}
```

## Gherkin guidance

You may suggest declarative steps (for example, “When I log in…”) over click-by-click steps, one behavior per scenario, and Outlines for data variations. Never enforce these suggestions by rewriting the user's feature text. For test data, see `test-data-utilities` and its `{{env.X}}`, `{{json:…}}`, and `{{excel:…}}` tokens.
