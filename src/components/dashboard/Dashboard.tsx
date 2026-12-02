import { useMemo } from 'react'
import { ArrowRight, ArrowUpRight, Coins, GitBranch } from 'lucide-react'
import { StatusPill } from '../shared/StatusPill'
import { StatusGlyph } from '../shared/StatusGlyph'
import { AgentMark } from '../shared/AgentMark'
import { RuntimeBadge } from '../shared/RuntimeBadge'
import { useOrchestrator } from '../../context/OrchestratorContext'
import { useTaskGraph } from '../../context/TaskGraphContext'
import { useGraphTasks } from '../../hooks/useGraphTasks'
import { useProjectCost } from '../../hooks/useProjectCost'
import { formatCostUsd } from '../../runtime/cost/costRollup'
import { governanceModeLabel } from '../../runtime/governance/governancePolicy'
import { getTaskAgentDisplay } from '../../lib/taskAgent'
import { taskStatusLabels } from '../tasks/taskBoardStatus'
import type { View } from '../../App'
import type { ActiveSession, OrchestratedSessionStatus, Task, TaskStatus } from '../../types'

interface DashboardProps {
  onViewChange: (view: View) => void
  onTaskClick: (task: Task) => void
}

const LIVE_SESSION_STATUSES: OrchestratedSessionStatus[] = [
  'running', 'reviewing', 'planning', 'initializing', 'awaiting_review',
]

const ATTENTION: TaskStatus[] = ['review', 'needs_changes', 'failed']

const severityTone: Record<string, string> = {
  success: 'bg-nominal',
  error: 'bg-fault',
  warning: 'bg-attention',
}

function formatMetricRuntime(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`
  return `${(seconds / 3600).toFixed(1)}h`
}

function sessionStatusToPill(status: OrchestratedSessionStatus): TaskStatus {
  switch (status) {
    case 'running':
    case 'planning':
      return 'running'
    case 'awaiting_review':
    case 'reviewing':
      return 'review'
    case 'initializing':
      return 'claimed'
    case 'blocked':
      return 'needs_changes'
    case 'queued':
      return 'backlog'
    default:
      return 'running'
  }
}

function sessionRuntimeSeconds(startedAt: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000))
}

function resolveTaskForSession(session: ActiveSession, tasks: Task[]): Task | undefined {
  const nodeId = session.id.startsWith('sess-') ? session.id.slice(5) : session.id
  return tasks.find(t => t.id === nodeId || t.title === session.taskTitle)
}

function relativeTime(iso: string): string {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function Dashboard({ onViewChange, onTaskClick }: DashboardProps) {
  const { tasks } = useGraphTasks()
  const { activeProject } = useTaskGraph()
  const { timeline, activeSessions, runtimeQueue } = useOrchestrator()
  const projectCost = useProjectCost()

  const liveSessions = useMemo(
    () => activeSessions.filter(s => LIVE_SESSION_STATUSES.includes(s.status)),
    [activeSessions],
  )

  const attentionTasks = useMemo(() => tasks.filter(t => ATTENTION.includes(t.status)), [tasks])
  const completedCount = tasks.filter(t => t.status === 'done').length
  const runningCount = tasks.filter(t => t.status === 'running').length
  const completion = tasks.length ? completedCount / tasks.length : 0

  const runtimeSamples = tasks
    .filter(t => t.runtimeSeconds !== undefined && (t.status === 'done' || t.status === 'running'))
    .map(t => t.runtimeSeconds as number)
  const avgRuntime = runtimeSamples.length > 0
    ? formatMetricRuntime(Math.round(runtimeSamples.reduce((a, b) => a + b, 0) / runtimeSamples.length))
    : '—'

  const lineStats = useMemo(() => {
    const done = tasks.filter(t => t.status === 'done')
    return {
      added: done.reduce((sum, t) => sum + (t.linesAdded ?? 0), 0),
      removed: done.reduce((sum, t) => sum + (t.linesRemoved ?? 0), 0),
      tests: done.reduce((sum, t) => sum + (t.testsPassed ?? 0), 0),
    }
  }, [tasks])

  const activity = timeline.slice(0, 8)

  if (!activeProject && tasks.length === 0) {
    return (
      <div className="os-board-empty h-full">
        <h1>No project yet</h1>
        <p>Describe an outcome and AgentOS will plan it into tasks, assign agents, and show their progress here.</p>
        <button type="button" className="os-button os-button-primary" onClick={() => onViewChange('tasks')}>
          Go to board <ArrowRight size={14} />
        </button>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto w-full max-w-[1120px] px-8 pt-10 pb-16">

        {/* Project header */}
        <header className="flex items-start justify-between gap-6">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[12.5px] text-ink-3">
              <span>Project</span>
              {activeProject && (
                <>
                  <span className="text-ink-4">·</span>
                  <span>{governanceModeLabel(activeProject.governanceMode)} governance</span>
                  <span className="text-ink-4">·</span>
                  <span>Started {relativeTime(activeProject.createdAt)}</span>
                </>
              )}
            </div>
            <h1 className="mt-2 text-[28px] leading-[1.15] font-semibold tracking-[-0.03em] text-ink">
              {activeProject?.title ?? 'Overview'}
            </h1>
            {activeProject?.goalText && (
              <p className="mt-2 max-w-[62ch] text-[14px] leading-relaxed text-ink-2">{activeProject.goalText}</p>
            )}
          </div>
          <button type="button" className="os-button os-button-secondary shrink-0 mt-6" onClick={() => onViewChange('tasks')}>
            Open board <ArrowRight size={14} />
          </button>
        </header>

        {/* Instrument strip */}
        <dl className="mt-8 grid grid-cols-2 md:grid-cols-4 rounded-[10px] bg-white/[0.015] shadow-[inset_0_0_0_1px_var(--rule-1)]">
          <div className="p-5 md:border-r border-b md:border-b-0 border-white/[0.055]">
            <dt className="text-[12px] text-ink-3">Completion</dt>
            <dd className="mt-2 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-[26px] font-semibold tracking-[-0.03em] text-ink">{completedCount}</span>
              <span className="text-[14px] text-ink-3">/ {tasks.length}</span>
            </dd>
            <div className="mt-3 h-1 rounded-full bg-white/[0.07] overflow-hidden">
              <div className="h-full rounded-full bg-nominal transition-[width] duration-500 ease-out" style={{ width: `${completion * 100}%` }} />
            </div>
          </div>
          <div className="p-5 border-b md:border-b-0 md:border-r border-white/[0.055]">
            <dt className="text-[12px] text-ink-3">Agents running</dt>
            <dd className="mt-2 flex items-center gap-2.5 tabular-nums">
              <span className="text-[26px] font-semibold tracking-[-0.03em] text-ink">{runningCount}</span>
              {runningCount > 0 && <span className="os-live-dot heartbeat" />}
            </dd>
            <p className="mt-2.5 text-[12px] text-ink-3">{runtimeQueue.length} queued</p>
          </div>
          <div className="p-5 md:border-r border-white/[0.055]">
            <dt className="text-[12px] text-ink-3">Avg. task runtime</dt>
            <dd className="mt-2 text-[26px] font-semibold tracking-[-0.03em] text-ink tabular-nums">{avgRuntime}</dd>
            <p className="mt-2.5 text-[12px] text-ink-3 tabular-nums">
              <span className="text-nominal">+{lineStats.added}</span>{' '}
              <span className="text-fault">−{lineStats.removed}</span> lines merged
            </p>
          </div>
          <div className="p-5">
            <dt className="text-[12px] text-ink-3">Spend</dt>
            <dd className="mt-2 text-[26px] font-semibold tracking-[-0.03em] text-ink tabular-nums">{formatCostUsd(projectCost.costUsd)}</dd>
            <p className="mt-2.5 flex items-center gap-1.5 text-[12px] text-ink-3 tabular-nums">
              <Coins size={12} /> {projectCost.tokensUsed.toLocaleString()} tokens
            </p>
          </div>
        </dl>

        {/* Focal: waiting on you */}
        <section className="mt-10" aria-labelledby="waiting-heading">
          <div className="flex items-center justify-between mb-3">
            <h2 id="waiting-heading" className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.01em] text-ink">
              Waiting on you
              {attentionTasks.length > 0 && (
                <span className="inline-grid place-items-center min-w-5 h-5 px-1.5 rounded-full bg-attention/15 text-attention-hi text-[11.5px] font-medium tabular-nums">
                  {attentionTasks.length}
                </span>
              )}
            </h2>
          </div>

          {attentionTasks.length === 0 ? (
            <div className="flex items-center gap-3 rounded-[10px] px-5 py-4 shadow-[inset_0_0_0_1px_var(--rule-1)] text-[13px] text-ink-2">
              <StatusGlyph status="done" />
              Nothing needs a decision. Agents will surface reviews and blockers here.
            </div>
          ) : (
            <ul className="rounded-[10px] overflow-hidden bg-attention/[0.025] shadow-[inset_0_0_0_1px_rgb(var(--attention)/0.16)]">
              {attentionTasks.map((task, i) => {
                const agent = getTaskAgentDisplay(task)
                return (
                  <li key={task.id} className={i > 0 ? 'border-t border-attention/10' : ''}>
                    <button type="button" onClick={() => onTaskClick(task)}
                      className="group w-full grid grid-cols-[14px_minmax(0,1fr)_auto] items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-attention/[0.04]">
                      <StatusGlyph status={task.status} />
                      <span className="min-w-0">
                        <span className="block truncate text-[13.5px] font-medium text-ink">{task.title}</span>
                        <span className="mt-0.5 flex items-center gap-2 text-[12px] text-ink-3">
                          <span className="text-attention">{taskStatusLabels[task.status]}</span>
                          <span className="text-ink-4">·</span>
                          <span>{agent.name}</span>
                          {task.blockReason && (
                            <>
                              <span className="text-ink-4">·</span>
                              <span className="truncate">{task.blockReason}</span>
                            </>
                          )}
                        </span>
                      </span>
                      <span className="os-button os-button-secondary pointer-events-none group-hover:bg-white/[0.08]">
                        {task.status === 'review' ? 'Review' : 'Resolve'}
                        <ArrowUpRight size={13} />
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-10">

          {/* Live sessions */}
          <section aria-labelledby="sessions-heading">
            <div className="flex items-center justify-between mb-3">
              <h2 id="sessions-heading" className="text-[15px] font-semibold tracking-[-0.01em] text-ink">Live sessions</h2>
              <button type="button" className="os-text-button text-[12.5px]" onClick={() => onViewChange('orchestration')}>
                Execution graph <ArrowRight size={13} />
              </button>
            </div>
            {liveSessions.length === 0 ? (
              <p className="rounded-[10px] px-5 py-6 text-center text-[13px] text-ink-3 shadow-[inset_0_0_0_1px_var(--rule-1)]">
                No agents are working right now.
              </p>
            ) : (
              <ul className="rounded-[10px] overflow-hidden shadow-[inset_0_0_0_1px_var(--rule-1)]">
                {liveSessions.map((session, i) => {
                  const live = session.status === 'running' || session.status === 'planning'
                  return (
                    <li key={session.id} className={i > 0 ? 'border-t border-white/[0.055]' : ''}>
                      <button type="button"
                        onClick={() => { const task = resolveTaskForSession(session, tasks); if (task) onTaskClick(task) }}
                        className="w-full flex items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.025]">
                        <AgentMark name={session.agentName} role={session.agentRole} live={live} size={28} />
                        <span className="flex-1 min-w-0">
                          <span className="block truncate text-[13.5px] font-medium text-ink">{session.taskTitle}</span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-ink-3 min-w-0">
                            <span className="shrink-0">{session.agentName}</span>
                            <span className="text-ink-4">·</span>
                            <GitBranch size={11} className="shrink-0 text-ink-4" />
                            <span className="truncate font-mono text-[11.5px]">{session.branch}</span>
                          </span>
                        </span>
                        <span className="flex flex-col items-end gap-1.5 shrink-0">
                          <StatusPill status={sessionStatusToPill(session.status)} />
                          <RuntimeBadge startSeconds={sessionRuntimeSeconds(session.startedAt)} running={live} />
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* Activity */}
          <section aria-labelledby="activity-heading">
            <div className="flex items-center justify-between mb-3">
              <h2 id="activity-heading" className="text-[15px] font-semibold tracking-[-0.01em] text-ink">Activity</h2>
              <button type="button" className="os-text-button text-[12.5px]" onClick={() => onViewChange('logs')}>
                All logs <ArrowRight size={13} />
              </button>
            </div>
            {activity.length === 0 ? (
              <p className="text-[13px] text-ink-3">No activity yet.</p>
            ) : (
              <ol className="relative">
                <span className="absolute left-[3px] top-2 bottom-2 w-px bg-white/[0.07]" aria-hidden="true" />
                {activity.map(event => (
                  <li key={event.id} className="relative grid grid-cols-[7px_minmax(0,1fr)] gap-3.5 py-2">
                    <span className={`mt-[7px] w-[7px] h-[7px] rounded-full ring-[3px] ring-panel ${severityTone[event.severity ?? ''] ?? 'bg-ink-4'}`} />
                    <span className="min-w-0">
                      <span className="block text-[13px] leading-snug text-ink-2">{event.message}</span>
                      <span className="text-[11.5px] text-ink-4 tabular-nums">{relativeTime(event.timestamp)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {lineStats.tests > 0 && (
              <p className="mt-4 pt-4 border-t border-white/[0.055] text-[12px] text-ink-3 tabular-nums">
                {lineStats.tests} tests passing across merged work
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
