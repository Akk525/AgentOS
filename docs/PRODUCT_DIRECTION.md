# AgentOS Desktop Product Direction

AgentOS is a local-first desktop harness for planning and supervising software work across coding agents. The user describes an outcome, edits a proposed Kanban plan, assigns small tasks to Codex, Claude Code, or themselves, and decides when the resulting changes are ready to merge. AgentOS owns the plan, shared context, permissions, and execution history.

> **Update (2026-12-02):** AgentOS is a harness only. It runs Claude Code, Codex, and other coding tools under the user's own logins, and never calls a model API or uses API keys. Planner and reviewer roles are skills injected into those tools. Where this review mentions the model completion interface, built-in agents, or the Claude Agent SDK, [ADR-008](ADRs.md#adr-008-harness-only-no-model-api-calls-roles-are-skills) supersedes it.

This direction builds on the existing [product requirements](PRD.md), [roadmap](ROADMAP.md), and [architecture](../ARCHITECTURE.md). It defines the desktop workflow discussed in the December 2026 product review.

## The Board and Execution Graph

The board is the main workspace. It shows what is ready, in progress, blocked, awaiting review, or done. A card holds the task's acceptance criteria, assignee, dependencies, worktree, run history, and evidence. The user can open a session from the card and return to the same work.

The execution graph is the canonical record of epics, tasks, and dependencies. A dependency edge means the downstream task waits for its prerequisite to finish. For example, **Build CSV export → Test large exports → Review patch** describes three independently verifiable steps. A failed test can generate a follow-up task and link it back to the work it unblocks. The board and session views project this graph. The append-only event log records what happened along the way. [TaskGraphEngine](../src/runtime/taskGraphEngine.ts) · [ExecutionCoordinator](../src/runtime/executionCoordinator.ts)

## Current Foundation

- The Tauri app uses SQLite for projects, graph nodes and edges, events, sessions, and memory. The browser preview uses an in-memory store. [LocalStore](../src/runtime/store/index.ts)
- The graph-backed runtime already supports model-based planning, builder worktrees, test execution, review, and a merge flow. The current coordinator executes one graph task at a time. The low-level manual session runtime still simulates some behavior. [ExecutionCoordinator](../src/runtime/executionCoordinator.ts) · [RuntimeEngine](../src/runtime/runtimeEngine.ts)
- The desktop shell opens on the Kanban board. The four lanes are Backlog, In progress, Review & issues, and Done. Board and List views share task search and the Needs attention filter. The sidebar surfaces active work, and task details and project activity open on demand. The session view keeps output, activity, tools, review, and diff together. The shell uses a graphite base (`#191A1C`), a muted periwinkle accent (`#B9C6FA`) for focus and active states, and IBM Plex Sans. The browser preview includes an opt-in demo project. [App shell](../src/components/layout/AppShell.tsx) · [Task board](../src/components/tasks/TaskBoard.tsx)
- The first redesign pass passed the web build and all 26 test files. Browser checks covered desktop and narrow layouts, board filtering, dependency and session navigation, keyboard commands, and goal creation with a mocked provider. Native Tauri verification requires Cargo. Repo-wide lint still has existing failures.

## First Release Priorities

| Priority | Capability | Release requirement |
| --- | --- | --- |
| 1 | Live Codex and Claude Code sessions | Launch from a card, stream messages and tool activity, accept follow-up instructions, interrupt, and resume where supported. Persist the native session identifier and run history. Keep session adapters alongside the existing model completion interface. Evaluate ACP for interoperability and track the actual capabilities of each runner. |
| 2 | Editable Kanban plans | Generate bite-sized cards with criteria and dependencies. Let users edit, split, order, and assign cards to an agent or a human. Explain which prerequisite blocks a card. Apply dependency checks to manual and automatic dispatch. |
| 3 | Runtime governance and a supervisor inbox | Preview what the selected agent can read, write, run, and access over the network. Apply project policy with tighter task-level limits. Block dispatch when the runner cannot enforce a required restriction. Collect questions, plan proposals, and approval requests in one inbox. Log the decision and revalidate the requested action against the current target before execution. |
| 4 | Shared context and recoverable handoffs | Save the context supplied to each run, including the project brief, repo rules, criteria, relevant decisions, and upstream artifacts. Preserve task history and worktree state through interruptions, retries, and provider handoffs. Send the next agent the exact commit or diff, test results, and unresolved questions. |
| 5 | Reproducible workspaces | Bind every project to its repository and every run to a worktree and base commit. Record per-repo setup, test, and preview commands. Allocate ports per workspace so previews can run side by side. Use the runner or an OS sandbox to enforce filesystem and network restrictions. |
| 6 | Review and verification on the card | Link diffs, tests, and other evidence to acceptance criteria. Support line-level feedback and revision requests. Bind approvals to the exact revision reviewed and return changed patches to review. |

### Session Integration

Codex App Server exposes structured events, turn steering, interruption, thread resume, and approval requests. The Claude Agent SDK supports follow-up input in an open session and permission controls. An AgentOS adapter can normalize these into the card's activity feed and approval workflow. Runner capability discovery matters because session and tool controls vary with the integration. [Codex App Server](https://learn.chatgpt.com/docs/app-server) · [Claude streaming input](https://code.claude.com/docs/en/agent-sdk/streaming-vs-single-mode) · [Claude permissions](https://code.claude.com/docs/en/agent-sdk/permissions) · [ACP session setup](https://agentclientprotocol.com/protocol/v1/session-setup)

### First End-to-End Release Test

1. Enter a goal and edit the proposed cards before starting work.
2. Assign implementation to Codex and review to Claude. Run the builder in an isolated worktree.
3. Resolve a real permission request from the supervisor inbox.
4. Close and reopen AgentOS. Recover the cards, worktree, and approval state.
5. Pass the implementation commit, diff, test results, and open questions to Claude. Approve and merge the exact reviewed revision from the board.

## Live Agent Collaboration

Start with two active sessions on one card. A builder can ask a read-only reviewer a focused question during implementation, request a review of a specific commit, or share a test result. For CSV export, Codex might ask Claude whether the existing export path buffers the entire dataset. Claude can send back a source reference and a regression test suggestion while Codex continues building.

- **Durable message relay.** AgentOS routes and stores structured messages such as questions, answers, review requests, and artifact references. Each message has a sender, recipient, and card. The relay delivers a message when the runner can accept it and queues it otherwise.
- **Human supervision.** Show the exchange on the card. Let the user reply, pause the collaboration, or stop a session. Give each agent distinct permissions. A peer message grants no additional access.
- **Bounded exchanges.** Limit automatic follow-up turns to prevent reply loops and route unresolved disagreements to the supervisor inbox. Link reviews to a commit or immutable diff so the participants can identify what was reviewed.
- **Expansion.** After the two-session workflow works, extend the relay to approved coordination across related cards. Keep dependency scheduling and session messaging as separate responsibilities.

Kepler demonstrates cross-session messages and scoped approvals for sending prompts outside an agent's own work. [Kepler tasks and resources](https://help.gitkraken.com/kepler/tasks-and-resources/)

## Competitive References

| Product | Pattern to study |
| --- | --- |
| Devin Desktop and Devin Cloud | Agent Command Center and ACP integration, fine-grained permission decisions, preview feedback with UI elements and console errors, recorded app verification, DeepWiki repository maps, session retrospectives, and recurring sessions with state. [Desktop](https://docs.devin.ai/desktop/introducing-devin-desktop) · [Permissions](https://docs.devin.ai/desktop/devin-local/permissions) · [Previews](https://docs.devin.ai/desktop/previews) · [Recorded testing](https://cognition.com/blog/introducing-devin-2-2) · [DeepWiki and Session Insights](https://cognition.com/blog/how-cognition-uses-devin-to-build-devin) · [Scheduling](https://cognition.com/blog/devin-can-now-schedule-devins) |
| GitKraken Kepler | Tasks that hold shared resources and multiple sessions, terminal session import, approvals with scoped grants, rechecks of delayed actions, issue intake, and a live graph of tasks, tools, and files. [Tasks and resources](https://help.gitkraken.com/kepler/tasks-and-resources/) · [Agent sessions](https://help.gitkraken.com/kepler/agent-sessions/) · [Agent Graph](https://help.gitkraken.com/kepler/agent-graph/) · [Issue tracker integrations](https://help.gitkraken.com/kepler/issue-tracker-integrations/) |
| Conductor | Per-repo setup and run commands, separate workspaces for independent work, and a shared workspace when several agents need the same branch and code state. [Project setup](https://www.conductor.build/docs/configure-your-project) · [Parallel agents](https://www.conductor.build/docs/concepts/parallel-agents) |
| Vibe Kanban | Task-to-worktree dispatch, built-in previews, and line-level diff feedback sent directly back to the agent. Its source repository announces a sunset and remains available as a design reference. [Vibe Kanban repository](https://github.com/BloopAI/vibe-kanban) |

## Follow-on Features

- **Checkpoint and reassign.** Preserve partial work and send a handoff to a new agent. Support importing a Codex or Claude session started outside AgentOS into a card.
- **Review proposed plan changes.** Show task splits, added dependencies, and newly discovered follow-ups as changes the user can accept.
- **Bounded parallel execution.** Run independent cards in separate worktrees with concurrency, retry, time, and spend limits where usage is available. Flag likely merge conflicts or stale base commits.
- **Merge queue.** Test approved revisions against the latest target and test related branches together before they land.
- **Preview and verification artifacts.** Attach a selected UI element, console error, screenshot, or recording to the card and tie it to the exact build. Preserve evidence for every acceptance criterion.
- **Issue and PR intake.** Convert a rough note, bug report, GitHub issue, or Linear issue into a draft card with source context and any missing criteria surfaced. Keep human-owned work on the same board.
- **Reusable workflows and recurring maintenance.** Save verification steps, assignments, and approval rules for recurring work. Carry state forward so a scheduled workflow can file a card when it finds something that needs attention.
- **Project decision log and activity digest.** Link decisions to cards and commits, update the shared context when decisions change, and summarize what landed, what is blocked, and what changed in the plan. A session retrospective can propose improvements to the next run or to an existing playbook.
