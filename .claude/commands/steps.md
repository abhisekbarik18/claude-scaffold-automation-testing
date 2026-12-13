---
description: Build page objects + step definitions for feature files in one pass (no browser; reuses existing steps)
argument-hint: [scenario title | feature file or folder, default features/]
---
1. If `$ARGUMENTS` is a scenario title (not a path), run `npm run scenario:find -- "<title>"` and plan that scenario only. Run `scenario-analyst` on `$ARGUMENTS` (default `features/`).
2. If `artifacts/exploration/manifest.json` is missing or doesn't cover the plan, tell the user to run `/automate` (or `/explore`) first — pages must be explored once before code can be generated.
3. Otherwise run `automation-builder` (page objects + steps together), including the `code-reviewer-architect` review before the gates. Show new vs reused counts, review findings, build gaps and gate results.
