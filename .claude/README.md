# `.claude` map

Keep project-wide guidance short. Put task detail where it loads only when needed.

| Path | Purpose | Add here when |
|---|---|---|
| `commands/` | User entry points and phase order | Adding a slash command |
| `agents/` | Narrow role, tools, ownership, output | Adding an independent specialist |
| `skills/` | Detailed repeatable procedure | Adding domain/workflow guidance |
| `rules/` | Optional path-scoped instructions | A rule applies only to specific files |
| `hooks/` | Automated local checks and triggers | Adding deterministic automation |
| `settings.json` | Permissions, MCP and hook wiring | Changing tool access or events |
| `artifacts/` | Generated plan, manifest and run state | Storing pipeline outputs |

Two skills guard the runtime edges:
- `mcp-browser-setup` (`npm run mcp:check`) makes sure exploration happens in a real headed browser. The explorer stops instead of guessing, and `npm run manifest:validate` rejects manifests without live evidence.
- `allure-reporting` covers named hooks, per-step screenshots (`SCREENSHOTS`), and the Allure 3 report generated/opened after each run (`ALLURE_REPORT`).

The enhancement plan and audit are in `docs/plan/`.

Use concise, direct instructions. Keep each rule in one canonical place; link to a skill instead of copying its procedure into commands or agents. Commands orchestrate; agents execute; skills define how. Scope new rules to the narrowest task. Preserve user scenarios, secret handling, one-pass exploration, the typecheck/dry-run gate, and honest defect reporting.

Generated page objects and steps pass through `code-reviewer-architect` before typecheck and step-definition gates. The review stays scoped to generated and directly affected files; `test-runner-healer` still owns full scenario runs.

## Caveman integration

The project enables `caveman@caveman` in `settings.json`, sourced from `JuliusBrussee/caveman`. It provides concise response modes and session hooks; it does not install or enable the separate Caveman proxy. Confirm status with `claude plugin list`; use `claude plugin details caveman@caveman` to inspect components and estimated context cost.

The installed release reports about 1,366 always-on tokens. This overhead is part of every Claude Code session, so weigh it against shorter responses. Plugin files run locally; review updates before accepting them. Each collaborator must install the project-scoped plugin in their clone. The Claude CLI also warned that packages declared by the marketplace were not installed because its repository uses pnpm; CLI-backed optional features may need separate setup.

The plugin applies to Claude Code sessions, not Copilot SDK sessions. Start a new Claude Code session or reload plugins to apply the integration.
