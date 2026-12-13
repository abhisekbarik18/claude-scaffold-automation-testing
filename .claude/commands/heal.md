---
description: Run scenarios, diagnose failures, fix them (max 3 loops), then report
argument-hint: [scenario title | feature file | --tags @smoke]
---
Use `test-runner-healer` on `$ARGUMENTS` (default: all). For a scenario title, run and re-run with `npm run test:scenario -- "<title>"` (ignores `TAGS`/`@wip`). Afterwards run `report-analyst`. Show final counts and suspected app defects.
