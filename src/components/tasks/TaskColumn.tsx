import { TaskCard } from './TaskCard'
import { StatusGlyph } from '../shared/StatusGlyph'
import type { TaskLane } from './taskBoardStatus'
import type { Task, TaskStatus } from '../../types'
import type { GraphNode } from '../../types/graph'

const lanes: Record<TaskLane, { label: string; glyph: TaskStatus; empty: string }> = {
  backlog: { label: 'Backlog', glyph: 'backlog', empty: 'Nothing queued' },
  progress: { label: 'In progress', glyph: 'running', empty: 'No agents working' },
  review: { label: 'Needs review', glyph: 'review', empty: 'Nothing waiting on you' },
  done: { label: 'Done', glyph: 'done', empty: 'Nothing merged yet' },
}

interface TaskColumnProps {
  lane: TaskLane
  tasks: Task[]
  nodes: Map<string, GraphNode>
  selectedId: string | null
  readyIds: Set<string>
  blockedIds: Set<string>
  canRun: boolean
  running: boolean
  onSelect: (taskId: string) => void
  onRun: (taskId: string) => void
}

export function TaskColumn({
  lane, tasks, nodes, selectedId, readyIds, blockedIds, canRun, running, onSelect, onRun,
}: TaskColumnProps) {
  const { label, glyph, empty } = lanes[lane]

  return (
    <section className="os-lane" data-lane={lane} aria-label={label}>
      <header className="os-lane-header">
        <StatusGlyph status={glyph} />
        <h2>{label}</h2>
        <span>{tasks.length}</span>
      </header>
      <div className="os-lane-cards">
        {tasks.map(task => {
          const executable = canRun && readyIds.has(task.id) &&
            ['builder', 'reviewer', 'test-writer'].includes(task.assignedRole ?? '')
          return (
            <TaskCard key={task.id} task={task} selected={selectedId === task.id}
              waiting={task.status === 'backlog' && blockedIds.has(task.id)}
              branch={nodes.get(task.id)?.branch} onSelect={onSelect}
              onRun={executable ? () => onRun(task.id) : undefined} runDisabled={running} />
          )
        })}
        {tasks.length === 0 && <p className="os-lane-empty">{empty}</p>}
      </div>
    </section>
  )
}
