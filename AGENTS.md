# AGENTS.md — AgentOS

AgentOS is a local-first Tauri desktop **harness**. It runs the user's installed agentic coding tools (Claude Code, Codex, …) under their own logins, and lets the user break work into cards on a Kanban board, assign cards to tools or to themselves, and approve the merges. It never calls a model API and never uses API keys (ADR-008). The canonical record is SQLite.
## Read before changing

| When you're… | Read |
|---|---|
| Touching `src/runtime/` or `src-tauri/` | `ARCHITECTURE.md`: state ownership, execution flow, persistence, real vs simulated |
| Deciding what a feature should do | `docs/PRD.md`: capability areas and first-release criteria |
| Picking up or scoping roadmap work | `docs/ROADMAP.md`: the current sprint and its exit criteria |
| Checking whether something exists or is faked | `docs/GAP_ANALYSIS.md` |
| Changing a decided design (board, runners, governance, approvals) | `docs/ADRs.md` |

## Current focus

The **first release** (Sprints 14–23 in `docs/ROADMAP.md`), starting with **Sprint 14: Real on a laptop**. Approving a card currently loses the agent's work (`docs/GAP_ANALYSIS.md` → Critical Defect), and the Runtime view is simulated. Each sprint's exit criteria define when it's done.

## Architectural rules

1. **Singletons own state. React subscribes.** `TaskGraphEngine`, `ExecutionCoordinator`, `OrchestratorRuntime`, and `RuntimeEngine` hold state. Contexts in `src/context/` subscribe to them. Add state to a singleton and expose it through a hook.
2. **The graph is canonical. Every view is a projection.** Write work through `TaskGraphEngine` or `store.appendEvent`. Read it through a projection function (`*Projections.ts`, `graphProjections.ts`) and a hook. New features start in the graph.
3. **Board edits are graph mutations** (ADR-004). A card is a task node, and a dependency is an edge. Board lanes come from node state.
4. **Harness only** (ADR-008). Work runs in the user's installed coding tools through `Runner` adapters (ADR-005, Sprints 15–16), which drive the `claude` and `codex` CLIs under the user's login. Add runners, never model API calls, provider settings, or key handling. UI controls come from the capabilities a runner declares.
5. **Governance is enforced before dispatch** (ADR-006). If the policy needs a restriction the runner can't enforce, dispatch is refused with a reason. Every decision is an event.
6. **Approvals bind to a revision** (ADR-007). Reviews, approvals, and handoffs reference a commit SHA or diff hash.
7. **The event log is append-only.** Timeline and replay read from the store. `eventProjection.ts` mappings stay stable because replay depends on them.
8. **Native access goes through the bridges.** Filesystem, git, and process access go through `getDesktopBridge()`. Persistence goes through `getLocalStore()`. Native features need a `WebBridge` fallback that is clearly simulated.
9. **Roles are skills.** Planner, code reviewer, bug reviewer, and tester are SKILL.md role skills that AgentOS injects into a runner session (Sprint 17). Put role behavior in the skill, and put context from the graph, `recallContext.ts`, and bound skills into the runner's session input.
10. **Label simulation honestly.** Before presenting a control as working, check it against GAP_ANALYSIS → "Simulated or Unenforced Surfaces".

## Changing contracts

| File | How to change it |
|---|---|
| `src-tauri/src/db/schema.rs` | Append a new `user_version` migration. Existing migrations stay as written. |
| `src/types/graph.ts` | Shared by the store, UI, and agents. Update all three in the same change. |
| `src/runtime/eventProjection.ts` | Add new event mappings. Keep existing ones so replay still works. |
| A store capability | Add the Tauri command (`store_commands.rs`, registered in `main.rs`), the `LocalStore` method, and implementations in both `tauriLocalStore` and `memoryLocalStore`. |
| Runtime layers | Update `ARCHITECTURE.md` in the same change. |
| Roadmap stages | Edit `src/data/roadmapPhases.ts` and `docs/ROADMAP.md` together. |

## Naming

Components are `PascalCase.tsx`. Runtime singletons are `xxxEngine.ts` or `xxxRuntime.ts`. Runtime events use `SCREAMING_SNAKE_CASE`, and orchestrator and store events use `snake_case`.

## Verify

Before calling work done, run `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build`. CI runs all four, in that order. CI doesn't build Tauri, so native changes need `npm run dev`, which requires Rust. `npm run dev:web` uses an in-memory store with simulated bridges.

## Environment gotchas

- The desktop store is at Tauri `app_data_dir/agentos.db`. The browser preview loses data on reload.
- The repo path is currently one global `localStorage` key (`agentos.repoPath`), not stored per project. It becomes per-project in Sprint 14.
- `src/runtime/providers/`, `inference/`, the model calls in `agents/`, and `skillAgentLoop.ts` are being removed (Sprint 15). Don't extend them.
- `runtimeDaemon.ts`, `runtimeConnection.ts`, `terminalBridge.ts`, `runtimeMockData.ts`, and the scripted `RuntimeEngine` commands are fake and are deleted in Sprint 14. Don't build on them.
- `ExecutionCoordinator` runs one node at a time, inside the webview. `runNode()` skips the dependency check until Sprint 18.
- No `.env` is needed. Runner tools use their own logins (`claude`, `codex login`).
