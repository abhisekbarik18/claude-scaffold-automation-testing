# `.claude` Optimization Report

## Assessment

The project already had a modular layout: commands orchestrated work, agents owned pipeline phases, skills held procedures, and hooks/settings handled automation and tool access. The main prompt duplication was in `CLAUDE.md` and `/automate`. The user also requested Caveman integration and clearer skill documentation.

## Changes

- Replaced the long root guidance with concise project rules and a command/agent/skill routing map in [`CLAUDE.md`](../CLAUDE.md).
- Shortened [`/automate`](../.claude/commands/automate.md) while preserving phase order, one-time questions, explore-once behavior, build gates, healing limits, and reporting.
- Added [`.claude/README.md](../.claude/README.md) as a maintenance map for commands, agents, skills, optional path-scoped rules, hooks, settings, and artifacts.
- Updated the root [README](../README.md) to explain where guidance belongs as the setup grows.
- Installed official `caveman@caveman` from `JuliusBrussee/caveman` at project scope. The CLI added the marketplace and enabled-plugin entries in `.claude/settings.json`.
- Reworked all nine local skill guides for clearer structure, wording, and procedural checks while preserving their existing workflow contracts.
- Added `code-reviewer-architect` to review generated code for manifest fidelity, framework correctness, reuse, reliability, and scope before the build gates. Wired it into `/automate`, `/steps`, and `automation-builder`.
- Did not install the separate Caveman proxy. It can alter the Claude launch path and is not required for the response-style plugin.
- Left agent responsibilities, local hook code, and generated artifacts unchanged.

## Token-size signal

The `/automate` command shrank from 2,396 to 1,133 bytes (about 53% fewer raw bytes). Token savings vary by tokenizer. The root `CLAUDE.md` is now 1,037 bytes and 156 words; its details are delegated to the existing modular files.

`claude plugin details caveman@caveman` estimates about 1,366 always-on tokens per Claude Code session. Caveman shortens responses, but this context overhead may outweigh savings in short sessions. The plugin does not apply to Copilot SDK sessions. The CLI reported that marketplace packages were not installed because the upstream repository uses pnpm; optional CLI-backed features may need setup.

## Validation

- `npm run typecheck` — passed.
- `npm run test:dry` — passed; every feature step has exactly one definition.
- `claude plugin validate .claude/skills` — passed.
- `claude plugin list` — passed; Caveman 5.1.0 enabled at project scope.
- `claude plugin details caveman@caveman` — components and projected context cost inspected.

Full scenarios were not run because only project settings and instruction files changed.
