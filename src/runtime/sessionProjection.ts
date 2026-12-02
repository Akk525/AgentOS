import type { SessionArchive, SessionData, SessionOutcome } from '../types'
import type { GraphNode, GraphNodeStatus, Project, StoredSession } from '../types/graph'

export function storedSessionToSessionData(stored: StoredSession, taskId: string): SessionData {
  const data = stored.data as Partial<SessionData>

  return {
    taskId,
    events: data.events ?? [],
    toolCalls: data.toolCalls ?? [],
    testResults: data.testResults ?? [],
    diff: data.diff ?? [],
    terminalOutput: data.terminalOutput ?? [],
    completionNote: data.completionNote,
    totalTokens: data.totalTokens,
    totalCostUsd: data.totalCostUsd,
  }
}

function nodeStatusToArchiveOutcome(status: GraphNodeStatus): SessionOutcome | null {
  switch (status) {
    case 'done':
      return 'completed'
    case 'failed':
      return 'failed'
    case 'blocked':
      return 'abandoned'
    case 'review':
      return 'in_review'
    default:
      return null
  }
}

export function storedSessionsToArchive(
  sessions: StoredSession[],
  nodes: GraphNode[],
  project: Project,
): SessionArchive[] {
  const nodeById = new Map(nodes.map(n => [n.id, n]))

  return sessions
    .flatMap(stored => {
      if (!stored.nodeId) return []
      const node = nodeById.get(stored.nodeId)
      if (!node) return []

      const outcome = nodeStatusToArchiveOutcome(node.status)
      if (!outcome) return []

      const data = stored.data as Partial<SessionData>
      const meta = node.metadata as Record<string, unknown>
      const startedAt = stored.createdAt
      const endedAt = stored.updatedAt
      const durationSeconds = Math.max(
        0,
        Math.floor((new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 1000),
      )

      return [{
        id: stored.nodeId,
        taskTitle: node.title,
        agentName: (meta.assignedAgentName as string) ?? node.assignedRole ?? 'Agent',
        workspaceName: (meta.workspaceName as string) ?? project.title,
        branch: node.branch ?? 'main',
        startedAt,
        endedAt,
        durationSeconds,
        outcome,
        interventionCount: 0,
        tokensUsed: data.totalTokens ?? (meta.tokensUsed as number) ?? 0,
        costUsd: data.totalCostUsd ?? (meta.costUsd as number) ?? 0,
        patchVersion: (meta.patchVersion as number) ?? 0,
        testsPassed:
          data.testResults?.reduce((sum, t) => sum + t.passed, 0) ??
          (meta.testsPassed as number) ??
          0,
      }]
    })
    .sort((a, b) => b.endedAt.localeCompare(a.endedAt))
}
