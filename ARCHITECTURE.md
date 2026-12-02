# AgentOS Architecture

Runtime layers, state ownership, execution flow, and persistence. Read this before changing anything under `src/runtime/` or `src-tauri/`.

The product spec is in [docs/PRD.md](docs/PRD.md). Architecture decisions are in [docs/ADRs.md](docs/ADRs.md). What's real versus simulated today is tracked in [docs/GAP_ANALYSIS.md](docs/GAP_ANALYSIS.md).

> **Revision note (December 2026).** This document has been rewritten to describe the code as it is (Sprints 1–13), followed by the [first-release target](#first-release-target-architecture). The previous version described the orchestrator simulation and a "planned" `TaskGraphEngine`. Both are out of date: the engine shipped in Sprint 2, and the simulation was removed in Sprint 4.
>
> **Harness only (ADR-008).** AgentOS is moving to running the user's installed coding tools and nothing else. The model layer described under "current" below (`providers/`, `inference/`, and the model-calling agents) is marked 🗑 and is removed in Sprint 15.

---

## Core Model

**The board is where work happens. The graph is the record.** ([ADR-003](docs/ADRs.md#adr-003-task-graph-as-source-of-truth), [ADR-004](docs/ADRs.md#adr-004-board-as-the-primary-surface-over-the-graph))

- `TaskGraphEngine` over `LocalStore` holds every project, epic, task (card), and dependency edge.
- Every action appends to the **event log**, which is never edited or truncated.
- The board, list, session, timeline, agents, workspaces, cost, and replay views are all **projections** of the graph, the event log, and the session records. No view keeps its own copy of the work.

---

## Layers (current)

```
┌──────────────────────────────────────────────────────────────────────┐
│  UI — React (src/components/)                                        │
│  Board · List · Card detail · Session · Activity · Review · Replay   │
└───────────────┬──────────────────────────────────────────────────────┘
                │ hooks: useGraphTasks, useGraphSession, useGraphAgents,
                │        useGraphWorkspaces, useProjectCost, useReplay …
┌───────────────▼──────────────────────────────────────────────────────┐
│  Context providers (src/context/) — subscribe to singletons          │
│  TaskGraphContext · ExecutionContext · OrchestratorContext ·         │
│  RuntimeContext · ReplayContext                                      │
└───────────────┬──────────────────────────────────────────────────────┘
                │ subscribe / call
┌───────────────▼──────────────────────────────────────────────────────┐
│  Runtime singletons (src/runtime/)                                   │
│                                                                      │
│  TaskGraphEngine ──── canonical graph, readiness, transitions        │
│  ExecutionCoordinator ─ dispatches ready nodes to built-in agents    │
│  OrchestratorRuntime ── projects graph + events → sessions, reviews, │
│                         dependencies, timeline                       │
│  RuntimeEngine ──────── workspace mount, provider health, worktree   │
│                         list, simulated session interventions        │
└───────┬─────────────────────────┬──────────────────────┬─────────────┘
        │                         │                      │
┌───────▼─────────────┐ ┌─────────▼──────────┐ ┌─────────▼─────────────┐
│ Agents              │ │ Inference          │ │ Supporting modules    │
│ agents/ planner,    │ │ inference/,        │ │ memory/ skills/ cost/ │
│ builder, reviewer,  │ │ providers/ Ollama, │ │ replay/ governance/   │
│ testWriter          │ │ OpenAI-compatible  │ │ execution/            │
└───────┬─────────────┘ └────────────────────┘ └───────────────────────┘
        │
┌───────▼──────────────────────────────────────────────────────────────┐
│  Seams                                                               │
│  getLocalStore()   → tauriLocalStore (SQLite) | memoryLocalStore     │
│  getDesktopBridge() → TauriBridge | WebBridge (simulated)            │
└───────┬──────────────────────────────────────────────────────────────┘
        │ invoke() — desktop only
┌───────▼──────────────────────────────────────────────────────────────┐
│  Rust (src-tauri/src/)                                               │
│  db/ schema + CRUD · store_commands.rs · commands.rs (git, worktrees,│
│  allowlisted commands, file read/write/search) · skills_commands.rs  │
└──────────────────────────────────────────────────────────────────────┘
```

---

## State Ownership

Runtime singletons own all state. React contexts subscribe and hold snapshots. There is no Redux, Zustand, or global atom store.

| Singleton | Owns | Notes |
|---|---|---|
| `TaskGraphEngine` (`taskGraphEngine.ts`) | Active project, nodes, edges, `readyNodeIds` | The only writer of graph state. Uses `upsertNode`, `upsertEdge`, `transitionNode`, and `updateNodeMetadata`. Deleting nodes and edges exists in `LocalStore` but not on the engine yet. |
| `ExecutionCoordinator` (`executionCoordinator.ts`) | `autoRun`, `running`, `activeNodeId`, `lastError` | Runs **one node at a time**. `tick()` picks from `readyNodeIds`. `runNode()` (manual) doesn't check dependencies yet (Sprint 15). |
| `OrchestratorRuntime` (`orchestratorRuntime.ts`) | Session, review, and dependency projections, plus the timeline feed | Rebuilds from the graph and `store.listEvents()` whenever the graph changes. Runs no simulation. |
| `RuntimeEngine` (`runtimeEngine.ts`, `runtimeReducer.ts`) | Workspace mount, provider status, worktree and patch lists, notifications | Reducer-driven. Still holds the simulated paths listed [below](#real-vs-simulated). |

The graph state and the runtime mechanics state are kept separate ([ADR-002](docs/ADRs.md#adr-002-dual-singleton-runtime-runtimeengine--orchestratorruntime)). Anything that crosses between them goes through projections such as `graphToActiveSessions` and `graphToReviewSessions`, never through direct writes.

---

## Execution Flow (current, being replaced 🗑)

```
Goal entry (GoalEntryOverlay)
  → plannerAgent: provider completion → JSON → planSchema validation
  → persistPlan: create project, epic, and task nodes + edges; plan_created event
  → TaskGraphEngine recomputes readyNodeIds → subscribers notified

ExecutionCoordinator.tick() (auto-run) or runNode(id) (manual)
  → recallContext (memory) + applySkillsForNode (skills)
  → role dispatch:
      builder      → createWorktree → LLM (streams if supported) → writeWorkspaceFiles → getGitDiff
      test-writer  → runWorkspaceCommand (allowlisted) in upstream worktree → testOutputParser
      reviewer     → loadUpstreamReviewContext (diff, tests, builder summary) → LLM verdict
  → persistExecution: session data, node metadata, recordTokenUsage, events
  → on failure: spawnBuilderFixTask / spawnReviewFixTask → new linked node
  → on approval (human, or reviewer in Autonomous mode): mergeAfterApproval
      → merge_worktree → remove_worktree; on conflict → spawnMergeFixTask, node blocked
  → captureMemory at milestones
```

The governance mode (`governancePolicy.ts`) decides whether auto-run is enabled and whether merging needs a human approval.

**Known defect:** nothing commits the builder's files. `merge_worktree` checks out the target branch in the user's repo and merges a branch with no new commits, so it reports success. `remove_worktree --force` then deletes the work. Sprint 14 fixes this ([GAP_ANALYSIS → Critical Defect](docs/GAP_ANALYSIS.md#critical-defect)).

---

## Persistence

| Concern | Where |
|---|---|
| Desktop store | SQLite at `app_data_dir/agentos.db` via `rusqlite` ([ADR-001](docs/ADRs.md#adr-001-tauri-first-local-persistence)) |
| Browser store | `memoryLocalStore`: a fully in-memory store, lost on reload |
| Schema | `src-tauri/src/db/schema.rs`. v1: `projects`, `graph_nodes`, `graph_edges`, `events`, `sessions`. v2: `agent_memories` with FTS. Migrations are numbered by `user_version` and **only ever appended**. |
| IPC | `store_commands.rs`, mirrored by `LocalStore` in `src/runtime/store/localStoreTypes.ts` |
| Boot gate | `usePersistence` runs `store_init` before the shell renders |
| Event log | `store_append_event` / `store_list_events`. Append-only. Timeline and replay read from it. |

Adding a store capability takes four changes: the Tauri command in `store_commands.rs` (registered in `main.rs`), the method on `LocalStore`, and an implementation in both `tauriLocalStore` and `memoryLocalStore`.

---

## Desktop Bridge

All filesystem, git, and process access goes through `getDesktopBridge()` (`src/runtime/desktop/`). UI and runtime code must not import `@tauri-apps/api` for these capabilities.

| Bridge method | Rust command | Web behavior |
|---|---|---|
| `pickDirectory`, `validateRepo`, `getPlatform` | `plugin-dialog`, `validate_repo`, `get_platform` | Simulated |
| `createWorktree`, `mergeWorktree`, `removeWorktree` | `create_worktree`, `merge_worktree`, `remove_worktree` (restricted to `.agentos/worktrees/`) | Simulated |
| `runWorkspaceCommand` | `run_workspace_command`, checked against `ALLOWED_PREFIXES` | Simulated |
| `getGitDiff`, `writeWorkspaceFiles`, `readWorkspaceFile`, `searchWorkspace` | Same names | Simulated |
| `discoverSkills` | `skills_commands::discover_skills` | Bundled skills only |

All of these are **one-shot** calls. No long-lived processes are spawned yet. The [first-release target](#first-release-target-architecture) adds a process host for that.

---

## Real vs Simulated

The PRD forbids presenting simulated behavior as real. Current state:

| System | State |
|---|---|
| Graph, events, sessions, memory persistence | **Real** (desktop SQLite) and in-memory on the web |
| Worktree creation, diff, file write, allowlisted commands | **Real** on desktop, simulated on the web |
| Merge on approve | **Broken**. It loses the work and switches the user's checkout (Sprint 14). |
| Replay, memory recall, skills loader | **Real** |
| Planner, builder, reviewer LLM calls, provider registry, token pricing | **Real but being removed** 🗑 (ADR-008). Keys come from build-time env vars, and Anthropic calls fail CORS in the webview. |
| Claude Code and Codex runners | **Missing**. Sprints 15 and 16. |
| Role skills (planner, code reviewer, bug reviewer, tester) | **Missing**. Sprint 17. |
| Runtime daemon (`runtimeDaemon.ts`) | **Fake**. No process exists. Status, CPU, memory, throughput, provider, Docker, sandbox, and Ollama values are fixed or random. |
| Connection diagnostics (`runtimeConnection.ts`) | **Fake**. Random latency. |
| Terminal (`terminalBridge.ts`) | **Fake** shell |
| Session pause, resume, takeover, inject, rerun tests | **Simulated**. Local React state and timed scripts (`runtimeMockData.ts`). |
| Permission escalations | **Simulated** trigger (`SIMULATE_ESCALATION`), but approving one really re-runs the command |
| `PermissionsPanel` | **Display only**. The Rust allowlist is the only enforcement. |
| Workspace mount and sandbox status | **Simulated** timers. Only the final `localStorage` write is real. |
| Repo binding | **Global**. One `localStorage` key, not stored per project. |

The full list, with a fix assigned for each, is in [GAP_ANALYSIS.md → Simulated or Unenforced Surfaces](docs/GAP_ANALYSIS.md#simulated-or-unenforced-surfaces).

---

## First-Release Target Architecture

What changes for the [first release](docs/ROADMAP.md#first-release-sprints-1423). Modules marked *(planned)* don't exist yet.

```
┌──────────────────────────────────────────────────────────────────────┐
│  UI: Board · Card (activity feed, evidence, review) · Supervisor inbox│
└───────────────┬──────────────────────────────────────────────────────┘
┌───────────────▼──────────────────────────────────────────────────────┐
│  TaskGraphEngine (+ edit/delete/assignee ops)   Event log            │
└───────────────┬──────────────────────────────────────────────────────┘
┌───────────────▼──────────────────────────────────────────────────────┐
│  ExecutionCoordinator                                                │
│    dependency check (manual + auto) → PolicyEngine check → dispatch  │
└──────┬─────────────────────┬──────────────────────┬──────────────────┘
       │                     │                      │
┌──────▼───────────┐ ┌───────▼─────────────┐ ┌──────▼──────────────────┐
│ PolicyEngine     │ │ Runner interface    │ │ ContextPacket builder   │
│ (planned)        │ │ (planned)           │ │ (planned)               │
│ layered policy × │ │ ClaudeCodeRunner    │ │ brief · repo rules ·    │
│ runner caps →    │ │ CodexRunner         │ │ criteria · decisions ·  │
│ allow / refuse   │ │ + role skill inject │ │ memory · skills ·       │
│                  │ │ declared caps       │ │ upstream handoff        │
└──────┬───────────┘ └───────┬─────────────┘ └─────────────────────────┘
       │ permission requests │ normalized events
┌──────▼─────────────────────▼─────────────────────────────────────────┐
│  Supervisor inbox (planned): questions · proposals · permissions ·   │
│  merge approvals → decision events → recheck against target          │
└──────────────────────────────────────────────────────────────────────┘
       │
┌──────▼───────────────────────────────────────────────────────────────┐
│  Process host (planned, Rust core) — supervises `claude -p` stream-  │
│  json and `codex app-server` processes under the user's own logins   │
│  Workspace binding: repo per project · base commit · ports · sandbox │
└──────────────────────────────────────────────────────────────────────┘
```

| Component | Decision | Sprint |
|---|---|---|
| Commit-then-merge without touching the user's checkout; demo layer removed; repo bound per project | GAP_ANALYSIS Critical Defect, PRD principle 4 | S14 |
| `Runner` / `RunnerSession`, declared capabilities, process host, Claude Code runner; model layer removed | [ADR-005](docs/ADRs.md#adr-005-runner-interface-with-declared-capabilities), [ADR-008](docs/ADRs.md#adr-008-harness-only-no-model-api-calls-roles-are-skills) | S15 |
| Codex runner and conformance tests | ADR-005 | S16 |
| Role skills (planner, code reviewer, bug reviewer, tester) injected into runner sessions | ADR-008 | S17 |
| Board edits as graph mutations, human assignees | [ADR-004](docs/ADRs.md#adr-004-board-as-the-primary-surface-over-the-graph) | S18 |
| Base commit, per-repo commands, ports, sandbox | [ADR-006](docs/ADRs.md#adr-006-enforced-governance-and-a-single-supervisor-inbox) (enforcement) | S19 |
| Policy engine and supervisor inbox | ADR-006 | S20 |
| Context packets, handoffs, restart reconciliation | PRD area 5 | S21 |
| Approvals and evidence bound to revisions | [ADR-007](docs/ADRs.md#adr-007-approvals-bind-to-exact-revisions) | S22 |

**Effect on existing layers.**
- `RuntimeEngine`'s simulated paths are deleted in S14. Session controls come back in S15 as `RunnerSession` operations, shown only when the runner declares the capability.
- `ExecutionCoordinator` keeps scheduling, but each card becomes a runner session plus an optional role skill instead of a call to an agent function.
- `providers/`, `inference/`, `agents/*` model calls, and `skillAgentLoop` are removed. `planSchema`/`persistPlan`, `testOutputParser`, the fix-spawn modules, and `mergeAfterApproval` are kept and rewired.
- `OrchestratorRuntime` keeps projecting, with runner events added to the timeline.
- New session and revision fields require an append-only migration (schema v3).

---

## Extending the Runtime

### Adding a graph-backed feature
1. Represent it as node metadata, an edge, or an event. Change `src/types/graph.ts` only when necessary, because it's the contract shared by the store, UI, and agents.
2. Write through `TaskGraphEngine` or `store.appendEvent`.
3. Add a pure projection function (`*Projections.ts` or `graphProjections.ts`) with a test.
4. Read it in the UI through a hook. Never through mock data.

### Adding an event type
Runtime events use `SCREAMING_SNAKE_CASE` and orchestrator events use `snake_case`. Map new types in `eventProjection.ts` and keep the existing mappings stable, because replay depends on them.

### Adding state to `RuntimeEngine`
1. Add the field to `RuntimeState` in `runtimeReducer.ts`, with an initial value.
2. Add a `RuntimeAction` variant and handle it in the reducer.
3. Add the `RuntimeEventType` in `runtimeTypes.ts` and emit it from `runtimeEngine.ts`.
4. Dispatch it from `RuntimeContext.tsx`.

### Adding state to `OrchestratorRuntime`
It should be derived from the graph or events in `hydrateFromStore()`. If it can't be derived, it probably belongs in the graph.

---

## Design Constraints

- **Singletons own state. React subscribes.** Updates go through each singleton's `patch()`, `transitionNode()`, or reducer.
- **The graph is canonical. Views are projections.** No feature should be added on a mock path.
- **The event log is append-only.** Don't reintroduce in-memory-only or capped timelines.
- **Desktop and web capabilities are split.** Native features must check the bridge. The web build simulates and must say so.
- **Agent prompts are assembled in agent files** from graph metadata, recalled memory, and bound skills. Don't copy graph state into UI-only stores.
- **Capabilities are declared, not faked.** Once the runner interface lands, controls are enabled only by what the runner declares (ADR-005).
- **Human decisions are terminal and logged.** An agent can't undo an override or an approval.

---

## Key File Map

| File | Purpose |
|---|---|
| `src/types/graph.ts` | Graph entity contract (Project, GraphNode, GraphEdge, StoredEvent) |
| `src/types/index.ts` | Shared UI and runtime types |
| `src/runtime/taskGraphEngine.ts`, `graphExecutor.ts` | Canonical graph and readiness |
| `src/runtime/executionCoordinator.ts`, `execution/` | Dispatch, persistence, fix spawns, merge |
| `src/runtime/agents/` | Planner, builder, reviewer, and test-writer prompts and model calls 🗑 (S15) |
| `src/runtime/inference/`, `providers/` | Model routing and provider bridges 🗑 (S15) |
| `src/runtime/graphProjections.ts`, `orchestrationProjection.ts`, `sessionProjection.ts`, `agentProjections.ts`, `workspaceProjections.ts`, `providerProjections.ts` | Read models |
| `src/runtime/eventProjection.ts` | Event → timeline mapping (stable, because replay depends on it) |
| `src/runtime/orchestratorRuntime.ts` | Graph and event projection singleton |
| `src/runtime/runtimeEngine.ts`, `runtimeReducer.ts`, `runtimeBridge.ts`, `runtimeDaemon.ts` | Workspace and provider mechanics, plus the fake daemon and other simulations 🗑 (S14) |
| `src/runtime/governance/governancePolicy.ts`, `governancePermissions.ts` | Mode policy and the permission display |
| `src/runtime/memory/`, `skills/`, `cost/`, `replay/` | Memory, skills loop, cost metering, replay |
| `src/runtime/store/` | `LocalStore` interface and both implementations |
| `src/runtime/desktop/` | Desktop bridge seam |
| `src/context/` | Subscription providers |
| `src-tauri/src/db/` | SQLite schema and CRUD |
| `src-tauri/src/store_commands.rs` | Store IPC |
| `src-tauri/src/commands.rs` | Git, worktrees, allowlisted commands, workspace file I/O |
| `src-tauri/src/skills_commands.rs` | Skill discovery |
