---
name: mcp-browser-setup
description: Preflight and troubleshooting for the Playwright MCP server that app-explorer and test-runner-healer use to drive a real (headed) browser. Use before any exploration, whenever mcp__playwright__* tools are missing, or when the server shows "failed" / CONNECTION_CLOSED.
---

# Playwright MCP browser setup

Exploration is only valid if it happened in a real browser. This skill makes sure the browser can start. If it cannot, the agent stops; it never guesses.

## Configuration (source of truth: `.mcp.json`)

```json
{
  "mcpServers": {
    "playwright": {
      "command": "node",
      "args": ["node_modules/@playwright/mcp/cli.js", "--browser", "chromium",
               "--viewport-size", "1280x720", "--output-dir", "reports/mcp-output"]
    }
  }
}
```

Why it looks like this:

| Choice | Reason |
|---|---|
| `node` + local `cli.js`, not `npx` | Claude Code on Windows spawns without a shell. Bare `npx` (really `npx.cmd`) fails, which shows as `CONNECTION_CLOSED`. |
| Pinned `@playwright/mcp` devDependency (exact version) | `@latest` re-resolves on every start (slow, can time out) and can drop flags. For example, `--save-trace` was removed, so the server exits at once. |
| `--browser chromium` | Uses the Playwright Chromium build. It does not depend on a system Chrome install. |
| No `--headless` | Headed is the MCP default, so the user can watch exploration. Add `--headless` only for CI or remote runs. |

## Preflight (run before the first browser tool call)

1. **In-session check first.** Load `mcp__playwright__browser_navigate` with ToolSearch. If it is not available (the session lists `playwright (CONNECTION_CLOSED)`), stop: the user must restart Claude Code and approve the server. Orchestrators (`/automate`, `/explore`) do this before spawning an agent, so no agent starts only to report BLOCKED.
2. `npm run mcp:check`. It checks the config shape, the pinned package, and the Chromium revision, with a live `initialize` + `tools/list` probe from the shell. Exit 0 proves the server *can* start; it does not prove this session is connected (step 1 does).
3. Make the first call `browser_navigate` to `BASE_URL`, then take a `browser_snapshot`. A headed Chromium window must appear.

If any step fails, STOP. Return:

```
BLOCKED: Playwright MCP unavailable
cause: <first error line, e.g. "playwright (CONNECTION_CLOSED)" or "tool mcp__playwright__browser_navigate not available">
fix: <matching row from the table below>
then: restart Claude Code, approve the "playwright" server, run /explore again
```

Never write or update a manifest from memory, documentation, or guesses. `scripts/validate-manifest.js` rejects manifests without screenshots and session info.

## Tool argument notes (@playwright/mcp 0.0.86, verified live)

- `browser_click` / `browser_type` / `browser_hover` take `target`: the snapshot ref (e.g. `"e27"`) or a unique selector. They do not take `ref`. Example: `{ "element": "Open Menu button", "target": "e27" }`.
- `browser_take_screenshot` `filename` is resolved against the workspace root. Pass the full relative path: `reports/exploration/login-default.png`. A bare name lands in the project root.
- `browser_snapshot` / `browser_navigate` write YAML snapshots to `reports/mcp-output/`. Refs change after every navigation, so re-snapshot before clicking.
- Hidden containers (e.g. a closed side menu) are absent from the snapshot. Open them first, then snapshot.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `playwright (CONNECTION_CLOSED)` / "failed" in `claude mcp list` | Run `npm run mcp:check` and fix what it prints. Usually it is bare `npx` on Windows or an unknown flag. |
| `Executable doesn't exist … chromium-NNNN` | `npm run mcp:install-browser` installs the build that the MCP's own playwright-core needs. |
| Server is not in the session at all | `.claude/settings.json` needs `enableAllProjectMcpServers: true` or `enabledMcpjsonServers: ["playwright"]`. Restart the session. |
| Subagent says the tools are not available | Check that the agent's `tools:` list uses the exact `mcp__playwright__browser_*` names. Get them from `npm run mcp:check` → tools/list. |
| Browser opens but the site blocks it | Record it as `unresolved` with the reason. Do not work around bot protection. |
| Need headless (CI) | Add `"--headless"` to the args, then restart. |

## Upgrading the MCP

1. `npm i -D --save-exact @playwright/mcp@<version>` (a release at least 2 weeks old).
2. `npm run mcp:install-browser`.
3. Run `npm run mcp:check`. It flags removed flags and missing tools.
4. Restart Claude Code. If tool names changed, update the `tools:` lists in `app-explorer.md` and `test-runner-healer.md`.
