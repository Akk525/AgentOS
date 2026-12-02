# Contributing to AgentOS

AgentOS is in active development. Contributions are welcome — bugs, features, docs, and design feedback.

---

## Local Setup

```bash
git clone https://github.com/your-org/agentos
cd agentos
npm install
npm run dev          # Tauri desktop app (default — requires Rust)
npm run dev:web      # browser preview only at localhost:5173
npm run build        # production build (also runs tsc)
npm run lint         # ESLint
```

**Default mode is the Tauri desktop app** with SQLite persistence (`src/runtime/store/`). Browser preview (`npm run dev:web`) uses an in-memory store. The task graph engine (`TaskGraphEngine`) is the canonical work representation; Kanban, Plan, and Sessions are graph projections. See [docs/ROADMAP.md](docs/ROADMAP.md) for sprint status and [docs/GAP_ANALYSIS.md](docs/GAP_ANALYSIS.md) for remaining gaps.

---

## Architecture Overview

Read [ARCHITECTURE.md](ARCHITECTURE.md) for a full walkthrough. The key principle: **runtime singletons own state and notify React contexts via observer subscriptions.** There is no Redux, no Zustand, no global atoms.

```
RuntimeEngine / OrchestratorRuntime  →  Context Provider  →  React UI
       (singleton)                       (useState + subscribe)
```

---

## Adding a New View

1. Create `src/components/your-view/YourView.tsx`
2. Add the view name to the `View` type in `src/App.tsx`
3. Add a `case 'your-view'` in `AppShell.tsx → renderView()`
4. Add a nav entry in `src/components/layout/Sidebar.tsx → STATIC_NAV`

---

## Adding a New Runtime Event

1. Add the event type string to `RuntimeEventType` in `src/runtime/runtimeTypes.ts`
2. Emit it from `RuntimeEngine` via `this.emit({ type: 'YOUR_EVENT', ... })`
3. Handle it in `RuntimeContext.tsx → useEffect` dispatch block
4. Add to reducer in `src/runtime/runtimeReducer.ts` if it mutates state

---

## Adding a New Orchestration Event

1. Add the type to `OrchestratorEventType` in `src/types/index.ts`
2. Add a config entry in `OrchestratorTimeline.tsx → TYPE_CONFIG`
3. Emit via `this.pushEvent(...)` in `orchestratorRuntime.ts`

---

## Adding Graph-Backed Data

Mock data was removed in Sprint 13. Every view reads from the task graph, the event log, or session records.

1. Store the data as node metadata, an edge, or an event, written through `TaskGraphEngine` or `store.appendEvent`.
2. Add a pure projection function (`src/runtime/*Projections.ts` or `graphProjections.ts`) with a `*.test.ts`.
3. Expose it through a hook in `src/hooks/` and read it in the component.

For demo content in the browser preview, extend the opt-in seed in `src/data/demoGraphSeedData.ts`. ARCHITECTURE.md → "Extending the Runtime" has the full recipe.

---

## Naming Conventions

| Thing | Convention |
|---|---|
| Components | `PascalCase.tsx` |
| Hooks | `useXxx.ts` |
| Runtime singletons | `xxxRuntime.ts`, `xxxEngine.ts` |
| Types | `PascalCase` for interfaces, `camelCase` for type aliases |
| Event type strings | `SCREAMING_SNAKE_CASE` in runtimeTypes, `snake_case` in OrchestratorEventType |

---

## Coding Expectations

- TypeScript strict mode is on. All types must be explicit.
- No `any`. If you need escape hatches, use `unknown` with a type guard.
- Components under `src/components/orchestration/` consume `useOrchestrator()`.
- Components under `src/components/runtime/` consume `useRuntime()`.
- Keep components under ~200 lines. Extract sub-components or hooks if needed.
- No comments explaining what code does. Comments only for non-obvious constraints.

---

## Design System

Tokens, colors, type (IBM Plex Sans), and layout rules are defined in [`.interface-design/system.md`](.interface-design/system.md), with the token values in `src/index.css` and `tailwind.config.js`. In new code, use the semantic names (`bg-panel`, `text-ink-2`, `bg-signal/10`). The legacy palette names are remapped and kept only for compatibility.

**Motion:** always use `framer-motion`. Keep durations short (0.15–0.3s). Use `AnimatePresence` for mount/unmount. The runtime should feel calm, not animated for its own sake.

---

## Pull Request Checklist

Before submitting a PR:

- [ ] `npm run build` passes with no TypeScript errors
- [ ] `npm run typecheck` and `npm run test` pass
- [ ] `npm run lint` passes
- [ ] New components follow existing patterns (glass cards, monospace text, motion)
- [ ] New types are added to `src/types/index.ts`
- [ ] New data comes from graph, event, or session projections, not hardcoded in components
- [ ] Simulated behavior is labeled in the UI and listed in `docs/GAP_ANALYSIS.md`
- [ ] No `console.log` left in production code
- [ ] PR description clearly explains what changed and why

---

## Ground Rules

- Runtime singletons own state, and React subscribes to them. The observer pattern is intentional, so don't add a global state manager.
- Persistence is local: SQLite through `getLocalStore()`.
- AgentOS is a harness: work runs in the user's installed coding tools through runners. Don't add model API calls, provider settings, or API key handling (ADR-008).
- Agents run under supervision. Every run is visible on its card, follows the project's governance mode, and logs its decisions to the event log.
- Keep motion calm. The runtime should feel quiet, not gamified.
