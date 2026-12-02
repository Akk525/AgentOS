export type PhaseStatus = 'done' | 'current' | 'upcoming' | 'future'

export interface RoadmapPhase {
  version: string
  title: string
  status: PhaseStatus
  description: string
  items: string[]
}

export const ROADMAP_PHASES: RoadmapPhase[] = [
  {
    version: 'v0.x–v2.1',
    title: 'Foundation',
    status: 'done',
    description: 'Observatory UI shell, orchestration layer, desktop bridge, and first real git integrations.',
    items: [
      'RuntimeEngine + OrchestratorRuntime architecture',
      'Agent Observatory UI (7-tab orchestration view)',
      'Tauri desktop app with folder picker + repo validation',
      'Real git worktree creation (desktop)',
      'Allowlisted command execution + live git diff',
      'Permission escalation model + human override controls',
      'OSS readiness: docs, CI, onboarding, landing page',
    ],
  },
  {
    version: 'Phase A',
    title: 'Graph Foundation',
    status: 'done',
    description: 'Task graph as source of truth, local persistence, goal entry, and graph-backed Observatory views.',
    items: [
      '✓ SQLite local store via Tauri (graph, events, sessions) — Sprint 1',
      '✓ TaskGraphEngine + dependency executor + event timeline — Sprint 2',
      '✓ Goal entry flow (natural language → mock planner stub) — Sprint 3',
      '✓ Dashboard / StatusBar / Sessions wired to graph — Sprint 3b',
      '✓ Orchestrator sessions from graph; session shell persistence — Sprint 4 tail',
      '✓ New Project CTA replaces cosmetic New Task modal',
    ],
  },
  {
    version: 'Phase B',
    title: 'Year 1 — Real Agent Loop',
    status: 'done',
    description: 'Describe a project, supervise agents, review diffs, approve merges, obtain a working app.',
    items: [
      '✓ Multi-model inference + role → model routing — Sprint 5',
      '✓ Planner agent: goal → epics → tasks with acceptance criteria — Sprint 5',
      '✓ Builder agent: graph node → worktree → implement → patch — Sprint 6',
      '✓ Reviewer agent + human approval gate — Sprint 6',
      '✓ Tester agent with failure → new task creation — Sprint 7',
      '✓ Governance modes (Manual / Assisted / Autonomous / Full Auto) — Sprint 8',
      '✓ Approval gates wired to merge flow — Sprint 8',
      '✓ Real cost accounting from provider token usage — Sprint 9',
    ],
  },
  {
    version: 'Phase C',
    title: 'Replay, Memory & Skills',
    status: 'done',
    description: 'Provenance replay, persistent memory, and the skills executor. Remaining items reassigned in Dec 2026.',
    items: [
      '✓ Replay engine — step-through provenance for any feature — Sprint 10',
      '✓ Persistent agent memory + Memora integration API — Sprint 11',
      '✓ Skills framework executor (SKILL.md-compatible) — Sprint 12',
      '✓ Board-first desktop shell; mock data removed — Sprint 13',
    ],
  },
  {
    version: 'First Release',
    title: 'Real on a Laptop: Supervise Claude Code & Codex',
    status: 'current',
    description: 'A harness over the user’s installed coding tools. No API keys, no simulated surfaces, with role skills, editable plans, and revision-bound review.',
    items: [
      'Fix merge data loss; remove the demo layer; repo bound at goal entry — Sprint 14',
      'Runner interface, process host, Claude Code runner; model layer removed — Sprint 15',
      'Codex runner + capability conformance tests — Sprint 16',
      'Role skills: planner, code reviewer, bug reviewer, tester — Sprint 17',
      'Editable plans, human assignees, shared dispatch rules — Sprint 18',
      'Reproducible workspaces: base commit, commands, ports, sandbox — Sprint 19',
      'Governance enforcement + supervisor inbox — Sprint 20',
      'Context packets, handoffs, restart recovery — Sprint 21',
      'Review on the card, revision-bound approvals — Sprint 22',
      'End-to-end release test + Tauri CI build — Sprint 23',
    ],
  },
  {
    version: 'Next',
    title: 'Collaboration & Parallelism',
    status: 'upcoming',
    description: 'Agents that help each other on a card, and independent cards running side by side.',
    items: [
      'Live two-session collaboration with a durable message relay',
      'Bounded parallel execution with stale-base and conflict warnings',
      'More runners; checkpoint and reassign; import external sessions',
      'Plan change review',
      'Previews, verification artifacts, and a merge queue',
      'ACP evaluation; scoped time-limited grants',
    ],
  },
  {
    version: 'Later',
    title: 'Long-Running Projects',
    status: 'future',
    description: 'Intake, recurring work, and project memory over months.',
    items: [
      'GitHub / Linear issue and PR intake',
      'Reusable workflows and recurring maintenance',
      'Decision log, activity digests, session retrospectives',
      'Replay of runner sessions and branch-point exploration',
      'Time and usage limits per card and project',
      'MCP tools via skills; Memora integration',
    ],
  },
  {
    version: 'Deferred',
    title: 'Out of Scope',
    status: 'future',
    description: 'Explicitly deferred to stay focused on solo developers and local-first execution.',
    items: [
      'Remote and cloud runners',
      'Enterprise multi-tenant / SSO / org admin / billing',
      'Full plugin sandbox runtime (skills and runners cover extensibility)',
      'Model APIs, API keys, and local model serving (AgentOS is a harness)',
    ],
  },
]
