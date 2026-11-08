type Tone = 'neutral' | 'green' | 'orange' | 'red' | 'accent'

/* fill, ink and a 1px ring mixed from the tone at 28 % */
const TONES: Record<Tone, string> = {
  neutral: 'bg-field text-ink-2 shadow-hairline',
  green:
    'bg-green-tint text-green shadow-[0_0_0_1px_color-mix(in_oklch,var(--green)_28%,transparent)]',
  orange:
    'bg-orange-tint text-orange shadow-[0_0_0_1px_color-mix(in_oklch,var(--orange)_28%,transparent)]',
  red: 'bg-red-tint text-red shadow-[0_0_0_1px_color-mix(in_oklch,var(--red)_28%,transparent)]',
  accent:
    'bg-accent-tint text-accent-ink shadow-[0_0_0_1px_color-mix(in_oklch,var(--accent)_28%,transparent)]',
}

/**
 * Inline value badge — a plain value (a date, a name, a count) set off in prose. Softer than a
 * StatusPill (no dot) and not a mono token (see Chip).
 */
export function ValuePill({
  children,
  tone = 'neutral',
  className = '',
}: {
  children: React.ReactNode
  tone?: Tone
  className?: string
}) {
  return (
    <span
      className={`mx-0.5 inline-flex items-center rounded-full px-1.5 py-0 align-middle text-xs/[inherit] font-medium ${TONES[tone]} ${className}`}
    >
      {children}
    </span>
  )
}
