import type { ActiveSession, Agent } from '../types'
import type { GraphNode } from '../types/graph'
import { agentTemplateForRole } from './agentCatalog'

const ACTIVE_STATUSES = new Set(['running', 'reviewing', 'planning', 'initializing'])

function nodeRole(node: GraphNode): string | null {
  return node.assignedRole ?? (node.metadata.role as string | undefined) ?? null
}

export function graphNodesToAgents(
  nodes: GraphNode[],
  activeSessions: ActiveSession[],
): Agent[] {
  const roles = new Set<string>()

  for (const node of nodes) {
    if (node.type === 'epic') roles.add('planner')
    const role = nodeRole(node)
    if (role) roles.add(role)
  }

  for (const session of activeSessions) {
    if (session.agentRole) roles.add(session.agentRole)
  }

  if (roles.size === 0) {
    for (const role of ['builder', 'reviewer', 'debugger', 'test-writer']) {
      roles.add(role)
    }
  }

  return [...roles].map(role => {
    const template = agentTemplateForRole(role)
    const roleNodes = nodes.filter(n => nodeRole(n) === role || (role === 'planner' && n.type === 'epic'))
    const done = roleNodes.filter(n => n.status === 'done').length
    const failed = roleNodes.filter(n => n.status === 'failed').length
    const total = roleNodes.length
    const running = activeSessions.some(
      s => s.agentRole === role && ACTIVE_STATUSES.has(s.status),
    )

    return {
      id: `agent-${role}`,
      ...template,
      status: running ? 'running' as const : 'idle' as const,
      tasksCompleted: done,
      successRate: total > 0 ? done / (done + failed || total) : 0,
      avgRuntimeMinutes: 0,
    }
  })
}
