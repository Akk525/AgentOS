import { useState } from 'react'
import {
  ArrowRight, ArrowUpRight, Check, CircleDot, FolderGit2, GitBranch,
  Columns3, Link2, List, Network, PanelRight, Plus, Search, X,
} from 'lucide-react'
import { useTaskGraph } from '../../context/TaskGraphContext'
import { useExecution } from '../../context/ExecutionContext'
import { orchestratorRuntime } from '../../runtime/orchestratorRuntime'
import { getRepoPath } from '../../runtime/execution/executionConfig'
import { governanceModeLabel } from '../../runtime/governance/governancePolicy'
import { taskGraphEngine } from '../../runtime/taskGraphEngine'
import { seedDemoGraphIfEmpty } from '../../data/demoGraphSeed'
import { getTaskAgentDisplay } from '../../lib/taskAgent'
import { AgentMark } from '../shared/AgentMark'
import { StatusGlyph } from '../shared/StatusGlyph'
import { TaskColumn } from './TaskColumn'
import { taskLanes, taskStatusLabels } from './taskBoardStatus'
import type { Task, TaskStatus } from '../../types'

interface TaskBoardProps {
  isDesktop: boolean
  initialTaskId?: string
  onOpenSession: (task: Task) => void
  onNewGoal: () => void
  onMountRepository: () => void
  onOpenGraph: () => void
}

const attentionStatuses = new Set<TaskStatus>(['review', 'needs_changes', 'failed'])

export function TaskBoard({ isDesktop, initialTaskId, onOpenSession, onNewGoal, onMountRepository, onOpenGraph }: TaskBoardProps) {
  const { activeProject, tasks, nodes, edges, readyNodeIds, blockedNodeIds, loaded } = useTaskGraph()
  const { runNode, running, lastError } = useExecution()
  const [selection, setSelection] = useState<string | null>(initialTaskId ?? null)
  const [query, setQuery] = useState('')
  const [attentionOnly, setAttentionOnly] = useState(false)
  const [layout, setLayout] = useState<'board' | 'list'>(() =>
    localStorage.getItem('agentos.taskLayout') === 'list' ? 'list' : 'board',
  )
  const [activityOpen, setActivityOpen] = useState(false)
  const [demoLoading, setDemoLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const nodeById = new Map(nodes.map(node => [node.id, node]))
  const selectedTask = tasks.find(task => task.id === selection)
  const selectedNode = selectedTask ? nodeById.get(selectedTask.id) : undefined
  const inspectorOpen = Boolean(selectedTask || activityOpen)
  const dependencies = selectedNode ? edges
    .filter(edge => edge.fromNodeId === selectedNode.id && edge.edgeType === 'depends_on')
    .flatMap(edge => {
      const node = nodeById.get(edge.toNodeId)
      return node ? [node] : []
    }) : []
  const attentionTasks = tasks.filter(task => attentionStatuses.has(task.status))
  const runningCount = tasks.filter(task => task.status === 'running').length
  const completedCount = tasks.filter(task => task.status === 'done').length
  const repoPath = isDesktop ? getRepoPath() : null
  const term = query.trim().toLowerCase()
  const visibleTasks = (attentionOnly ? attentionTasks : tasks).filter(task =>
    !term || [task.title, task.description, getTaskAgentDisplay(task).name].some(value => value.toLowerCase().includes(term)),
  )
  const readyIds = new Set(readyNodeIds)
  const blockedIds = new Set(blockedNodeIds)

  async function loadDemo() {
    setError(null)
    setDemoLoading(true)
    try {
      const projectId = await seedDemoGraphIfEmpty()
      if (projectId) await taskGraphEngine.setActiveProject(projectId)
      await orchestratorRuntime.refreshFromStore()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the demo board.')
    } finally {
      setDemoLoading(false)
    }
  }

  async function startTask(taskId: string) {
    setError(null)
    try {
      await runNode(taskId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start the task.')
    }
  }

  function changeLayout(nextLayout: 'board' | 'list') {
    setLayout(nextLayout)
    localStorage.setItem('agentos.taskLayout', nextLayout)
  }

  function closeInspector(board: HTMLElement) {
    const returnTarget = board.querySelector<HTMLButtonElement>('.os-task-card[data-selected] .os-card-open')
      ?? board.querySelector<HTMLButtonElement>('button[aria-label="Project activity"]')
    setSelection(null)
    setActivityOpen(false)
    returnTarget?.focus({ preventScroll: true })
  }

  return (
    <div className="os-board" onKeyDown={event => {
      if (event.key === 'Escape' && inspectorOpen && event.target instanceof HTMLElement &&
        event.target.closest('.os-inspector, .os-card-open, .os-board-actions')) {
        closeInspector(event.currentTarget)
      }
    }}>
      {tasks.length > 0 && (
        <div className="os-board-toolbar">
          <div className="os-board-view-controls">
            <div className="os-board-layout" role="group" aria-label="Task layout">
              <button type="button" aria-pressed={layout === 'board'} onClick={() => changeLayout('board')}>
                <Columns3 size={14} /> Board
              </button>
              <button type="button" aria-pressed={layout === 'list'} onClick={() => changeLayout('list')}>
                <List size={14} /> List
              </button>
            </div>
            <div className="os-board-filters" role="group" aria-label="Task filters">
              <button type="button" aria-pressed={!attentionOnly} onClick={() => setAttentionOnly(false)}>
                All <span>{tasks.length}</span>
              </button>
              <button type="button" aria-pressed={attentionOnly} onClick={() => setAttentionOnly(true)}
                data-tone={attentionTasks.length > 0 ? 'attention' : undefined}>
                Needs attention <span>{attentionTasks.length}</span>
              </button>
            </div>
          </div>
          <div className="os-board-actions">
            <span className="os-board-completion" title="Tasks completed">
              <span className="os-board-meter" aria-hidden="true">
                <span style={{ width: `${tasks.length ? (completedCount / tasks.length) * 100 : 0}%` }} />
              </span>
              {completedCount}/{tasks.length}
            </span>
            <label className="os-board-search">
              <Search size={14} />
              <input type="search" aria-label="Filter tasks" value={query}
                onChange={event => setQuery(event.target.value)} placeholder="Filter tasks…" />
            </label>
            <button type="button" className="os-icon-button" aria-label="Project activity"
              title="Project activity" aria-pressed={activityOpen && !selectedTask} onClick={() => {
                setActivityOpen(Boolean(selectedTask) || !activityOpen)
                setSelection(null)
              }}>
              <PanelRight size={16} />
            </button>
          </div>
        </div>
      )}

      {isDesktop && activeProject && !repoPath && (
        <div className="os-board-workspace-notice">
          <span><FolderGit2 size={14} /> Mount a repository to run tasks.</span>
          <button type="button" className="os-text-button" onClick={onMountRepository}>Mount repository</button>
        </div>
      )}

      {(error || lastError) && <p className="os-board-error" role="alert">{error ?? lastError}</p>}

      <div className="os-board-body">
        <div className="os-board-content">
          {!loaded ? (
            <p className="os-board-loading" role="status">Loading project…</p>
          ) : tasks.length === 0 ? (
            <div className="os-board-empty">
              <EmptyGraphArt />
              <h1>Start with a goal</h1>
              <p>Describe what you want to build. AgentOS will turn it into tasks and map their dependencies.</p>
              <button type="button" className="os-button os-button-primary" onClick={onNewGoal}>
                <Plus size={15} />
                New goal
              </button>
              {!isDesktop && (
                <button type="button" className="os-demo-link" onClick={() => void loadDemo()} disabled={demoLoading}>
                  {demoLoading ? 'Loading demo…' : 'Explore a demo project'}
                  <ArrowRight size={14} />
                </button>
              )}
            </div>
          ) : visibleTasks.length === 0 ? (
            <div className="os-board-empty os-board-empty-filter">
              <Search size={24} />
              <h2>{term ? 'No matching tasks' : 'Nothing needs attention'}</h2>
              {term && <button type="button" className="os-button os-button-secondary" onClick={() => setQuery('')}>Clear filter</button>}
            </div>
          ) : (
            <div className="os-kanban scrollbar-thin" data-layout={layout}>
              <div className="os-kanban-lanes">
                {taskLanes.map(({ id, statuses }) => (
                  <TaskColumn key={id} lane={id} tasks={visibleTasks.filter(task => statuses.includes(task.status))}
                    nodes={nodeById} selectedId={selectedTask?.id ?? null} readyIds={readyIds} blockedIds={blockedIds}
                    canRun={!!repoPath} running={running} onSelect={setSelection} onRun={id => void startTask(id)} />
                ))}
              </div>
            </div>
          )}
        </div>

        {activeProject && tasks.length > 0 && inspectorOpen && (
          <aside className="os-inspector scrollbar-thin" aria-label={selectedTask ? 'Task details' : 'Project activity'}>
            <div className="os-inspector-header">
              <h2>{selectedTask ? 'Task details' : 'Project activity'}</h2>
              <button type="button" className="os-icon-button"
                aria-label={selectedTask ? 'Close task details' : 'Close project activity'}
                onClick={event => {
                  const board = event.currentTarget.closest<HTMLElement>('.os-board')
                  if (board) closeInspector(board)
                }}>
                <X size={16} />
              </button>
            </div>
            {selectedTask ? (
              <div className="os-inspector-content">
                <div className="os-card-state" data-status={selectedTask.status}>
                  <StatusGlyph status={selectedTask.status} />
                  {taskStatusLabels[selectedTask.status]}
                </div>
                <h3>{selectedTask.title}</h3>
                {selectedTask.description && <p className="os-inspector-description">{selectedTask.description}</p>}
                <dl className="os-task-properties">
                  <div>
                    <dt>Agent</dt>
                    <dd>
                      <AgentMark name={getTaskAgentDisplay(selectedTask).name} role={selectedTask.assignedRole}
                        live={selectedTask.status === 'running'} />
                      {getTaskAgentDisplay(selectedTask).name}
                    </dd>
                  </div>
                  {selectedTask.assignedRole && <div><dt>Role</dt><dd className="capitalize">{selectedTask.assignedRole.replace('-', ' ')}</dd></div>}
                  {selectedNode?.branch && <div><dt>Branch</dt><dd><GitBranch size={13} /><code className="font-mono">{selectedNode.branch}</code></dd></div>}
                </dl>
                {selectedTask.blockReason && <p className="os-block-reason">{selectedTask.blockReason}</p>}
                {!!selectedNode?.acceptanceCriteria.length && (
                  <section className="os-inspector-section">
                    <h4>Acceptance criteria</h4>
                    <ul>{selectedNode.acceptanceCriteria.map((criterion, index) => (
                      <li key={index}><CircleDot size={13} />{criterion}</li>
                    ))}</ul>
                  </section>
                )}
                {dependencies.length > 0 && (
                  <section className="os-inspector-section">
                    <h4>Dependencies</h4>
                    <ul>{dependencies.map(node => (
                      <li key={node.id}>
                        {node.status === 'done' ? <Check size={14} style={{ color: 'rgb(var(--nominal))' }} /> : <Link2 size={14} />}
                        <button type="button" onClick={() => setSelection(node.id)}>{node.title}</button>
                      </li>
                    ))}</ul>
                  </section>
                )}
                <button type="button" className="os-button os-button-secondary os-open-session"
                  onClick={() => onOpenSession(selectedTask)}>
                  Open session
                  <ArrowUpRight size={14} />
                </button>
              </div>
            ) : (
              <div className="os-inspector-content">
                <section className="os-project-summary">
                  <h3>{activeProject.title}</h3>
                  <p className="os-inspector-description">{activeProject.goalText}</p>
                  <div className="os-progress-label"><span>Completed</span><strong>{completedCount} / {tasks.length}</strong></div>
                  <progress className="os-progress" aria-label="Project completion" value={completedCount} max={tasks.length} />
                </section>
                <dl className="os-activity-metrics">
                  <div><dt>Running</dt><dd>{runningCount}</dd></div>
                  <div><dt>Ready to run</dt><dd>{readyNodeIds.length}</dd></div>
                </dl>
                <section className="os-inspector-section">
                  <h4>Needs attention</h4>
                  {attentionTasks.length ? (
                    <div className="os-attention-list">
                      {attentionTasks.map(task => (
                        <button type="button" key={task.id} onClick={() => setSelection(task.id)}>
                          <StatusGlyph status={task.status} />
                          <span>{task.title}<small>{taskStatusLabels[task.status]}</small></span>
                          <ArrowRight size={13} />
                        </button>
                      ))}
                    </div>
                  ) : <p className="os-inspector-description">No tasks need attention.</p>}
                </section>
                <section className="os-inspector-section">
                  <h4>Workspace</h4>
                  <div className="os-workspace-meta">
                    <FolderGit2 size={15} />
                    <span>{repoPath ?? (isDesktop ? 'No repository mounted' : 'Browser preview · data resets on reload')}</span>
                  </div>
                  <p className="os-inspector-description">{governanceModeLabel(activeProject.governanceMode)} governance</p>
                  <button type="button" className="os-text-button" onClick={onOpenGraph}>
                    <Network size={15} /> Execution graph
                  </button>
                </section>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}

/** Empty-state illustration: a tiny task graph waiting for its first goal. */
function EmptyGraphArt() {
  return (
    <svg className="os-empty-art" viewBox="0 0 168 92" fill="none" aria-hidden="true">
      <path d="M38 46h30m32 0h30M84 30V18m0 44v12" stroke="var(--rule-3)" strokeWidth="1" strokeDasharray="3 3" />
      <rect x="68" y="30" width="32" height="32" rx="9" fill="rgb(var(--card))" stroke="var(--rule-3)" />
      <circle cx="84" cy="46" r="6" stroke="rgb(var(--ink-2))" strokeWidth="1.5" strokeDasharray="2.6 2.4" />
      {[[22, 46], [146, 46], [84, 10], [84, 82]].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <rect x={cx - 10} y={cy - 8} width="20" height="16" rx="5" fill="rgb(var(--panel))" stroke="var(--rule-2)" />
          <circle cx={cx} cy={cy} r="3" stroke="rgb(var(--ink-4))" strokeWidth="1.25" strokeDasharray="1.6 1.5" />
        </g>
      ))}
    </svg>
  )
}
