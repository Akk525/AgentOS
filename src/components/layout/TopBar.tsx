import { ChevronRight, Plus } from 'lucide-react'
import { useTaskGraph } from '../../context/TaskGraphContext'
import type { View } from '../../App'

interface TopBarProps {
  activeView: View
  onNewProject: () => void
  onViewChange: (view: View) => void
}

const breadcrumbLabels: Record<View, string> = {
  dashboard: 'Overview',
  tasks: 'Board',
  sessions: 'Sessions',
  agents: 'Agents',
  skills: 'Skills',
  providers: 'Providers',
  logs: 'Logs',
  settings: 'Settings',
  workspaces: 'Repositories',
  runtime: 'Runtime',
  orchestration: 'Execution graph',
  roadmap: 'Roadmap',
}

export function TopBar({ activeView, onNewProject, onViewChange }: TopBarProps) {
  const { activeProject, tasks } = useTaskGraph()
  const showNewGoal = activeView !== 'tasks' || tasks.length > 0
  const running = tasks.filter(task => task.status === 'running').length
  const waiting = tasks.filter(task => task.status === 'review' || task.status === 'needs_changes').length

  return (
    <header className="os-topbar">
      <div className="os-breadcrumb">
        {activeProject && (
          <>
            <span className="os-breadcrumb-project truncate" title={activeProject.title}>{activeProject.title}</span>
            <ChevronRight size={14} />
          </>
        )}
        <h1>{breadcrumbLabels[activeView]}</h1>
      </div>

      <div className="os-top-actions">
        {waiting > 0 && (
          <button type="button" className="os-live-agents" data-attention
            onClick={() => onViewChange('tasks')} title="Tasks waiting on your review">
            <span className="os-live-dot" style={{ color: 'rgb(var(--attention))' }} />
            {waiting} waiting on you
          </button>
        )}
        {running > 0 && (
          <button type="button" className="os-live-agents" onClick={() => onViewChange('sessions')}
            title="Agents currently running">
            <span className="os-live-dot heartbeat" />
            {running} {running === 1 ? 'agent' : 'agents'} running
          </button>
        )}
        {showNewGoal && (
          <button type="button" className="os-button os-button-primary" onClick={onNewProject}
            aria-keyshortcuts="Control+N Meta+N">
            <Plus size={15} strokeWidth={2} />
            New goal
          </button>
        )}
      </div>
    </header>
  )
}
