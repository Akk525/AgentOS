import type { CSSProperties } from 'react'

/**
 * Agent monogram. Each role gets a low-saturation identity hue so a glance at
 * a column tells you who is working where — never loud enough to compete with
 * status colour.
 */
const roleHue: Record<string, string> = {
  planner: '180 164 250',
  architect: '180 164 250',
  builder: '125 182 250',
  general: '125 182 250',
  reviewer: '226 158 212',
  'test-writer': '122 202 176',
  debugger: '232 172 124',
  refactorer: '202 200 142',
}

export function agentInitials(name: string): string {
  const words = name.trim().split(/[\s-]+/).filter(Boolean)
  if (words.length === 0) return '·'
  if (words.length === 1) return words[0][0].toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

interface AgentMarkProps {
  name: string
  role?: string | null
  live?: boolean
  size?: number
  className?: string
}

export function AgentMark({ name, role, live, size = 20, className }: AgentMarkProps) {
  const style = {
    '--agent-hue': roleHue[role ?? ''] ?? '170 175 190',
    width: size,
    height: size,
    flexBasis: size,
    fontSize: Math.round(size * 0.5),
    borderRadius: Math.round(size * 0.3),
  } as CSSProperties

  return (
    <span className={['os-agent-mark', className].filter(Boolean).join(' ')} style={style}
      data-live={live || undefined} title={name} aria-hidden="true">
      {agentInitials(name)}
    </span>
  )
}
