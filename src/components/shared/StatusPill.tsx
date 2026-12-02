import { cn } from '../../lib/utils'
import type { TaskStatus, AgentStatus, ProviderStatus, TestStatus } from '../../types'

type Status = TaskStatus | AgentStatus | ProviderStatus | TestStatus
type Tone = 'neutral' | 'signal' | 'attention' | 'nominal' | 'fault'

const statusConfig: Record<string, { label: string; tone: Tone; live?: boolean }> = {
  backlog: { label: 'Backlog', tone: 'neutral' },
  claimed: { label: 'Assigned', tone: 'signal' },
  running: { label: 'Running', tone: 'signal', live: true },
  review: { label: 'In review', tone: 'attention' },
  needs_changes: { label: 'Needs changes', tone: 'attention' },
  done: { label: 'Done', tone: 'nominal' },
  failed: { label: 'Failed', tone: 'fault' },
  idle: { label: 'Idle', tone: 'neutral' },
  paused: { label: 'Paused', tone: 'attention' },
  error: { label: 'Error', tone: 'fault' },
  connected: { label: 'Connected', tone: 'nominal' },
  disconnected: { label: 'Disconnected', tone: 'neutral' },
  unconfigured: { label: 'Not configured', tone: 'neutral' },
  passing: { label: 'Passing', tone: 'nominal' },
  failing: { label: 'Failing', tone: 'fault' },
  pending: { label: 'Pending', tone: 'attention', live: true },
  skipped: { label: 'Skipped', tone: 'neutral' },
}

const toneClass: Record<Tone, string> = {
  neutral: 'bg-white/[0.05] text-ink-2',
  signal: 'bg-signal/10 text-signal-hi',
  attention: 'bg-attention/10 text-attention-hi',
  nominal: 'bg-nominal/10 text-nominal-hi',
  fault: 'bg-fault/10 text-fault-hi',
}

const dotClass: Record<Tone, string> = {
  neutral: 'text-ink-3',
  signal: 'text-signal',
  attention: 'text-attention',
  nominal: 'text-nominal',
  fault: 'text-fault',
}

interface StatusPillProps {
  status: Status
  size?: 'sm' | 'md'
  className?: string
}

export function StatusPill({ status, size = 'sm', className }: StatusPillProps) {
  const config = statusConfig[status] ?? { label: status, tone: 'neutral' as Tone }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap',
        toneClass[config.tone],
        size === 'sm' ? 'h-5 px-2 text-[11.5px]' : 'h-6 px-2.5 text-xs',
        className,
      )}
    >
      <span className={cn('relative rounded-full flex-shrink-0 bg-current w-1.5 h-1.5', dotClass[config.tone], config.live && 'heartbeat')} />
      {config.label}
    </span>
  )
}
