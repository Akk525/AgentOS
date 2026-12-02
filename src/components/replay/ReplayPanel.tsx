import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  ChevronLeft, ChevronRight, SkipBack, SkipForward, X, Coins, Cpu, GitBranch,
} from 'lucide-react'
import { useReplay } from '../../hooks/useReplay'
import { DiffViewer } from '../review/DiffViewer'
import { Timeline } from '../sessions/Timeline'
import { GlowButton } from '../shared/GlowButton'
import { getLocalStore } from '../../runtime/store'
import type { AgentMemory } from '../../types/graph'

export function ReplayPanel() {
  const {
    isReplayMode,
    loading,
    chain,
    scope,
    snapshot,
    totalSteps,
    currentIndex,
    exitReplay,
    stepBack,
    stepForward,
    jumpToStart,
    jumpToEnd,
    seek,
  } = useReplay()

  const step = snapshot?.step
  const payload = step?.payload ?? {}
  const tokens = (payload.totalTokens as number) ?? payload.cumulativeTokens ?? snapshot?.cumulativeTokens
  const cost = (payload.costUsd as number) ?? snapshot?.cumulativeCostUsd

  const isMemoryStep = step?.type === 'fetch_context' || step?.type === 'memory_recorded'
  const memoryIds = payload.memoryIds as string[] | undefined
  const memoryId = payload.memoryId as string | undefined
  const idsKey = isMemoryStep ? (memoryIds ?? (memoryId ? [memoryId] : [])).join(',') : ''
  const projectId = scope?.projectId
  const lookupKey = isReplayMode && projectId && idsKey ? `${projectId}|${idsKey}` : null

  const [fetchedMemories, setFetchedMemories] = useState<{ key: string; memories: AgentMemory[] } | null>(null)

  useEffect(() => {
    if (!lookupKey || !projectId) return
    const ids = idsKey.split(',')
    let cancelled = false
    void getLocalStore()
      .listMemories({ projectId, limit: 500 })
      .then(list => {
        if (!cancelled) setFetchedMemories({ key: lookupKey, memories: list.filter(m => ids.includes(m.id)) })
      })
    return () => {
      cancelled = true
    }
  }, [lookupKey, projectId, idsKey])

  const recalledMemories = fetchedMemories && fetchedMemories.key === lookupKey ? fetchedMemories.memories : []

  if (!isReplayMode) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      className="fixed inset-x-4 bottom-10 z-50 max-w-5xl mx-auto rounded-2xl border border-violet-500/20 bg-panel shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-2 border-b border-white/[0.06]">
        <div className="min-w-0">
          <div className="text-[11px] text-violet-400 font-medium">Replay mode</div>
          <div className="text-xs text-slate-300 truncate">
            {chain?.projectTitle}
            {chain?.epic ? ` → ${chain.epic.title}` : ''}
            {chain ? ` · ${chain.stepCount} steps` : ''}
          </div>
          {chain?.goalText && (
            <div className="text-[11px] text-slate-600 truncate max-w-xl">{chain.goalText}</div>
          )}
        </div>
        <button
          type="button"
          onClick={exitReplay}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/[0.04]"
        >
          <X size={14} />
        </button>
      </div>

      {loading ? (
        <div className="px-4 py-8 text-center text-sm text-slate-500">Loading provenance…</div>
      ) : totalSteps === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-slate-500">No replay steps for this scope.</div>
      ) : (
        <>
          <div className="px-4 py-3 border-b border-white/[0.04] flex items-center gap-3">
            <GlowButton variant="ghost" size="sm" onClick={jumpToStart} icon={<SkipBack size={12} />}>
              Start
            </GlowButton>
            <GlowButton variant="ghost" size="sm" onClick={stepBack} icon={<ChevronLeft size={12} />}>
              Back
            </GlowButton>
            <div className="flex-1 flex items-center gap-2 min-w-0">
              <input
                type="range"
                min={0}
                max={Math.max(0, totalSteps - 1)}
                value={currentIndex}
                onChange={e => seek(Number(e.target.value))}
                className="flex-1 accent-violet-500"
              />
              <span className="text-[11px] text-slate-500 whitespace-nowrap">
                {currentIndex + 1} / {totalSteps}
              </span>
            </div>
            <GlowButton variant="ghost" size="sm" onClick={stepForward} icon={<ChevronRight size={12} />}>
              Next
            </GlowButton>
            <GlowButton variant="ghost" size="sm" onClick={jumpToEnd} icon={<SkipForward size={12} />}>
              End
            </GlowButton>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0 max-h-[45vh] overflow-hidden">
            <div className="p-4 border-b lg:border-b-0 lg:border-r border-white/[0.04] overflow-y-auto scrollbar-thin">
              <div className="text-[11px] text-slate-600 font-medium mb-2">Step detail</div>
              {step && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <GitBranch size={10} />
                    <span>{step.type}</span>
                    <span className="text-slate-700">·</span>
                    <span>{new Date(step.timestamp).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{step.message}</p>
                  {snapshot?.nodeTitle && (
                    <p className="text-[11px] text-slate-500">Node: {snapshot.nodeTitle}</p>
                  )}
                  <div className="flex items-center gap-3 text-[11px] text-slate-600">
                    {tokens !== undefined && (
                      <span className="flex items-center gap-1">
                        <Cpu size={9} />
                        {Number(tokens).toLocaleString()} tokens
                      </span>
                    )}
                    {cost !== undefined && (
                      <span className="flex items-center gap-1">
                        <Coins size={9} />
                        ${Number(cost).toFixed(4)}
                      </span>
                    )}
                  </div>
                  {recalledMemories.length > 0 && (
                    <div className="pt-2 border-t border-white/[0.04] space-y-1">
                      <div className="text-[11px] text-violet-500 font-medium">
                        Recalled memory
                      </div>
                      {recalledMemories.map(m => (
                        <p key={m.id} className="text-[11px] text-slate-400 leading-relaxed">
                          [{m.memoryType}] {m.content}
                        </p>
                      ))}
                    </div>
                  )}
                  {step?.type === 'skill_loaded' && (
                    <div className="pt-2 border-t border-white/[0.04] space-y-1">
                      <div className="text-[11px] text-emerald-500 font-medium">
                        Skills loaded
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {(payload.skillNames as string[] | undefined)?.join(', ') ?? step.message}
                      </p>
                    </div>
                  )}
                  {step && ['read_file', 'search_code', 'run_tests', 'get_git_diff'].includes(step.type) && (
                    <div className="pt-2 border-t border-white/[0.04] space-y-1">
                      <div className="text-[11px] text-cyan-500 font-medium">
                        Skill tool: {step.type}
                      </div>
                      {typeof payload.tool === 'string' && (
                        <p className="text-[11px] text-slate-500">
                          {payload.tool}
                          {payload.args ? ` ${JSON.stringify(payload.args)}` : ''}
                        </p>
                      )}
                      {(payload.detail as string | undefined) && (
                        <pre className="text-[11px] text-slate-500 whitespace-pre-wrap max-h-32 overflow-y-auto">
                          {String(payload.detail).slice(0, 2000)}
                        </pre>
                      )}
                    </div>
                  )}
                  {chain && chain.tasks.length > 0 && (
                    <div className="pt-2 border-t border-white/[0.04]">
                      <div className="text-[11px] text-slate-500 font-medium mb-1">Tasks</div>
                      <div className="flex flex-wrap gap-1">
                        {chain.tasks.map(t => (
                          <span
                            key={t.id}
                            className="text-[11px] px-1.5 py-0.5 rounded bg-white/[0.03] text-slate-500 border border-white/[0.05]"
                          >
                            {t.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {snapshot?.traceEvents && snapshot.traceEvents.length > 0 && (
                <div className="mt-4">
                  <div className="text-[11px] text-slate-500 font-medium mb-2">Session trace</div>
                  <Timeline events={snapshot.traceEvents} isLive={false} />
                </div>
              )}
            </div>

            <div className="p-4 overflow-y-auto scrollbar-thin">
              <div className="text-[11px] text-slate-600 font-medium mb-2">Snapshot</div>
              {snapshot?.diff && snapshot.diff.length > 0 ? (
                <div className="space-y-2">
                  {snapshot.diff.slice(0, 1).map(file => (
                    <DiffViewer key={file.path} file={file} />
                  ))}
                  {snapshot.diff.length > 1 && (
                    <p className="text-[11px] text-slate-600">
                      +{snapshot.diff.length - 1} more files at this step
                    </p>
                  )}
                </div>
              ) : snapshot?.terminalTail && snapshot.terminalTail.length > 0 ? (
                <pre className="text-[11px] text-slate-500 whitespace-pre-wrap bg-black/30 rounded-lg p-3 border border-white/[0.04]">
                  {snapshot.terminalTail.join('\n')}
                </pre>
              ) : (
                <p className="text-[11px] text-slate-600">No diff or terminal output at this step.</p>
              )}
            </div>
          </div>
        </>
      )}
    </motion.div>
  )
}
