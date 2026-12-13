---
description: Preview and (after approval) post the last run's results as comments on linked Jira tickets
argument-hint: [ticket key to limit to, e.g. SCRUM-123]
---
Follow the `jira-sync` skill for the last run (`reports/summary.json`). Limit to `$ARGUMENTS` when a ticket key is given.

1. Run `npm run jira:preview` and show `reports/jira-updates.md`.
2. Ask the user once whether to post these comments. Without an explicit yes, stop.
3. Post through the Atlassian MCP tools only, then report posted / skipped / failed per ticket.
