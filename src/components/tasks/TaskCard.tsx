import { ChevronRight, GitBranch, Play } from 'lucide-react'
import { getTaskAgentDisplay } from '../../lib/taskAgent'
import { AgentMark } from '../shared/AgentMark'
import { StatusGlyph } from '../shared/StatusGlyph'
import { taskStatusLabels } from './taskBoardStatus'
import type { Task } from '../../types'

interface TaskCardProps {
  task: Task
  selected: boolean
  waiting: boolean
  branch?: string | null
  onSelect: (taskId: string) => void
  onRun?: () => void
  runDisabled: boolean
}

export function TaskCard({ task, selected, waiting, branch, onSelect, onRun, runDisabled }: TaskCardProps) {
  const agent = getTaskAgentDisplay(task)
  const state = waiting ? 'Waiting on dependency' : taskStatusLabels[task.status]
  const live = task.status === 'running'

  return (
    <article className={live ? 'os-task-card running-border' : 'os-task-card'}
      data-selected={selected || undefined} data-runnable={Boolean(onRun) || undefined}>
      <button type="button" className="os-card-open" aria-pressed={selected} onClick={() => onSelect(task.id)}>
        <StatusGlyph status={task.status} />
        <strong>{task.title}</strong>
        <span className="os-card-meta">
          <span className="os-card-state" data-status={waiting ? 'backlog' : task.status}>{state}</span>
          {branch && (
            <span className="os-card-branch" title={branch}>
              <GitBranch size={11} aria-hidden="true" />
              <span className="truncate">{branch}</span>
            </span>
          )}
          <span className="os-card-agent" title={agent.name}>
            <span className="os-card-agent-name truncate">{agent.name}</span>
            <AgentMark name={agent.name} role={task.assignedRole} live={live} />
          </span>
        </span>
        <ChevronRight size={14} className="os-card-arrow" aria-hidden="true" />
      </button>
      {onRun && (
        <button type="button" className="os-card-run" onClick={onRun} disabled={runDisabled}
          aria-label={`Run ${task.title}`}>
          <Play size={10} fill="currentColor" />
          Run
        </button>
      )}
    </article>
  )
}
