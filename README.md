# AgentOS

**A local-first desktop harness for planning and supervising software work across coding agents.**

[![CI](https://github.com/your-org/agentos/actions/workflows/ci.yml/badge.svg)](https://github.com/your-org/agentos/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-2.1.0--alpha-orange.svg)](CHANGELOG.md)

Describe an outcome. Edit the proposed plan on a Kanban board. Assign small cards to Codex, Claude Code, AgentOS's built-in agents, or yourself. Decide when the resulting changes are ready to merge.

AgentOS owns the plan, the shared context, the permissions, and the execution history. The agents do the work. **Agents execute. You decide.**

**Documentation:** [PRD](docs/PRD.md) · [Product direction](docs/PRODUCT_DIRECTION.md) · [Roadmap](docs/ROADMAP.md) · [Gap analysis](docs/GAP_ANALYSIS.md) · [ADRs](docs/ADRs.md) · [Architecture](ARCHITECTURE.md)

---

## Where AgentOS Fits

| Tool | Where the AI lives | What you manage |
|---|---|---|
| Cursor, IDE agents | Inside the editor | One change at a time |
| Codex, Claude Code | Inside a terminal or app session | One conversation at a time |
| **AgentOS** | **Above the sessions** | **A plan of many small tasks across several agents and you** |

AgentOS isn't another coding agent and isn't a chat wrapper. It keeps the plan, dependencies, permissions, context, evidence, and merge decisions in one durable, local place.

---

## Current Status

**v2.2 Alpha.** Sprints 1–12 have shipped. Sprint 13 (the board-first shell) is done, and the **first release** (Sprints 14–22) is next. See [docs/ROADMAP.md](docs/ROADMAP.md).

**Works today** (desktop, `npm run dev`):
- Kanban board as the main view, with four lanes, a list view, search, and a *Needs attention* filter
- Goal → LLM planner → epics and cards with acceptance criteria and dependencies, saved to SQLite
- Built-in builder, test-writer, and reviewer agents (Ollama, OpenAI, Anthropic) running in real git worktrees
- Failed tests and review rejections create linked fix cards. Approving a card merges it and cleans up the worktree.
- Governance modes (Manual, Assisted, Autonomous, Full Auto), token cost rollups, step-through replay, per-project memory, and SKILL.md skills

**Not yet** (first release; details in the [gap analysis](docs/GAP_ANALYSIS.md)):
- Codex and Claude Code as live sessions on a card
- Editing, splitting, and reassigning cards, including assigning them to a person
- An enforced permission policy and a supervisor inbox
- Handoffs between agents and recovery after a restart
- Per-project workspaces with a base commit, commands, ports, and a sandbox
- Approvals tied to the exact reviewed revision

Some controls are still simulated, as listed in [Known Limitations](#known-limitations). The first release removes them or makes them real.

> **Requires Rust to build in desktop mode.** See [Desktop Setup](#desktop-setup) below.

---

## Screenshots

> Screenshots are pending. Run `npm run dev`, or `npm run dev:web` with the opt-in demo project.
> See [`docs/media/`](docs/media/README.md) for the planned screenshot list.

---

## How It Works

1. **Plan.** Describe a goal. The planner proposes epics and small cards with criteria and dependencies.
2. **Edit.** Adjust the cards and assign each one to an agent or a person. *(Editing comes in Sprint 15.)*
3. **Run.** Ready cards run in their own git worktree. Blocked cards wait for their prerequisites.
4. **Supervise.** Watch the session on the card and answer the agent's questions and permission requests.
5. **Verify.** Tests run, and failures become linked follow-up cards.
6. **Review and merge.** A reviewer (agent or human) checks the diff and test results. You approve, and AgentOS merges.

Every step is recorded in an append-only event log, so any change can be replayed from goal to merge.

---

## Design Principles

- **The board is where work happens. The graph is the record.** Every view is a projection of the task graph and the event log.
- **Small, verifiable cards.** One agent can finish a card, and one reviewer can check it against explicit criteria.
- **Bring your own agents.** Codex, Claude Code, and the built-in agents sit behind one interface that declares what each can actually do.
- **Governance is enforced, not displayed.** If a runner can't enforce a required restriction, the card doesn't run on it.
- **Nothing is lost on restart.** Cards, sessions, worktrees, and approvals persist locally.
- **Approvals bind to exact revisions.** What you reviewed is what merges.
- **Local-first.** SQLite, local repositories, optional cloud providers, and Ollama supported.
- **Honest about what's real.** Simulated behavior is labeled, never presented as real.

---

## Key Concepts

| Concept | Description |
|---|---|
| **Project** | A goal bound to a repository, with its own policy and board |
| **Card** | A task node in the graph, with criteria, assignee, dependencies, worktree, runs, and evidence |
| **Dependency** | A graph edge. The downstream card waits for its prerequisite. |
| **Runner** | An agent adapter: built-in (planner, builder, test-writer, reviewer), Codex, or Claude Code *(external runners are planned)* |
| **Session** | One run of a runner on a card |
| **Worktree** | An isolated git worktree under `.agentos/worktrees/` for each run |
| **Governance mode** | Manual, Assisted (default), Autonomous, or Full Auto: what can run without your approval |
| **Supervisor inbox** | A single queue of agent questions and approval requests *(planned)* |
| **Provider** | A model backend for the built-in agents (Ollama, OpenAI, Anthropic) |

---

## Architecture

```
React UI (board · card · session · activity · review · replay)
   │  hooks + context subscriptions
Runtime singletons
   TaskGraphEngine · ExecutionCoordinator · OrchestratorRuntime · RuntimeEngine
   │
Agents · inference/providers · memory · skills · cost · replay · governance
   │
getLocalStore() → SQLite (desktop) | in-memory (web)
getDesktopBridge() → Tauri (git, worktrees, commands, files) | Web (simulated)
```

State flows one way: runtime singletons → context subscriptions → React. See [ARCHITECTURE.md](ARCHITECTURE.md) for the execution flow, persistence, what's real versus simulated, and the first-release target architecture.

---

## Local Setup

```bash
git clone https://github.com/your-org/agentos
cd agentos
npm install
npm run dev
```

This opens the native AgentOS window (Vite serves the UI at `http://localhost:5173` in the background). With an empty store, you start from goal entry. The browser preview offers an opt-in demo project.

**Requirements:** Node.js 20+, npm 9+, **Rust** (for the default desktop mode)

**Stack:** React 19, TypeScript 6, Vite 8, Tailwind CSS v3, Framer Motion 12, Tauri v2 (desktop), SQLite (`rusqlite`)

### Available scripts

```bash
npm run dev        # Tauri desktop app (default — requires Rust)
npm run dev:web    # Vite browser preview only (in-memory store)
npm run build      # typecheck + production build
npm run typecheck  # typecheck only (no build output)
npm run lint       # ESLint
npm run test       # vitest — all src/**/*.test.ts
npm run preview    # serve production build locally
npm run clean      # remove dist/
npm run tauri:dev  # alias for npm run dev
npm run tauri:build # desktop release build
```

### Environment

Copy `.env.example` to `.env` for provider configuration. Ollama (`OLLAMA_BASE_URL`) is the local default. `ANTHROPIC_API_KEY` and `OPENAI_API_KEY` are optional. No keys are needed for the demo project.

---

## Desktop Setup

`npm run dev` is the desktop app. Rust is required.

**Prerequisites:**
1. Install Rust: `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`
2. Install dependencies: `npm install`
3. On macOS/Linux: no extra steps. On Windows: install WebView2.

**Run:**
```bash
npm run dev
```

This launches the native window with SQLite persistence, real worktrees, allowlisted command execution, live git diffs, and Ollama detection. Use `npm run dev:web` for a browser-only preview without persistence.

---

## Known Limitations

| Limitation | Notes |
|---|---|
| No Codex or Claude Code sessions yet | Only the built-in agents run. Sprints 14, 16, and 17. |
| Cards can't be edited after planning | Sprint 15. Auto-run can also start cards before you review the plan. |
| A manual Run skips the dependency check | Sprint 15 |
| One card runs at a time | Parallel execution is planned after the first release |
| Session pause, takeover, and inject are simulated | They don't affect a real run. Sprint 14. |
| Permissions panel and sandbox status aren't enforced | The Rust command allowlist is the only real enforcement. Sprints 18 and 19. |
| Repo path is global, not stored per project | Sprint 18 |
| Approvals aren't tied to a revision | Sprint 21 |
| Background daemon is a browser singleton | The process host arrives with the runners (Sprint 14) |
| CI doesn't build Tauri | Sprint 22 |
| Single machine only | Cloud and remote runners are deferred |

Full status for each capability area: [docs/GAP_ANALYSIS.md](docs/GAP_ANALYSIS.md).

---

## Project Structure

```
src/
├── components/
│   ├── layout/          # AppShell, Sidebar, TopBar (board-first shell)
│   ├── tasks/           # TaskBoard, TaskColumn, TaskCard
│   ├── sessions/        # AgentSession, Timeline, permissions
│   ├── review/          # ReviewPanel, DiffViewer
│   ├── goal/            # Goal entry
│   ├── replay/ memory/ skills/ providers/ runtime/ orchestration/ …
│   └── shared/          # Design system components
├── context/             # TaskGraph, Execution, Orchestrator, Runtime, Replay contexts
├── hooks/               # Graph, session, cost, memory, replay, skills hooks
├── runtime/             # Singletons, agents, inference, providers, projections,
│                        # memory, skills, cost, replay, governance, store, desktop bridge
├── data/                # Opt-in demo seed and roadmap data
└── types/               # Shared types incl. graph.ts
src-tauri/src/           # Rust: SQLite store, git, worktrees, commands, skills discovery
docs/
├── PRD.md               # Product spec (capability areas, first-release criteria)
├── PRODUCT_DIRECTION.md # Rationale and competitive references
├── ROADMAP.md           # First-release sprints and shipped history
├── GAP_ANALYSIS.md      # Current status for each capability area
└── ADRs.md              # Architecture decisions
```

---

## Roadmap

See [docs/ROADMAP.md](docs/ROADMAP.md), or the Roadmap view in the app.

| Stage | Status | Focus |
|---|---|---|
| Foundation + Phases A–C (Sprints 1–12) | Done | Store, graph, built-in agent loop, governance, cost, replay, memory, skills |
| Sprint 13 | Done (Tauri build unverified) | Board-first shell, mock data removed |
| First Release (Sprints 14–22) | Next | Codex and Claude Code sessions, editable plans, inbox, handoffs, workspaces, revision-bound review |
| Next | Planned | Live agent collaboration, parallel cards, merge queue, previews |

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and workflow, [ARCHITECTURE.md](ARCHITECTURE.md) for runtime layers, and [AGENTS.md](AGENTS.md) if you're an AI coding agent working in this repo. See [CHANGELOG.md](CHANGELOG.md) for version history.

---

## Security

See [SECURITY.md](SECURITY.md) for the responsible disclosure policy and local execution warnings.

---

## License

Apache 2.0. See [LICENSE](LICENSE).
