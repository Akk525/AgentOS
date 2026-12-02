# AgentOS — Roadmap

The build sequence for the [PRD](PRD.md). Work is organized by release and by the PRD's capability areas. The rationale behind the first-release priorities is in [PRODUCT_DIRECTION.md](PRODUCT_DIRECTION.md). Current status for each capability area is in [GAP_ANALYSIS.md](GAP_ANALYSIS.md).

> **Revision note (December 2026).** This roadmap previously ran from Phase A to Phase C under the "Year 1 / Year 2" pillars. Sprints 1–12 shipped and are recorded under [Shipped History](#shipped-history). What was left of Phase C has been closed and its open items reassigned (see [Phase C close-out](#phase-c-close-out)). Planning now follows the first release defined in the PRD.

---

## Release Overview

| Stage | Status | Outcome |
|---|---|---|
| **Foundation** (v0.x – v2.1) | Done | UI shell, desktop bridge, real worktrees and allowlisted commands |
| **Phases A–C** (Sprints 1–12) | Done | SQLite store, task graph, built-in agent loop, governance modes, merge, cost, replay, memory, skills |
| **Sprint 13: Board-first shell** | In working tree | Kanban-first desktop shell, mock data removed, views use projections |
| **First Release** (Sprints 14–22) | **Current** | Codex and Claude Code sessions on cards, editable plans, enforced governance and supervisor inbox, handoffs, reproducible workspaces, review bound to revisions |
| **Next** | Upcoming | Live agent collaboration, bounded parallel execution, checkpoint and reassign, plan change review, previews, merge queue |
| **Later** | Future | Issue intake, recurring workflows, decision log and digests, external-session replay, budgets, MCP, Memora |
| **Deferred** | Out of scope | Cloud runners, enterprise features |

---

## Sprint 13 — Board-first shell (in working tree)

**PRD areas:** 1, 2, 9

**Status:** Implemented and not yet committed. The web build and all 26 test files pass. Repo-wide lint still has failures from before this work, and the native Tauri build hasn't been verified.

| What changed | Where |
|---|---|
| The app opens on the Kanban board with four lanes (Backlog, In progress, Review & issues, Done) | `AppShell.tsx`, `TaskBoard.tsx`, `taskBoardStatus.ts` |
| Board and list views share search and the *Needs attention* filter | `src/components/tasks/` |
| Sidebar lists active work, and task details and project activity open on demand | `Sidebar.tsx`, `AppShell.tsx` |
| Session view combines output, activity, tools, review, and diff | `src/components/sessions/` |
| Mock data removed. Agents, workspaces, providers, and permissions come from projections | `agentProjections.ts`, `workspaceProjections.ts`, `providerProjections.ts`, `governancePermissions.ts` |
| Opt-in demo project in the browser preview | `src/data/demoGraphSeedData.ts` |
| Graphite and periwinkle theme with IBM Plex Sans | `observatory.css`, `tailwind.config.js`, `public/fonts/` |
| Vitest harness (`npm run test`) | `vitest.config.ts`, `src/testRunner.test.ts` |

**To close the sprint:** commit the work, verify the Tauri build, and fix or baseline the existing lint failures.

---

## First Release (Sprints 14–22)

**Goal:** Pass the PRD's [first-release end-to-end test](PRD.md#first-release-success-criteria) on the desktop app with real providers:

1. Enter a goal and edit the proposed cards before starting work.
2. Assign implementation to Codex and review to Claude Code. The builder runs in an isolated worktree.
3. Resolve a real permission request from the supervisor inbox.
4. Close and reopen AgentOS. The cards, worktree, and approval state are all recovered.
5. Pass the implementation commit, diff, test results, and open questions to Claude Code. Approve and merge the exact reviewed revision from the board.

The sprints follow dependency order. Sprint 15 doesn't depend on the runner work and can run alongside Sprints 14–17. File paths marked *(proposed)* don't exist yet.

### Sprint 14 — Runner interface and capability model

**PRD area:** 3. **Release test steps:** 2 and 4.

**Goal:** Put every agent behind one session interface before adding the external runners.

| Deliverable | Notes |
|---|---|
| `Runner` and `RunnerSession` interfaces *(proposed: `src/runtime/runners/`)* | Operations: start, send follow-up, interrupt, resume, stop. Output: a normalized event stream (message, tool call, tool result, permission request, usage, completion). |
| Capability declaration | Each runner declares streaming, steering, interrupt, resume, approval hooks, filesystem sandbox, and network sandbox. Unsupported controls are disabled in the UI, never faked. |
| Built-in agents adapted to the interface | Builder, reviewer, and tester run through `Runner`. `ExecutionCoordinator` dispatches to a runner, not to agent functions directly. |
| Session record extended | Stores the runner ID, native session ID, capability snapshot, and the run's event stream in the session store. This is an append-only migration in `schema.rs`. |
| Card activity feed | Normalized runner events render on the card and in the session view. |
| Native process host | A Tauri-side way to spawn and supervise long-lived runner processes, communicating over stdio JSON-RPC, with a stub in the web bridge. |

**Exit criteria:** The existing built-in loop (plan → build → test → review → merge) passes end-to-end through the runner interface with no change in behavior. Capability flags drive the UI controls.

### Sprint 15 — Editable plans and dispatch rules

**PRD areas:** 1 and 2. **Release test step:** 1.

| Deliverable | Notes |
|---|---|
| Card editing | Edit the title, criteria, and dependencies. Split, reorder, or delete a card. Every change writes graph mutations and events. |
| Assignee model | Assign a card to a runner or to a human. Human cards appear on the same board, with manual completion. |
| Blocked-by explanation | A card names the unfinished prerequisites that block it. |
| One dispatch rule for everything | Manual Run and auto-run share the same dependency check. Today a manual run can bypass it. |
| Review before start | The goal flow lets the user edit the proposed cards before any card starts. |

**Exit criteria:** Release test step 1 passes. A manual run of a blocked card is refused and names its prerequisite.

### Sprint 16 — Claude Code session adapter

**PRD area:** 3. **Release test steps:** 2 and 5.

| Deliverable | Notes |
|---|---|
| Claude Agent SDK runner | Streaming-input session, follow-up messages, interrupt, and resume by session ID. Runs in a Node sidecar hosted by the Sprint 14 process host. |
| Permission bridge | SDK permission callbacks become AgentOS permission requests. The interim UI resolves them, and Sprint 19 moves them to the inbox. |
| Usage reporting | Tokens and cost reported to the existing cost rollups where the SDK provides usage. |
| Worktree binding | The session's working directory is the card's worktree. |

**Exit criteria:** A Claude Code session runs as a card's reviewer or builder, streams to the card, accepts a follow-up, can be interrupted, and resumes after an app restart.

### Sprint 17 — Codex session adapter

**PRD area:** 3. **Release test step:** 2.

| Deliverable | Notes |
|---|---|
| Codex App Server runner | Structured events, turn steering, interruption, thread resume, and approval requests, spoken over the Sprint 14 process host. |
| Approval mapping | Codex approval requests become AgentOS permission requests. |
| Capability parity check | A test suite runs each runner against the capabilities it declares. |

**Exit criteria:** Codex builds a card in its worktree, and its approval requests and output show up on the card. The capability tests pass for all runners.

### Sprint 18 — Reproducible workspaces

**PRD area:** 6. **Release test steps:** 2 and 4.

| Deliverable | Notes |
|---|---|
| Repo and base-commit binding | Each project is bound to one repository. Each run records its worktree path and base commit. |
| Per-repo commands | Setup, test, and preview commands are stored on the project and used by test runs and runners. |
| Port allocation | Each workspace gets a port range so previews can run side by side. |
| Sandbox enforcement | The runner's own sandbox is used where declared, and an OS sandbox otherwise. The chosen approach is recorded as an ADR (PRD open question 2). |
| Worktree recovery | On boot, worktrees are reconciled against the store, and orphaned or missing ones are flagged. |

**Exit criteria:** Two cards run tests in separate worktrees without port or file collisions. A run's base commit is visible on the card.

### Sprint 19 — Governance enforcement and the supervisor inbox

**PRD area:** 4. **Release test step:** 3.

| Deliverable | Notes |
|---|---|
| Permission preview | Shows what the selected runner can read, write, run, and reach over the network, before dispatch. |
| Layered policy | Project policy sets the baseline, a task can only make it stricter, and the policy is merged with the governance mode. |
| Enforcement check | Dispatch is blocked when a runner can't enforce a required restriction, and the card shows why. |
| Supervisor inbox | One queue for questions, plan proposals, permission requests, and merge approvals from every card and runner. The `PermissionEscalationModal` path is folded in. |
| Decision log and recheck | Every decision is stored as an event. A delayed approval is checked against the current target before it runs. |

**Exit criteria:** Release test step 3 passes with a real Codex or Claude permission request. A runner without sandbox support is blocked from a card that requires one.

### Sprint 20 — Context packets, handoffs, and restart recovery

**PRD area:** 5. **Release test steps:** 4 and 5.

| Deliverable | Notes |
|---|---|
| Context packet | Each run saves the exact context it was given: project brief, repo rules, criteria, decisions, recalled memory, skills, and upstream artifacts. It can be viewed on the card. |
| Handoff | The next card's runner receives the commit or diff, test results, and open questions from the cards it depends on. |
| Interrupt and retry continuity | History and worktree state are kept through interruption, retry, and a change of provider. |
| Restart recovery | After closing and reopening the app, cards, sessions (resumed where supported), worktrees, and pending inbox items are all restored. |

**Exit criteria:** Release test steps 4 and 5 pass, up to the point where the reviewer starts with the correct handoff.

### Sprint 21 — Review and verification on the card

**PRD area:** 7. **Release test step:** 5.

| Deliverable | Notes |
|---|---|
| Evidence linked to criteria | Diffs and test results attach to the acceptance criteria they satisfy. |
| Line-level feedback | Review comments on diff lines, sent back to the builder session as a revision request. |
| Revision-bound approval | An approval records the exact commit or diff hash. If the patch changes, the card goes back to review. |
| Merge from the board | `mergeAfterApproval` merges only the approved revision. |

**Exit criteria:** Changing a patch after approval clears the approval. Merging lands exactly the reviewed revision.

### Sprint 22 — First release hardening

| Deliverable | Notes |
|---|---|
| End-to-end release test | Scripted where possible, plus a manual checklist with real Codex and Claude Code. |
| Tauri build in CI | At least one platform, which closes the "CI does not build Tauri" known issue. |
| Lint baseline | Repo-wide lint passes. |
| Docs | README, ARCHITECTURE, and AGENTS.md updated for runners, inbox, and handoffs. |

**Exit criteria:** All of the PRD's [first-release success criteria](PRD.md#first-release-success-criteria) are met.

---

## Next

Starts after the first release. Not yet broken into sprints.

| Item | PRD area | Notes |
|---|---|---|
| Live agent collaboration | 8 | Two sessions on one card, a durable message relay, a cap on automatic turns, and escalation to the inbox |
| Bounded parallel execution | 2 | Lifts the coordinator's one-task-at-a-time limit, with concurrency, retry, time, and spend limits, plus stale-base and conflict warnings |
| Checkpoint and reassign | 3 and 5 | Hand partial work to a different agent. Import a Codex or Claude session started outside AgentOS. |
| Plan change review | 1 | Planner-proposed splits, dependencies, and follow-ups shown as changes the user accepts or rejects |
| Preview and verification artifacts | 7 | Built-in previews. Selected UI element, console error, screenshot, or recording tied to a build. |
| Merge queue | 7 | Test approved revisions against the latest target, and test related branches together |
| ACP evaluation | 3 | Decide whether to standardize runners on ACP (PRD open question 1) |
| Scoped time-limited grants | 4 | For example, "allow `npm install` on this card for one hour" |

## Later

| Item | PRD area |
|---|---|
| Issue and PR intake (GitHub, Linear) | 1 |
| Reusable workflows and recurring maintenance | 1 and 2 |
| Project decision log, activity digests, session retrospectives | 5 |
| Replay of external sessions, and branch-point exploration | 9 |
| Budgets, alerts, cost-aware routing | 9 |
| MCP tools through skills | Skills |
| Memora integration | 5 and 9 |
| Graph queries, and a shared workspace for several agents | 2 and 6 |

---

## Phase C Close-out

Phase C (Sprints 10–12) shipped replay, memory, and the skills executor. Its open items were moved:

| Open Phase C item | Moved to |
|---|---|
| Observatory consolidation (unified graph-centric dashboard) | Replaced by the board-first shell (Sprint 13) |
| Concurrent session scale and worktree lifecycle cleanup | Cleanup: Sprint 18. Concurrency: Next, *Bounded parallel execution*. |
| MCP tool integration through skills | Later |
| Replay branch exploration | Later |
| Vector search for memory | Dropped until recall quality calls for it |

---

## Explicitly Deferred

These are out of scope under the PRD's [constraints](PRD.md#constraints):

| Item | Reason |
|---|---|
| Remote and cloud runners | Local-first, with a focus on solo developers |
| Enterprise multi-tenancy, SSO, org admin, billing | The audience is solo developers and small teams |
| A full plugin sandbox runtime | Skills and runners cover extensibility |
| Required cloud services | Cloud model APIs and hosted agents stay optional |

They may be revisited if the community asks for them. They aren't on the path to the first release.

---

## Capability Area → Release Map

| PRD capability area | First release | Next | Later |
|---|---|---|---|
| 1 Planning and the Board | S13 shell, S15 editable plans | Plan change review | Intake, workflows |
| 2 Execution Graph and Scheduling | S15 dispatch rules | Bounded parallel execution | Graph queries |
| 3 Agent Sessions and Runners | S14 interface, S16 Claude Code, S17 Codex | Checkpoint and reassign, session import, ACP | — |
| 4 Governance and Inbox | S19 | Scoped grants | Governance audit in replay |
| 5 Shared Context and Handoffs | S20 | Handoff on reassign | Decision log, digests, Memora |
| 6 Workspaces | S18 | Previews | Shared workspaces |
| 7 Review, Verification, Merge | S21 | Merge queue, verification artifacts | Coverage and security checks |
| 8 Live Agent Collaboration | — | Two-session relay | Cross-card coordination |
| 9 Observability, Replay, Cost | Runner usage in S16 and S17 | — | External replay, budgets |

---

## Critical Path

```mermaid
flowchart LR
  S13[S13 Board-first shell] --> S14[S14 Runner interface]
  S13 --> S15[S15 Editable plans]
  S14 --> S16[S16 Claude Code adapter]
  S14 --> S17[S17 Codex adapter]
  S14 --> S18[S18 Workspaces]
  S16 --> S19[S19 Governance + inbox]
  S17 --> S19
  S18 --> S19
  S16 --> S20[S20 Context + handoffs]
  S17 --> S20
  S15 --> S20
  S20 --> S21[S21 Review on card]
  S19 --> S22[S22 Release hardening]
  S21 --> S22
  S22 --> R[First Release]
```

### Risks

| Risk | Mitigation |
|---|---|
| The Claude Agent SDK needs Node, but the Tauri webview can't spawn processes | The Sprint 14 process host runs a Node sidecar. It is prototyped early in Sprint 14. |
| Runner APIs (Codex App Server, Agent SDK) change | Adapters are kept thin behind `Runner`, and the capability tests in Sprint 17 catch drift. |
| No portable OS sandbox across macOS and Linux | Ship on one platform first, and block dispatch where enforcement is missing (PRD principle 4). |
| Subscription-billed runners don't report per-token cost | Report usage where available, and show "not metered" otherwise (PRD open question 5). |

---

## How to Read This Alongside the App Roadmap View

The in-app Roadmap view (`src/components/roadmap/RoadmapView.tsx`) mirrors this document through `src/data/roadmapPhases.ts`. When stages change, edit that data file and update this document to match.

---

## Shipped History

Sprint records as written when each sprint shipped. File references are from that time, and some files have since been removed. For example, the `src/data/mock*.ts` files were removed in Sprint 13.

**Foundation (v0.x – v2.1):** RuntimeEngine and OrchestratorRuntime singletons, a context-subscription UI shell, Tauri v2 with a folder picker, git repo validation, real `git worktree add`, allowlisted commands, a live diff viewer, an Ollama health ping, and OSS readiness work.

**Phase A (Sprints 1–4):** Made the task graph the source of truth and added durable local storage.

**Phase B (Sprints 5–9):** A real built-in agent loop covering plan, build, test, review, and merge, plus governance modes and cost accounting.

**Phase C (Sprints 10–12):** Replay, memory, and the skills executor. See [Phase C close-out](#phase-c-close-out).

### Sprint 1 — Local persistence (complete)

**Shipped:** SQLite store seam, Tauri-first dev workflow, boot initialization.

| What shipped | Where |
|--------------|-------|
| SQLite schema v1 (`projects`, `graph_nodes`, `graph_edges`, `events`, `sessions`) | `src-tauri/src/db/` |
| Tauri store IPC (13 commands: init, CRUD, append event) | `src-tauri/src/store_commands.rs` |
| TypeScript `LocalStore` + `getLocalStore()` factory | `src/runtime/store/` |
| Graph entity types (`Project`, `GraphNode`, `GraphEdge`, `StoredEvent`) | `src/types/graph.ts` |
| Tauri-first boot gate (`store_init` before Observatory renders) | `src/hooks/usePersistence.ts`, `src/App.tsx` |
| Storage diagnostics panel | Runtime → Connection tab |
| `LogsView` stub (wraps `RuntimeLogPanel`) | `src/components/logs/LogsView.tsx` |
| Default dev entry: `npm run dev` → Tauri; `npm run dev:web` → browser preview | `package.json`, `tauri.conf.json` |

**Behaviour today:**
- Desktop (`npm run dev`): opens native window, initializes `app_data_dir/agentos.db` on boot, writes a `system_event` on first launch to prove round-trip persistence
- Browser (`npm run dev:web`): in-memory fallback, dismissible banner; no SQLite
- Kanban and Plan views read from graph; sessions/reviews still mock

### Sprint 2 — TaskGraphEngine + projections (complete)

**Shipped:** Canonical graph engine, demo seed, Kanban/Plan projections, durable timeline.

| What shipped | Where |
|--------------|-------|
| `TaskGraphEngine` singleton (CRUD, executor, subscribe) | `src/runtime/taskGraphEngine.ts` |
| Dependency executor (ready / blocked nodes) | `src/runtime/graphExecutor.ts` |
| Demo graph seed from `mockPlanning` | `src/data/demoGraphSeed.ts` |
| Graph → Task / RuntimePlan projections | `src/runtime/graphProjections.ts` |
| Event store ↔ timeline mapping | `src/runtime/eventProjection.ts` |
| `TaskGraphContext` + `useGraphTasks` hook | `src/context/TaskGraphContext.tsx` |
| Kanban + Plan wired to graph | `TaskBoard.tsx`, `RuntimePlanView.tsx` |
| Timeline hydrated + dual-write from orchestrator | `orchestratorRuntime.ts` |
| In-memory `LocalStore` for `dev:web` | `memoryLocalStore.ts` |

### Sprint 3 — Goal entry (complete)

**Shipped:** Natural-language goal entry, mock planner stub, empty-store overlay.

| What shipped | Where |
|--------------|-------|
| `planFromGoal()` mock planner | `src/runtime/mockPlanner.ts` |
| `GoalEntryOverlay` + `GoalEntryGate` | `src/components/goal/` |
| Removed auto demo seed on boot | `src/runtime/taskGraphEngine.ts` |
| Orchestrator timeline refresh after plan | `src/runtime/orchestratorRuntime.ts` |

### Sprint 3b — Graph projections (complete)

**Shipped:** Dashboard, StatusBar, Sessions wired to `useGraphTasks()`; StoredSession read path.

| What shipped | Where |
|--------------|-------|
| `getTaskAgentDisplay()` helper | `src/lib/taskAgent.ts` |
| `useGraphSession()` hook | `src/hooks/useGraphSession.ts` |
| Dashboard / StatusBar / AgentSession on graph | `Dashboard.tsx`, `RuntimeStatusBar.tsx`, `AgentSession.tsx` |

### Sprint 4 — Phase A tail (complete)

**Shipped:** Orchestrator sessions from graph, session shell writes, derived dashboard metrics, New Project CTA.

| What shipped | Where |
|--------------|-------|
| `graphToActiveSessions()` projection | `src/runtime/orchestrationProjection.ts` |
| Removed mock orchestrator boot simulation | `src/runtime/orchestratorRuntime.ts` |
| `ensureTaskSessionShells()` on plan create | `src/runtime/sessionStore.ts`, `mockPlanner.ts` |
| Dynamic RuntimeGraph layout | `src/components/orchestration/RuntimeGraph.tsx` |
| Derived dashboard metrics + timeline activity | `src/components/dashboard/Dashboard.tsx` |
| New Project replaces New Task modal | `TopBar.tsx`, `AppShell.tsx` |

### Sprint 5 — Inference layer + real planner (complete)

**Shipped:** LLM-backed planner; goal text → intelligent epics/tasks persisted to graph.

| What shipped | Where |
|--------------|-------|
| `ProviderBridge.complete()` inference API | `src/runtime/providers/providerBridge.ts`, `ollamaBridge.ts`, `openaiCompatibleBridge.ts` |
| Inference runtime + role model routing | `src/runtime/inference/inferenceRuntime.ts`, `modelRouting.ts` |
| Planner agent (prompt → JSON → graph) | `src/runtime/agents/plannerAgent.ts`, `planner/planSchema.ts`, `planner/persistPlan.ts` |
| Goal entry provider/model picker | `src/components/goal/GoalEntryOverlay.tsx` |
| Mock planner retained for tests (`mode: 'mock'`) | `src/runtime/mockPlanner.ts` |

**Behaviour today:**
- User describes project, picks provider (Ollama / Anthropic / OpenAI) and model
- Lyra planner calls LLM with structured JSON output; validates before any graph writes
- Persists epic + tasks with acceptance criteria, dependencies, token usage on `plan_created` event
- Builder/reviewer execution loop deferred to Sprint 6

### Sprint 6 — Builder + reviewer execution loop (complete)

**Shipped:** Auto/manual execution coordinator, real worktree builder, reviewer LLM + human approval gate.

| What shipped | Where |
|--------------|-------|
| `write_workspace_files` Tauri command | `src-tauri/src/commands.rs`, `desktopBridge` |
| Execution coordinator (auto-run + manual Run) | `src/runtime/executionCoordinator.ts`, `ExecutionContext.tsx` |
| Builder agent (LLM → write → diff → session) | `src/runtime/agents/builderAgent.ts`, `builderSchema.ts` |
| Reviewer agent + human ReviewPanel wiring | `src/runtime/agents/reviewerAgent.ts`, `ReviewPanel.tsx` |
| Session/graph writes | `sessionStore.updateSessionData`, `taskGraphEngine.transitionNode` metadata merge |
| Review sessions projection | `graphToReviewSessions()` in `orchestrationProjection.ts` |

**Behaviour today:**
- Mount workspace → repo path stored; auto-run picks ready **builder** tasks
- Desktop: builder creates worktree, LLM writes files, git diff captured to session
- Node flow (Sprint 6): running → review (reviewer LLM) → done/failed on human approve/reject
- Pause auto-run via status bar toggle; per-task Run still works when paused

### Sprint 7 — Tester agent + failure loop (complete)

**Shipped:** Test-writer execution, test output parsing, failure → builder fix task spawn, role-per-node pipeline.

| What shipped | Where |
|--------------|-------|
| Test output parser (Jest/Vitest stdout) | `src/runtime/testOutputParser.ts` |
| Upstream worktree resolution | `src/runtime/graphWorktree.ts` |
| Test-writer agent (command runner) | `src/runtime/agents/testWriterAgent.ts` |
| Tester persist + failure spawn | `persistExecution.ts`, `spawnBuilderFixTask.ts` |
| Coordinator multi-role dispatch | `executionCoordinator.ts` (builder → test-writer → reviewer) |
| Builder completes to `done` (not `review`) | `persistBuilderResult` |
| Reviewer on reviewer nodes with upstream context | `reviewerAgent.ts`, `graphToReviewSessions()` |

**Behaviour today:**
- Full chain: plan → build → test → review → human approve
- Test-writer runs allowlisted `npm test` in upstream builder worktree
- Pass/fail, stdout, coverage hints on node metadata + `StoredSession.testResults`
- Failed tests spawn a builder fix task; test-writer resets to pending until fix completes
- Timeline emits `tests_passed` / `tests_failed` events

### Sprint 8 — Governance modes + merge gates (complete)

**Shipped:** Runtime governance policy, real git merge on approve, worktree cleanup, autonomous auto-merge.

| What shipped | Where |
|--------------|-------|
| Governance policy module | `src/runtime/governance/governancePolicy.ts` |
| Rust `merge_worktree` + `remove_worktree` | `src-tauri/src/commands.rs` |
| Merge orchestration after approve | `mergeAfterApproval.ts`, `persistReviewVerdict` |
| Autonomous/full_auto auto-merge | `executionCoordinator.ts` |
| Review request-changes → builder fix | `spawnReviewFixTask.ts` |
| `full_auto` in goal entry + status bar badge | `GoalEntryOverlay.tsx`, `RuntimeStatusBar.tsx` |

**Behaviour today:**
- **Assisted:** human Approve in ReviewPanel triggers real `git merge` into `main` + worktree remove
- **Autonomous:** reviewer LLM approve auto-merges without human click
- **Manual:** auto-run off; user runs each stage; merge still requires approve
- Reject archives worktree; merge conflict → `blocked` + `merge_conflict` timeline event

### Sprint 9 — Cost accounting + Phase B close (complete)

**Shipped:** Real token metering from provider responses; per-task/epic/project cost rollups; Dashboard and status bar on live data; merge-conflict fix spawn; post-create governance mode; Ollama streaming for builder runs.

| What shipped | Where |
|--------------|-------|
| Model pricing + `recordTokenUsage()` | `src/runtime/cost/modelPricing.ts`, `recordTokenUsage.ts` |
| Epic/project rollups | `src/runtime/cost/costRollup.ts`, `useProjectCost.ts` |
| Agent persist wiring | `persistPlan.ts`, `persistExecution.ts`, `reviewerAgent.ts`, `builderAgent.ts` |
| Observatory cost display | `Dashboard.tsx`, `RuntimeStatusBar.tsx` |
| Merge conflict fix spawn | `spawnMergeFixTask.ts`, `mergeAfterApproval.ts`, `ReviewPanel.tsx` |
| Post-create governance mode | `store_update_project`, `RuntimeStatusBar.tsx` |
| Ollama streaming inference | `ollamaBridge.ts` `stream()`, `streamForRole()`, builder live session |

**Behaviour today:**
- Planner/builder/reviewer LLM calls accumulate tokens + estimated USD on nodes, sessions, and events
- Dashboard shows real project cost; mock `$12.40` removed
- Epic rollup includes planner usage + child task totals
- Merge conflict spawns builder fix task; governance mode editable after create
- Escalation approve re-runs the pending command; builder streams live output (Ollama)
- Phase B complete → Phase C (replay, memory, skills) is next

### Sprint 10 — Replay engine (complete)

**Shipped:** Step-through provenance from durable event log + session traces; Replay panel wired to Observatory.

| What shipped | Where |
|--------------|-------|
| Event query filters + asc order | `store.rs`, `localStoreTypes.ts`, tauri/memory stores |
| Replay timeline + controller | `src/runtime/replay/buildReplayTimeline.ts`, `replayController.ts` |
| Provenance chain + export bundle | `src/runtime/replay/provenanceChain.ts` |
| Replay UI + context | `ReplayPanel.tsx`, `ReplayContext.tsx` |
| Wired Replay stubs | `AgentSession.tsx`, `SessionControls.tsx`, `CommandPalette.tsx`, `SessionArchivePanel.tsx` |
| Projection fixes | `eventProjection.ts` |
| *(stretch)* OpenAI/Anthropic streaming | `openaiCompatibleBridge.ts` `stream()` |
| *(stretch)* Epic cost on Kanban | `graphProjections.ts`, `TaskCard.tsx` |

**Behaviour today:**
- Replay any task/epic: step forward/back through plan → build → test → review → merge
- Diff and token/cost visible at relevant steps
- Provenance chain answers “why does this feature exist?”
- Orchestrator timeline tab includes “Replay feature” for epic scope
- OpenAI/Anthropic builder streaming when provider supports `stream()`

### Sprint 12 — Skills executor (complete)

**Shipped:** SKILL.md loader/registry, agentic tool loop, agent binding, Skills UI from disk.

| What shipped | Where |
|--------------|-------|
| SKILL.md parser + registry | `src/runtime/skills/parseSkillFile.ts`, `skillRegistry.ts`, `loadSkills.ts` |
| Tauri discover/read/search | `src-tauri/src/skills_commands.rs`, `commands.rs` `read_workspace_file` / `search_workspace` |
| Agentic skill loop | `src/runtime/skills/skillAgentLoop.ts`, `skillToolRunner.ts`, `skillLoopSchema.ts` |
| Agent binding + injection | `applySkillsForNode.ts`, `builderAgent.ts`, `reviewerAgent.ts`, `testWriterAgent.ts` |
| Skills UI from registry | `SkillsView.tsx`, `useSkills.ts`, `AgentsView.tsx` skill badges |
| Bundled example skills | `skills/*/SKILL.md`, `bundledSkillContent.ts` |
| Event + timeline wiring | `skill_loaded`, tool trace types in `eventProjection.ts`, `OrchestratorTimeline.tsx` |
| *(stretch)* Replay skill steps | `ReplayPanel.tsx` |
| *(stretch)* Spawn session skill picker | `SpawnSessionModal.tsx` |

**Behaviour today:**
- Discovers Cursor-compatible skills from `~/.cursor/skills`, project `.cursor/skills`, and bundled defaults
- Builder/reviewer/test-writer run agentic read/search/diff/memory/test loop when skills are bound
- Skill instructions + gathered context injected into downstream agent prompts
- Observatory Skills tab shows live registry; Agents tab shows resolved skill names
- Timeline/replay show `skill_loaded` and per-tool trace steps

### Sprint 11 — Agent memory (complete)

**Shipped:** Persistent per-project memory store, recall-at-task-start, Memora-ready export.

| What shipped | Where |
|--------------|-------|
| `agent_memories` schema v2 + FTS search | `schema.rs`, `store.rs` |
| Capture + recall API | `src/runtime/memory/captureMemory.ts`, `recallContext.ts` |
| Agent prompt injection | `builderAgent.ts`, `reviewerAgent.ts`, `plannerAgent.ts` |
| `fetch_context` runtime emission | `recallContext.ts`, session traces |
| Memory panel UI | `MemoryPanel.tsx`, Orchestration Memory tab |
| Memora export | `exportMemoryBundle.ts` |
| *(stretch)* LLM memory distillation | `captureMemory.ts` `distillWithLlm()` |
| *(stretch)* Recall in Replay panel | `ReplayPanel.tsx` |

**Behaviour today:**
- Agents recall prior task decisions when starting work on related nodes
- Memories captured automatically after build/review/test-failure/plan milestones
- Memory searchable in Observatory Memory tab; exportable as JSON bundle
- Replay shows recalled memory content at `fetch_context` steps

---

## Related Documents

- [PRD.md](PRD.md): product spec and capability areas
- [PRODUCT_DIRECTION.md](PRODUCT_DIRECTION.md): rationale and competitive references
- [GAP_ANALYSIS.md](GAP_ANALYSIS.md): current status for each capability area
- [ADRs.md](ADRs.md): architecture decisions
- [ARCHITECTURE.md](../ARCHITECTURE.md): runtime layers and event flow
