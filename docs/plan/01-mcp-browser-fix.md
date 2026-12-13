# Chunk 01 — Explorer must launch a real browser

## Problem
`/explore` and `/automate` produced manifests without ever opening a browser.

Root causes (all had to be fixed — any one alone keeps the server down):
1. **Windows spawn** — `.mcp.json` `"command": "npx"`. Claude Code spawns MCP servers without a shell; on Windows `npx` is `npx.cmd`, so the spawn fails → `CONNECTION_CLOSED`.
2. **Unpinned + removed flag** — `@playwright/mcp@latest` with `--save-trace`; current releases reject that flag and exit.
3. **Browser build** — the MCP ships its own playwright-core (Chromium r1255); the machine had only r1254.
4. **No guard** — `app-explorer` had no preflight, so with tools missing it wrote a manifest from prior knowledge.

## Fix (implemented)
### Config
```json
// .mcp.json
{ "mcpServers": { "playwright": {
  "command": "node",
  "args": ["node_modules/@playwright/mcp/cli.js", "--browser", "chromium",
           "--viewport-size", "1280x720", "--output-dir", ".claude/artifacts/mcp-output"] } } }
```
- `@playwright/mcp` pinned as an exact devDependency (`0.0.86`).
- Headed = MCP default (no `--headless`).
- New npm scripts: `mcp:install-browser` (installs the MCP's Chromium build), `mcp:check`.

### Preflight script — `scripts/check-mcp.js` (`npm run mcp:check`)
Checks, each with a printed fix:
1. `.mcp.json` not using bare `npx` on Windows, not `@latest`, no removed flags.
2. Pinned package installed.
3. Chromium revision required by the MCP's playwright-core is installed.
4. Live probe: `initialize` + `tools/list` over stdio; required `browser_*` tools present.

Example output:
```
Playwright MCP preflight
  ✔ command: node node_modules/@playwright/mcp/cli.js
  ✔ headed browser (default)
  ✔ @playwright/mcp 0.0.86
  ✔ chromium-1255 installed
  ✔ server answered with 25 tools
READY.
```

### Fabrication guard — `scripts/validate-manifest.js` (`npm run manifest:validate`)
Rejects a manifest when: no `session.tool`, `capturedAt` missing/future/exact midnight, a page has no screenshots or screenshot files are missing, locators contain snapshot refs or XPath, `unique:false` lacks a reason, or plan steps are neither bound nor `unresolved`. The two pre-existing manifests both fail it (as they should).

### Agent / skill / command changes
- `app-explorer.md`: Step 0 preflight; `BLOCKED: Playwright MCP unavailable` return; "no fabrication" rule; merge into `manifest.json` only; end with `manifest:validate`; added `browser_hover`, `browser_handle_dialog` tools; `Bash` (only for the two npm checks).
- `app-exploration/SKILL.md`: preflight, `session` + `screenshots` in the manifest shape, validator step, worked snapshot→element example.
- `/explore`, `/automate`: run `mcp:check` before and `manifest:validate` after exploration; stop on `BLOCKED`.
- `test-runner-healer.md`: `mcp:check` before any browser call.

## Steps for a new machine
1. `npm install`
2. `npm run mcp:install-browser`
3. `npm run mcp:check` → READY
4. Restart Claude Code, approve the `playwright` server; `claude mcp list` → connected.
5. `/explore features/<file>.feature` → a Chromium window opens.

## Execute prompt
```
Apply docs/plan/01-mcp-browser-fix.md: make .mcp.json run the pinned local @playwright/mcp via node with
--browser chromium (headed), add scripts/check-mcp.js and scripts/validate-manifest.js with npm scripts
mcp:check / mcp:install-browser / manifest:validate, add the preflight + no-fabrication rules to
app-explorer and app-exploration, and gate /explore and /automate on both scripts. Verify with npm run mcp:check.
```
