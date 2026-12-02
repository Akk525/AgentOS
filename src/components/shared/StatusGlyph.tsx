import type { TaskStatus } from '../../types'

/**
 * Status glyphs — one shape per lifecycle step, so state reads without colour.
 *
 *   backlog        dashed ring           nothing has started
 *   claimed        ring + quarter        an agent has picked it up
 *   running        rotating arc          an agent is working now
 *   review         half-filled ring      waiting on a human
 *   needs_changes  ring + bar            blocked, needs a decision
 *   failed         filled disc + cross   stopped with an error
 *   done           filled disc + check   merged
 */
type GlyphStatus = TaskStatus | 'blocked' | 'pending'

const tone: Record<GlyphStatus, string> = {
  backlog: 'rgb(var(--ink-3))',
  pending: 'rgb(var(--ink-3))',
  claimed: 'rgb(var(--signal))',
  running: 'rgb(var(--signal))',
  review: 'rgb(var(--attention))',
  needs_changes: 'rgb(var(--attention))',
  blocked: 'rgb(var(--attention))',
  failed: 'rgb(var(--fault))',
  done: 'rgb(var(--nominal))',
}

interface StatusGlyphProps {
  status: GlyphStatus
  size?: number
  className?: string
  title?: string
}

export function StatusGlyph({ status, size = 14, className, title }: StatusGlyphProps) {
  const color = tone[status] ?? tone.backlog
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 14 14',
    fill: 'none',
    className: ['os-glyph', className].filter(Boolean).join(' '),
    'data-status': status,
    role: title ? 'img' : undefined,
    'aria-label': title,
    'aria-hidden': title ? undefined : true,
    style: { color, flex: `0 0 ${size}px` },
  } as const

  switch (status) {
    case 'claimed':
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
          <path d="M7 3.5A3.5 3.5 0 0 1 10.5 7H7Z" fill="currentColor" />
        </svg>
      )
    case 'running':
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" opacity="0.22" />
          <path className="os-glyph-spin" d="M7 1.5A5.5 5.5 0 0 1 12.5 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="7" cy="7" r="1.75" fill="currentColor" />
        </svg>
      )
    case 'review':
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7 3.5a3.5 3.5 0 0 1 0 7Z" fill="currentColor" />
        </svg>
      )
    case 'needs_changes':
    case 'blocked':
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" />
          <path d="M4.5 7h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    case 'failed':
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="6.25" fill="currentColor" />
          <path d="m5 5 4 4m0-4-4 4" stroke="rgb(var(--panel))" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'done':
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="6.25" fill="currentColor" />
          <path d="m4.5 7.2 1.7 1.7 3.4-3.6" stroke="rgb(var(--panel))" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.2 2.1" />
        </svg>
      )
  }
}
