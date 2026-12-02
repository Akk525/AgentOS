# AGENTS.md — AgentOS

AgentOS is a local-first Tauri desktop harness for planning and supervising software work across coding agents. The user edits a plan on a Kanban board and assigns cards to Codex, Claude Code, built-in agents, or themselves. AgentOS owns the plan, context, permissions, and history. The canonical record is SQLite.

## Read before changing

| When you're… | Read |
|---|---|
| Touching `src/runtime/` or `src-tauri/` | `ARCHITECTURE.md`: state ownership, execution flow, persistence, real vs simulated |
| Deciding what a feature should do | `docs/PRD.md`: capability areas and first-release criteria |
| Picking up or scoping roadmap work | `docs/ROADMAP.md`: the current sprint and its exit criteria |
| Checking whether something exists or is faked | `docs/GAP_ANALYSIS.md` |
| Changing a decided design (board, runners, governance, approvals) | `docs/ADRs.md` |

## Current focus

The **first release** (Sprints 14–22 in `docs/ROADMAP.md`). Sprint 13 (the board-first shell) is in the working tree and not yet committed. Each sprint's exit criteria define when it's done.

## Architectural rules

1. **Singletons own state. React subscribes.** `TaskGraphEngine`, `ExecutionCoordinator`, `OrchestratorRuntime`, and `RuntimeEngine` hold state. Contexts in `src/context/` subscribe to them. Add state to a singleton and expose it through a hook.
2. **The graph is canonical. Every view is a projection.** Write work through `TaskGraphEngine` or `store.appendEvent`. Read it through a projection function (`*Projections.ts`, `graphProjections.ts`) and a hook. New features start in the graph.
3. **Board edits are graph mutations** (ADR-004). A card is a task node, and a dependency is an edge. Board lanes come from node state.
4. **Agents run behind `Runner`** (ADR-005, from Sprint 14). UI controls come from the capabilities a runner declares. A missing capability is shown as unavailable.
5. **Governance is enforced before dispatch** (ADR-006). If the policy needs a restriction the runner can't enforce, dispatch is refused with a reason. Every decision is an event.
6. **Approvals bind to a revision** (ADR-007). Reviews, approvals, and handoffs reference a commit SHA or diff hash.
7. **The event log is append-only.** Timeline and replay read from the store. `eventProjection.ts` mappings stay stable because replay depends on them.
8. **Native access goes through the bridges.** Filesystem, git, and process access go through `getDesktopBridge()`. Persistence goes through `getLocalStore()`. Native features need a `WebBridge` fallback that is clearly simulated.
9. **Prompts are assembled in agent files** (`src/runtime/agents/`) from graph metadata, `recallContext.ts`, and `applySkillsForNode.ts`.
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

Before calling work done, run `npm run typecheck`, `npm run test`, and `npm run build`. Repo-wide `npm run lint` has failures that predate current work, so lint the files you touched. CI doesn't build Tauri, so native changes need `npm run dev`, which requires Rust. `npm run dev:web` uses an in-memory store with simulated bridges.

## Environment gotchas

- The desktop store is at Tauri `app_data_dir/agentos.db`. The browser preview loses data on reload.
- The repo path is currently one global `localStorage` key (`agentos.repoPath`), not stored per project. It becomes per-project in Sprint 18.
- `ExecutionCoordinator` runs one node at a time. `runNode()` skips the dependency check until Sprint 15.
- Provider keys come from `.env` (see `.env.example`). Ollama is the local default.
