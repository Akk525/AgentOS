import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, GitBranch, TestTube, FileCode, AlertTriangle, ChevronRight, Brain } from 'lucide-react'
import { RuntimeBadge } from '../shared/RuntimeBadge'
import { StatusPill } from '../shared/StatusPill'
import { AgentMark } from '../shared/AgentMark'
import { Timeline } from './Timeline'
import { TerminalPanel } from './TerminalPanel'
import { ToolCallList } from './ToolCallList'
import { ReviewPanel } from '../review/ReviewPanel'
import { RawDiffPanel } from '../review/RawDiffPanel'
import { SessionControls } from '../runtime/SessionControls'
import { TakeoverPanel } from '../runtime/TakeoverPanel'
import { InjectModal } from '../runtime/InjectModal'
import { PermissionsPanel } from './PermissionsPanel'
import { SessionArchivePanel } from './SessionArchivePanel'
import { useRuntime } from '../../context/RuntimeContext'
import { useExecution } from '../../context/ExecutionContext'
import { useGraphTasks } from '../../hooks/useGraphTasks'
import { useGraphSession } from '../../hooks/useGraphSession'
import { useReplay } from '../../hooks/useReplay'
import { getTaskAgentDisplay } from '../../lib/taskAgent'
import { getLastRecall } from '../../runtime/memory/recallState'
import type { Task } from '../../types'

interface AgentSessionProps {
  task: Task | null
  onBack: () => void
}

type Tab = 'terminal' | 'activity' | 'tools' | 'review' | 'diff'

export function AgentSession({ task: propTask, onBack }: AgentSessionProps) {
  const { tasks } = useGraphTasks()
  const task = tasks.find(t => t.id === propTask?.id) ?? tasks.find(t => t.status === 'running') ?? tasks[0]
  const agent = task ? getTaskAgentDisplay(task) : null
  const taskId = task?.id
  const { session, loading: sessionLoading, fromStore } = useGraphSession(taskId)
  const { approveReview, rejectReview, requestReviewChanges } = useExecution()
  const { enterReplay } = useReplay()

  const handleReplay = () => {
    if (!task) return
    void enterReplay({ nodeId: task.id })
  }
  const tabScope = task ? `${task.id}:${task.status}` : null
  const [tabSelection, setTabSelection] = useState<{ scope: string | null; tab: Tab } | null>(null)
  const activeTab = tabSelection?.scope === tabScope
    ? tabSelection.tab
    : task?.status === 'review' ? 'review' : 'terminal'
  const setActiveTab = (tab: Tab) => setTabSelection({ scope: tabScope, tab })
  const [injectOpen, setInjectOpen] = useState(false)

  const {
    sessionMode, setSessionMode, setActiveTaskId, injectedEvents,
    triggerIntervention, runTerminalCommand,
    liveTerminalLines, patchVersion,
    updatedCompletionNote, reviewRefreshedAt,
    testRunState,
  } = useRuntime()

  useEffect(() => {
    if (!taskId) return
    setActiveTaskId(taskId)
    return () => setActiveTaskId(null)
  }, [taskId, setActiveTaskId])

  if (!task) {
    return (
      <div className="relative flex flex-col h-full items-center justify-center gap-3">
        <button
          onClick={onBack}
          className="absolute top-4 left-4 w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/[0.04] transition-all"
        >
          <ArrowLeft size={14} />
        </button>
        <p className="text-sm text-slate-500 ">No task selected</p>
        <p className="text-[11px] text-slate-700 ">Select a task from the board to view its session</p>
      </div>
    )
  }

  if (sessionLoading || !session || session.taskId !== task.id) {
    return (
      <div className="relative flex flex-col h-full items-center justify-center gap-3">
        <button
          onClick={onBack}
          className="absolute top-4 left-4 w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/[0.04] transition-all"
        >
          <ArrowLeft size={14} />
        </button>
        <p className="text-sm text-slate-500 ">Loading session…</p>
      </div>
    )
  }

  const isRunning = task.status === 'running' && sessionMode === 'autonomous'
  const recalledCount = getLastRecall(task.id)

  const handlePause = ()                        => setSessionMode('paused')
  const handleResume = ()                       => setSessionMode('autonomous')
  const handleTakeover = ()                     => { setSessionMode('human_controlled'); setActiveTab('terminal') }
  const handleReturnToAgent = ()                => setSessionMode('autonomous')
  const handleInjectSubmit = (instruction: string) => triggerIntervention(instruction)
  const handleCommandRun = (cmd: string)        => runTerminalCommand(cmd)

  const allTerminalLines = [...session.terminalOutput, ...liveTerminalLines]

  const allEvents = [...session.events, ...injectedEvents].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: 'terminal', label: 'Output' },
    { id: 'activity', label: 'Activity' },
    { id: 'tools', label: 'Tool Calls', count: session.toolCalls.length },
    { id: 'review', label: 'Review' },
    { id: 'diff', label: 'Diff' },
  ]

  const totalPassed = session.testResults.reduce((s, t) => s + t.passed, 0)
  const totalFailed = session.testResults.reduce((s, t) => s + t.failed, 0)

  return (
    <div className="os-session flex flex-col h-full">
      {/* Session header */}
      <div className="os-session-heading">
        <button
          onClick={onBack}
          className="os-icon-button shrink-0"
          aria-label="Back to board"
        >
          <ArrowLeft size={16} />
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3">
            <h1 title={task.title}>{task.title}</h1>
            <StatusPill status={task.status} className="shrink-0" />
            {recalledCount > 0 && (
              <span className="shrink-0 inline-flex items-center gap-1.5 h-5 px-2 rounded-full bg-white/[0.05] text-[11.5px] text-ink-2">
                <Brain size={11} /> {recalledCount} memories recalled
              </span>
            )}
            {!fromStore && (
              <span className="shrink-0 h-5 px-2 rounded-full bg-white/[0.05] text-[11.5px] text-ink-3 inline-flex items-center">
                Session data unavailable
              </span>
            )}
          </div>
          <div className="os-session-meta">
            {agent && <AgentMark name={agent.name} role={task.assignedRole} live={isRunning} size={18} />}
            <span className="text-ink-2">{agent?.name}</span>
            <ChevronRight size={12} />
            <GitBranch size={12} />
            <code className="font-mono">{task.branch}</code>
            {task.repo && (
              <>
                <ChevronRight size={12} />
                <span>{task.repo}</span>
              </>
            )}
          </div>
        </div>

        <dl className="os-session-stats hidden lg:flex">
          {task.runtimeSeconds !== undefined && (
            <div className="os-session-stat">
              <dt>Runtime</dt>
              <dd><RuntimeBadge startSeconds={task.runtimeSeconds} running={isRunning} /></dd>
            </div>
          )}
          {session.totalTokens ? (
            <div className="os-session-stat">
              <dt>Tokens</dt>
              <dd>
                {(session.totalTokens / 1000).toFixed(1)}k
                {session.totalCostUsd ? <span className="text-ink-3 text-[12px]">${session.totalCostUsd.toFixed(3)}</span> : null}
              </dd>
            </div>
          ) : null}
          {session.testResults.length > 0 && (
            <div className="os-session-stat">
              <dt>Tests</dt>
              <dd>
                <TestTube size={12} className={totalFailed > 0 ? 'text-fault' : 'text-nominal'} />
                {totalPassed} passing
                {totalFailed > 0 && <span className="text-fault">{totalFailed} failing</span>}
              </dd>
            </div>
          )}
          {task.filesChanged && task.filesChanged.length > 0 && (
            <div className="os-session-stat">
              <dt>Changes</dt>
              <dd>
                <FileCode size={12} className="text-ink-3" />
                {task.filesChanged.length} files
                {task.linesAdded !== undefined && <span className="text-nominal text-[12px]">+{task.linesAdded}</span>}
                {task.linesRemoved !== undefined && <span className="text-fault text-[12px]">−{task.linesRemoved}</span>}
              </dd>
            </div>
          )}
          {task.riskScore !== undefined && task.riskScore > 0.4 && (
            <div className="os-session-stat">
              <dt>Risk</dt>
              <dd className="!text-attention"><AlertTriangle size={12} />{Math.round(task.riskScore * 100)}%</dd>
            </div>
          )}
        </dl>
      </div>

      {/* Session controls strip */}
      <SessionControls
        sessionMode={sessionMode}
        onPause={handlePause}
        onResume={handleResume}
        onInject={() => setInjectOpen(true)}
        onTakeover={handleTakeover}
        onReturnToAgent={handleReturnToAgent}
        onReplay={handleReplay}
        isRunning={isRunning}
      />

      {/* Body */}
      <div className="os-session-body flex-1 flex overflow-hidden">
        {/* Centre panel */}
        <div className="os-session-work flex-1 flex flex-col overflow-hidden min-w-0">
          <div className="os-session-tabs" aria-label="Session panels">
            {tabs.map(tab => (
              <button type="button" key={tab.id} aria-pressed={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}>
                {tab.label}
                {tab.count !== undefined && <span>{tab.count}</span>}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeTab}-${sessionMode}`}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="absolute inset-0"
              >
                {activeTab === 'terminal' && (
                  sessionMode === 'human_controlled'
                    ? <TakeoverPanel
                        prevOutput={session.terminalOutput}
                        onReturnToAgent={handleReturnToAgent}
                        onCommandRun={handleCommandRun}
                      />
                    : <TerminalPanel key={task.id} lines={allTerminalLines} isLive={isRunning} />
                )}
                {activeTab === 'activity' && (
                  <section className="os-session-activity scrollbar-thin" aria-label="Session activity">
                    {allEvents.length > 0 ? <Timeline events={allEvents} isLive={isRunning} /> : (
                      <p className="os-inspector-description">No activity recorded yet.</p>
                    )}
                  </section>
                )}
                {activeTab === 'tools' && <ToolCallList toolCalls={session.toolCalls} />}
                {activeTab === 'review' && (
                  <ReviewPanel
                    task={task}
                    session={session}
                    patchVersion={patchVersion}
                    updatedNote={updatedCompletionNote}
                    reviewRefreshedAt={reviewRefreshedAt}
                    testRunState={testRunState}
                    onApprove={() => void approveReview(task.id)}
                    onReject={() => void rejectReview(task.id)}
                    onRequestChanges={note => void requestReviewChanges(task.id, note)}
                  />
                )}
                {activeTab === 'diff' && <RawDiffPanel />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Right: files + tests */}
        <div className="os-session-evidence scrollbar-thin">
          <div className="p-4 border-b border-white/[0.05]">
            <h2 className="os-session-panel-title">Files touched</h2>
            <div className="space-y-1">
              {(task.filesChanged ?? []).map(f => (
                <motion.div
                  key={f}
                  whileHover={{ x: 2 }}
                  className="text-[11px] text-slate-500 hover:text-slate-300 cursor-pointer truncate transition-colors flex items-center gap-1"
                >
                  <span className="text-slate-700 flex-shrink-0">›</span>
                  <span className="truncate">{f.split('/').slice(-1)[0]}</span>
                </motion.div>
              ))}
              {(!task.filesChanged || task.filesChanged.length === 0) && (
                <p className="os-inspector-description">No files yet</p>
              )}
            </div>
            {task.linesAdded !== undefined && (
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-white/[0.04]">
                <span className="text-[11px] text-emerald-500">+{task.linesAdded}</span>
                {task.linesRemoved !== undefined && (
                  <span className="text-[11px] text-crimson-500">-{task.linesRemoved}</span>
                )}
              </div>
            )}
          </div>

          <div className="p-4">
            <h2 className="os-session-panel-title">Tests</h2>
            {session.testResults.length === 0 ? (
              <p className="os-inspector-description">No test results yet</p>
            ) : (
              <div className="space-y-3">
                {session.testResults.map(tr => {
                  const total = tr.passed + tr.failed + tr.skipped
                  const pct = total > 0 ? (tr.passed / total) : 0
                  return (
                    <div key={tr.suite}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[11px] text-slate-600 truncate flex-1">{tr.suite}</span>
                        <span className="text-[11px] text-emerald-500 flex-shrink-0 ml-1">{tr.passed}</span>
                      </div>
                      <div className="h-[3px] bg-white/[0.05] rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-emerald-500/50 rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${pct * 100}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut' }}
                        />
                      </div>
                    </div>
                  )
                })}
                <div className="pt-1 text-[11px] text-slate-600">
                  {totalPassed} passing · {(session.testResults.reduce((s, t) => s + t.durationMs, 0) / 1000).toFixed(1)}s
                </div>
              </div>
            )}
          </div>

          <PermissionsPanel />
          <SessionArchivePanel
            onReplay={archive => {
              const match = tasks.find(t => t.id === archive.id || t.title === archive.taskTitle)
              if (match) void enterReplay({ nodeId: match.id })
            }}
          />
        </div>
      </div>

      {/* Inject modal */}
      <AnimatePresence>
        {injectOpen && (
          <InjectModal
            onClose={() => setInjectOpen(false)}
            onSubmit={handleInjectSubmit}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
