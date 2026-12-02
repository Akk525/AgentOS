import type { Permission, PermissionLevel } from '../types'
import type { GovernanceMode } from '../types/graph'

/** Default tool permissions enforced per governance mode. */
export const DEFAULT_SESSION_PERMISSIONS: Permission[] = [
  {
    id: 'p-read',
    label: 'Read files',
    description: 'Read any file within the worktree boundary',
    status: 'allowed',
    riskLevel: 'low',
    category: 'filesystem',
  },
  {
    id: 'p-edit',
    label: 'Edit files',
    description: 'Modify source files inside the worktree',
    status: 'allowed',
    riskLevel: 'low',
    category: 'filesystem',
  },
  {
    id: 'p-tests',
    label: 'Run tests',
    description: 'Execute test suite via npm test / pytest',
    status: 'allowed',
    riskLevel: 'low',
    category: 'tests',
  },
  {
    id: 'p-git',
    label: 'Git operations',
    description: 'Commit, branch, stash — no push/force-push',
    status: 'allowed',
    riskLevel: 'low',
    category: 'git',
  },
  {
    id: 'p-pkg',
    label: 'Install packages',
    description: 'Run npm install / yarn add / pip install',
    status: 'require_confirmation',
    riskLevel: 'medium',
    category: 'package',
  },
  {
    id: 'p-delete',
    label: 'Delete files',
    description: 'Permanently remove files from the worktree',
    status: 'require_confirmation',
    riskLevel: 'high',
    category: 'filesystem',
  },
  {
    id: 'p-shell',
    label: 'Shell execution',
    description: 'Run arbitrary shell commands outside test runner',
    status: 'denied',
    riskLevel: 'critical',
    category: 'shell',
  },
  {
    id: 'p-net',
    label: 'Network access',
    description: 'Make HTTP requests to external hosts',
    status: 'denied',
    riskLevel: 'critical',
    category: 'network',
  },
]

const PERMISSION_LEVEL: Record<GovernanceMode, PermissionLevel> = {
  manual: 'read',
  assisted: 'write',
  autonomous: 'execute',
  full_auto: 'admin',
}

export function permissionsForGovernance(mode: GovernanceMode = 'assisted'): Permission[] {
  const level = PERMISSION_LEVEL[mode]
  return DEFAULT_SESSION_PERMISSIONS.map(perm => {
    if (perm.id === 'p-shell' || perm.id === 'p-net') {
      if (mode === 'full_auto') return { ...perm, status: 'require_confirmation' as const }
      if (mode === 'autonomous' && perm.id === 'p-net') {
        return { ...perm, status: 'require_confirmation' as const }
      }
    }
    if (perm.id === 'p-delete' && level === 'read') {
      return { ...perm, status: 'denied' as const }
    }
    return perm
  })
}
