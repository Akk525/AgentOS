import { useState } from 'react'
import { motion } from 'framer-motion'
import { Network, Layers, ListOrdered, Shield, Activity, GitBranch, Brain, Database } from 'lucide-react'
import { useOrchestrator } from '../../context/OrchestratorContext'
import { RuntimeGraph } from './RuntimeGraph'
import { SessionCluster } from './SessionCluster'
import { RuntimeQueuePanel } from './RuntimeQueuePanel'
import { ReviewSessionPanel } from './ReviewSessionPanel'
import { OrchestratorTimeline } from './OrchestratorTimeline'
import { RuntimePlanView } from './RuntimePlanView'
import { RuntimeReasoningPanel } from './RuntimeReasoningPanel'
import { useReplay } from '../../hooks/useReplay'
import { useTaskGraph } from '../../context/TaskGraphContext'
import { GlowButton } from '../shared/GlowButton'
import { Play } from 'lucide-react'
import { MemoryPanel } from '../memory/MemoryPanel'

type OrchestratorTab = 'plan' | 'graph' | 'sessions' | 'queue' | 'reviews' | 'reasoning' | 'timeline' | 'memory'

const TABS: { id: OrchestratorTab; label: string; icon: React.ReactNode }[] = [
  { id: 'plan',      label: 'Plan',      icon: <GitBranch size={14} />   },
  { id: 'graph',     label: 'Graph',     icon: <Network size={14} />     },
  { id: 'sessions',  label: 'Sessions',  icon: <Layers size={14} />      },
  { id: 'queue',     label: 'Queue',     icon: <ListOrdered size={14} /> },
  { id: 'reviews',   label: 'Reviews',   icon: <Shield size={14} />      },
  { id: 'reasoning', label: 'Reasoning', icon: <Brain size={14} />       },
  { id: 'timeline',  label: 'Timeline',  icon: <Activity size={14} />    },
  { id: 'memory',    label: 'Memory',    icon: <Database size={14} />    },
]

export function OrchestrationView() {
  const [tab, setTab] = useState<OrchestratorTab>('plan')
  const { blockers, reasoning } = useOrchestrator()
  const { enterReplay } = useReplay()
  const { activeProject, nodes } = useTaskGraph()

  const activeBlockers = blockers.filter(b => !b.resolved).length
  const criticalReasoning = reasoning.filter(r => r.severity === 'critical').length

  const badgeFor = (id: OrchestratorTab): number | undefined => {
    if (id === 'plan' && activeBlockers > 0) return activeBlockers
    if (id === 'reasoning' && criticalReasoning > 0) return criticalReasoning
    return undefined
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Tab bar */}
      <div className="os-session-tabs" style={{ boxShadow: 'none' }} role="tablist" aria-label="Execution views">
        {TABS.map(t => {
          const badge = badgeFor(t.id)
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              aria-pressed={tab === t.id}
              onClick={() => setTab(t.id)}
            >
              <span className={tab === t.id ? "os-tab-icon text-ink" : "os-tab-icon text-ink-4"}>{t.icon}</span>
              {t.label}
              {badge !== undefined && (
                <span style={{ background: 'rgb(var(--attention) / 0.15)', color: 'rgb(var(--attention-hi))' }}>{badge}</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Panel */}
      <div className="flex-1 overflow-hidden">
        <motion.div
          key={tab}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.12 }}
          className="h-full"
        >
          {tab === 'plan'      && <RuntimePlanView />}
          {tab === 'graph'     && <RuntimeGraph />}
          {tab === 'sessions'  && <SessionCluster />}
          {tab === 'queue'     && <RuntimeQueuePanel />}
          {tab === 'reviews'   && <ReviewSessionPanel />}
          {tab === 'reasoning' && <RuntimeReasoningPanel />}
          {tab === 'memory' && <MemoryPanel />}
          {tab === 'timeline' && (
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between h-11 px-5 border-b border-white/[0.055] flex-shrink-0">
                <span className="text-[12.5px] text-ink-3">Project event timeline</span>
                {activeProject && (
                  <GlowButton
                    variant="secondary"
                    size="sm"
                    icon={<Play size={11} />}
                    onClick={() => {
                      const epic = nodes.find(n => n.type === 'epic')
                      void enterReplay(epic ? { epicId: epic.id } : {})
                    }}
                  >
                    Replay feature
                  </GlowButton>
                )}
              </div>
              <div className="flex-1 overflow-hidden">
                <OrchestratorTimeline />
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
