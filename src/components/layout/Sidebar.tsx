import { useState } from 'react'
import {
  Activity, Blocks, Bot, ChevronDown, FolderGit2, KanbanSquare, LayoutDashboard,
  Map, Network, Plug, ScrollText, Search, Settings, Terminal,
} from 'lucide-react'
import { useTaskGraph } from '../../context/TaskGraphContext'
import { StatusGlyph } from '../shared/StatusGlyph'
import type { View } from '../../App'
import type { Task } from '../../types'

const workspaceItems = [
  { id: 'dashboard', label: 'Overview', Icon: LayoutDashboard },
  { id: 'tasks', label: 'Board', Icon: KanbanSquare },
  { id: 'sessions', label: 'Sessions', Icon: Terminal },
  { id: 'orchestration', label: 'Execution graph', Icon: Network },
  { id: 'workspaces', label: 'Repositories', Icon: FolderGit2 },
] as const

const toolItems = [
  { id: 'agents', label: 'Agents', Icon: Bot },
  { id: 'skills', label: 'Skills', Icon: Blocks },
  { id: 'providers', label: 'Providers', Icon: Plug },
  { id: 'runtime', label: 'Runtime', Icon: Activity },
  { id: 'logs', label: 'Logs', Icon: ScrollText },
  { id: 'roadmap', label: 'Roadmap', Icon: Map },
] as const

interface SidebarProps {
  activeView: View
  selectedTaskId?: string
  onViewChange: (view: View) => void
  onOpenTask: (task: Task) => void
  onOpenPalette: () => void
  isDesktop: boolean
}

export function Sidebar({ activeView, selectedTaskId, onViewChange, onOpenTask, onOpenPalette, isDesktop }: SidebarProps) {
  const { tasks } = useTaskGraph()
  const [toolsExpanded, setToolsExpanded] = useState(false)
  const toolIsActive = toolItems.some(item => item.id === activeView)
  const [collapsedToolView, setCollapsedToolView] = useState<View | null>(null)
  const toolsOpen = toolsExpanded || (toolIsActive && collapsedToolView !== activeView)
  const running = tasks.filter(task => task.status === 'running')
  const needsYou = tasks.filter(task => task.status === 'review' || task.status === 'needs_changes' || task.status === 'failed')
  const liveWork = [...needsYou, ...running]
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'

  function navigationItem({ id, label, Icon }: (typeof workspaceItems | typeof toolItems)[number]) {
    return (
      <button type="button" key={id} title={label} aria-label={label}
        aria-current={activeView === id ? 'page' : undefined}
        onClick={() => onViewChange(id)} className="os-nav-item">
        <Icon size={16} strokeWidth={1.75} />
        <span className="os-nav-label">{label}</span>
        {id === 'sessions' && running.length > 0 && (
          <span className="os-nav-count"><span className="os-live-dot heartbeat" />{running.length}</span>
        )}
        {id === 'tasks' && needsYou.length > 0 && (
          <span className="os-nav-count" style={{ color: 'rgb(var(--attention))' }}>{needsYou.length}</span>
        )}
      </button>
    )
  }

  return (
    <aside className="os-sidebar">
      <div className="os-brand" aria-label="AgentOS">
        <span className="os-mark" aria-hidden="true"><span /><span /><span /></span>
        <span className="os-brand-name">AgentOS</span>
        <span className="os-brand-tag">Alpha</span>
      </div>

      <button type="button" className="os-sidebar-search" onClick={onOpenPalette}
        aria-label="Search and run commands" aria-keyshortcuts="Control+K Meta+K">
        <Search size={14} />
        <span>Search</span>
        <kbd>{shortcut}</kbd>
      </button>

      <nav className="os-navigation scrollbar-thin" aria-label="Main navigation">
        <div className="os-nav-group">
          {workspaceItems.map(navigationItem)}
        </div>

        {liveWork.length > 0 && (
          <section className="os-live-work" aria-label="Active work">
            <h2 className="os-nav-heading">Active work <span>{liveWork.length}</span></h2>
            <ul>
              {liveWork.slice(0, 6).map(task => (
                <li key={task.id}>
                  <button type="button" className="os-live-item" title={task.title}
                    aria-current={activeView === 'sessions' && task.id === selectedTaskId ? 'true' : undefined}
                    onClick={() => onOpenTask(task)}>
                    <StatusGlyph status={task.status} />
                    <span className="os-live-title truncate">{task.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="os-nav-group os-tools">
          <button type="button" className="os-nav-item os-tools-toggle" aria-expanded={toolsOpen}
            aria-controls="os-tool-navigation" aria-label="Tools" title="Tools"
            onClick={() => {
              setToolsExpanded(!toolsOpen)
              setCollapsedToolView(toolsOpen && toolIsActive ? activeView : null)
            }}>
            <Blocks size={16} strokeWidth={1.75} />
            <span className="os-nav-label">Tools</span>
            <ChevronDown size={14} className="os-tools-chevron" />
          </button>
          <div id="os-tool-navigation" className="os-nav-group" hidden={!toolsOpen}>
            {toolItems.map(navigationItem)}
          </div>
        </div>
      </nav>

      <div className="os-nav-footer">
        <button type="button" title="Settings" aria-label="Settings"
          aria-current={activeView === 'settings' ? 'page' : undefined}
          onClick={() => onViewChange('settings')} className="os-nav-item">
          <Settings size={16} strokeWidth={1.75} />
          <span className="os-nav-label">Settings</span>
        </button>
        <div className="os-environment" data-env={isDesktop ? 'desktop' : 'web'}
          title={isDesktop ? 'Local desktop · SQLite persistence' : 'Browser preview · data resets on reload'}>
          <span className="os-environment-dot" />
          <span className="os-nav-label">{isDesktop ? 'Local desktop' : 'Browser preview'}</span>
        </div>
      </div>
    </aside>
  )
}
