import { cn } from '@/lib/utils'

/**
 * Monogram mark — a colored disc with an initial or short glyph. The shared building block for
 * entity chips and monogram headings.
 */
export function Monogram({
  children,
  color = 'var(--orange)',
  className,
}: {
  children: React.ReactNode
  color?: string
  className?: string
}) {
  return (
    <span
      className={cn(
        'flex size-4 shrink-0 items-center justify-center rounded-full text-micro leading-none font-semibold text-on-status',
        className,
      )}
      style={{ background: color }}
    >
      {children}
    </span>
  )
}

/**
 * Inline entity reference — a monogram + name in a soft field pill. Names a supplier, person, or
 * record inside running text. Softer than a StatusPill (no dot, no state) and not a mono token (see
 * Chip).
 */
export function EntityChip({
  name,
  color,
  monogram,
  className = '',
}: {
  name: string
  color?: string
  monogram?: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={`mx-0.5 inline-flex items-center gap-1 rounded-full bg-field py-px pr-1.5 pl-[3px] align-middle shadow-hairline ${className}`}
    >
      <Monogram color={color}>{monogram ?? name.charAt(0)}</Monogram>
      <span className="text-xs leading-normal font-medium text-ink">{name}</span>
    </span>
  )
}
