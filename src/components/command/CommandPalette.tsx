import { useState, useEffect, useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Search, Terminal, Play, Pause, KanbanSquare, Zap,
  FolderGit2, MessageSquarePlus, RotateCcw, ChevronRight,
  RefreshCw, HardDrive, Shield, Archive, Cpu,
  Globe, Activity, ScrollText,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { useRuntime } from '../../context/RuntimeContext'
import { useGraphTasks } from '../../hooks/useGraphTasks'
import { useReplay } from '../../hooks/useReplay'
import type { View } from '../../App'

interface CommandDef {
  id: string
  label: string
  description: string
  group: string
  icon: React.ReactNode
  shortcut?: string
  requiresInput?: boolean
  inputPlaceholder?: string
  action?: () => void
}

function buildCommands(
  runtime: ReturnType<typeof useRuntime>,
  onViewChange: (view: View) => void,
  onSpawnSession: () => void,
  onReplayTask: () => void,
  onMountRepository: () => void,
): CommandDef[] {
  return [
    {
      id: 'cmd-board',
      label: 'Open project board',
      description: 'See tasks and review requests',
      group: 'Workspace',
      icon: <KanbanSquare size={13} />,
      action: () => onViewChange('tasks'),
    },
    {
      id: 'cmd-repositories',
      label: 'Open repositories',
      description: 'See repositories and worktrees',
      group: 'Workspace',
      icon: <FolderGit2 size={13} />,
      action: () => onViewChange('workspaces'),
    },
    {
      id: 'cmd-providers',
      label: 'Open providers',
      description: 'See configured model providers',
      group: 'Workspace',
      icon: <Globe size={13} />,
      action: () => onViewChange('providers'),
    },
    // Session
    {
      id: 'cmd-spawn',
      label: 'Spawn session',
      description: 'Launch a new isolated agent session on a workspace',
      group: 'Session',
      icon: <Zap size={11} />,
      shortcut: '⌃S',
      action: () => onSpawnSession?.(),
    },
    {
      id: 'cmd-pause',
      label: 'Pause session',
      description: 'Pause the current agent session',
      group: 'Session',
      icon: <Pause size={11} />,
      shortcut: '⌃P',
      action: () => runtime.setSessionMode('paused'),
    },
    {
      id: 'cmd-resume',
      label: 'Resume session',
      description: 'Resume autonomous agent execution',
      group: 'Session',
      icon: <Play size={11} />,
      action: () => runtime.setSessionMode('autonomous'),
    },
    {
      id: 'cmd-takeover',
      label: 'Take control',
      description: 'Switch to human-controlled mode',
      group: 'Session',
      icon: <Terminal size={11} />,
      shortcut: '⌃T',
      action: () => runtime.setSessionMode('human_controlled'),
    },
    {
      id: 'cmd-return',
      label: 'Return to agent',
      description: 'Hand control back to the agent',
      group: 'Session',
      icon: <Zap size={11} />,
      action: () => runtime.setSessionMode('autonomous'),
    },
    // Agent
    {
      id: 'cmd-inject',
      label: 'Inject instruction',
      description: 'Send a directive to the agent mid-run',
      group: 'Agent',
      icon: <MessageSquarePlus size={11} />,
      shortcut: '⌃I',
      requiresInput: true,
      inputPlaceholder: 'e.g. "focus on the auth module first"',
    },
    {
      id: 'cmd-rerun',
      label: 'Rerun tests',
      description: 'Trigger a fresh test run',
      group: 'Agent',
      icon: <RotateCcw size={11} />,
      action: () => runtime.runTerminalCommand('npm test'),
    },
    {
      id: 'cmd-mount',
      label: 'Mount repository',
      description: 'Attach a local Git repository to the runtime',
      group: 'Workspace',
      icon: <HardDrive size={13} />,
      action: onMountRepository,
    },
    // Runtime
    {
      id: 'cmd-restart-daemon',
      label: 'Restart daemon',
      description: 'Restart the local runtime daemon',
      group: 'Runtime',
      icon: <RefreshCw size={11} />,
      action: () => runtime.restartDaemon(),
    },
    {
      id: 'cmd-escalation',
      label: 'Simulate escalation',
      description: 'Trigger a permission escalation request',
      group: 'Runtime',
      icon: <Shield size={11} />,
      action: () => runtime.simulateEscalation(),
    },
    {
      id: 'cmd-runtime-panel',
      label: 'Show runtime status',
      description: 'Open the runtime connection panel',
      group: 'Runtime',
      icon: <Cpu size={11} />,
      action: () => onViewChange?.('runtime'),
    },
    {
      id: 'cmd-provider-test',
      label: 'Ping all providers',
      description: 'Test reachability of all configured providers',
      group: 'Runtime',
      icon: <Globe size={11} />,
      action: () => runtime.pingAllProviders(),
    },
    {
      id: 'cmd-diagnostics',
      label: 'Run diagnostics',
      description: 'Full runtime diagnostics — daemon, providers, workspace health',
      group: 'Runtime',
      icon: <Activity size={11} />,
      action: () => runtime.runDiagnostics(),
    },
    {
      id: 'cmd-daemon-logs',
      label: 'Show daemon logs',
      description: 'Open the runtime log stream',
      group: 'Runtime',
      icon: <ScrollText size={11} />,
      action: () => onViewChange('logs'),
    },
    // Sessions
    {
      id: 'cmd-replay',
      label: 'Replay session',
      description: 'Step through provenance for the active or latest task',
      group: 'Sessions',
      icon: <Archive size={11} />,
      action: onReplayTask,
    },
  ]
}

interface CommandPaletteProps {
  onClose: () => void
  onViewChange: (view: View) => void
  onSpawnSession: () => void
  onMountRepository: () => void
}

export function CommandPalette({ onClose, onViewChange, onSpawnSession, onMountRepository }: CommandPaletteProps) {
  const runtime = useRuntime()
  const { tasks } = useGraphTasks()
  const { enterReplay } = useReplay()

  const handleReplayTask = useCallback(() => {
    const task =
      tasks.find(t => t.status === 'review' || t.status === 'running') ??
      tasks.find(t => t.status === 'done') ??
      tasks[0]
    if (task) void enterReplay({ nodeId: task.id })
    onViewChange?.('sessions')
  }, [tasks, enterReplay, onViewChange])

  const commands = useMemo(
    () => buildCommands(runtime, onViewChange, onSpawnSession, handleReplayTask, onMountRepository),
    [runtime, onViewChange, onSpawnSession, handleReplayTask, onMountRepository],
  )

  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [inputMode, setInputMode] = useState<CommandDef | null>(null)
  const [inputValue, setInputValue] = useState('')

  const commandGroups = useMemo(() => {
    const term = query.trim().toLowerCase()
    const matching = commands.filter(command => [command.label, command.description, command.group]
      .some(value => value.toLowerCase().includes(term)))
    const groups = new Map<string, CommandDef[]>()
   for (const command of matching) {
     const group = groups.get(command.group) ?? []
   group.push(command)
     groups.set(command.group, group)
    }
   return [...groups]
  }, [commands, query])

  const allDisplayed = useMemo(() => commandGroups.flatMap(([, group]) => group), [commandGroups])

  const runCommand = useCallback(
    (cmd: CommandDef) => {
      if (cmd.requiresInput) {
        setInputMode(cmd)
        setQuery('')
        setInputValue('')
        return
      }
      cmd.action?.()
      onClose()
    },
    [onClose],
  )

  const submitInput = useCallback(() => {
    if (!inputMode || !inputValue.trim()) return
    if (inputMode.id === 'cmd-inject') {
      runtime.triggerIntervention(inputValue.trim())
    }
    onClose()
  }, [inputMode, inputValue, runtime, onClose])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (inputMode) { setInputMode(null); return }
        onClose()
        return
      }
      if (inputMode) {
        if (e.key === 'Enter') { submitInput(); e.preventDefault() }
        return
      }
      if (e.key === 'ArrowDown') {
        setSelectedIndex(i => Math.min(i + 1, Math.max(0, allDisplayed.length - 1)))
        e.preventDefault()
      } else if (e.key === 'ArrowUp') {
        setSelectedIndex(i => Math.max(i - 1, 0))
        e.preventDefault()
      } else if (e.key === 'Enter') {
        const cmd = allDisplayed[selectedIndex]
        if (cmd) runCommand(cmd)
        e.preventDefault()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [allDisplayed, selectedIndex, inputMode, runCommand, submitInput, onClose])

  return (
    <>
      <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
        className="fixed inset-0 z-40 bg-black/60"
            onClick={onClose}
      />

      <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
        className="os-command-dialog"
        role="dialog" aria-label="Command palette"
      >
        {/* Search / Input row */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/[0.06]">
          {inputMode ? (
            <>
              <ChevronRight size={13} className="text-cyan-500 flex-shrink-0" />
              <span className="text-[11px] text-cyan-400 flex-shrink-0 whitespace-nowrap">
                {inputMode.label}
              </span>
              <input
                key="command-input"
              autoFocus
                    value={inputValue}
                    onChange={e => setInputValue(e.target.value)}
                    placeholder={inputMode.inputPlaceholder}
                className="flex-1 bg-transparent text-[12px] text-slate-200 placeholder:text-slate-700 outline-none"
              />
              <kbd className="text-[11px] text-slate-700 bg-white/[0.05] px-1.5 py-0.5 rounded">
                ↵ send
              </kbd>
            </>
          ) : (
            <>
              <Search size={13} className="text-slate-600 flex-shrink-0" />
              <input
                    key="command-search"
                    value={query}
                  autoFocus
                  onChange={e => { setQuery(e.target.value); setSelectedIndex(0) }}
                  placeholder="Search commands…"
                  aria-label="Search commands"
                  className="flex-1 bg-transparent text-[12px] text-slate-200 placeholder:text-slate-700 outline-none"
              />
              <kbd className="text-[11px] text-slate-700 bg-white/[0.05] px-1.5 py-0.5 rounded">
                    esc
              </kbd>
            </>
          )}
        </div>

        {/* Command list */}
        {!inputMode && (
          <div className="max-h-80 overflow-y-auto py-1.5 scrollbar-thin">
            {allDisplayed.length === 0 ? (
              <div className="px-4 py-6 text-center text-[11px] text-slate-700">
                No commands match
              </div>
            ) : (
     commandGroups.map(([group, groupCmds]) => (
                  <div key={group}>
                    <div className="px-4 py-1.5 text-[11px] text-slate-500 font-medium flex items-center gap-1.5">
                      {group}
                    </div>
                    {groupCmds.map(cmd => {
                      const commandIndex = allDisplayed.indexOf(cmd)
                      const isSelected = commandIndex === selectedIndex
                    return (
                        <button
                              key={cmd.id}
                              onClick={() => runCommand(cmd)}
                        onMouseEnter={() => setSelectedIndex(commandIndex)}
                        data-selected={isSelected || undefined}
                              className={cn(
                            'w-full flex items-center gap-3 px-4 py-2 text-left transition-colors',
                                isSelected ? 'bg-white/[0.05]' : 'hover:bg-white/[0.03]',
                          )}
                        >
                          <span className={cn(
                            'flex-shrink-0',
                                isSelected ? 'text-cyan-400' : 'text-slate-600',
                          )}>
                            {cmd.icon}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className={cn(
                              'text-[11px] ',
                                  isSelected ? 'text-slate-100' : 'text-slate-400',
                            )}>
                              {cmd.label}
                            </div>
                            <div className="text-[11px] text-slate-700 truncate">
                              {cmd.description}
                            </div>
                          </div>
                          {cmd.shortcut && (
                            <kbd className="flex-shrink-0 text-[11px] text-slate-700 bg-white/[0.05] px-1.5 py-0.5 rounded">
                              {cmd.shortcut}
                            </kbd>
                          )}
                          {cmd.requiresInput && (
                            <ChevronRight size={10} className="flex-shrink-0 text-slate-700" />
                          )}
                        </button>
                      )
                    })}
                  </div>
              ))
            )}
          </div>
        )}

        {/* Footer */}
        <div className="px-4 py-2 border-t border-white/[0.04] flex items-center gap-3 text-[11px] text-slate-800">
          <span>↑↓ navigate</span>
          <span>↵ select</span>
          <span>esc close</span>
        </div>
      </motion.div>
    </>
  )
}
