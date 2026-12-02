import { cn } from '../../lib/utils'

interface GlowButtonProps {
  children: React.ReactNode
  onClick?: () => void
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  className?: string
  disabled?: boolean
  icon?: React.ReactNode
  type?: 'button' | 'submit'
}

const variants = {
  primary: 'bg-ink text-shell hover:bg-white shadow-[inset_0_-1px_0_rgb(0_0_0/0.12)]',
  secondary: 'bg-white/[0.045] text-ink shadow-[inset_0_0_0_1px_var(--rule-2)] hover:bg-white/[0.075] hover:shadow-[inset_0_0_0_1px_var(--rule-3)]',
  ghost: 'bg-transparent text-ink-2 hover:bg-white/[0.05] hover:text-ink',
  danger: 'bg-fault/10 text-fault-hi shadow-[inset_0_0_0_1px_rgb(var(--fault)/0.22)] hover:bg-fault/15',
}

const sizes = {
  sm: 'h-7 px-2.5 text-[12.5px] gap-1.5',
  md: 'h-8 px-3 text-[13px] gap-1.5',
  lg: 'h-9 px-4 text-[13.5px] gap-2',
}

/** Primary action button. Name kept for compatibility; no glow. */
export function GlowButton({
  children, onClick, variant = 'secondary', size = 'md', className, disabled, icon, type = 'button',
}: GlowButtonProps) {
  return (
    <button
      type={type}
      data-os-variant={variant}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center rounded-md font-medium whitespace-nowrap select-none',
        'transition-[background-color,box-shadow,color,transform] duration-150 ease-out active:scale-[0.97]',
        'disabled:opacity-40 disabled:cursor-not-allowed disabled:active:scale-100',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {icon && <span className="flex-shrink-0 -ml-0.5 flex">{icon}</span>}
      {children}
    </button>
  )
}
