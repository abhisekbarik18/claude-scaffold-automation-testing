# Chunk 04 — New skills

## `mcp-browser-setup` (`.claude/skills/mcp-browser-setup/SKILL.md`)
**Trigger:** before any exploration; whenever `mcp__playwright__*` tools are missing; `CONNECTION_CLOSED`/"failed" server.
**Used by:** `app-explorer`, `test-runner-healer`, `framework-architect`, `/explore`, `/automate`.

Contents:
1. Canonical `.mcp.json` + a "why" table (node vs npx, pinning, `--browser chromium`, headed).
2. Preflight: `npm run mcp:check` → tool availability → first `browser_navigate` + snapshot.
3. The `BLOCKED: Playwright MCP unavailable` return block (cause / fix / then).
4. Troubleshooting table (CONNECTION_CLOSED, missing Chromium revision, server not enabled, tool-name drift, bot blocking, headless for CI).
5. Upgrade procedure (pin → install browser → `mcp:check` → restart → update tool lists).

Example BLOCKED return:
```
BLOCKED: Playwright MCP unavailable
cause: playwright (CONNECTION_CLOSED)
fix: npm run mcp:check → ".mcp.json uses bare npx" → switch to node + local cli.js
then: restart Claude Code, approve the "playwright" server, run /explore again
```

## `allure-reporting` (`.claude/skills/allure-reporting/SKILL.md`)
**Trigger:** changing hooks/reporting, a report looks wrong, the user asks for the Allure report.
**Used by:** `framework-architect`, `test-runner-healer`, `report-analyst`, `code-reviewer-architect`.

Contents:
1. Pipeline (`npm test` → cucumber + allure-cucumberjs → summary → generate → open).
2. Run-control table: `TAGS`, `SCREENSHOTS`, `ALLURE_REPORT`, `HEADED`, `PARALLEL`, `RETRIES` (+ `--allure=` flag, `CI`).
3. Attachment routing table (step / AfterStep / Before-After fixture / BeforeAll).
4. Rules with code: name every hook; `ALLURE_FIXTURE_IGNORE`; `AfterStep` has no name; guarded screenshot; `{ mediaType, fileName }`; no secrets in attachments; labels via `CustomWorld` helpers.
5. Verify-without-UI recipe (inspect `*-result.json` / `*-container.json`).
6. Troubleshooting table.

## Skills considered and not added (per your choice)
- `auth-state-reuse` (storageState login once) — speed win once suites grow.
- `ci-pipeline` (GitHub Actions/Azure with Allure + traces artifacts).
Both can be added later as separate chunks.

## Execute prompt
```
Create .claude/skills/mcp-browser-setup/SKILL.md and .claude/skills/allure-reporting/SKILL.md per
docs/plan/04-new-skills.md, with frontmatter name/description that states when to use them, and reference
them from app-explorer, test-runner-healer, framework-architect, reporting-logging, CLAUDE.md and .claude/README.md.
```
