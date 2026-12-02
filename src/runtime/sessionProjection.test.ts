/**
 * Run via: npx tsx src/runtime/sessionProjection.test.ts
 */
import type { GraphNode, Project, StoredSession } from '../types/graph'
import { storedSessionsToArchive } from './sessionProjection'

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message)
}

const project: Project = {
  id: 'proj-1',
  title: 'Demo Project',
  goalText: 'Test goal',
  governanceMode: 'assisted',
  createdAt: '2026-06-01T00:00:00Z',
  updatedAt: '2026-06-01T00:00:00Z',
}

const doneNode: GraphNode = {
  id: 'task-1',
  projectId: 'proj-1',
  type: 'task',
  parentId: 'epic-1',
  title: 'Ship feature',
  description: '',
  status: 'done',
  acceptanceCriteria: [],
  assignedRole: 'builder',
  assignedSessionId: 'sess-task-1',
  branch: 'feat/ship',
  metadata: { assignedAgentName: 'Builder', patchVersion: 2, testsPassed: 12 },
  createdAt: '2026-06-01T10:00:00Z',
  updatedAt: '2026-06-01T11:00:00Z',
}

const runningNode: GraphNode = {
  ...doneNode,
  id: 'task-2',
  title: 'In progress',
  status: 'running',
}

const stored: StoredSession = {
  id: 'sess-task-1',
  projectId: 'proj-1',
  nodeId: 'task-1',
  data: { totalTokens: 1000, totalCostUsd: 0.05 },
  createdAt: '2026-06-01T10:00:00Z',
  updatedAt: '2026-06-01T11:00:00Z',
}

const archives = storedSessionsToArchive([stored], [doneNode, runningNode], project)

assert(archives.length === 1, 'expected one archive entry for done node')
assert(archives[0].id === 'task-1', 'archive id should be node id')
assert(archives[0].taskTitle === 'Ship feature', 'task title from node')
assert(archives[0].outcome === 'completed', 'done maps to completed')
assert(archives[0].durationSeconds === 3600, 'duration from created/updated timestamps')

const runningStored: StoredSession = {
  id: 'sess-task-2',
  projectId: 'proj-1',
  nodeId: 'task-2',
  data: {},
  createdAt: '2026-06-01T10:00:00Z',
  updatedAt: '2026-06-01T10:30:00Z',
}

const runningArchives = storedSessionsToArchive([runningStored], [runningNode], project)
assert(runningArchives.length === 0, 'running nodes should not appear in archive')

console.log('sessionProjection.test.ts: all assertions passed')
