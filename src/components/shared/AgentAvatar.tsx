import { Bot, Bug, Eye, FlaskConical, Landmark, Recycle, type LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'
import { cn } from '../../lib/utils'
import type { Agent } from '../../types'

const roleConfig: Record<Agent['role'], { Icon: LucideIcon; hue: string }> = {
  debugger: { Icon: Bug, hue: '232 172 124' },
  reviewer: { Icon: Eye, hue: '226 158 212' },
  'test-writer': { Icon: FlaskConical, hue: '122 202 176' },
  refactorer: { Icon: Recycle, hue: '202 200 142' },
  architect: { Icon: Landmark, hue: '180 164 250' },
  general: { Icon: Bot, hue: '125 182 250' },
}

const statusTone: Record<string, string> = {
  running: 'bg-signal',
  idle: 'bg-ink-4',
  paused: 'bg-attention',
  error: 'bg-fault',
}

interface AgentAvatarProps {
  role: Agent['role']
  status: Agent['status']
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizes = { sm: 28, md: 36, lg: 48 }

export function AgentAvatar({ role, status, size = 'md', className }: AgentAvatarProps) {
  const { Icon, hue } = roleConfig[role] ?? roleConfig.general
  const px = sizes[size]
  const isRunning = status === 'running'

  return (
    <div className={cn('relative flex-shrink-0', className)}>
      <div
        className="grid place-items-center"
        style={{
          width: px,
          height: px,
          borderRadius: Math.round(px * 0.28),
          background: `rgb(${hue} / 0.1)`,
          boxShadow: `inset 0 0 0 1px rgb(${hue} / 0.18)`,
          color: `rgb(${hue})`,
        } as CSSProperties}
      >
        <Icon size={Math.round(px * 0.45)} strokeWidth={1.75} />
      </div>
      <span
        className={cn(
          'absolute -bottom-0.5 -right-0.5 rounded-full text-signal',
          statusTone[status] ?? 'bg-ink-4',
          isRunning && 'heartbeat',
          size === 'lg' ? 'w-3 h-3' : 'w-2.5 h-2.5',
        )}
        style={{ boxShadow: '0 0 0 2px rgb(var(--panel))' }}
      />
    </div>
  )
}
