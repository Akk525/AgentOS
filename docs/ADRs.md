# Architecture Decision Records — AgentOS

> Synced from AKK-OS vault (2026-06-14). ADR-004 to ADR-007 and the updates to ADR-001 to ADR-003 were added in the repo on 2026-12-02 and haven't been synced back to the vault yet. See also [`PRD.md`](PRD.md), [`ROADMAP.md`](ROADMAP.md), and [`GAP_ANALYSIS.md`](GAP_ANALYSIS.md).

---

# ADR-001: Tauri-first local persistence

## Status
Accepted

## Context
AgentOS requires durable local storage for projects, task graphs, events, and sessions. Browser-only storage is ephemeral and unsuitable as the primary development target for a local-first agent runtime.

## Decision
Make **Tauri desktop the default dev entry point** (`npm run dev`) with SQLite at `app_data_dir/agentos.db`. Browser preview (`npm run dev:web`) uses an in-memory `LocalStore` fallback with a dismissible banner.

Boot gate: `usePersistence` initializes the store before the Observatory renders.

## Evidence
- `src-tauri/src/db/`, `store_commands.rs`
- `src/runtime/store/tauriLocalStore.ts`, `memoryLocalStore.ts`
- `package.json` dev scripts
- `docs/ROADMAP.md` Sprint 1

## Consequences
**Positive:** Real persistence for graph, events, sessions; native git/worktree integration path.

**Negative:** Requires Rust toolchain; browser preview loses data on reload.

## Follow-up
~~Ensure all views hydrate from the store.~~ Done in Sprints 1–4 and Sprint 13. Worktree reconciliation on boot is still open (Sprint 19), as is restart recovery for running sessions (Sprint 21).

---

# ADR-002: Dual-singleton runtime (RuntimeEngine + OrchestratorRuntime)

## Status
Accepted

## Context
AgentOS UI needs two distinct state domains: low-level runtime concerns (worktrees, patches, providers) and high-level orchestration concerns (sessions, plans, reasoning, governance timeline). Merging them creates coupling and complicates event flow.

## Decision
Maintain **two independent singleton state trees**:

1. **RuntimeEngine** — reducer-driven; worktrees, patches, provider health, daemon status
2. **OrchestratorRuntime** — `patch()` + subscriber set; sessions, plans, blockers, reviews, timeline

React contexts (`RuntimeContext`, `OrchestratorContext`) subscribe independently.

## Evidence
- `ARCHITECTURE.md` state model section
- `src/runtime/runtimeEngine.ts`, `orchestratorRuntime.ts`
- `src/context/RuntimeContext.tsx`, `OrchestratorContext.tsx`

## Consequences
**Positive:** Clear separation of concerns; orchestration can evolve independently of worktree runtime.

**Negative:** Two subscription paths; risk of projection drift between graph store and orchestrator state.

## Follow-up
~~Derive orchestrator sessions from `TaskGraphEngine` projections (`graphToActiveSessions`).~~ Done in Sprint 4. `RuntimeEngine` still runs simulated session interventions (inject, escalation, terminal lines from `runtimeMockData.ts`). Sprint 14 deletes them, and [ADR-005](#adr-005-runner-interface-with-declared-capabilities) provides real session controls through `RunnerSession` in Sprint 15.

---

# ADR-003: Task graph as source of truth

## Status
Accepted. The pivot was completed in Sprint 13 (2026-12), when the mock data was removed.

## Context
Early prototypes used disconnected data: `mockTasks` for Kanban, `RuntimePlan` for plans, and a self-contained orchestrator simulation. This prevents consistent state across Observatory views and blocks real agent execution tracking.

## Decision
Establish **`TaskGraphEngine` over `LocalStore`** as the canonical work representation. Kanban, Plan, Dashboard, Sessions, and Timeline become **read-only projections** of graph nodes/edges and stored events.

## Evidence
- `docs/PRD.md` design principle 1 ("The board is where work happens. The graph is the record.")
- `src/runtime/taskGraphEngine.ts`, `graphProjections.ts`, `eventProjection.ts`
- `docs/ROADMAP.md` Sprints 2–4 and 13
- `src/runtime/agentProjections.ts`, `workspaceProjections.ts`, `providerProjections.ts`

## Alternatives Considered
**Keep mock parallel systems:** Rejected — blocks Year 1 agent loop and replay provenance.

**External graph database:** Rejected for local-first — SQLite sufficient for single-user desktop.

## Consequences
**Positive:** Unified data layer; replay and cost rollups can trace to graph nodes.

**Negative:** Every new feature needs a graph or event representation before it can have a UI.

## Follow-up
UI mock paths are closed. The remaining simulated surfaces are tracked in `docs/GAP_ANALYSIS.md` under "Simulated or Unenforced Surfaces". [ADR-004](#adr-004-board-as-the-primary-surface-over-the-graph) makes the board the primary projection.

---

# ADR-004: Board as the primary surface over the graph

## Status
Accepted (2026-12). This supersedes the June 2026 PRD principle "Not Kanban. Not chat. The graph."

## Context
The June PRD made the graph itself the user's main surface and treated Kanban as a minor projection. In the December 2026 product review, users wanted to manage work as small, editable cards with clear lanes, the way Vibe Kanban and Kepler work. A dependency graph is the right *record*, but a poor everyday *workspace*.

## Decision
- The **Kanban board is the default view** when the app opens. It has four lanes: Backlog, In progress, Review & issues, and Done. The list view shares the board's search and filters.
- **The graph stays canonical** ([ADR-003](#adr-003-task-graph-as-source-of-truth)). A card is a task node, and a dependency is an edge. Board lanes come from node state and readiness. The board stores no separate state.
- **Edits on the board are graph mutations.** Creating, editing, splitting, reordering, deleting, and reassigning a card all go through `TaskGraphEngine`, and each emits an event.
- **Humans are assignees.** A card can be assigned to a runner or to a person, and human-owned cards sit on the same board.

## Evidence
- `docs/PRD.md` design principle 1 and area 1, `docs/PRODUCT_DIRECTION.md`
- `src/components/tasks/TaskBoard.tsx`, `taskBoardStatus.ts`, `src/components/layout/AppShell.tsx` (Sprint 13)

## Alternatives Considered
**Graph view as primary:** Rejected. It's hard to scan and edit, and it hides what needs attention.

**A separate board store synced to the graph:** Rejected. It recreates the parallel-systems problem that ADR-003 removed.

## Consequences
**Positive:** A familiar workspace, an obvious place for editing and assignment, and one source of truth.

**Negative:** `TaskGraphEngine` needs delete and reorder operations, and a model for human assignees. Lane placement rules must stay consistent between the board and the scheduler.

## Follow-up
Sprint 18: card editing, the assignee model, blocked-by explanations. Open question: should users be able to define custom lanes? (PRD open question 3)

---

# ADR-005: Runner interface with declared capabilities

## Status
Accepted (2026-12). Amended the same day by [ADR-008](#adr-008-harness-only-no-model-api-calls-roles-are-skills): there are no built-in agents, and Claude Code is driven through its CLI rather than the Agent SDK. The transport (native adapters or ACP) is still open.

## Context
AgentOS's original agents called model APIs directly from `ExecutionCoordinator`. The product is now a harness over the user's installed coding tools (ADR-008). The first release needs Claude Code and Codex as live sessions on a card. These tools differ in what they support: streaming, steering mid-turn, interrupt, resume, approval hooks, native skills, and sandboxing. The UI currently shows session controls that don't reach any real run.

## Decision
- Every agent runs behind a **`Runner` / `RunnerSession` interface** with these operations: start, send follow-up, interrupt, resume, and stop. Each runner emits a normalized event stream: message, tool call, tool result, permission request, usage, and completion.
- **Each runner declares its capabilities**: streaming, steering, interrupt, resume, approval hooks, native skills, filesystem sandbox, and network sandbox. The UI enables controls and the policy engine makes decisions **only from these declarations**. A missing capability is shown as unavailable and never simulated.
- **Runners drive the installed CLIs** under the user's existing login:
  - **Claude Code:** `claude -p` with streaming JSON input and output, `--resume`, and `--permission-mode`.
  - **Codex:** `codex app-server`, or `codex exec` as a fallback.

  Neither needs an API key or a bundled runtime.
- **A native process host** in the Tauri app's Rust core spawns and supervises the runner processes. Runs live there rather than in the webview, so they survive a reload of the UI. It replaces the simulated "runtime daemon". The web bridge provides a stub that is clearly labeled.
- Sessions save the runner ID, the native session ID, a snapshot of the declared capabilities, and the event stream.

## Evidence
- `docs/PRD.md` area 3 and design principles 3 and 4, `docs/ROADMAP.md` Sprints 15 and 16
- `src/runtime/executionCoordinator.ts`, `src/runtime/desktop/` (bridge seam)
- `claude --help` (2.1.x) and `codex --help` (0.173), checked locally 2026-12-02

## Alternatives Considered
**Wrap the CLIs as one-shot commands:** Rejected. It loses streaming, follow-ups, interrupt, resume, and structured approvals. Both CLIs support streaming sessions.

**Claude Agent SDK in a Node sidecar:** Rejected. It adds a bundled runtime, and it isn't clear that it can run under a user's Claude Code subscription login rather than an API key, which ADR-008 forbids.

**Standardize on ACP immediately:** Deferred. We'll evaluate it after the native adapters work.

## Consequences
**Positive:** One coordinator path for every agent, honest controls, and a cheap way to add new tools.

**Negative:** The adapters follow CLI output formats that may change. Long-lived child processes need careful lifecycle handling on quit, crash, and sleep.

## Follow-up
- Capability conformance tests for each runner (Sprint 16).
- Evaluate ACP (Next, PRD open question 1).

---

# ADR-006: Enforced governance and a single supervisor inbox

## Status
Accepted (2026-12). The sandbox mechanism is still open. See Follow-up.

## Context
Governance modes (Sprint 8) control when merges need approval. Beyond that, the permission UI is display-only. The only real enforcement is the Rust command allowlist. Escalations are raised by a simulation command, and approvals are spread across `ReviewPanel` and `PermissionEscalationModal`. External runners bring real permission requests with them.

## Decision
- **Layered policy.** The governance mode and project policy set the baseline, and a task can only make it stricter. Policy covers reading, writing, running commands, and network access.
- **Enforce or refuse.** Before dispatch, AgentOS compares the effective policy against the runner's declared capabilities ([ADR-005](#adr-005-runner-interface-with-declared-capabilities)). If the runner can't enforce a required restriction, and neither can an OS sandbox, dispatch is blocked and the card says why.
- **Permission preview.** Before a run starts, the card shows what that runner will be able to do.
- **One supervisor inbox.** Questions, plan proposals, permission requests, and merge approvals from every card and runner go into one queue. `PermissionEscalationModal` is folded into it.
- **Decisions are events, rechecked when applied.** Every decision is appended to the event log. A decision applied after a delay is first checked against the current target, such as the file, command, or revision.
- The Rust allowlist stays as a lower bound on what may run.

## Evidence
- `docs/PRD.md` area 4 and design principle 6, `docs/ROADMAP.md` Sprint 20
- `src/runtime/governance/governancePolicy.ts`, `src/runtime/governancePermissions.ts` (display-only), `src-tauri/src/commands.rs` (`ALLOWED_PREFIXES`)

## Alternatives Considered
**Trust each runner's own approval UI:** Rejected. Approvals would be scattered across tools and wouldn't be logged in AgentOS.

**Approve each command with no policy:** Rejected. Too many prompts, with no way to set rules for a whole project.

## Consequences
**Positive:** Governance becomes real. Every approval is in one place and can be audited.

**Negative:** Some runner and policy combinations won't be able to run until sandbox support exists. The policy engine is a new core module.

## Follow-up
Choose the sandbox mechanism for runners that can't sandbox themselves: OS sandbox, containers, or refuse (PRD open question 2, Sprint 19). Scoped, time-limited grants come later (Next).

---

# ADR-007: Approvals bind to exact revisions

## Status
Accepted (2026-12)

## Context
Today an approval in `ReviewPanel` triggers `mergeAfterApproval`, which merges whatever the worktree branch contains at that moment. Worse, builder changes are never committed, so the merge brings in nothing and the worktree cleanup that follows deletes the work. If a builder changes the patch after review, unreviewed code can land. Handoffs between agents also lack a fixed reference to the work being handed over.

## Decision
- Reviews, approvals, and handoffs reference an **immutable revision**: a commit SHA, plus a diff hash when the work isn't committed.
- When a card's revision changes after approval, the **approval is cleared** and the card goes back to review.
- A merge **lands only the approved revision**. A mismatch at merge time is refused and sent to the inbox.
- Evidence such as test results and review comments is recorded against the revision it was produced for.

## Evidence
- `docs/PRD.md` design principle 8 and area 7, `docs/ROADMAP.md` Sprints 21 and 22
- `src/runtime/execution/mergeAfterApproval.ts`

## Alternatives Considered
**Approve the branch:** This is the current behavior. Rejected, because it allows unreviewed changes to land.

## Consequences
**Positive:** What was reviewed is exactly what merges, and handoffs and replay get stable references.

**Negative:** Builders must commit (or AgentOS must snapshot) before review. Tracking revisions adds schema fields, which requires an append-only migration in `schema.rs`.

## Follow-up
Sprint 14 makes every run end in a commit, Sprint 19 records the base commit for each run, and Sprint 22 implements revision-bound approval.

---

# ADR-008: Harness only, no model API calls; roles are skills

## Status
Accepted (2026-12-02)

## Context
AgentOS has a model layer of its own: a provider registry (Ollama, OpenAI, Anthropic), role-routed inference, token pricing, and "built-in" planner, builder, reviewer, and tester agents that call models directly. This requires API keys, which are read from build-time environment variables. A packaged app has nowhere to enter them, and baking them in would expose them. It also makes AgentOS compete with the coding tools it is meant to coordinate. Users already have Claude Code, Codex, and similar tools installed and logged in.

## Decision
- **AgentOS never calls a model API and never asks for, stores, or bundles an API key.** All work runs in the user's installed coding tools under their own logins, through runners ([ADR-005](#adr-005-runner-interface-with-declared-capabilities)).
- **Roles are skills.** AgentOS ships SKILL.md role skills (planner, code reviewer, bug reviewer, and tester) and injects them into a runner session. It uses the tool's native skill mechanism where there is one, and the session prompt otherwise. A card's assignee is a runner plus, optionally, a role skill.
- **The planner is optional.** When it's enabled, it runs read-only with the planner skill and returns a structured plan that AgentOS turns into draft cards for the user to edit. When it's off, the user writes the cards.
- **Removed:** `src/runtime/providers/`, `src/runtime/inference/`, `cost/modelPricing.ts`, the model-calling agents (`plannerAgent`, `builderAgent`, `reviewerAgent`, the model part of `testWriterAgent`), `skillAgentLoop`, LLM memory distillation, the Providers view, the goal-entry model picker, and Ollama support.
- **Usage** is whatever each runner reports: run time and turns always, and tokens or cost only when the tool provides them.

## Evidence
- User decision, 2026-12-02: "this is a harness so I don't want API keys to be used"
- `docs/PRD.md` principles 3–5, area 3, and Role Skills
- `src/runtime/providers/providerRegistry.ts` (`import.meta.env.VITE_*_API_KEY`). A CORS preflight probe showed Anthropic rejects direct webview calls without an extra opt-in header.

## Alternatives Considered
**Keep built-in agents beside the runners:** Rejected. It keeps API keys, a second execution path, and pricing logic that the product doesn't need.

**Keep Ollama for local models:** Rejected. Local models can be used through a tool that supports them, and AgentOS stays out of model serving.

## Consequences
**Positive:** No credentials to manage, no model billing, one execution path, and roles that work with any tool.

**Negative:** Every role depends on a runner being installed and logged in. Plan quality depends on the tool the user picks for the planner. The current agent loop must be replaced, not wrapped, so until Sprint 15 lands there's no way to execute a card.

## Follow-up
- Sprint 15 removes the model layer as the Claude Code runner lands.
- Sprint 17 writes and injects the role skills and turns planner output into draft cards.
- PRD open question 5 asks how to inject skills into tools without native skill support.
