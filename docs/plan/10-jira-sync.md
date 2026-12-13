# Chunk 10 — Jira results via the Atlassian MCP (story + test case)

## Decisions (confirmed)
- Server: Atlassian Remote MCP (`.mcp.json` → `atlassian`, `type: sse`, `https://mcp.atlassian.com/v1/sse`). OAuth sign-in through `/mcp`; no token in the repo. Jira Cloud.
- Links: `@story:<KEY>` on the Feature = user story; `@test:<KEY>` on each Scenario = test case (plain Jira issue).
- Posting: each test case gets a result comment; each story gets one roll-up comment.
- Scenario with a story but no `@test`: listed in the roll-up as "(no test case linked)" and warned.
- Comments only: no transitions, new issues or uploads.
- Approval: preview after each run; post only after the user says yes.

## Pieces
| Piece | Role |
|---|---|
| `scripts/jira-preview.js` (`npm run jira:preview`) | Reads `reports/summary.json`, builds test case and story comments, writes `reports/jira-updates.{json,md}`. Masks `USER_PASSWORD`. Warns on missing/invalid/legacy `@JIRA:` tags. Posts nothing |
| Skill `jira-sync` | Preview → ask → in-session tool check → `getAccessibleAtlassianResources` → `getJiraIssue` → `addCommentToJiraIssue` → mark `posted` |
| Command `/jira-sync` | Runs the skill for the last run |
| `/automate` step 7 | Previews and asks once when tagged scenarios exist |
| `.claude/settings.json` | `atlassian` in `enabledMcpjsonServers`; its tools are not pre-allowed, so every post shows a permission prompt |

## Verified
- Unit test: test case comments, story roll-up counts, untagged warning, invalid and legacy tags, password masking.
- Live run: `@story:SCRUM-10` feature with `@test:SCRUM-123` (passed), `@test:SCRUM-124` (failed), one untagged scenario → 2 test case comments + 1 story roll-up "2/3 passed" + 1 warning.
- Not verified: posting. It needs a Claude Code restart and the Atlassian OAuth sign-in.
