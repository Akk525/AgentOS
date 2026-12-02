import {
  AlertTriangle, CheckCircle2, Clock, Cpu, GitBranch, GitMerge, TestTube, XCircle,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { useOrchestrator } from '../../context/OrchestratorContext'
import { useTaskGraph } from '../../context/TaskGraphContext'
import { formatRelativeTime } from '../../lib/utils'
import { StatusGlyph } from '../shared/StatusGlyph'
import { AgentMark } from '../shared/AgentMark'
import type { PlanSubtask, PlanSubtaskStatus, RuntimeBlocker, BlockerType, TaskStatus } from '../../types'

const SUBTASK_STATUS: Record<PlanSubtaskStatus, { glyph: TaskStatus; label: string; tone: string }> = {
  pending: { glyph: 'backlog', label: 'Pending', tone: 'text-ink-3' },
  assigned: { glyph: 'claimed', label: 'Assigned', tone: 'text-signal-hi' },
  running: { glyph: 'running', label: 'Running', tone: 'text-signal-hi' },
  review: { glyph: 'review', label: 'In review', tone: 'text-attention' },
  done: { glyph: 'done', label: 'Done', tone: 'text-ink-3' },
  blocked: { glyph: 'needs_changes', label: 'Blocked', tone: 'text-attention' },
}

const BLOCKER_ICON: Record<BlockerType, { Icon: typeof GitMerge; fault: boolean }> = {
  dependency: { Icon: GitMerge, fault: false },
  merge_conflict: { Icon: XCircle, fault: true },
  provider_overload: { Icon: Cpu, fault: true },
  permission_required: { Icon: AlertTriangle, fault: false },
  stalled: { Icon: Clock, fault: false },
  review_timeout: { Icon: Clock, fault: false },
}

function SubtaskRow({ subtask, isLast }: { subtask: PlanSubtask; isLast: boolean }) {
  const cfg = SUBTASK_STATUS[subtask.status]

  return (
    <li className="relative grid grid-cols-[28px_minmax(0,1fr)]">
      {/* Delegation spine */}
      <span className="relative" aria-hidden="true">
        <span className={cn('absolute left-[6px] top-0 w-px bg-white/[0.08]', isLast ? 'h-[22px]' : 'h-full')} />
        <span className="absolute left-[6px] top-[22px] w-[14px] h-px bg-white/[0.08]" />
      </span>

      <div className={cn(
        'group mb-1.5 flex items-center gap-3 rounded-lg px-3.5 py-2.5 transition-colors',
        'bg-card shadow-[0_0_0_1px_var(--rule-1)] hover:bg-raise',
        subtask.status === 'running' && 'running-border',
      )}>
        <StatusGlyph status={cfg.glyph} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-[13px] font-medium text-ink">{subtask.title}</span>
            {subtask.dependsOn.length > 0 && (
              <span className="shrink-0 text-[11.5px] text-ink-4">after {subtask.dependsOn.length} dep{subtask.dependsOn.length > 1 ? 's' : ''}</span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-3 text-[12px] text-ink-3 min-w-0">
            <span className={cfg.tone}>{cfg.label}</span>
            {subtask.branch && (
              <span className="flex items-center gap-1 min-w-0">
                <GitBranch size={11} className="shrink-0 text-ink-4" />
                <span className="truncate font-mono text-[11.5px]">{subtask.branch}</span>
              </span>
            )}
            {subtask.testsPassed !== undefined && subtask.testsPassed > 0 && (
              <span className="flex items-center gap-1 tabular-nums">
                <TestTube size={11} className="text-nominal" /> {subtask.testsPassed} passing
              </span>
            )}
            {subtask.patchVersion !== undefined && subtask.patchVersion > 0 && (
              <span className="tabular-nums">Patch v{subtask.patchVersion}</span>
            )}
          </div>
        </div>
        {subtask.assignedAgentName && (
          <span className="flex items-center gap-2 shrink-0 text-[12.5px] text-ink-2">
            {subtask.assignedAgentName}
            <AgentMark name={subtask.assignedAgentName} role={subtask.role} live={subtask.status === 'running'} />
          </span>
        )}
      </div>
    </li>
  )
}

function BlockerRow({ blocker, onEscalate }: { blocker: RuntimeBlocker; onEscalate: () => void }) {
  const { Icon, fault } = BLOCKER_ICON[blocker.type]

  if (blocker.resolved) {
    return (
      <li className="flex items-center gap-3 px-4 py-3 text-[13px] text-ink-3">
        <CheckCircle2 size={14} className="shrink-0 text-nominal" />
        <span className="flex-1 line-through decoration-ink-4">{blocker.message}</span>
        <span className="text-[12px] text-ink-4">Resolved</span>
      </li>
    )
  }

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <Icon size={14} className={cn('shrink-0 mt-0.5', fault ? 'text-fault' : 'text-attention')} />
      <div className="flex-1 min-w-0">
        <p className="text-[13px] leading-relaxed text-ink">{blocker.message}</p>
        <p className="mt-0.5 text-[12px] text-ink-4">{formatRelativeTime(blocker.detectedAt)}</p>
      </div>
      {!blocker.escalatedToHuman ? (
        <button type="button" onClick={onEscalate} className="os-button os-button-secondary shrink-0">
          Escalate
        </button>
      ) : (
        <span className="shrink-0 text-[12px] text-attention">Escalated</span>
      )}
    </li>
  )
}

export function RuntimePlanView() {
  const { runtimePlans, blockers, escalateBlocker } = useOrchestrator()
  const { runtimePlan: graphPlan, graphAvailable, loaded } = useTaskGraph()

  const activePlan = graphAvailable && loaded && graphPlan ? graphPlan : runtimePlans[0]
  const activeBlockers = blockers.filter(b => !b.resolved)
  const resolvedBlockers = blockers.filter(b => b.resolved)
  const doneCount = activePlan ? activePlan.subtasks.filter(s => s.status === 'done').length : 0
  const progress = activePlan && activePlan.subtasks.length ? doneCount / activePlan.subtasks.length : 0

  if (!activePlan) {
    return (
      <div className="os-board-empty h-full">
        <h2>No active plan</h2>
        <p>When you enter a goal, the planner's task breakdown and delegation chain appear here.</p>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto scrollbar-thin">
      <div className="mx-auto max-w-[960px] px-8 py-8 space-y-10">

        {/* Plan header */}
        <header>
          <div className="flex items-start justify-between gap-6">
            <div className="min-w-0">
              <p className="text-[12.5px] text-ink-3">
                Plan by <span className="text-ink-2">{activePlan.plannerName}</span>
                <span className="text-ink-4"> · </span>{activePlan.workspaceName}
                <span className="text-ink-4"> · </span>{formatRelativeTime(activePlan.createdAt)}
              </p>
              <h2 className="mt-1.5 text-[22px] font-semibold tracking-[-0.025em] text-ink">{activePlan.title}</h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button type="button" className="os-button os-button-secondary">Pause</button>
              <button type="button" className="os-button os-button-primary">
                <CheckCircle2 size={14} /> Approve plan
              </button>
            </div>
          </div>

          {activePlan.reasoning && (
            <blockquote className="mt-4 border-l-2 border-white/[0.1] pl-4 text-[13.5px] leading-relaxed text-ink-2">
              {activePlan.reasoning}
            </blockquote>
          )}

          <div className="mt-5 flex items-center gap-3">
            <div className="h-1 flex-1 rounded-full bg-white/[0.07] overflow-hidden">
              <div className="h-full rounded-full bg-nominal transition-[width] duration-700 ease-out" style={{ width: `${progress * 100}%` }} />
            </div>
            <span className="text-[12px] text-ink-3 tabular-nums">{doneCount} of {activePlan.subtasks.length} done</span>
          </div>
        </header>

        {/* Delegation chain */}
        <section aria-labelledby="delegation-heading">
          <h3 id="delegation-heading" className="mb-3 text-[13px] font-medium text-ink-3">Delegation chain</h3>

          <div className="flex items-center gap-3 rounded-lg px-3.5 py-3 bg-card shadow-[0_0_0_1px_var(--rule-2)]">
            <AgentMark name={activePlan.plannerName} role="planner" live size={24} />
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-medium text-ink">{activePlan.plannerName}</p>
              <p className="text-[12px] text-ink-3">Planner · coordinating {activePlan.subtasks.length} subtasks</p>
            </div>
          </div>

          <ul className="mt-1.5 pl-[11px]">
            {activePlan.subtasks.map((subtask, i) => (
              <SubtaskRow key={subtask.id} subtask={subtask} isLast={i === activePlan.subtasks.length - 1} />
            ))}
          </ul>
        </section>

        {/* Blockers */}
        <section aria-labelledby="blockers-heading">
          <div className="mb-3 flex items-center justify-between">
            <h3 id="blockers-heading" className="flex items-center gap-2 text-[13px] font-medium text-ink-3">
              Blockers
              {activeBlockers.length > 0 && (
                <span className="inline-grid place-items-center h-5 min-w-5 px-1.5 rounded-full bg-attention/15 text-attention-hi text-[11.5px] tabular-nums">
                  {activeBlockers.length}
                </span>
              )}
            </h3>
            {resolvedBlockers.length > 0 && <span className="text-[12px] text-ink-4">{resolvedBlockers.length} resolved</span>}
          </div>
          {blockers.length === 0 ? (
            <p className="rounded-lg px-4 py-5 text-center text-[13px] text-ink-3 shadow-[inset_0_0_0_1px_var(--rule-1)]">
              No blockers detected.
            </p>
          ) : (
            <ul className={cn(
              'rounded-lg overflow-hidden divide-y',
              activeBlockers.length
                ? 'bg-attention/[0.03] shadow-[inset_0_0_0_1px_rgb(var(--attention)/0.16)] divide-attention/10'
                : 'shadow-[inset_0_0_0_1px_var(--rule-1)] divide-white/[0.055]',
            )}>
              {blockers.map(b => (
                <BlockerRow key={b.id} blocker={b} onEscalate={() => escalateBlocker(b.id)} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
