import type { TaskStatus } from '../../types'

export type TaskLane = 'backlog' | 'progress' | 'review' | 'done'

export const taskStatusLabels: Record<TaskStatus, string> = {
  backlog: 'Backlog',
  claimed: 'Assigned',
  running: 'Running',
  review: 'In review',
  needs_changes: 'Blocked',
  done: 'Done',
  failed: 'Failed',
}

export const taskLanes: { id: TaskLane; statuses: TaskStatus[] }[] = [
  { id: 'backlog', statuses: ['backlog'] },
  { id: 'progress', statuses: ['claimed', 'running'] },
  { id: 'review', statuses: ['review', 'needs_changes', 'failed'] },
  { id: 'done', statuses: ['done'] },
]
