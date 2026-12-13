# Chunk 03 — Agents, skills, commands, hooks audit

Audit criteria (best practice for Claude Code harnesses):
- **Single owner per rule** — skills define *how*, agents *who/when*, commands *order*; no copy-paste.
- **Explicit inputs/outputs** — every agent has a concrete return format incl. a BLOCKED/failure shape.
- **Worked examples** where output shape matters (manifest, page object, step, report headline).
- **Least privilege tools**; deterministic checks in scripts/hooks rather than prose.
- **Honesty guards** — can't fabricate evidence, can't mask defects.

## Agents
| Agent | Gap found | Change made |
|---|---|---|
| `app-explorer` | No preflight; fabricated manifests; side files; no return example | Step 0 preflight, BLOCKED format, no-fabrication, merge-only, `manifest:validate`, hover/dialog tools, return template |
| `automation-builder` | OK (single-pass, gates) | No change; inherits new review/lint rules |
| `framework-architect` | Didn't own `.mcp.json`/Allure; templates drift | Owns `.mcp.json`; hook-naming rule; mirror changes into templates; `mcp:check` in verify |
| `report-analyst` | No Allure paths; vague headline | Evidence paths (Allure, traces), "never run tests", headline example |
| `scenario-analyst` | Return format abstract | Worked return example; record tags |
| `test-runner-healer` | No MCP preflight; Allure server on every loop; could JS-click past defects | `mcp:check`, `--allure=off` in loops, evidence pointers, ban on actionability bypass, structured return |

## Skills
| Skill | Gap found | Change made |
|---|---|---|
| `app-exploration` | No preflight / evidence fields / validation | Preflight, `session`+`screenshots`, validator step, snapshot→element example, `testId` capture |
| `code-reviewer-architect` | Didn't catch JS clicks / raw `waitForSelector` / unnamed hooks | Added those checks |
| `framework-bootstrap` | Missing Allure, MCP, new scripts | Install list, `mcp:check`, `.mcp.json` row, new scripts in layout |
| `locator-strategy` | No guidance for `data-test` apps (pages used raw CSS) | `setTestIdAttribute` section; more snapshot→locator rows |
| `page-object-derivation` | No full example | Manifest→class example; ban `evaluate`/raw waits |
| `reporting-logging` | No Allure | Allure artifacts, run controls, classification hints |
| `scenario-analysis` | Adequate | No change |
| `step-definition-generation` | No data-table example | Data-table example |
| `test-data-utilities` | No run-control keys | `.env` run-control block |
| `test-healing` | Allowed JS-click "heals"; long timeouts | Explicit wrong/right example; hook trigger scope; `--allure=off` |
| **new** `mcp-browser-setup` | — | See chunk 04 |
| **new** `allure-reporting` | — | See chunk 04 |

## Commands
| Command | Change |
|---|---|
| `/explore` | 5 explicit steps: `mcp:check` → analyst → explorer (stop on BLOCKED) → `manifest:validate` → report |
| `/automate` | Exploration gated on `mcp:check` + `manifest:validate`; Allure report noted in run phase |
| `/steps`, `/heal`, `/report`, `/bootstrap` | No change needed |

## Hooks
| Hook | Gap | Change |
|---|---|---|
| `auto-heal-trigger.mjs` | Matched commands that only *mention* `run-tests.js`/`cucumber-js` (F9) | Regex anchored to executed commands (start or after `&& ; |`); covers `test:allure` |
| `lint-locators.mjs` | Allowed JS-click / `force:true` in page objects | New rule rejects `document.querySelector`, `dispatchEvent('click')`, `force: true` |

## Framework / templates
- `.claude/skills/framework-bootstrap/templates/` now mirrors `cucumber.js`, `hooks.ts`, `world.ts`, `run-tests.js`, `check-mcp.js`, `validate-manifest.js` (F11).
- `bootstrap.sh` installs Allure 3 + pinned MCP + MCP Chromium; adds the new npm scripts.

## F10 — resolved with live evidence
`src/pages/InventoryPage.ts` opened the menu with `page.evaluate(() => document.querySelector('[data-test="open-menu"]').click())`, `waitForSelector` raw CSS and 15 s timeouts — failing typecheck (TS2339), the new lint rule, and the scenario itself.

Root cause (found by driving the fixed MCP browser): a **real click opens the menu fine**; the `data-test` menu selectors came from the fabricated manifest and do not exist in the app. Live snapshot: `navigation` → buttons `All Items`, `Dynamic Catalog`, `Logout`, `Reset App State`, link `About`, button `Close Menu`.

Fix: role-based locators scoped to `navigation` (verified live), `this.click(this.menuButton, …)` + `expect(this.closeMenuButton).toBeVisible()`; assertions unchanged. Result: typecheck clean, lint clean, scenario passes.

Fabricated/old manifests moved (not deleted) to `.claude/artifacts/exploration/_rejected/`; a new `manifest.json` was captured live (4 screenshots, `session` recorded) and passes `npm run manifest:validate`.

## Execute prompt
```
Apply docs/plan/03-agents-skills-audit.md: for each agent/skill/command/hook listed, make the listed change,
keep each rule in exactly one canonical place, and add the worked examples. Then run npm run typecheck and
npm run test:dry.
```
