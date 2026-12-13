# `.claude/` folder: flow and status

Draft for review. Diagrams are Mermaid (render in GitHub, VS Code with a Mermaid extension, or any Markdown viewer that supports it).

**Legend**
- Green: ran and checked in this project.
- Amber: written and wired, but not checked end to end, or only partly done.
- Red: blocked or not working today.

Status reflects what I ran in this repo, not what the files claim.

---

## 1. What lives in `.claude/`

```mermaid
flowchart LR
  C[".claude/"]
  C --> CMD["commands/<br/>automate, explore, steps,<br/>heal, report, bootstrap"]
  C --> AG["agents/<br/>scenario-analyst, app-explorer,<br/>automation-builder, test-runner-healer,<br/>report-analyst, framework-architect"]
  C --> SK["skills/ (13)<br/>how-to rules the agents load"]
  C --> HK["hooks/<br/>lint-locators.mjs<br/>auto-heal-trigger.mjs"]
  C --> ST["settings.json<br/>permissions + hook wiring"]
  C --> RD["README.md"]

  classDef ok fill:#dff3e4,stroke:#2f7d46,color:#10331b
  classDef warn fill:#fff1d6,stroke:#b7791f,color:#3d2a05
  classDef bad fill:#fbe0e0,stroke:#b42318,color:#4a0f0b
  class CMD,SK,ST ok
  class AG,HK,RD warn
```

Why amber: agents and hooks are only partly checked (section 4). `.claude/README.md` does not mention the title input or `npm run generate`.

---

## 2. The `/automate` pipeline

```mermaid
flowchart TD
  U(["/automate &lt;file | folder | Gherkin | scenario title&gt;"]) --> T{"Title?"}
  T -- yes --> F["npm run scenario:find<br/>scripts/find-scenario.js"]
  F -- "no match" --> STOP1(["Stop: list closest titles<br/>never invent Gherkin"])
  F -- "one match" --> A
  T -- no --> A["scenario-analyst<br/>writes artifacts/plan/scenario-plan.json"]
  A --> Q{"Blocking questions?"}
  Q -- yes --> ASK["Ask user once"] --> M
  Q -- no --> M["npm run mcp:check"]
  M --> MCP{"Playwright MCP<br/>connected in this session?"}
  MCP -- no --> STOP2(["BLOCKED: restart Claude Code<br/>no manifest is written from memory"])
  MCP -- yes --> E["app-explorer<br/>live headed browser, once per state<br/>writes artifacts/exploration/manifest.json<br/>screenshots to reports/exploration/"]
  E --> V["npm run manifest:validate"]
  V --> G["npm run generate<br/>page objects from manifest"]
  G --> B["automation-builder<br/>finishes gaps, writes steps<br/>code-reviewer-architect, typecheck, test:dry"]
  B --> R["test-runner-healer<br/>npm test / test:scenario"]
  R --> H{"Failures?"}
  H -- yes --> HEAL["auto-heal hook triggers healer<br/>max 3 same set, 10 total"]
  HEAL --> R
  H -- no --> RP["report-analyst<br/>reports/REPORT.md"]
  RP --> AL["Allure 3 report<br/>reports/allure-report"]

  classDef ok fill:#dff3e4,stroke:#2f7d46,color:#10331b
  classDef warn fill:#fff1d6,stroke:#b7791f,color:#3d2a05
  classDef bad fill:#fbe0e0,stroke:#b42318,color:#4a0f0b
  class F,V,G,M,AL ok
  class A,B,R,HEAL,RP,ASK warn
  class MCP,E,STOP2 bad
```

| Step | Status | Evidence |
|---|---|---|
| Title lookup (`scenario:find`) | Works | Resolved `…NAVIGATION_TC_01` to line 8 and the `@wip` TC_10 to line 22. A made-up title exits 1 with suggestions. |
| `npm run mcp:check` | Works | Reports READY, 25 tools, when run from the shell. |
| Playwright MCP inside Claude Code | **Not working now** | The session shows `playwright (CONNECTION_CLOSED)`. `.mcp.json` changed again (output folder), so a restart is needed. |
| `app-explorer` | **Blocked** until the MCP connects | It captured Login and Inventory in an earlier session. The four TC_10 states (Inventory with items, Cart, Checkout info, Checkout overview) are not captured. |
| `manifest:validate` | Works | Passes: 2 pages, 16 elements, 17 bindings. |
| `npm run generate` | Works, one limit | Preview output typechecks. It skips pages that already have a file, so it created nothing here. |
| `automation-builder` | Partly | Prompt updated to call the generator. Not run since the change. |
| Healer and auto-heal loop | Partly | Hook regex checked (fires on `npm run test:scenario`, not on `cp scripts/run-tests.js`). Healer's live re-inspection needs the MCP. |
| `report-analyst` | Partly | Unchanged by the title and evidence work. Not re-run. |
| Allure generation | Works | `npm run test:scenario -- "<title>" --allure=generate` built the report. I did not open it. |

---

## 3. Where data lives

```mermaid
flowchart LR
  subgraph repo["Committed: reusable by every scenario"]
    FE["features/*.feature<br/>user-owned"]
    PL["artifacts/plan/scenario-plan.json"]
    MF["artifacts/exploration/manifest.json"]
    PG["src/pages, src/steps"]
  end
  subgraph out["reports/ (git-ignored): evidence and run output"]
    SS["exploration/*.png"]
    MO["mcp-output/"]
    HS["heal-state.json"]
    RS["summary.md / summary.json"]
    TR["traces/*.zip"]
    AR["allure-results, allure-report"]
  end
  FE --> PL
  PL --> MF
  MF -- "npm run generate" --> PG
  MF -. "proof of a real visit" .-> SS
  PG --> RS
  PG --> TR
  RS --> AR
  RS --> HS

  classDef ok fill:#dff3e4,stroke:#2f7d46,color:#10331b
  classDef warn fill:#fff1d6,stroke:#b7791f,color:#3d2a05
  class PL,MF,SS,MO,HS,RS,TR,AR,FE ok
  class PG warn
```

`src/pages` is amber because the two existing page objects were written by hand before the generator existed. They use `getByPlaceholder` and `data-test` locators where the manifest says `getByRole`. The generator will not overwrite them, so manifest and code can drift.

---

## 4. Hooks and run evidence

```mermaid
flowchart TD
  W["Write / Edit on a file"] --> LL["lint-locators.mjs<br/>PostToolUse"]
  LL -- "bad locator" --> FIX["Exit 2: fix the cited lines"]
  X["Bash command"] --> AH["auto-heal-trigger.mjs<br/>PostToolUse"]
  AH --> IS{"Executes a test run?<br/>npm test, test:smoke,<br/>test:allure, test:scenario"}
  IS -- no --> SKIP(["ignored"])
  IS -- yes --> SUM["read reports/summary.json<br/>fresh within 3 minutes"]
  SUM --> BAD{"failed / undefined /<br/>ambiguous / pending?"}
  BAD -- no --> RESET["delete reports/heal-state.json"]
  BAD -- yes --> LIM{"Limit reached?"}
  LIM -- no --> HEAL["Exit 2: delegate to test-runner-healer"]
  LIM -- yes --> RA["Exit 2: stop, run report-analyst"]

  classDef ok fill:#dff3e4,stroke:#2f7d46,color:#10331b
  classDef warn fill:#fff1d6,stroke:#b7791f,color:#3d2a05
  class AH,IS,SKIP,SUM,BAD,RESET,LIM,HEAL,RA ok
  class LL,FIX warn
```

Run evidence, per outcome (verified with a scratch feature, since removed):

| Outcome | Evidence |
|---|---|
| Passed | One screenshot per step (`SCREENSHOTS=every`) |
| Failed, pending, ambiguous step | Full-page shot, trace, console errors, failed requests |
| Steps skipped after a failure | One `state-at-stop` screenshot on the scenario |
| Undefined step | None: nothing executes. Marked `none (not executed)` |
| Ignored (`@wip`, `TAGS`) | None: no browser. Listed under "Not run" in `summary.md` |
| Retry | Separate trace per attempt |

`lint-locators.mjs` is amber because I have not re-run it since the path and hook changes.

---

## 5. What does not work, in one list

1. **Playwright MCP is not connected in this Claude Code session.** Exploration and the healer's live re-inspection cannot start. Restart Claude Code, approve the `playwright` server, then `claude mcp list` should show it connected.
2. **TC_10 is not automated.** Exploration of four states is pending. The subtotal step is a documented `BUILD-GAP`, and the scenario stays `@wip` by your choice. `npm run test:dry` still lists its undefined steps.
3. **Hand-written page objects can drift from the manifest.** Nothing compares them. A drift check would fix that (not built).
4. **`.claude/README.md`, `test-runner-healer.md`, `test-healing`, `report-analyst.md` were not updated** for title runs and the new evidence rules.
5. **`artifacts/plan/scenario-plan-navigation.json` is a stale side file** the explorer rules forbid. Nothing reads it.
6. **`.claude/artifacts/` is now an empty folder** (only `.gitkeep`).
7. **Open decisions from `docs/plan/05`:** whether `data-test` should become the test-id attribute, and whether to add the deferred `auth-state-reuse` and `ci-pipeline` skills.
8. **Bulk file edits via a script are blocked by the auto-mode permission check.** I edit files one at a time instead. This is a tool setting, not a project fault.

## 6. Suggested next steps

1. Restart Claude Code and confirm the `playwright` server connects.
2. Run `/automate EAT_SAUCE_DEMO_SHOPPING_CART_TC_10 - Verify cart total calculation`.
3. Update the four stale agent and skill files and `.claude/README.md`.
4. Delete `scenario-plan-navigation.json` and the empty `.claude/artifacts/` if you agree.
