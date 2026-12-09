# Playwright BDD

Write scenarios in `features/`. Keep user wording unchanged. Use project commands:
`npm test`, `npm run test:smoke`, `npm run test:dry`, `npm run typecheck`.

## Workflow
- `/automate`: plan → resolve blockers once → explore once → build/review → gate → run/heal → report.
- `/explore`: plan and explore; no code.
- `/steps`: build from a complete manifest.
- `/bootstrap`, `/heal`, `/report`: focused tasks.

## Hard rules
- Plan and manifest are source of truth. Explorer visits each needed state once; healer may inspect only a failing state.
- Use manifest-backed, accessible locators in page objects. Keep steps thin; reuse definitions.
- Never rewrite/delete scenarios, weaken assertions, or mask app defects.
- Use data tokens for secrets; never read or log `.env`.
- Gate generated code with `npm run typecheck` and `npm run test:dry`. Use `Logger`; no fixed sleeps.

Keep answers and diffs concise. Load details from the relevant `.claude/agents` and `.claude/skills` only when needed.
