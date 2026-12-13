# Chunk 06 — Automate a scenario by title

`/automate EAT_SAUCE_DEMO_SHOPPING_CART_TC_10 - Verify cart total calculation` finds that scenario in `features/` and runs the pipeline for it alone.

## Decisions (confirmed)
- The title is looked up in existing `features/*.feature`. No Gherkin is generated. No match: stop and list the closest titles.
- A title run ignores `TAGS` and `@wip`.

## Behaviour
| Piece | What it does |
|---|---|
| `scripts/find-scenario.js` | Parses features with `@cucumber/gherkin`. Match order: exact name, ID before ` - `, substring. Prints `{file,line,name,tags,feature}`. Exit 1 on none/several (lists candidates). |
| `scripts/run-tests.js --scenario <title>` | Resolves the title, runs `--name "^<escaped>$"`, sets `TAGS=''` for the run. Unquoted titles are joined up to the next `--flag`. Cucumber runs via `node` with no shell, so spaces and regex characters are safe. |
| `npm run scenario:find` / `test:scenario` | npm wrappers for the two above. |
| Commands `/automate` `/explore` `/steps` `/heal` | Detect a title (not a path, no Gherkin lines), resolve it, pass the single scenario on. |
| `scenario-analyst` | Plans only the resolved scenario plus its `Background`. |
| `auto-heal-trigger` hook | Also fires on `npm run test:scenario`. |
| Templates / `bootstrap.sh` | Mirror both scripts and the npm scripts. |

## Verified
- `scenario:find` resolves `…NAVIGATION_TC_01` (line 8) and the `@wip` TC_10 (line 22); a bogus title exits 1 with suggestions.
- `TAGS=@smoke` with the `@wip` TC_10 title still selects it (1 scenario).
- `npm run test:scenario -- EAT_SAUCE_DEMO_NAVIGATION_TC_01 - Main menu navigation` ran 1 scenario and generated the Allure report.

## Execute prompt
```
Apply docs/plan/06-scenario-by-title.md: add scripts/find-scenario.js, the --scenario flag in scripts/run-tests.js,
the scenario:find and test:scenario npm scripts, title handling in the four commands and scenario-analyst,
and mirror into framework-bootstrap templates. Then run npm run typecheck and npm run test:dry.
```
