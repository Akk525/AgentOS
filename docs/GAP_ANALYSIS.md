# AgentOS — Gap Analysis

Current implementation status against the [PRD](PRD.md)'s first-release requirements, organized by capability area. Sprint numbers refer to [ROADMAP.md](ROADMAP.md).

**Last re-scored:** 2026-12-02, against `main` at `da8e575`, for the harness-only direction ([ADR-008](ADRs.md#adr-008-harness-only-no-model-api-calls-roles-are-skills)).

**Legend:** ✅ Meets the first-release requirement · ⚠️ Partial · ❌ Missing · 🎭 Shown in the UI but simulated or not enforced · 🗑 Exists but is being removed (ADR-008)

> **Revision note (December 2026).** This document scores the PRD's nine capability areas, plus Role Skills, against **first-release** requirements only. Items for Next or Later are listed but not scored. The [PRD's pillar mapping](PRD.md#appendix-pillar-mapping) shows where each old pillar went.

---

## Critical Defect

**Approving a card deletes the agent's work on desktop.** Builder changes are written into the worktree but never committed. Neither the code nor the command allowlist (`ALLOWED_PREFIXES` in [`commands.rs`](../src-tauri/src/commands.rs)) runs `git add` or `git commit`. On approve, `merge_worktree` runs `git checkout <target>` in the user's repo and merges a branch with no new commits ("Already up to date", exit 0). Then `remove_worktree` runs `git worktree remove --force`, which deletes the uncommitted changes. This was reproduced against a scratch repo on 2026-12-02 using the same git sequence. Sprint 14 fixes it.

---

## Summary

| # | Capability area | Status | Biggest gap | Closing sprint |
|---|---|---|---|---|
| 1 | Planning and the Board | ⚠️ Partial | No repo at goal entry. The planner is a model call, not a skill. Cards can't be edited. No human assignees. | S14, S17, S18 |
| 2 | Execution Graph and Scheduling | ⚠️ Partial | Manual Run skips the dependency check | S18 |
| 3 | Agent Sessions and Runners | ❌ Missing 🗑 | No runners for Claude Code or Codex. The only execution path calls model APIs with API keys. | S15, S16 |
| 4 | Governance and the Supervisor Inbox | ⚠️ Partial 🎭 | Permissions are display-only. Escalations are simulated. No inbox. | S20 |
| 5 | Shared Context and Handoffs | ⚠️ Partial | Context isn't saved per run. Handoff only reaches the reviewer. Restart recovery is unhandled. | S21 |
| 6 | Workspaces | ⚠️ Partial 🎭 | Repo path is one global value set by a scripted mount. No base commit, per-repo commands, or ports. Sandbox status is fake. | S14, S19 |
| 7 | Review, Verification, and Merge | ❌ Broken | The merge loses work (see [Critical Defect](#critical-defect)) and switches the user's checked-out branch. Approval isn't tied to a revision. | S14, S22 |
| 8 | Live Agent Collaboration | — | Not required for the first release | Next |
| 9 | Observability, Replay, and Cost | ⚠️ Partial 🎭 | Event log and replay are real. Runtime and daemon health is fake. Cost comes from token pricing, which is being removed. | S14, S15 |
| — | Role Skills | ❌ Missing | No planner, code reviewer, bug reviewer, or tester skills. Skills feed AgentOS's own model loop, not a runner. | S17 |

**Overall:** The graph, event log, board, worktree creation, replay, and memory store are real and persistent. Execution isn't usable on a real laptop:
- Approving a card deletes the work.
- The only agents call model APIs using keys baked in at build time. ADR-008 removes them.
- A layer of simulated runtime UI reports states nobody checked.

The first release replaces that execution path with runners over the user's installed tools.

---

## Area Detail

### 1. Planning and the Board

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Goal entry binds the project to a validated repo | ❌ | [`GoalEntryOverlay.tsx`](../src/components/goal/GoalEntryOverlay.tsx) asks for no repository. Execution uses whatever path the mount dialog last wrote to `localStorage`. |
| Optional planner as a role skill on the user's tool | ❌ 🗑 | [`plannerAgent.ts`](../src/runtime/agents/plannerAgent.ts) calls a model API directly through `inferenceRuntime`. [`planSchema.ts`](../src/runtime/planner/planSchema.ts) and [`persistPlan.ts`](../src/runtime/planner/persistPlan.ts) can be kept for validating and saving the planner skill's output. |
| Suggested assignee per card | ⚠️ | The planner assigns a role (builder, test-writer, reviewer), not a runner plus a skill, and never a human |
| Create, edit, split, reorder, delete, and reassign cards | ❌ | UI components never call node or edge mutations on `TaskGraphEngine`. The store supports `deleteNode` and `deleteEdge` ([`localStoreTypes.ts`](../src/runtime/store/localStoreTypes.ts)), but the engine has no delete method. |
| Board with four lanes, list view, search, *Needs attention* | ✅ | [`TaskBoard.tsx`](../src/components/tasks/TaskBoard.tsx), [`taskBoardStatus.ts`](../src/components/tasks/taskBoardStatus.ts) (Sprint 13) |
| Blocked card names its prerequisite | ⚠️ | [`TaskCard.tsx`](../src/components/tasks/TaskCard.tsx) shows "Waiting on dependency" but doesn't name which one |
| Human assignees on the same board | ❌ | There's no assignee model |
| Edit the plan before work starts | ❌ | Auto-run is on by default, so ready cards can start as soon as the plan is saved |

### 2. Execution Graph and Scheduling

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Graph in `LocalStore` is the canonical record | ✅ | [`taskGraphEngine.ts`](../src/runtime/taskGraphEngine.ts) over SQLite ([`src-tauri/src/db/`](../src-tauri/src/db/)) and the in-memory store on the web |
| The same dependency check for manual and automatic dispatch | ❌ | `tick()` uses `readyNodeIds`, but `runNode()` ([`executionCoordinator.ts:166`](../src/runtime/executionCoordinator.ts)) only checks node type, role, and repo path |
| Failures create linked follow-up cards | ✅ | [`spawnBuilderFixTask.ts`](../src/runtime/execution/spawnBuilderFixTask.ts), [`spawnReviewFixTask.ts`](../src/runtime/execution/spawnReviewFixTask.ts), [`spawnMergeFixTask.ts`](../src/runtime/execution/spawnMergeFixTask.ts) |
| Views are projections only | ✅ | Sprint 13 |
| Execution survives closing the window | ❌ | `ExecutionCoordinator` runs in the webview. Closing the window kills a run, and the node stays `running`. The Sprint 15 process host moves runs into the Rust core. |

**Next (not scored):** bounded parallel execution. The coordinator refuses a second run (`'Another task is already running'`).

### 3. Agent Sessions and Runners

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Runner interface with capability declaration | ❌ | The coordinator calls agent functions directly |
| Claude Code runner (`claude` CLI, user's login) | ❌ | None. `claude` 2.1.x is installed on the dev machine and supports headless streaming JSON, `--resume`, and `--permission-mode`. |
| Codex runner (`codex app-server` / `exec`, user's login) | ❌ | None. `codex` 0.173 is installed. |
| Process host in the Rust core | ❌ | Tauri exposes only one-shot `run_workspace_command` |
| Environment check (tools installed and logged in) | ❌ 🎭 | [`runtimeDaemon.ts`](../src/runtime/runtimeDaemon.ts) reports "Anthropic connected", "Docker available", and "Ollama detected" without checking anything |
| Follow-up instructions, interrupt, resume | ❌ 🎭 | In [`AgentSession.tsx`](../src/components/sessions/AgentSession.tsx), pause, resume, and takeover only set React state. Inject runs a script in `RuntimeEngine` that prints "97 tests passed" after 6.8 s. |
| No model API calls, no API keys | ❌ 🗑 | 13 files call models: [`providers/`](../src/runtime/providers/), [`inference/`](../src/runtime/inference/), the agents in [`agents/`](../src/runtime/agents/), [`skillAgentLoop.ts`](../src/runtime/skills/skillAgentLoop.ts), [`captureMemory.ts`](../src/runtime/memory/captureMemory.ts), `GoalEntryOverlay.tsx`, `runtimeEngine.ts`, and `providerProjections.ts`. Keys come from `import.meta.env.VITE_*_API_KEY`, which is baked into the bundle, while `.env.example` documents different names. Anthropic calls from the webview also fail CORS (preflight probe: 400). |

### 4. Governance and the Supervisor Inbox

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Governance modes as project defaults | ✅ | [`governancePolicy.ts`](../src/runtime/governance/governancePolicy.ts) (Sprints 8–9) |
| Permission preview before dispatch | ⚠️ 🎭 | [`governancePermissions.ts`](../src/runtime/governancePermissions.ts) feeds `PermissionsPanel.tsx` only. No execution path checks it. |
| Layered policy translated into runner flags | ❌ | Only the project-wide mode exists |
| Block dispatch when a runner can't enforce a restriction | ❌ | No capability model yet (area 3) |
| Supervisor inbox | ❌ | Approvals happen in `ReviewPanel` and escalations in `PermissionEscalationModal`, separately |
| Real permission requests | ❌ 🎭 | `SIMULATE_ESCALATION` raises a hardcoded request from agent "Cipher" on workspace "boilerbyte" and can be triggered from the command palette. Terminal-command escalations are real but come from the user, not an agent. |
| Baseline command safety | ✅ | Rust `ALLOWED_PREFIXES` and the worktree path restriction in [`commands.rs`](../src-tauri/src/commands.rs) |

### 5. Shared Context and Handoffs

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Context packet saved per run | ❌ | Prompts are assembled in agent files and not saved |
| Repo rules (`AGENTS.md`, `CLAUDE.md`) in context | ⚠️ | Runners read these natively from the worktree once they exist. AgentOS doesn't record which rules applied. |
| Recalled memory and bound skills in context | ⚠️ | [`recallContext.ts`](../src/runtime/memory/recallContext.ts) and [`applySkillsForNode.ts`](../src/runtime/skills/applySkillsForNode.ts) build prompt text for the model loop being removed. They need to feed runner sessions instead. |
| Handoff of commit, diff, test results, and open questions | ⚠️ | The reviewer loads the upstream diff, test, and builder summaries (`loadUpstreamReviewContext` in [`reviewerAgent.ts`](../src/runtime/agents/reviewerAgent.ts)). There's no commit (nothing is committed) and no open-questions field. |
| Restart recovery for cards, sessions, worktrees, and approvals | ❌ | Graph, events, and sessions persist, but neither the engine nor the coordinator reconciles a node that was running at quit. Worktrees aren't reconciled on boot. |

### 6. Workspaces

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Project bound to a repository | ❌ 🎭 | The repo path is one global `localStorage` key ([`executionConfig.ts`](../src/runtime/execution/executionConfig.ts)). It's set by a scripted mount sequence ([`runtimeBridge.ts`](../src/runtime/runtimeBridge.ts), `cmdMountWorkspace`) that always reports a healthy sandbox. The mount dialog offers fake recent repos (`MOCK_RECENT_REPOS`). |
| Repo validation | ⚠️ | `validate_repo` is real, but requires `.git` to be a directory, so worktrees and submodules fail |
| Run bound to a worktree | ✅ | Real `git worktree add` under `.agentos/worktrees/` |
| Run bound to a recorded base commit | ❌ | No base commit is captured |
| Per-repo setup, test, and preview commands | ❌ | The test command is hardcoded to `npm test` ([`testWriterAgent.ts`](../src/runtime/agents/testWriterAgent.ts)) |
| Ports allocated per workspace | ❌ | None |
| Filesystem and network sandbox enforced | ❌ 🎭 | None. "Sandbox environment: healthy" is a fixed value. |
| Worktree cleanup only after a confirmed merge | ❌ | Cleanup force-removes the worktree after a merge that brought nothing in ([Critical Defect](#critical-defect)) |

### 7. Review, Verification, and Merge

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Every run ends in a commit | ❌ | Nothing commits the builder's changes ([Critical Defect](#critical-defect)) |
| Merge leaves the user's checkout alone | ❌ | `merge_worktree` runs `git checkout <target>` in the user's repo |
| Merge targets the repo's default branch | ❌ | `'main'` is hardcoded in [`mergeAfterApproval.ts`](../src/runtime/execution/mergeAfterApproval.ts) and `commands.rs` |
| Diffs and test results on the card | ✅ | Session diff, `testResults`, [`ReviewPanel.tsx`](../src/components/review/ReviewPanel.tsx), [`DiffViewer.tsx`](../src/components/review/DiffViewer.tsx) |
| Evidence linked to acceptance criteria | ❌ | Criteria and evidence are stored separately |
| Line-level review comments | ❌ | Humans have one free-text "request changes" note |
| Revision requests return to the builder | ✅ | [`spawnReviewFixTask.ts`](../src/runtime/execution/spawnReviewFixTask.ts) |
| Approval tied to the exact revision | ❌ | Approval records no commit |

### 8. Live Agent Collaboration

Not required for the first release. Nothing exists yet. Planned under Next.

### 9. Observability, Replay, and Cost

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Append-only event log | ✅ | `store_append_event`, timeline hydrated on boot |
| Timeline per card and per project | ✅ | [`eventProjection.ts`](../src/runtime/eventProjection.ts) |
| Usage as reported by each runner | ❌ 🗑 | [`recordTokenUsage.ts`](../src/runtime/cost/recordTokenUsage.ts) and [`costRollup.ts`](../src/runtime/cost/costRollup.ts) are reusable for rollups, but `modelPricing.ts` estimates prices for AgentOS's own model calls, which are being removed |
| Honest runtime status | ❌ 🎭 | The daemon's uptime, CPU, memory, and throughput are random jitter. `runtimeConnection.ts` reports random 2–14 ms latency with no ping. "Restart daemon" reports "sessions restored". |

**Beyond the first release (already shipped):** step-through replay and provenance ([`src/runtime/replay/`](../src/runtime/replay/), Sprint 10).

### Role Skills

| Requirement | Status | Evidence / gap |
|---|---|---|
| SKILL.md loading and discovery | ✅ | [`src/runtime/skills/`](../src/runtime/skills/) loader and registry, `skills_commands.rs` (Sprint 12) |
| Planner, code reviewer, bug reviewer, and tester skills | ❌ | Only bundled example skills exist |
| Injection into a runner session | ❌ | Skills feed `skillAgentLoop`, which is AgentOS's own model loop (being removed) |

---

## Release Exit Criteria

| Criterion | Status | Blocking gaps |
|---|---|---|
| 1. Goal for a chosen repo, planner skill proposes cards, edit before work starts | ❌ | Repo binding (S14), planner skill (S17), card editing (S18) |
| 2. Codex builds, Claude Code reviews with the reviewer skill, in an isolated worktree | ❌ | Runners (S15, S16), role skills (S17) |
| 3. Resolve a real permission request from the inbox | ❌ | Runner permission events (S15, S16), inbox (S20) |
| 4. Close and reopen with cards, worktree, and approvals recovered | ❌ | Process host (S15), reconciliation (S19, S21) |
| 5. Hand off to Claude Code, then approve and merge the exact reviewed revision | ❌ | Commits and a safe merge (S14), handoff (S21), revision-bound approval (S22) |
| All views are projections | ✅ | Sprint 13 |
| No simulated surfaces, no model calls, no API keys | ❌ 🎭 🗑 | Demo layer (S14), model layer (S15) |
| `lint`, `typecheck`, `test`, and `build` pass, and Tauri builds on macOS | ⚠️ | Web checks pass. Tauri has never been built on the dev machine (no Rust toolchain). CI doesn't build Tauri, and Actions isn't starting runs on `main`. |

---

## Simulated or Unenforced Surfaces

Sprint 14 removes or replaces all of these.

| Surface | What's shown | Reality |
|---|---|---|
| `runtimeDaemon.ts` → Runtime → Connection | Daemon connected, uptime, CPU, memory, throughput. Anthropic connected, Docker available, sandbox healthy, Ollama detected. | There is no daemon. Fixed values plus random jitter, and Ollama is "detected" 3.4 s after start. |
| `runtimeConnection.ts` | Latency and connection quality | A random number every 3 s |
| Restart daemon | "Daemon reconnected, all sessions restored" | A timer |
| `runtimeBridge.ts` / `cmdMountWorkspace` | Mount sequence (filesystem ✓, terminal ✓, sandbox healthy) | Timers. Only the final `localStorage` write is real. |
| `MOCK_RECENT_REPOS`, `'boilerbyte'` fallbacks | Recent repos, workspace names | Hardcoded |
| `terminalBridge.ts` | A shell | `ls` prints fixed files, and every other command returns "command executed" |
| Inject instruction | Agent replans, patch v2, "97 tests passed" | A script on timers (`runtimeMockData.ts`) |
| Rerun tests | "Tests rerun — all passing" | A 3 s timer |
| Simulate escalation | A permission request from "Cipher" to run `rm -rf node_modules` | Hardcoded |
| Session pause, resume, takeover | Control of a running agent | Local React state |
| `PermissionsPanel` | Per-mode permissions | Display only |
| Providers view and goal-entry model picker | Model providers and models | Being removed (ADR-008) |

---

## Known Issues

| Issue | Location | Fix |
|---|---|---|
| Approve deletes the work | Merge and cleanup path | S14 ([Critical Defect](#critical-defect)) |
| Merge switches the user's checked-out branch | `merge_worktree` | S14 |
| API keys baked into the bundle, documented under the wrong names | `providerRegistry.ts`, `.env.example` | S15 removes the model layer. The env example was updated 2026-12-02. |
| Tauri app never built on the dev machine | No Rust toolchain installed | S14 |
| GitHub Actions not starting runs on `main` since 2026-06-11 | Repo or account settings | Check Actions billing and settings |
| CI doesn't build Tauri | [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) | S23 |
| Landing page positioning | [`Landing.tsx`](../src/pages/Landing.tsx) | Reframe as the harness |
| Repo-wide lint failures | — | **Fixed 2026-12-02** |
| README, AGENTS.md, ARCHITECTURE.md, ADR drift | — | **Fixed 2026-12-02**, then updated again for ADR-008 |

---

## Foundations to Keep

- **Graph and store:** `TaskGraphEngine` over `LocalStore` (SQLite and in-memory), and the append-only event log
- **Board and projections:** Sprint 13
- **Worktree creation, diff, and file I/O in Rust,** plus the command allowlist and path restrictions
- **Plan validation and saving** (`planSchema.ts`, `persistPlan.ts`), reused for planner-skill output
- **Test output parsing, fix-card spawning, and merge-conflict handling,** rewired to runner results
- **Replay, memory store and recall, and the skills loader**
- **Desktop bridge seam,** where the Sprint 15 process host plugs in

---

## Build Order

See [ROADMAP.md](ROADMAP.md#first-release-sprints-1423): **S14 real on a laptop** → **S15 runners and Claude Code** → **S16 Codex** and **S17 role skills**, with **S18 editable plans** alongside → **S19 workspaces** → **S20 governance and inbox** → **S21 handoffs and recovery** → **S22 revision-bound review** → **S23 hardening**.
