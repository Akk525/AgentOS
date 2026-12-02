import { useMemo } from 'react'
import { useTaskGraph } from '../context/TaskGraphContext'
import { useOrchestrator } from '../context/OrchestratorContext'
import { useRuntime } from '../context/RuntimeContext'
import { projectToWorkspaces } from '../runtime/workspaceProjections'

export function useGraphWorkspaces() {
  const { activeProject, nodes } = useTaskGraph()
  const { activeSessions } = useOrchestrator()
  const { liveWorktrees } = useRuntime()

  const workspaces = useMemo(
    () => projectToWorkspaces(activeProject, nodes, activeSessions, liveWorktrees),
    [activeProject, nodes, activeSessions, liveWorktrees],
  )

  return { workspaces }
}
