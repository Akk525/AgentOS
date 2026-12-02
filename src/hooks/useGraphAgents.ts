import { useMemo } from 'react'
import { useTaskGraph } from '../context/TaskGraphContext'
import { useOrchestrator } from '../context/OrchestratorContext'
import { graphNodesToAgents } from '../runtime/agentProjections'

export function useGraphAgents() {
  const { nodes } = useTaskGraph()
  const { activeSessions } = useOrchestrator()

  const agents = useMemo(
    () => graphNodesToAgents(nodes, activeSessions),
    [nodes, activeSessions],
  )

  return { agents }
}
