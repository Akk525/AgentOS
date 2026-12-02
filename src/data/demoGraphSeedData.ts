/** Example project for the opt-in browser demo. */

export interface DemoSeedSubtask {
  id: string
  title: string
  description: string
  acceptanceCriteria: string[]
  role: string
  assignedSessionId?: string
  assignedAgentName?: string
  status: string
  dependsOn: string[]
  branch?: string
  patchVersion?: number
  testsPassed?: number
}

export const DEMO_PLAN = {
  title: 'Authentication refactor',
  description: 'Stabilize session handling, simplify middleware, and add coverage for token refresh.',
  plannerSessionId: 'sess-006',
  plannerName: 'Lyra',
  workspaceName: 'boilerbyte',
}

export const DEMO_SUBTASKS: DemoSeedSubtask[] = [
  {
    id: 'st-001',
    title: 'Fix simultaneous token refresh',
    description: 'Deduplicate refresh requests from concurrent API calls.',
    acceptanceCriteria: ['Concurrent requests trigger a single refresh.', 'The original requests are retried after refresh.'],
    role: 'debugger',
    assignedSessionId: 'sess-001',
    assignedAgentName: 'Cipher',
    status: 'running',
    dependsOn: [],
    branch: 'fix/token-refresh',
    patchVersion: 2,
  },
  {
    id: 'st-002',
    title: 'Simplify session middleware',
    description: 'Move token parsing into the shared session module.',
    acceptanceCriteria: ['Middleware shares one token parser.', 'Unauthorized responses retain their current format.'],
    role: 'refactorer',
    assignedAgentName: 'Rex',
    status: 'blocked',
    dependsOn: ['st-001'],
  },
  {
    id: 'st-003',
    title: 'Add token expiry tests',
    description: 'Cover expired sessions and concurrent refresh requests.',
    acceptanceCriteria: ['An expired session redirects to sign-in.', 'The concurrency regression test passes.'],
    role: 'test-writer',
    assignedAgentName: 'Atlas',
    status: 'pending',
    dependsOn: ['st-001'],
  },
  {
    id: 'st-004',
    title: 'Review session cookie settings',
    description: 'Check the changed defaults against current sign-in flows.',
    acceptanceCriteria: ['Existing sign-in flows continue to work.', 'Local development uses the documented cookie settings.'],
    role: 'reviewer',
    assignedSessionId: 'sess-002',
    assignedAgentName: 'Echo',
    status: 'review',
    dependsOn: ['st-005'],
    branch: 'fix/session-cookies',
  },
  {
    id: 'st-005',
    title: 'Normalize session cookie defaults',
    description: 'Centralize cookie options for sign-in and refresh.',
    acceptanceCriteria: ['Sign-in and token refresh use shared defaults.'],
    role: 'builder',
    assignedAgentName: 'Builder',
    status: 'done',
    dependsOn: [],
    branch: 'fix/session-cookies',
    testsPassed: 12,
  },
  {
    id: 'st-006',
    title: 'Document session configuration',
    description: 'Describe session lifetimes and environment settings.',
    acceptanceCriteria: ['Document the default session lifetime and local settings.'],
    role: 'builder',
    assignedAgentName: 'Builder',
    status: 'pending',
    dependsOn: ['st-005'],
  },
]
