import type { ActiveSession, LiveWorktree, Workspace, WorktreeEntry } from '../types'
import type { GraphNode, Project } from '../types/graph'

export function projectToWorkspaces(
  project: Project | null,
  nodes: GraphNode[],
  activeSessions: ActiveSession[],
  liveWorktrees: LiveWorktree[],
): Workspace[] {
  if (!project) return []

  const taskNodes = nodes.filter(n => n.type === 'task')
  const worktreeByBranch = new Map<string, WorktreeEntry>()

  for (const wt of liveWorktrees) {
    if (wt.workspaceId !== `ws-${project.id}` && wt.workspaceName !== project.title) {
      continue
    }
    worktreeByBranch.set(wt.branch, {
      id: wt.id,
      branch: wt.branch,
      path: `.agentos/worktrees/${wt.branch}`,
      assignedAgentId: wt.agentId,
      taskId: wt.sessionId,
      status: wt.status === 'active' || wt.status === 'creating' ? 'active' : 'idle',
      interventionCount: 0,
    })
  }

  for (const node of taskNodes) {
    if (!node.branch || worktreeByBranch.has(node.branch)) continue
    const meta = node.metadata as Record<string, unknown>
    worktreeByBranch.set(node.branch, {
      id: `wt-${node.id}`,
      branch: node.branch,
      path: `.agentos/worktrees/${node.branch.replace(/[^a-zA-Z0-9_-]/g, '-')}`,
      assignedAgentId: (meta.assignedAgentId as string) ?? undefined,
      taskId: node.id,
      status: node.status === 'running' ? 'active' : node.status === 'failed' ? 'error' : 'idle',
      interventionCount: 0,
    })
  }

  const activeCount = activeSessions.filter(
    s => s.status === 'running' || s.status === 'reviewing' || s.status === 'planning',
  ).length

  const meta = project as Project & { metadata?: Record<string, unknown> }

  return [{
    id: `ws-${project.id}`,
    name: project.title,
    repo: (meta.metadata?.repo as string) ?? project.title,
    rootPath: (meta.metadata?.rootPath as string) ?? '',
    provider: 'anthropic',
    model: 'claude-sonnet-4-6',
    healthStatus: activeCount > 0 ? 'healthy' : taskNodes.length > 0 ? 'healthy' : 'offline',
    lastActivity: project.updatedAt,
    activeSessions: activeCount,
    totalTasks: taskNodes.length,
    worktrees: [...worktreeByBranch.values()],
  }]
}
