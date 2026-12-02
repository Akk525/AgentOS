import type { GraphNode } from '../../types/graph'

export const ROLE_DEFAULT_AGENT: Record<string, string> = {
  builder: 'agent-builder',
  reviewer: 'agent-reviewer',
  'test-writer': 'agent-test-writer',
  debugger: 'agent-debugger',
  refactorer: 'agent-refactorer',
}

export const ROLE_DEFAULT_SKILLS: Record<string, string[]> = {
  builder: ['skill-refactor'],
  reviewer: ['skill-review-pr'],
  'test-writer': ['skill-fix-tests'],
  debugger: ['skill-fix-tests'],
  refactorer: ['skill-refactor'],
}

export function getDefaultSkillIdsForRole(role: string): string[] {
  return ROLE_DEFAULT_SKILLS[role] ?? []
}

export function getSkillIdsFromNode(node: GraphNode): string[] | undefined {
  const meta = node.metadata as Record<string, unknown>
  if (Array.isArray(meta.skillIds)) {
    return meta.skillIds.filter((id): id is string => typeof id === 'string')
  }
  if (typeof meta.skillId === 'string') {
    return [meta.skillId]
  }
  return undefined
}
