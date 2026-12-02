import { useState, useEffect, useCallback } from 'react'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { Dashboard } from '../dashboard/Dashboard'
import { TaskBoard } from '../tasks/TaskBoard'
import { AgentSession } from '../sessions/AgentSession'
import { AgentsView } from '../agents/AgentsView'
import { SkillsView } from '../skills/SkillsView'
import { ProvidersView } from '../providers/ProvidersView'
import { RuntimeLogPanel } from '../runtime/RuntimeLogPanel'
import { SettingsView } from '../settings/SettingsView'
import { RuntimeStatusBar } from '../runtime/RuntimeStatusBar'
import { RuntimeProvider } from '../../context/RuntimeContext'
import { WorkspaceManager } from '../workspace/WorkspaceManager'
import { CommandPalette } from '../command/CommandPalette'
import { NotificationToast } from '../shared/NotificationToast'
import { RuntimeView } from '../runtime/RuntimeView'
import { PermissionEscalationModal } from '../runtime/PermissionEscalationModal'
import { WorkspaceMountModal } from '../workspace/WorkspaceMountModal'
import { SpawnSessionModal } from '../sessions/SpawnSessionModal'
import { OrchestrationView } from '../orchestration/OrchestrationView'
import { OrchestratorProvider } from '../../context/OrchestratorContext'
import { TaskGraphProvider } from '../../context/TaskGraphContext'
import { ExecutionProvider } from '../../context/ExecutionContext'
import { ReplayProvider } from '../../context/ReplayContext'
import { ReplayPanel } from '../replay/ReplayPanel'
import { RoadmapView } from '../roadmap/RoadmapView'
import { GoalEntryOverlay } from '../goal/GoalEntryOverlay'
import { ShortcutsOverlay } from '../shared/ShortcutsOverlay'
import type { View } from '../../App'
import type { Task } from '../../types'
import './observatory.css'
import type { StoreInitResult, StoreStatus } from '../../runtime/store'

interface AppShellProps {
  activeView: View
  onViewChange: (view: View) => void
  isDesktop: boolean
  persistenceInit: StoreInitResult | null
  persistenceStatus: StoreStatus | null
}

export function AppShell({
  activeView,
  onViewChange,
  isDesktop,
  persistenceInit,
  persistenceStatus,
}: AppShellProps) {
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [goalEntryOpen, setGoalEntryOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [mountModalOpen, setMountModalOpen] = useState(false)
  const [spawnOpen, setSpawnOpen] = useState(false)
  const [spawnWorkspaceId, setSpawnWorkspaceId] = useState<string | undefined>()
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task)
    onViewChange('sessions')
  }

  const closePalette = useCallback(() => setPaletteOpen(false), [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement).isContentEditable

      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setPaletteOpen(open => !open)
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'n' && !isInput) {
        e.preventDefault()
        setGoalEntryOpen(true)
        return
      }
      if (e.key === '?' && !isInput) {
        e.preventDefault()
        setShortcutsOpen(open => !open)
        return
      }
      if (e.key === 'Escape') {
        setShortcutsOpen(false)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  function renderView() {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard onViewChange={onViewChange} onTaskClick={handleTaskClick} />
      case 'workspaces':
        return <WorkspaceManager
          onMountWorkspace={() => setMountModalOpen(true)}
          onSpawnSession={id => { setSpawnWorkspaceId(id); setSpawnOpen(true) }}
        />
      case 'runtime':
        return (
          <RuntimeView
            persistenceInit={persistenceInit}
            persistenceStatus={persistenceStatus}
          />
        )
      case 'orchestration':
        return <OrchestrationView />
      case 'roadmap':
        return <RoadmapView />
      case 'tasks':
        return (
          <TaskBoard
            isDesktop={isDesktop}
            initialTaskId={selectedTask?.id}
            onOpenSession={handleTaskClick}
            onNewGoal={() => setGoalEntryOpen(true)}
            onMountRepository={() => setMountModalOpen(true)}
            onOpenGraph={() => onViewChange('orchestration')}
          />
        )
      case 'sessions':
        return <AgentSession task={selectedTask} onBack={() => onViewChange('tasks')} />
      case 'agents':
        return <AgentsView />
      case 'skills':
        return <SkillsView />
      case 'providers':
        return <ProvidersView />
      case 'logs':
        return <RuntimeLogPanel />
      case 'settings':
        return <SettingsView />
      default:
        return <Dashboard onViewChange={onViewChange} onTaskClick={handleTaskClick} />
    }
  }

  return (
    <RuntimeProvider>
      <TaskGraphProvider>
        <ReplayProvider>
          <ExecutionProvider>
            <OrchestratorProvider>
              <MotionConfig reducedMotion="user">
                <div className="os-shell">
                  <Sidebar activeView={activeView} selectedTaskId={selectedTask?.id}
                    onViewChange={onViewChange} onOpenTask={handleTaskClick}
                    onOpenPalette={() => setPaletteOpen(true)} isDesktop={isDesktop} />

                  <div className="os-workspace">
                    <TopBar
                      activeView={activeView}
                      onNewProject={() => setGoalEntryOpen(true)}
                      onViewChange={onViewChange}
                    />
                    <main className="os-main" key={activeView}>{renderView()}</main>
                    <RuntimeStatusBar isDesktop={isDesktop} />
                  </div>

                  <AnimatePresence>
                    {paletteOpen && (
                      <CommandPalette
                        onClose={closePalette}
                        onViewChange={onViewChange}
                        onSpawnSession={() => { setSpawnOpen(true); setSpawnWorkspaceId(undefined) }}
                        onMountRepository={() => setMountModalOpen(true)}
                      />
                    )}
                  </AnimatePresence>
                  <NotificationToast />
                  <PermissionEscalationModal />
                  <AnimatePresence>
                    {mountModalOpen && <WorkspaceMountModal onClose={() => setMountModalOpen(false)} />}
                  </AnimatePresence>
                  <AnimatePresence>
                    {spawnOpen && (
                      <SpawnSessionModal
                        onClose={() => setSpawnOpen(false)}
                        initialWorkspace={spawnWorkspaceId}
                      />
                    )}
                  </AnimatePresence>
                  <AnimatePresence>
                    {shortcutsOpen && <ShortcutsOverlay onClose={() => setShortcutsOpen(false)} />}
                  </AnimatePresence>
                  {goalEntryOpen && (
                    <GoalEntryOverlay
                      onClose={() => setGoalEntryOpen(false)}
                      onComplete={() => {
                        setGoalEntryOpen(false)
                        onViewChange('tasks')
                      }}
                    />
                  )}
                  <ReplayPanel />
                </div>
              </MotionConfig>
            </OrchestratorProvider>
          </ExecutionProvider>
        </ReplayProvider>
      </TaskGraphProvider>
    </RuntimeProvider>
  )
}
