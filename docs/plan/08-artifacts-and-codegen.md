# Chunk 08 — Root `artifacts/` and manifest-to-code generator

## Decisions (confirmed)
- `artifacts/` at the project root holds only reusable JSON: `plan/scenario-plan.json`, `exploration/manifest.json`. Committed; scenarios merge into them, never overwrite.
- Screenshots, MCP output and heal state live under `reports/` (the whole folder is git-ignored): `reports/exploration/`, `reports/mcp-output/`, `reports/heal-state.json`.
- Page objects come from a deterministic generator; step definitions stay model-written.

## Findings
Before this chunk, page objects were hand-written by the `automation-builder` model from the manifest. No script did it, so output varied per run.

## Changes
| Piece | Change |
|---|---|
| Move | `.claude/artifacts/{plan,exploration}` → `artifacts/`; PNGs and `_rejected/` → `reports/exploration/`; `mcp-output` → `reports/mcp-output/` |
| Paths | All `.claude/artifacts` references rewritten (agents, skills, commands, hook, `.mcp.json`, scripts, README, templates). Manifest screenshot paths now `reports/exploration/*.png` |
| `scripts/paths.js` | One source of truth for manifest/plan/screenshot/heal-state/BUILD_GAPS paths (used by validate-manifest and the generator) |
| `scripts/generate-from-manifest.js` | `npm run generate` (`--stdout` previews). Writes `src/pages/<Class>.ts`, registers in `PageManager`, skips existing files, emits `// BUILD-GAP:` for what it cannot express |
| Skill `manifest-to-code` | Field mapping, procedure, what becomes a BUILD-GAP |
| `automation-builder`, `page-object-derivation`, `scenario-analyst` | Run `generate` first; derivation skill kept for rules; analyst merge rule |
| Templates / `bootstrap.sh` / `CLAUDE.md` | Mirrored; `generate` npm script added |

## Verified
- `npm run manifest:validate` passes on the moved manifest.
- Generator previews for `LoginPage`/`InventoryPage` typecheck (`tsc`), and `npm run generate` skips both existing files.
- No `.claude/artifacts` references remain outside this history.

## Restart needed
`.mcp.json` now writes to `reports/mcp-output`; restart Claude Code to reload the MCP server.

## Execute prompt
```
Apply docs/plan/08-artifacts-and-codegen.md: move artifacts to the root, screenshots and run output to reports/, add scripts/paths.js, scripts/generate-from-manifest.js, the manifest-to-code skill, and mirror into framework-bootstrap templates. Then run npm run manifest:validate and npm run typecheck.
```
