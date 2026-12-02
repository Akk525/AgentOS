import { Circle, Play, ShieldCheck } from 'lucide-react'
import { useRuntime } from '../../context/RuntimeContext'
import { useExecution } from '../../context/ExecutionContext'
import { useTaskGraph } from '../../context/TaskGraphContext'
import { useProjectCost } from '../../hooks/useProjectCost'
import { formatCostUsd } from '../../runtime/cost/costRollup'
import { governanceModeLabel } from '../../runtime/governance/governancePolicy'
import { taskGraphEngine } from '../../runtime/taskGraphEngine'
import { executionCoordinator } from '../../runtime/executionCoordinator'
import type { GovernanceMode } from '../../types/graph'

const governanceModes: GovernanceMode[] = ['manual', 'assisted', 'autonomous', 'full_auto']

export function RuntimeStatusBar({ isDesktop }: { isDesktop: boolean }) {
  const { connectionStatus } = useRuntime()
  const { autoRun, setAutoRun, pausedReason, activeNodeId } = useExecution()
  const { activeProject, tasks } = useTaskGraph()
  const projectCost = useProjectCost()
  const activeTask = tasks.find(task => task.id === activeNodeId)

  async function updateGovernance(mode: GovernanceMode) {
    if (!activeProject) return
    await taskGraphEngine.updateProject({ projectId: activeProject.id, governanceMode: mode })
    executionCoordinator.applyGovernanceMode(mode)
  }

  return (
    <footer className="os-statusbar">
      <div className="os-status-group">
        <span className="os-connection">
          <Circle size={7} fill="currentColor" strokeWidth={0} data-connected={connectionStatus === 'connected'} />
          <span>Runtime {connectionStatus}</span>
        </span>
        {activeProject && (
          <label className="os-governance" title="Governance mode">
            <ShieldCheck size={13} />
            <select aria-label="Governance mode" value={activeProject.governanceMode}
              onChange={event => void updateGovernance(event.target.value as GovernanceMode).catch(console.error)}>
              {governanceModes.map(mode => <option key={mode} value={mode}>{governanceModeLabel(mode)}</option>)}
            </select>
          </label>
        )}
        {activeTask && (
          <span className="os-status-detail truncate">
            <span className="os-live-dot heartbeat" />
            <span className="truncate">{activeTask.title}</span>
          </span>
        )}
      </div>
      <div className="os-status-group">
        {projectCost.tokensUsed > 0 && (
          <span className="os-status-detail">
            {projectCost.tokensUsed.toLocaleString()} tokens
            <span style={{ color: 'rgb(var(--ink-4))' }}>·</span>
            {formatCostUsd(projectCost.costUsd)}
          </span>
        )}
        {isDesktop && activeProject && (
          <button type="button" className="os-auto-run" aria-pressed={autoRun}
            title={pausedReason === 'no_workspace' ? 'Mount a repository to run tasks' : undefined}
            disabled={activeProject.governanceMode === 'manual'}
            onClick={() => setAutoRun(!autoRun)}>
            <Play size={11} />
            Auto-run {autoRun ? 'on' : 'off'}
          </button>
        )}
      </div>
    </footer>
  )
}
