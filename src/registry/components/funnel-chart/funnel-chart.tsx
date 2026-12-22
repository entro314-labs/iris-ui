'use client'

import { motion, useInView, useReducedMotion } from 'motion/react'
import { useId, useRef, useState, useSyncExternalStore } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { RollingNumber } from '@/lib/rolling-number'
import { FLOOD_CARD, TILE_RADIUS, floodStyle, rampColor, rampDomain, rampShare } from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'

export interface FunnelStep {
  /** Stable identity. A step whose key survives a change keeps its row, so a new run morphs. */
  key: string
  /** What the step is, such as "Signups". */
  label: string
  /** What it matches, such as a path or an event name ("/signup", "signup_click"). */
  detail?: string
  /** How many reached the step. */
  value: number
}

/** The words the chart draws and reads out, for a language other than English. */
export interface FunnelChartLabels {
  /** Names a step for screen readers: "Step 2". */
  step: (place: number) => string
  /** The share of the first step that reached this one: "35.2% of all". */
  ofFirst: (percent: string) => string
  /** Between two steps, those who left: "8,326 left". */
  dropped: (count: string) => string
  /** Between two steps, the share of the step before that continued: "35.2% continued". */
  continued: (percent: string) => string
}

const DEFAULT_LABELS: FunnelChartLabels = {
  step: (place) => `Step ${place}`,
  ofFirst: (percent) => `${percent} of all`,
  dropped: (count) => `${count} left`,
  continued: (percent) => `${percent} continued`,
}

/**
 * Use a funnel chart for an ordered run of steps where each one is a subset of the one before, such
 * as visitors who signed up, then activated, then paid.
 */
export interface FunnelChartProps {
  /** The steps in order. */
  steps: FunnelStep[]
  /** What the funnel measures, such as "Signup funnel". Names the list. */
  label: string
  /** What is counted, such as "visitors". */
  unit?: string
  /** BCP 47 language tag of the default number and percent formats. "en-US" by default. */
  locale?: string
  formatValue?: (value: number) => string
  /** Shown when there are no steps. */
  emptyLabel?: string
  labels?: Partial<FunnelChartLabels>
  /** `flood` makes the funnel a coloured card that takes the colour of the step being read. */
  surface?: ChartSurface
  className?: string
}

const { spring, stagger } = motionTokens
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

const subscribeNothing = () => () => {}
/**
 * Reduced motion is only known in the browser, so the first client render matches the server before
 * it takes effect.
 */
function useReducedMotionSafe() {
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  )
  return !!useReducedMotion() && hydrated
}

export function FunnelChart({
  steps,
  label,
  unit = '',
  locale = 'en-US',
  formatValue,
  emptyLabel = 'No steps yet',
  labels: labelsProp,
  surface = 'plain',
  className,
}: FunnelChartProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  const reduced = useReducedMotionSafe()
  const root = useRef<HTMLOListElement>(null)
  const inView = useInView(root, { once: true, amount: 0.3 })
  const id = useId()
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 })
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  const format = formatValue ?? ((value: number) => number.format(value))
  const suffix = unit ? ` ${unit}` : ''
  const first = steps[0]?.value ?? 0
  const shareOf = (value: number) => (first > 0 ? clamp(value / first, 0, 1) : 0)
  const shown = inView || reduced
  const grow = spring.morph
  const [pointed, setPointed] = useState<string | null>(null)
  const flood = surface === 'flood'
  const ramp = rampDomain(steps.map((step) => step.value))
  // At rest the flood takes the colour of the last step, the outcome of the funnel.
  const read = steps.find((step) => step.key === pointed) ?? steps.at(-1)
  const cardStyle = flood ? floodStyle(rampShare(read?.value ?? 0, ramp)) : undefined

  if (!steps.length)
    return (
      <p
        className={cn(
          'm-0 py-6 text-center text-sm leading-body',
          flood && FLOOD_CARD,
          'text-ink-3',
          className,
        )}
        style={cardStyle}
      >
        {emptyLabel}
      </p>
    )

  // Labels, bars and values share three columns, so every bar starts at the same edge and no text lies across one.
  return (
    <ol
      ref={root}
      aria-label={label}
      className={cn(
        'm-0 grid min-w-0 list-none grid-cols-[fit-content(50%)_minmax(0,1fr)_auto] gap-x-4 p-0 text-ink',
        flood && FLOOD_CARD,
        className,
      )}
      style={cardStyle}
    >
      {steps.map((step, at) => {
        const share = shareOf(step.value)
        const previous = steps[at - 1]
        const prevShare = previous ? shareOf(previous.value) : 1
        const left = previous ? Math.max(0, previous.value - step.value) : 0
        const continued = previous && previous.value > 0 ? step.value / previous.value : 0
        const delay = reduced ? 0 : at * Math.min(stagger.line, 0.36 / steps.length)
        const motionFor = reduced ? { duration: 0 } : { ...grow, delay }
        const to = (value: number) => `${(shown ? value : 0) * 100}%`
        const lit = pointed === step.key
        return (
          <li
            key={step.key}
            className="col-span-full grid grid-cols-subgrid"
            aria-labelledby={`${id}-${at}`}
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') setPointed(step.key)
            }}
            onPointerLeave={() => setPointed(null)}
          >
            {previous && (
              // From the bar before to this one, a flat ribbon narrows by the share that stayed.
              <>
                <span className="col-start-1 row-start-1" />
                <motion.div
                  className="col-start-2 row-start-1 my-1 h-8 bg-hover"
                  initial={false}
                  animate={{
                    clipPath: `polygon(0% 0%, ${to(prevShare)} 0%, ${to(share)} 100%, 0% 100%)`,
                  }}
                  transition={motionFor}
                  aria-hidden="true"
                />
                <span className="relative col-span-2 col-start-2 row-start-1 flex items-center justify-end gap-2 text-xs leading-none whitespace-nowrap tabular-nums">
                  <span className="text-ink-2">{labels.dropped(format(left))}</span>
                  <span className="font-medium text-ink-2">
                    {labels.continued(percent.format(continued))}
                  </span>
                </span>
              </>
            )}
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="grid size-6 flex-none place-items-center rounded-chip bg-hover text-xs font-semibold text-ink-2 tabular-nums"
                aria-hidden="true"
              >
                {at + 1}
              </span>
              <span id={`${id}-${at}`} className="grid min-w-0">
                <span className="sr-only">{labels.step(at + 1)}: </span>
                <span className="truncate text-sm leading-snug font-medium">{step.label}</span>
                {step.detail && (
                  <span className="truncate font-code text-xs leading-snug text-ink-3">
                    {step.detail}
                  </span>
                )}
              </span>
            </span>
            <div className="@container relative min-h-11" aria-hidden="true">
              <motion.div
                className={cn(
                  'absolute inset-y-0 left-0 transition-[background-color] duration-fast ease-standard motion-reduce:transition-none',
                  share > 0 && 'min-w-1',
                )}
                style={{
                  borderRadius: `min(${TILE_RADIUS}px, ${share * 30}cqw)`,
                  backgroundColor: lit ? 'var(--ink)' : rampColor(rampShare(step.value, ramp)),
                }}
                initial={{ width: '0%' }}
                animate={{ width: to(share) }}
                transition={motionFor}
              />
            </div>
            <span className="grid content-center justify-items-end tabular-nums">
              <span className="font-display text-(length:--text-base) leading-snug font-semibold">
                <span aria-hidden="true">
                  <RollingNumber value={step.value} text={format(step.value)} />
                </span>
                <span className="sr-only">
                  {format(step.value)}
                  {suffix},
                </span>
              </span>
              <span className="text-xs leading-snug text-ink-2">
                <span aria-hidden="true">{percent.format(share)}</span>
                <span className="sr-only">{labels.ofFirst(percent.format(share))}</span>
              </span>
            </span>
            {previous && (
              <span className="sr-only">
                {labels.dropped(format(left))}, {labels.continued(percent.format(continued))}.
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

export default FunnelChart
