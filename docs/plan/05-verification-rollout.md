# Chunk 05 — Verification & rollout

## Gates (all verified 2026-12-13)
| Check | Command | Result |
|---|---|---|
| MCP ready | `npm run mcp:check` | READY, 25 tools |
| Live browser | `.mcp.json` server driven over MCP stdio: navigate / snapshot / click / screenshot | Headed Chromium (`headless:false`, 1296×854 window) on saucedemo; 4 states captured |
| Types | `npm run typecheck` | Clean |
| Steps | `npm run test:dry` | All steps have exactly one definition |
| Manifest | `npm run manifest:validate` | Valid — 2 pages, 16 elements, 17 bindings |
| Suite | `npm test` | 3/3 passed; 14/14 steps with screenshots; 0 empty hook fixtures |
| Allure | post-run step | `reports/allure-report` generated; `allure open` served HTTP 200 "Allure Report" and opened the browser |

Note: the Claude Code session that made these changes still had the *old* failed MCP connection cached; the in-session `mcp__playwright__*` tools appear only after a restart.

## End-to-end checks
1. **Restart Claude Code** (required after `.mcp.json` changes) → approve `playwright` → `claude mcp list` shows connected.
2. `/explore features/navigation.feature` → headed Chromium window opens; PNGs in `.claude/artifacts/exploration/`; `manifest:validate` passes.
3. In `.env` set `TAGS=@smoke` → `npm test` → only `@smoke` scenarios run; Allure opens; each step shows a screenshot; Set up/Tear down rows are named with log text.
4. `SCREENSHOTS=off npm test -- --allure=generate` → no step images.
5. `CI=true npm test` → report generated, not opened.
6. Hook sanity: `cp scripts/run-tests.js /tmp/x` no longer triggers AUTO-HEAL.

## Rollout order
1. Pull changes → `npm install` → `npm run mcp:install-browser`.
2. Add run-control keys to `.env` (see chunk 02).
3. Restart Claude Code.
4. F10 is fixed (chunk 03) and the live `manifest.json` is in place; future features go through `/explore` → `/steps` → `/heal`.
5. When satisfied, delete `.claude/artifacts/exploration/_rejected/` (kept for comparison).

## Rollback
- MCP: restore previous `.mcp.json` from git (not recommended on Windows).
- Allure: `ALLURE_REPORT=off` disables the post-run step without code changes; `SCREENSHOTS=failed` restores failure-only screenshots.
- All changes are file-level and tracked in git; `git diff` / `git checkout -- <file>` per file.

## Open questions for you
1. Should `data-test` become the project test-id attribute (`setTestIdAttribute('data-test')`) so page objects use `getByTestId`?
2. Want the deferred skills (`auth-state-reuse`, `ci-pipeline`) as a follow-up chunk?
