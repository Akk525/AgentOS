# AgentOS

**A local-first desktop harness for planning and supervising software work across coding agents.**

[![CI](https://github.com/your-org/agentos/actions/workflows/ci.yml/badge.svg)](https://github.com/your-org/agentos/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)
[![Version](https://img.shields.io/badge/version-2.1.0--alpha-orange.svg)](CHANGELOG.md)

Describe an outcome. Edit the proposed plan on a Kanban board. Assign small cards to Claude Code, Codex, other agentic coding tools, or yourself. Decide when the resulting changes are ready to merge.

**AgentOS is a harness.** It runs the coding tools you already have installed, under your own login for each one. It never calls a model API and never asks for an API key.

AgentOS owns the plan, the shared context, the permissions, and the execution history. The agents do the work. **Agents execute. You decide.**

**Documentation:** [PRD](docs/PRD.md) · [Product direction](docs/PRODUCT_DIRECTION.md) · [Roadmap](docs/ROADMAP.md) · [Gap analysis](docs/GAP_ANALYSIS.md) · [ADRs](docs/ADRs.md) · [Architecture](ARCHITECTURE.md)

---

## Where AgentOS Fits

| Tool | Where the AI lives | What you manage |
|---|---|---|
| Cursor, IDE agents | Inside the editor | One change at a time |
| Codex, Claude Code | Inside a terminal or app session | One conversation at a time |
| **AgentOS** | **Above the sessions** | **A plan of many small tasks across several agents and you** |

AgentOS isn't another coding agent and isn't a chat wrapper. It works like Devin Desktop, but it's built for several agents at once, with the work broken down and supervised by you on the board. It keeps the plan, dependencies, permissions, context, evidence, and merge decisions in one durable, local place.

---

## Current Status

**v2.2 Alpha. Not yet usable for real work.** Sprints 1–13 have shipped the store, graph, and board. The **first release** (Sprints 14–23) turns AgentOS into a working harness on your laptop. See [docs/ROADMAP.md](docs/ROADMAP.md).

**Works today:**
- Kanban board as the main view, with four lanes, a list view, search, and a *Needs attention* filter
- Projects, cards, and dependencies saved in a local SQLite task graph, with an append-only event log
- Real git worktrees, diffs, and allowlisted commands on desktop
- Step-through replay, per-project memory, and SKILL.md discovery

**Don't rely on yet:**
- **Approving a card loses the agent's work.** Changes are never committed before the merge, and the worktree is then force-removed. Sprint 14 fixes this.
- **The current agents call model APIs** with build-time API keys. They're being removed in favor of runners for your installed tools (Sprint 15).
- **The Runtime view is simulated.** The daemon, connection, sandbox, and terminal status are fake. Sprint 14 replaces them with real checks.

**Coming in the first release:**
- Claude Code and Codex as live sessions on a card, under your own logins
- Role skills (planner, code reviewer, bug reviewer, tester) that run inside those tools
- Editing, splitting, and reassigning cards, including assigning them to yourself
- An enforced permission policy and a supervisor inbox
- Handoffs between agents and recovery after a restart
- Per-project workspaces with a base commit, commands, ports, and a sandbox
- Approvals tied to the exact reviewed revision

> **Requires Rust to build in desktop mode.** See [Desktop Setup](#desktop-setup) below.

---

## Screenshots

> Screenshots are pending. Run `npm run dev`, or `npm run dev:web` with the opt-in demo project.
> See [`docs/media/`](docs/media/README.md) for the planned screenshot list.

---

## How It Works

1. **Plan.** Pick a repository and describe a goal. If the planner is on, a read-only session of your chosen tool runs the planner skill and proposes epics and small cards with criteria and dependencies. Otherwise you write the cards.
2. **Edit.** Adjust the cards and assign each one to a tool (optionally with a role skill, such as code reviewer) or to yourself. *(Editing comes in Sprint 18.)*
3. **Run.** Ready cards run in their own git worktree. Blocked cards wait for their prerequisites.
4. **Supervise.** Watch the session on the card and answer the agent's questions and permission requests.
5. **Verify.** Tests run, and failures become linked follow-up cards.
6. **Review and merge.** A reviewer (agent or human) checks the diff and test results. You approve, and AgentOS merges.

Every step is recorded in an append-only event log, so any change can be replayed from goal to merge.

---

## Design Principles

- **The board is where work happens. The graph is the record.** Every view is a projection of the task graph and the event log.
- **Small, verifiable cards.** One agent can finish a card, and one reviewer can check it against explicit criteria.
- **Bring your own agents.** Claude Code, Codex, and other coding tools sit behind one interface that declares what each can actually do.
- **No API keys, no model calls.** AgentOS drives the tools you've already installed and logged into.
- **Roles are skills.** Planner, code reviewer, bug reviewer, and tester are skills injected into a tool's session.
- **Governance is enforced, not displayed.** If a runner can't enforce a required restriction, the card doesn't run on it.
- **Nothing is lost on restart.** Cards, sessions, worktrees, and approvals persist locally.
- **Approvals bind to exact revisions.** What you reviewed is what merges.
- **Local-first.** SQLite, local repositories, and the tools on your machine.
- **Honest about what's real.** Simulated behavior is labeled, never presented as real.

---

## Key Concepts

| Concept | Description |
|---|---|
| **Project** | A goal bound to a repository, with its own policy and board |
| **Card** | A task node in the graph, with criteria, assignee, dependencies, worktree, runs, and evidence |
| **Dependency** | A graph edge. The downstream card waits for its prerequisite. |
| **Runner** | An adapter for one installed coding tool (Claude Code, Codex, …), run under your own login *(Sprints 15–16)* |
| **Role skill** | A SKILL.md that AgentOS provides (planner, code reviewer, bug reviewer, tester), injected into a runner session *(Sprint 17)* |
| **Session** | One run of a runner on a card |
| **Worktree** | An isolated git worktree under `.agentos/worktrees/` for each run |
| **Governance mode** | Manual, Assisted (default), Autonomous, or Full Auto: what can run without your approval |
| **Supervisor inbox** | A single queue of agent questions and approval requests *(planned)* |

---

## Architecture

```
React UI (board · card · session · activity · review · replay)
   │  hooks + context subscriptions
Runtime singletons
   TaskGraphEngine · ExecutionCoordinator · OrchestratorRuntime · RuntimeEngine
   │
Runners (Claude Code, Codex) + role skills · memory · replay · governance
   │   (runners planned: S15–S17; today's model-calling agents are being removed)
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

None. AgentOS uses no API keys or environment variables. Install the coding tools you want to use and sign in with their own CLIs (for example `claude`, then `codex login`). AgentOS runs them under those logins.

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

This launches the native window with SQLite persistence, real worktrees, allowlisted command execution, and live git diffs. Use `npm run dev:web` for a browser-only preview without persistence.

---

## Known Limitations

| Limitation | Notes |
|---|---|
| **Approving a card loses the agent's work** | Changes aren't committed before the merge, and the worktree is force-removed afterwards. The merge also switches your checked-out branch. Sprint 14. |
| Runtime view is simulated | The daemon, connection, sandbox, mount, and terminal are fake. Sprint 14. |
| Current agents call model APIs with API keys | Being removed. Claude Code and Codex runners arrive in Sprints 15 and 16. |
| No Claude Code or Codex sessions yet | Sprints 15 and 16 |
| No role skills yet | Sprint 17 |
| Cards can't be edited after planning | Sprint 18. Auto-run can also start cards before you review the plan. |
| A manual Run skips the dependency check | Sprint 18 |
| One card runs at a time, inside the window | Runs move to the app's Rust core in Sprint 15. Parallel execution comes after the first release. |
| Permissions panel isn't enforced | The Rust command allowlist is the only real enforcement. Sprints 19 and 20. |
| Repo path is global, not stored per project | Sprint 14 |
| Approvals aren't tied to a revision | Sprint 22 |
| CI doesn't build Tauri | Sprint 23 |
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
├── runtime/             # Singletons, projections, memory, skills, replay, governance,
│                        # store, desktop bridge (agents/inference/providers: removed in S15)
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
| Foundation + Phases A–C (Sprints 1–12) | Done | Store, graph, governance, replay, memory, skills loader. The agent loop called models directly and is being removed. |
| Sprint 13 | Done (Tauri build unverified) | Board-first shell, mock data removed |
| First Release (Sprints 14–23) | Next | Real on a laptop: Claude Code and Codex runners, role skills, editable plans, inbox, handoffs, workspaces, revision-bound review |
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
