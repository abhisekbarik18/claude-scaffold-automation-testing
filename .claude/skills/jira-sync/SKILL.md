---
name: jira-sync
description: Post test results to Jira through the Atlassian MCP server, after the user approves a preview. A feature tagged @story:<KEY> is the user story; each scenario tagged @test:<KEY> is a test case (plain Jira issue). Use after a test run when scenarios carry these tags, for /jira-sync, or when the user asks to update Jira.
---

# Jira sync

Posts result comments to the test case and user story tickets linked by tags. Comments only: never transition issues, create issues, edit fields, or upload files.

## Linking scenarios to tickets

```gherkin
@story:SCRUM-10
Feature: Shopping cart

  @test:SCRUM-123
  Scenario: EAT_SAUCE_DEMO_SHOPPING_CART_TC_12 - Accessing cart without authentication
```
- `@story:<KEY>` on the Feature line: the user story. Every scenario in the feature belongs to it.
- `@test:<KEY>` on a Scenario: the test case, a plain Jira issue.
- Tags are the user's. Never edit `.feature` files to add or change them; report missing tags instead.
- These tags do not affect `TAGS` filtering unless the user filters on them.

## What gets posted (one run)

| Ticket | Comment |
|---|---|
| Each `@test` key | Result (PASSED/FAILED), its story, run time, failed step and first error line, report location |
| Each `@story` key | Roll-up: "N/M test case(s) passed", one line per scenario with its test key and status. A scenario without `@test` appears as "(no test case linked)" and is listed as a warning |

A scenario with `@test` but no `@story` gets its test case comment only. Scenarios that did not run (`@wip`, filtered by `TAGS`) are not reported.

## Procedure

1. `npm run jira:preview`. It reads `reports/summary.json` from the last run and writes `reports/jira-updates.json` and `reports/jira-updates.md`. It posts nothing and masks `USER_PASSWORD`. Show its warnings.
2. Show the user the preview (test case comments first, then story roll-ups). Ask once whether to post. Post nothing without an explicit yes in this conversation. The user may approve a subset.
3. **Session check:** load the Atlassian tools with ToolSearch (`+atlassian comment`). If none load, stop: the user must restart Claude Code and run `/mcp` to sign in to `atlassian` (OAuth in the browser). Never fall back to curl or REST calls.
4. Get the cloud id once (`getAccessibleAtlassianResources`). For each approved update: `getJiraIssue` to confirm the key exists, then `addCommentToJiraIssue` with the `comment` text exactly as previewed. Post test case comments before the story roll-up.
5. Mark each posted update `"posted": true` with the returned comment id in `reports/jira-updates.json`. Report per ticket: posted, skipped (not approved), failed (with the error). Retry a failed post at most once.

Tool names are those of the Atlassian Remote MCP server; confirm them in the session with ToolSearch before calling. Each call shows a permission prompt (the tools are deliberately not pre-allowed).

## Rules
- One comment per ticket per preview. Check `posted` before posting so the same preview is never posted twice.
- Comment text comes only from `jira-updates.json`. Do not add screenshots, credentials, `.env` values or file contents.
- If a key does not exist or access is denied, skip it and tell the user; do not guess another key.
