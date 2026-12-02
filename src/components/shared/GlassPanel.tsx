import { cn } from '../../lib/utils'

interface GlassPanelProps {
  children: React.ReactNode
  className?: string
  /** Floating layer (menus, overlays) rather than an in-flow card. */
  strong?: boolean
  onClick?: () => void
}

/** In-flow surface. Name kept for compatibility; the glass look is retired. */
export function GlassPanel({ children, className, strong, onClick }: GlassPanelProps) {
  return (
    <div
      className={cn(
        strong ? 'glass-strong' : 'glass',
        'rounded-[10px]',
        onClick && 'cursor-pointer transition-colors hover:bg-raise',
        className,
      )}
      onClick={onClick}
    >
      {children}
    </div>
  )
}
