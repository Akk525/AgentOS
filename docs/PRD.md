# AgentOS — Product Requirements Document

**A local-first desktop harness for planning and supervising software work across coding agents.**

The user describes an outcome, edits a proposed plan on a Kanban board, assigns small tasks to Claude Code, Codex, other agentic coding tools, or themselves, and decides when the resulting changes are ready to merge. AgentOS owns the plan, the shared context, the permissions, and the execution history. The agents do the work.

**AgentOS is a harness. It never calls a model API and never asks for an API key.** All work, including planning and review, runs in the coding tools already installed on the user's laptop, under the user's own login for each tool.

This document is the product spec. The rationale and competitive research behind it are in [PRODUCT_DIRECTION.md](PRODUCT_DIRECTION.md). The current implementation status is in [GAP_ANALYSIS.md](GAP_ANALYSIS.md), and the build sequence is in [ROADMAP.md](ROADMAP.md).

> **Revision note (December 2026).** This revision replaces the June 2026 "Open Operating System for Autonomous Software Development" PRD. Three things changed:
> 1. **The board is the primary surface.** The graph stays canonical, but the user works on cards, not on a graph view. The earlier "Not Kanban. Not chat. The graph." principle is retired.
> 2. **External coding agents are first-class.** Codex and Claude Code run as live sessions on a card. AgentOS coordinates existing agents and does not need to own every agent loop.
> 3. **The user talks to agents when they need to.** Sessions stream, accept follow-ups, and can be interrupted. Supervision covers both outcomes and conversations.
>
> The 15 pillars are now grouped into nine capability areas. [Pillar mapping](#appendix-pillar-mapping) shows where each one went.
>
> **Amended 2026-12-02: harness only.** AgentOS has no built-in model layer. The planner, code reviewer, bug reviewer, and tester are **role skills** that AgentOS writes and injects into a session of the user's own coding tool. Ollama, the provider registry, and API keys are removed. See [ADR-008](ADRs.md#adr-008-harness-only-no-model-api-calls-roles-are-skills).

---

## Positioning

| Tool | Where the AI lives | What the user manages |
|---|---|---|
| Cursor, IDE agents | Inside the editor | One change at a time |
| Codex, Claude Code | Inside a terminal or app session | One conversation at a time |
| **AgentOS** | **Above the sessions** | **A plan of many small tasks across several agents and a human** |

AgentOS is not another coding agent and not a chat wrapper. It sits above the agents and keeps the plan, dependencies, permissions, context, evidence, and merge decisions in one durable, local place. It works like Devin Desktop, but it is built for **several agents working at once**, with the work broken down and supervised by a person on the board.

**Agents execute. The user decides.**

---

## Design Principles

1. **The board is where work happens. The graph is the record.** Every task is a graph node, and every dependency is an edge. The board, list, session, and timeline views are projections of that graph and the event log. No view keeps its own copy of the work.
2. **Small, verifiable cards.** Plans break down into cards that one agent can finish and one reviewer can check against explicit acceptance criteria.
3. **Bring your own agents.** Claude Code, Codex, and other agentic coding tools sit behind one session interface. Each runner reports what it can actually do (stream, steer, interrupt, resume, enforce sandboxing), and AgentOS adapts to that.
4. **No API keys, no model calls.** AgentOS drives tools the user has already installed and logged into. It adds no billing and stores no credentials.
5. **Roles are skills.** Planning, code review, bug review, and testing are skills that AgentOS provides and injects into a runner session. Any tool can play any role.
6. **Governance is enforced, not displayed.** Permissions are checked before dispatch and again before execution. If a runner can't enforce a restriction a task requires, the task doesn't run on that runner.
7. **Nothing is lost on restart.** Cards, sessions, worktrees, approvals, and handoff context survive closing the app, a crash, and a switch of provider.
8. **Approvals bind to exact revisions.** A review approves a specific commit or diff. If the patch changes, it goes back to review.
9. **Local-first.** Desktop app, SQLite, and local repositories. AgentOS itself needs no account. The tools it runs use whatever accounts the user already has.
10. **Provenance by default.** Any merged change can be traced back to its card, criteria, session, context, review, and approval.

---

## Glossary

| Term | Meaning |
|---|---|
| **Project** | A goal bound to one repository, with its own policy, commands, and board. |
| **Card** | A task node in the graph, shown on the board. It holds acceptance criteria, assignee, dependencies, worktree, run history, and evidence. |
| **Epic** | A parent node that groups cards. |
| **Dependency** | A graph edge. The downstream card can't start until its prerequisite is done. |
| **Assignee** | Who owns a card: a runner, optionally with a role skill, or a human. |
| **Runner** | An adapter for one installed coding tool (Claude Code, Codex, …). It starts sessions under the user's own login and declares its capabilities. |
| **Role skill** | A SKILL.md that AgentOS provides for a job, such as planner, code reviewer, bug reviewer, or tester. It is injected into a runner session. |
| **Session** | One live or past run of a runner on a card. It has a native session ID where the runner provides one. |
| **Supervisor inbox** | A single queue of questions, plan proposals, and approval requests waiting on the user. |
| **Context packet** | The exact context given to a run: project brief, repo rules, criteria, relevant decisions, and upstream artifacts. |
| **Handoff** | A context packet for the next agent: commit or diff, test results, and open questions. |
| **Evidence** | Diffs, test results, screenshots, and other artifacts linked to a card's acceptance criteria. |

---

## Primary User Flow

A developer enters:

> Add CSV export to the reports page. It has to handle 100k-row exports without timing out.

1. **Plan.** If the planner is enabled, AgentOS starts a read-only session of the user's chosen tool with the planner skill. The session proposes an epic and cards with criteria and dependencies, for example **Build CSV export → Test large exports → Review patch**. Otherwise the user writes the cards.
2. **Edit.** The user splits, reorders, and rewrites cards, then assigns *Build* to Codex, *Review* to Claude Code with the code reviewer skill, and keeps one card for themselves.
3. **Dispatch.** Ready cards start in their own worktree off a recorded base commit. Cards whose dependencies aren't done yet show which prerequisite is blocking them.
4. **Supervise.** The user watches the session stream on the card. Permission requests and questions arrive in the supervisor inbox, and the user answers, steers, or interrupts.
5. **Verify.** Tests run, and their results attach to the card's criteria. A failed test creates a linked follow-up card.
6. **Hand off.** The reviewer gets the exact commit, diff, test results, and open questions. Line-level feedback goes back to the builder as a revision request.
7. **Merge.** The user approves the reviewed revision, and AgentOS merges it and cleans up the worktree.

At any point, the user can close the app and reopen it to find the same cards, sessions, worktrees, and pending approvals.

---

## Capability Areas

Each area lists its purpose, what the first release requires, what comes later, and its non-goals. Status lives in [GAP_ANALYSIS.md](GAP_ANALYSIS.md), not here.

### 1. Planning and the Board

**Purpose.** Turn a goal into small, editable, dependency-aware cards, and give the user one place to manage them.

**First release.**
- Goal entry binds the project to a repository, chosen with the native folder picker and validated.
- **Optional planner.** When it's enabled, a read-only runner session with the planner skill turns the goal into draft epics and cards, each with acceptance criteria, dependencies, and a suggested assignee. When it's off, the user writes the cards directly.
- The user can create, edit, split, reorder, delete, and reassign cards before and during execution.
- The board has four lanes (Backlog, In progress, Review & issues, Done), a list view, search, and a *Needs attention* filter.
- A blocked card names the prerequisite that blocks it.
- Assignees can be agents or humans, and human-owned cards sit on the same board.

**Later.**
- Planner-proposed changes (splits, new dependencies, discovered follow-ups) appear as diffs the user accepts or rejects.
- Issue and PR intake: turn a note, bug report, GitHub issue, or Linear issue into a draft card with its source context, and point out missing criteria.
- Reusable plan templates.

**Non-goals.** Team capacity planning, sprints, story points, replacing an issue tracker for a team.

### 2. Execution Graph and Scheduling

**Purpose.** Keep the canonical record of work and decide what can run.

**First release.**
- `TaskGraphEngine` over `LocalStore` holds every epic, card, and dependency.
- The same dependency checks apply to manual and automatic dispatch.
- Failures create linked follow-up cards that point back to the work they unblock.
- The board, list, session, and timeline views are projections only.

**Later.**
- Bounded parallel execution of independent cards, with limits on concurrency, retries, time, and spend.
- Detection of stale base commits and likely merge conflicts across parallel cards.
- Graph queries such as "cards that touch `auth/`".

**Non-goals.** A general workflow engine or a graph database.

### 3. Agent Sessions and Runners

**Purpose.** Run the user's installed coding tools as live, controllable sessions on a card, under the user's own login for each tool.

**First release.**
- **Claude Code runner.** Drives the `claude` CLI headlessly: streaming JSON input and output, follow-up messages, interrupt, resume by session ID, and permission modes.
- **Codex runner.** Drives the `codex` CLI through `codex app-server` (structured events, steering, interruption, thread resume, approval requests), or `codex exec` where the app server isn't available.
- **No model layer.** AgentOS makes no LLM calls itself. It holds no API keys, has no provider settings, and runs no local model server.
- **Environment check.** Detects which tools are installed, their versions, and whether each is logged in. Tools that aren't ready are shown as unavailable, with the command to fix it.
- A session launched from a card streams messages and tool activity into the card's activity feed.
- The user can send follow-up instructions, interrupt the session, and resume it where the runner supports that.
- AgentOS saves the native session ID and the full run history.
- **Capability discovery.** Each runner declares what it supports: streaming, steering, interruption, resume, approval hooks, native skill support, and filesystem and network sandboxing. The UI and policy engine use these declarations.

**Later.**
- More runners (any tool that can run headless and stream output), possibly through ACP.
- Import a Claude Code or Codex session started outside AgentOS into a card.
- Checkpoint a session and reassign the card to a different tool.

**Non-goals.** Building a coding agent. Calling model APIs. Managing API keys or model billing. Hiding which tool did the work.

### 4. Governance and the Supervisor Inbox

**Purpose.** Let the user decide what each agent may do, and make every decision in one place.

**First release.**
- Before dispatch, the user sees a **permission preview** of what the selected runner can read, write, run, and reach over the network.
- **Layered policy.** Project policy sets the baseline, and a task can only make it stricter.
- **Enforcement check.** Dispatch is blocked when the runner can't enforce a required restriction.
- The **supervisor inbox** collects agent questions, plan proposals, permission requests, and merge approvals from every card.
- Each decision is logged. When a decision is applied later, AgentOS rechecks the requested action against the current target before running it.
- Governance modes stay as project defaults:

| Mode | Runs without asking | Requires approval |
|---|---|---|
| Manual | Nothing | Every action |
| Assisted *(default)* | Plan, implement, test, review | Merge |
| Autonomous | Plan, implement, test, review, merge | Deploy |
| Full Auto | Everything | Nothing (disposable projects only) |

**Later.**
- Scoped, time-limited grants, such as "allow `npm install` on this card for one hour".
- Rules for each class of action.
- A governance audit view inside replay.

**Non-goals.** Org-wide policy administration, SSO, or role-based access for teams.

### 5. Shared Context and Handoffs

**Purpose.** Make sure each agent starts with the right context, and that nothing is lost between runs.

**First release.**
- Every run saves its **context packet**: project brief, repo rules (such as `AGENTS.md` and `CLAUDE.md`), card criteria, relevant decisions, recalled memory, bound skills, and upstream artifacts.
- Task history and worktree state survive interruptions, retries, and provider switches.
- **Handoffs** give the next agent the exact commit or diff, test results, and open questions.
- Per-project memory recall at task start, as already implemented, feeds the context packet.

**Later.**
- A project decision log linked to cards and commits. When a decision changes, the shared context updates.
- Activity digests covering what landed, what is blocked, and what changed in the plan.
- Session retrospectives that suggest improvements to later runs or playbooks.
- Memora as an external provenance and memory layer (see [Integrations](#integrations)).

**Non-goals.** A hosted knowledge base or cross-user memory.

### 6. Workspaces

**Purpose.** Make every run reproducible and isolated.

**First release.**
- Each project is bound to one repository. Each run is bound to a worktree and a recorded base commit.
- Setup, test, and preview commands are recorded for each repository.
- Ports are allocated per workspace so previews can run side by side.
- Filesystem and network restrictions are enforced by the runner's sandbox or an OS sandbox.
- Worktrees are cleaned up after merge or abandonment.

**Later.**
- A shared workspace for several agents that need the same branch.
- Built-in previews.

**Non-goals.** Cloud runners and remote dev environments, which stay deferred (see [Constraints](#constraints)).

### 7. Review, Verification, and Merge

**Purpose.** Let the user decide what to merge from evidence shown on the card.

**First release.**
- Diffs, test results, and other evidence are linked to the acceptance criteria they satisfy.
- Line-level review comments, plus revision requests that go back to the builder session.
- An approval binds to the exact revision reviewed. If the patch changes, the card goes back to review.
- The approved revision is merged from the board, and the worktree is cleaned up.

**Later.**
- A merge queue that tests approved revisions against the latest target and tests related branches together.
- Preview and verification artifacts tied to a specific build: a selected UI element, a console error, a screenshot, or a recording.
- Coverage and security checks that can block merge.

**Non-goals.** A full code-review platform or a replacement for GitHub PRs.

### 8. Live Agent Collaboration

**Purpose.** Let two agents working on the same card help each other under supervision.

**First release.** Not required. The handoff (area 5) covers sequential collaboration.

**Next.**
- Two active sessions on one card. For example, a builder asks a read-only reviewer a focused question, requests a review of a specific commit, or shares a test result.
- A **durable message relay** stores structured messages (question, answer, review request, artifact reference), each with a sender, recipient, and card. A message is delivered when the runner can accept it and queued until then.
- The exchange is visible on the card, and the user can reply, pause, or stop it.
- A message from another agent never grants extra permissions.
- Automatic follow-up turns are capped. Unresolved disagreements go to the supervisor inbox.

**Later.** Approved coordination across related cards. Dependency scheduling and session messaging stay separate responsibilities.

### 9. Observability, Replay, and Cost

**Purpose.** Answer "what happened, why, and what did it cost?"

**First release.**
- The append-only event log records planning, dispatch, session activity, permission decisions, reviews, tests, and merges.
- The card shows the timeline for its sessions, and the project activity view shows the timeline for the whole project.
- Usage for each session, card, and epic as the runner reports it: run time and turn count always, and tokens or cost only when the tool provides them. AgentOS doesn't estimate prices.

**Later.**
- Step-through replay with a diff at each step, extended to runner sessions.
- Branch-point exploration ("what if the reviewer had rejected?").
- Time and usage limits per card and per project.

**Non-goals.** Telemetry sent off the user's machine.

### Role Skills

**Purpose.** Give any runner a defined job without AgentOS calling a model itself.

**First release.**
- AgentOS ships its own role skills as SKILL.md files: **planner**, **code reviewer**, **bug reviewer**, and **tester**.
- A card's assignee is a runner plus, optionally, a role skill. AgentOS injects the skill into that session, using the tool's native skill mechanism where it has one and the session prompt otherwise.
- The planner skill runs read-only and returns its plan in a structured format that AgentOS turns into draft cards. Reviewer skills return findings that AgentOS links to the diff and the card's criteria.
- The user's own SKILL.md skills (from the repo or their skills directories) can be bound to cards the same way.

**Later.** Editing role skills in the app, sharing them across projects, and MCP tools exposed through skills.

---

## First Release Success Criteria

The first release ships when this end-to-end test passes on the desktop app with real providers:

1. Enter a goal for a chosen repository, let the planner skill propose cards, and edit them before any work starts.
2. Assign implementation to Codex and review to Claude Code with the code reviewer skill. The builder runs in an isolated worktree.
3. Resolve a real permission request from the supervisor inbox.
4. Close and reopen AgentOS. The cards, worktree, and approval state are all recovered.
5. Pass the implementation commit, diff, test results, and open questions to Claude Code. Approve and merge the exact reviewed revision from the board.

The release also requires:

- Every board, list, session, and timeline view reads from the graph, the event log, or runtime projections.
- Each runner's declared capabilities match its actual behavior, and missing capabilities are shown in the UI rather than faked.
- No simulated surfaces remain in the desktop app, and AgentOS makes no model API calls and stores no API keys.
- `npm run test`, `npm run typecheck`, and `npm run build` all pass, and the Tauri build is verified on at least one platform.

## Longer-Term Success Criteria

A developer can:

1. Run several independent cards in parallel within the configured limits and merge them through a queue without surprise conflicts.
2. Maintain a project over months, with the decision log, memory, and digests keeping agents up to date.
3. Turn issues and bug reports into cards and run recurring maintenance workflows that file their own cards.
4. Trace any merged change back to its card, context, session, review, and approval.
5. Hand off or reassign work between agents without losing progress.

---

## Constraints

- **Audience.** Solo developers and small teams. Not enterprise.
- **License.** Apache 2.0.
- **Local-first.** AgentOS needs no account. It runs the user's installed tools under their existing logins. Cloud runners are deferred.
- **No API keys.** AgentOS never asks for, stores, or bundles model API keys, and never calls a model API directly.
- **No enterprise scope.** No multi-tenant SaaS, SSO, org admin, or billing.
- **Platform split.** Native features (git, worktrees, file writes, sandboxing, session adapters that spawn processes) need the Tauri desktop app. The browser preview uses an in-memory store and simulated bridges.

---

## Integrations

| Integration | Role | Release |
|---|---|---|
| Claude Code CLI (`claude`) | Runner: headless streaming JSON, follow-ups, resume, permission modes, native skills | First |
| Codex CLI (`codex app-server` / `codex exec`) | Runner: structured events, steering, interruption, thread resume, approval requests | First |
| ACP | Candidate common protocol for more runners | Evaluate |
| GitHub and Linear | Issue and PR intake | Later |
| Memora | Provenance and memory layer that reads the event log and graph through a stable API | Later |

---

## Open Questions

1. **ACP or native adapters.** Should runners standardize on ACP now, or ship native Claude Code and Codex adapters first and add ACP later?
2. **Sandbox mechanism.** When a runner can't sandbox itself, should AgentOS use the OS sandbox (macOS `sandbox-exec`, Linux namespaces), containers, or refuse the dispatch?
3. **Who owns the board columns.** Do lanes come only from card state, or can the user add custom lanes that map onto states?
4. **Human cards.** How does a human-owned card report completion and evidence: manual check-off, a linked commit, or both?
5. **Skill injection.** For tools without native skill support, is a prompt preamble enough, or should AgentOS write the skill into the worktree, for example into a project skills directory?

---

## Appendix: Pillar Mapping

| Former pillar (June 2026) | Now |
|---|---|
| 1 Project Planning | Area 1: Planning and the Board |
| 2 Task Graph Engine | Area 2: Execution Graph and Scheduling |
| 3 Agent Organization | Area 3 and Role Skills (roles become skills run by the user's tools) |
| 4 Worktree Runtime | Area 6: Workspaces |
| 5 Execution Timeline | Area 9: Observability, Replay, and Cost |
| 6 Replay Engine | Area 9 |
| 7 Human Governance | Area 4: Governance and the Supervisor Inbox |
| 8 Approval Gates | Areas 4 and 7 |
| 9 Multi-Model Runtime | Removed. Model choice belongs to each runner tool (ADR-008). |
| 10 Skills Framework | Role Skills |
| 11 Persistent Agent Memory | Area 5: Shared Context and Handoffs |
| 12 Testing & Verification | Area 7: Review, Verification, and Merge |
| 13 Cost Accounting | Area 9 (usage as reported by each tool) |
| 14 Local First | Design principle 9 and Constraints |
| 15 Agent Observatory | Retired as a concept. Its views are now the board, card, session, and activity views. |

---

## Related Documents

- [PRODUCT_DIRECTION.md](PRODUCT_DIRECTION.md): rationale, competitive references, and the December 2026 review
- [GAP_ANALYSIS.md](GAP_ANALYSIS.md): current versus required status for each capability area
- [ROADMAP.md](ROADMAP.md): build sequence
- [ADRs.md](ADRs.md): architecture decisions
- [ARCHITECTURE.md](../ARCHITECTURE.md): runtime layers and event flow
