---
description: Plan from features, then explore the live app once and write the manifest (no code generation)
argument-hint: <scenario title | feature file/folder> [base-url]
---
1. Load `mcp__playwright__browser_navigate` with ToolSearch. If it is not available in this session, stop and tell the user to restart Claude Code and approve the `playwright` server (a passing `npm run mcp:check` in the shell does not prove the session is connected). Then run `npm run mcp:check`; if it fails, show its fixes and stop. Run `npm run artifacts:backup`.
2. If `$ARGUMENTS` is a scenario title (not a path), run `npm run scenario:find -- "<title>"` first; on exit 1 show the list and stop. Run `scenario-analyst` on `$ARGUMENTS` (the resolved scenario only for a title). Ask any returned `questions` in one batch. Gate: `npm run plan:validate`.
3. Run `app-explorer` once. A headed Chromium window opens. If it returns `BLOCKED`, relay the cause/fix and stop. Do not explore by any other means.
4. Run `npm run manifest:validate`. It must pass.
5. Report the pages/states/elements/screenshots captured and any `unresolved` items. Do not generate code.
