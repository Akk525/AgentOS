# AgentOS — Gap Analysis

Current implementation status against the [PRD](PRD.md)'s first-release requirements, organized by capability area. Sprint numbers refer to [ROADMAP.md](ROADMAP.md).

**Last re-scored:** 2026-12-02, against the working tree, which includes the uncommitted Sprint 13 board-first shell.

**Legend:** ✅ Meets the first-release requirement · ⚠️ Partial · ❌ Missing · 🎭 Shown in the UI but simulated or not enforced

> **Revision note (December 2026).** This document previously scored the 15 June-2026 pillars. It now scores the PRD's nine capability areas against **first-release** requirements only. Items for Next or Later are listed but not scored. The [PRD's pillar mapping](PRD.md#appendix-pillar-mapping) shows where each pillar went.

---

## Summary

| # | Capability area | Status | Biggest gap | Closing sprint |
|---|---|---|---|---|
| 1 | Planning and the Board | ⚠️ Partial | Cards can't be edited, split, or reassigned. No human assignees. | S15 |
| 2 | Execution Graph and Scheduling | ⚠️ Partial | Manual Run skips the dependency check | S15 |
| 3 | Agent Sessions and Runners | ❌ Missing | No Codex or Claude Code adapters, runner interface, follow-up, or interrupt | S14, S16, S17 |
| 4 | Governance and the Supervisor Inbox | ⚠️ Partial 🎭 | Permissions are display-only. No inbox, enforcement check, or layered policy. | S19 |
| 5 | Shared Context and Handoffs | ⚠️ Partial | Context isn't saved per run. Handoff only reaches the reviewer. Restart recovery is unverified. | S20 |
| 6 | Workspaces | ⚠️ Partial 🎭 | Repo path is global. No base commit, per-repo commands, or ports. Sandbox status is simulated. | S18 |
| 7 | Review, Verification, and Merge | ⚠️ Partial | Approval isn't tied to a revision. No line-level comments or criteria-linked evidence. | S21 |
| 8 | Live Agent Collaboration | — | Not required for the first release | Next |
| 9 | Observability, Replay, and Cost | ✅ Meets the first release for built-in agents | External runner events and usage aren't captured yet | S14, S16, S17 |

**Overall:** The graph, the event log, and the built-in agent loop (plan → build → test → review → merge) are real and persistent. Most of what's missing for the first release is in three places: **external runners** (area 3), **enforcement** (areas 4 and 6), and **user control over the plan** (area 1). Areas 3 and 6 also show some capabilities in the UI that are simulated. The PRD forbids that ("missing capabilities are shown, not faked"), so they're flagged with 🎭.

---

## Area Detail

### 1. Planning and the Board

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Goal → epics and cards with criteria and dependencies | ✅ | [`plannerAgent.ts`](../src/runtime/agents/plannerAgent.ts), [`planSchema.ts`](../src/runtime/planner/planSchema.ts), [`persistPlan.ts`](../src/runtime/planner/persistPlan.ts) (Sprint 5) |
| Suggested assignee per card | ⚠️ | The planner assigns a built-in role (builder, test-writer, reviewer). It can't assign a specific runner or a human. |
| Create, edit, split, reorder, delete, and reassign cards | ❌ | UI components never call node or edge mutations on `TaskGraphEngine`. The store already supports `deleteNode` and `deleteEdge` ([`localStoreTypes.ts`](../src/runtime/store/localStoreTypes.ts)), but the engine has no delete method. |
| Board with four lanes, list view, search, *Needs attention* | ✅ | [`TaskBoard.tsx`](../src/components/tasks/TaskBoard.tsx), [`taskBoardStatus.ts`](../src/components/tasks/taskBoardStatus.ts) (Sprint 13, uncommitted) |
| Blocked card names its prerequisite | ⚠️ | `getBlockedNodes()` exists in [`taskGraphEngine.ts`](../src/runtime/taskGraphEngine.ts). Check whether the card shows *which* prerequisite blocks it. |
| Human assignees on the same board | ❌ | There's no assignee model. `actor: 'human'` exists only on trace events. |
| Edit the plan before work starts | ❌ | Auto-run is on by default, so ready cards start as soon as the plan is saved if a workspace is mounted. |

**Later (not scored):** plan change review, issue and PR intake, plan templates.

### 2. Execution Graph and Scheduling

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Graph in `LocalStore` is the canonical record | ✅ | [`taskGraphEngine.ts`](../src/runtime/taskGraphEngine.ts) over SQLite ([`src-tauri/src/db/`](../src-tauri/src/db/)) and the in-memory store on the web |
| The same dependency check for manual and automatic dispatch | ❌ | `tick()` uses `readyNodeIds`, but `runNode()` ([`executionCoordinator.ts:166`](../src/runtime/executionCoordinator.ts)) only checks node type, role, and repo path. A blocked card can be started by hand. |
| Failures create linked follow-up cards | ✅ | [`spawnBuilderFixTask.ts`](../src/runtime/execution/spawnBuilderFixTask.ts), [`spawnReviewFixTask.ts`](../src/runtime/execution/spawnReviewFixTask.ts), [`spawnMergeFixTask.ts`](../src/runtime/execution/spawnMergeFixTask.ts) |
| Views are projections only | ✅ | Mock data removed in Sprint 13. Views use [`graphProjections.ts`](../src/runtime/graphProjections.ts), [`orchestrationProjection.ts`](../src/runtime/orchestrationProjection.ts), and the `*Projections.ts` modules. |

**Next (not scored):** bounded parallel execution. The coordinator currently refuses a second run (`'Another task is already running'`).

### 3. Agent Sessions and Runners

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Runner interface with capability declaration | ❌ | The coordinator calls `runBuilderForNode`, the tester, and the reviewer directly. |
| Claude Agent SDK session adapter | ❌ | None |
| Codex App Server session adapter | ❌ | None |
| Stream messages and tool activity to the card | ⚠️ | Built-in builder output streams through Ollama and OpenAI-compatible `stream()` (Sprints 9–10). Skill tool steps appear as traces. |
| Follow-up instructions, interrupt, resume | ❌ 🎭 | The coordinator and agents have no abort or interrupt path. In [`AgentSession.tsx`](../src/components/sessions/AgentSession.tsx), pause, resume, and takeover only set local React state, and inject calls `triggerIntervention`, which returns canned lines from `runtimeMockData.ts`. |
| Native session ID and run history persisted | ⚠️ | Session records persist ([`sessionStore.ts`](../src/runtime/sessionStore.ts)). There's no native session ID because there are no external runners. |
| Process host for long-lived runners | ❌ | Tauri exposes one-shot `run_workspace_command` only |
| Built-in agents routed per role, Ollama as local default | ✅ | [`inferenceRuntime.ts`](../src/runtime/inference/inferenceRuntime.ts), `modelRouting.ts`, [`providerRegistry.ts`](../src/runtime/providers/providerRegistry.ts) |

**Next (not scored):** ACP evaluation, session import, checkpoint and reassign.

### 4. Governance and the Supervisor Inbox

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Governance modes as project defaults | ✅ | [`governancePolicy.ts`](../src/runtime/governance/governancePolicy.ts). The mode can be set at creation and changed later (Sprints 8–9). |
| Permission preview before dispatch | ⚠️ 🎭 | [`governancePermissions.ts`](../src/runtime/governancePermissions.ts) feeds `PermissionsPanel.tsx` only. It's a display that isn't checked by any execution path. |
| Layered policy (project baseline, stricter per task) | ❌ | Only the project-wide mode exists |
| Block dispatch when a runner can't enforce a restriction | ❌ | There's no capability model to check against (area 3) |
| Supervisor inbox | ❌ | Approvals happen in `ReviewPanel` and escalations in `PermissionEscalationModal`, separately |
| Real permission requests | ⚠️ 🎭 | Approving an escalation re-runs the pending command (Sprint 9), but escalations are raised by `SIMULATE_ESCALATION` in [`runtimeEngine.ts`](../src/runtime/runtimeEngine.ts), not by a running agent |
| Decisions logged and rechecked at execution time | ⚠️ | Decisions emit events. There's no recheck against the current target. |
| Baseline command safety | ✅ | Rust `ALLOWED_PREFIXES` and the worktree path restriction in [`commands.rs`](../src-tauri/src/commands.rs) |

**Next (not scored):** scoped, time-limited grants.

### 5. Shared Context and Handoffs

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Context packet saved per run | ❌ | Prompts are put together in agent files from recall and skills but not saved. Only token counts are stored ([`persistExecution.ts`](../src/runtime/execution/persistExecution.ts)). |
| Repo rules (`AGENTS.md`, `CLAUDE.md`) in context | ❌ | Not loaded into agent prompts |
| Recalled memory and bound skills in context | ✅ | [`recallContext.ts`](../src/runtime/memory/recallContext.ts), [`applySkillsForNode.ts`](../src/runtime/skills/applySkillsForNode.ts) (Sprints 11–12) |
| Handoff of commit or diff, test results, and open questions | ⚠️ | The reviewer loads the upstream diff summary, test summary, and builder summary (`loadUpstreamReviewContext` in [`reviewerAgent.ts`](../src/runtime/agents/reviewerAgent.ts)). There's no commit reference or open-questions field, and no handoff into builders or testers beyond worktree resolution ([`graphWorktree.ts`](../src/runtime/graphWorktree.ts)). |
| History kept through interrupt, retry, and provider switch | ⚠️ | Retries spawn fix cards with history. There's no interrupt (area 3) and no switching of provider mid-card. |
| Restart recovery for cards, sessions, worktrees, and approvals | ⚠️ | The graph, events, and sessions persist. Neither the engine nor the coordinator reconciles a node that was running when the app closed. Worktrees aren't reconciled on boot. This needs an explicit test. |

**Later (not scored):** decision log, digests, retrospectives, Memora.

### 6. Workspaces

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Project bound to a repository | ❌ | The repo path is a single global `localStorage` key ([`executionConfig.ts`](../src/runtime/execution/executionConfig.ts)), not stored on the project |
| Run bound to a worktree | ✅ | Real `git worktree add` under `.agentos/worktrees/`, with merge and remove (Sprint 8) |
| Run bound to a recorded base commit | ❌ | No base commit is captured |
| Per-repo setup, test, and preview commands | ❌ | Tests run a fixed allowlisted command (`npm test`) |
| Ports allocated per workspace | ❌ | None |
| Filesystem and network sandbox enforced | ❌ 🎭 | None. The mount sequence sets `sandboxStatus: 'healthy'` on a timer ([`runtimeBridge.ts`](../src/runtime/runtimeBridge.ts)), and Runtime → Connection shows it as a passing check. |
| Worktree cleanup after merge or abandonment | ✅ | `remove_worktree` on approve, archive on reject |

### 7. Review, Verification, and Merge

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Diffs and test results on the card | ✅ | Session diff, `testResults`, [`ReviewPanel.tsx`](../src/components/review/ReviewPanel.tsx), [`DiffViewer.tsx`](../src/components/review/DiffViewer.tsx) |
| Evidence linked to acceptance criteria | ❌ | Criteria and evidence are stored separately on the node |
| Line-level review comments | ❌ | The reviewer agent leaves comments per file. Humans have one free-text "request changes" note. |
| Revision requests return to the builder | ✅ | [`spawnReviewFixTask.ts`](../src/runtime/execution/spawnReviewFixTask.ts) |
| Approval tied to the exact revision; a changed patch goes back to review | ❌ | Approval records no commit or diff hash. `mergeAfterApproval` merges the branch's current state. |
| Merge from the board and clean up | ✅ | [`mergeAfterApproval.ts`](../src/runtime/execution/mergeAfterApproval.ts). A merge conflict creates a fix card. |

**Next and Later (not scored):** merge queue, verification artifacts, coverage and security checks.

### 8. Live Agent Collaboration

Not required for the first release. Nothing exists yet. The two-session relay is planned under Next in the roadmap.

### 9. Observability, Replay, and Cost

| First-release requirement | Status | Evidence / gap |
|---|---|---|
| Append-only event log | ✅ | `store_append_event`, timeline hydrated on boot (Sprints 1–2) |
| Timeline per card and per project | ✅ | [`eventProjection.ts`](../src/runtime/eventProjection.ts), session and activity views |
| Token and cost per session, card, and epic | ✅ | [`recordTokenUsage.ts`](../src/runtime/cost/recordTokenUsage.ts), [`costRollup.ts`](../src/runtime/cost/costRollup.ts) (Sprint 9) |
| Same coverage for external runners | ❌ | Depends on Sprints 14, 16, and 17 |

**Beyond the first release (already shipped):** step-through replay and provenance ([`src/runtime/replay/`](../src/runtime/replay/), Sprint 10).
**Later (not scored):** replay of external sessions, branch exploration, budgets.

### Skills

| Requirement | Status | Evidence / gap |
|---|---|---|
| SKILL.md skills bound to built-in agents | ✅ | [`src/runtime/skills/`](../src/runtime/skills/) (Sprint 12) |
| Skills included in context packets for external runners | ❌ | Depends on Sprints 14 and 20 |
| MCP tools through skills | — | Later |

---

## Release Exit Criteria

The PRD's [first-release success criteria](PRD.md#first-release-success-criteria), scored today:

| Criterion | Status | Blocking gaps |
|---|---|---|
| 1. Enter a goal and edit the cards before work starts | ❌ | Card editing, auto-run starting before edits (area 1) |
| 2. Codex builds and Claude Code reviews, in an isolated worktree | ❌ | Runners (area 3) |
| 3. Resolve a real permission request from the inbox | ❌ | Inbox and real requests (areas 3 and 4) |
| 4. Close and reopen with cards, worktree, and approvals recovered | ⚠️ | Reconciliation on restart (areas 5 and 6) |
| 5. Hand off to Claude, then approve and merge the exact reviewed revision | ❌ | Handoff (area 5), revision-bound approval (area 7) |
| All views are projections | ✅ | Sprint 13 |
| Runner capabilities shown, not faked | ❌ 🎭 | Simulated sandbox status, simulated escalations, `InjectModal` and `TakeoverPanel` on simulated sessions |
| `test`, `typecheck`, and `build` pass, and Tauri builds on one platform | ⚠️ | The web build and 26 test files pass. Lint has existing failures. CI doesn't build Tauri. |

---

## Simulated or Unenforced Surfaces

The PRD requires these to be removed, hidden, or made real before the first release:

| Surface | What's shown | Reality | Resolution |
|---|---|---|---|
| Runtime → Connection "Sandbox environment" | Healthy | Set by a `setTimeout` in the mount sequence | Remove until S18 provides a real check |
| `PermissionsPanel` | Per-mode permissions | Display only. The Rust allowlist is the only enforcement. | Becomes the S19 permission preview, backed by the policy engine |
| `PermissionEscalationModal` | Agent permission requests | Raised by `SIMULATE_ESCALATION` | Fold into the S19 inbox, fed by runner permission events |
| `InjectModal`, `TakeoverPanel`, `SessionControls` | Steer, take over, or pause a session | Pause, resume, and takeover set local React state. Inject returns canned `runtimeMockData` lines. None of them reach a graph run. | Rewire to `RunnerSession` (S14) or hide by capability |
| `runtimeMockData.ts` | — | Mock data still in the runtime layer | Audit and remove in S14 |

---

## Known Issues (Doc and Code Drift)

| Issue | Location | Fix |
|---|---|---|
| README called the PRD "future state" and described the Observatory | [`README.md`](../README.md) | **Fixed 2026-12-02** |
| AGENTS.md and ARCHITECTURE.md described the Agent Observatory and the old priorities | [`AGENTS.md`](../AGENTS.md), [`ARCHITECTURE.md`](../ARCHITECTURE.md) | **Fixed 2026-12-02.** Both rewritten from the current code, and CONTRIBUTING.md mock-data guidance replaced. |
| ADR-003 cited the old PRD pivot diagram | [`ADRs.md`](ADRs.md) | **Fixed 2026-12-02.** ADR-001 to ADR-003 updated, and ADR-004 to ADR-007 added. Not yet synced back to the AKK-OS vault. |
| Landing page positioning | [`Landing.tsx`](../src/pages/Landing.tsx) | Reframe as the desktop harness |
| Sprint 13 is uncommitted | Working tree | Commit, then verify the Tauri build |
| Repo-wide lint failures | — | Fix or baseline (S22) |
| CI doesn't build Tauri | [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) | S22 |

---

## Foundations to Keep

These are solid, and first-release work should build on them rather than replace them:

- **Graph and store:** `TaskGraphEngine` over `LocalStore` (SQLite and in-memory), and the append-only event log
- **Projections:** board, sessions, timeline, agents, workspaces, and providers all derived from the graph and the store
- **Built-in agent loop:** planner, builder, tester, and reviewer, with failure → fix-card spawning, merge on approve, and conflict handling
- **Cost, replay, memory, skills:** Sprints 9–12
- **Desktop bridge seam:** `getDesktopBridge()` with Tauri and web implementations. The S14 process host plugs in here.
- **Rust safety layer:** command allowlist, input validation, worktree path restriction
- **Runtime singletons with observer subscriptions:** no external state library

---

## Build Order

See [ROADMAP.md](ROADMAP.md#first-release-sprints-1422) for the sprint plan and critical path. In short: **S14 runner interface** → **S16 and S17 adapters**, with **S15 editable plans** running alongside → **S18 workspaces** → **S19 governance and inbox** → **S20 handoffs and recovery** → **S21 revision-bound review** → **S22 hardening**.
