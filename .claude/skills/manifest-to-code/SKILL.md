---
name: manifest-to-code
description: Turn artifacts/exploration/manifest.json into page objects with the deterministic generator (npm run generate), then finish the rest by hand. Use in automation-builder before writing any page object.
---

# Manifest to code

The manifest is the shared, committed knowledge of the app (`artifacts/exploration/manifest.json`). Later scenarios reuse it: pages already there are not re-explored, and existing page objects are not regenerated.

## Procedure
1. `npm run manifest:validate` must pass.
2. `npm run generate -- --stdout` previews every page. `npm run generate` writes `src/pages/<ClassName>.ts` for pages with no file yet and registers them in `PageManager` at the `// <pages:imports>` / `// <pages:getters>` markers. It never overwrites a file.
3. Read each `// BUILD-GAP:` comment the generator emitted (page-level notes, also appended to `reports/BUILD_GAPS.md`). Resolve what the manifest supports. If a gap blocks a plan step, record it in that scenario plan's `buildGaps[]`.
4. Write step definitions by hand with `step-definition-generation` (the generator does not touch steps: they carry the user's wording and the assertions).
5. Review with `code-reviewer-architect`, then `npm run typecheck` and `npm run test:dry`.

## Mapping (what the generator does)
| Manifest | Code |
|---|---|
| `className`, `path` | `export class X extends BasePage`, `readonly path` |
| `elements[].key`, `locator` | `readonly key: Locator` = `page.<locator>` (copied verbatim) |
| `readyIndicator.key` | `readyIndicator = this.<key>` |
| `actions[].sequence` | `fill` / `click` / `select` / `check` through the `BasePage` helpers; `(sensitive)` adds `{ sensitive: true }` |
| `actions[].navigatesTo` | returns the destination page after `waitUntilLoaded()` |
| `getters[]` with `returns: "string"` | async getter returning trimmed `innerText()` |

## Becomes a BUILD-GAP (hand-write, or leave documented)
`frames`, `components`, `unique:false` elements, getters that do not return a string, sequence verbs outside fill/click/select/check, an unknown element key, a page with no `readyIndicator`.

## Rules
- Never hand-edit a generated locator to "fix" it. Fix the manifest through exploration or the healer.
- To change an existing page, edit it directly; do not delete it to regenerate.
- Screenshots are evidence in `reports/exploration/`, not in `artifacts/`.
