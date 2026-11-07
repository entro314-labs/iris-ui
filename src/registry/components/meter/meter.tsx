'use client'

import { motion, useReducedMotion } from 'motion/react'
import { useId } from 'react'
import type { HTMLAttributes } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface MeterProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** What is measured, shown above the bar and used as its accessible name. */
  label: string
  value: number
  min?: number
  max?: number
  /** Below this the reading is in the low region. */
  low?: number
  /** Above this the reading is in the high region. */
  high?: number
  /** Where a good reading sits: in the low region, the middle or the high region, as a value. */
  optimum?: number
  /** Formats the value shown and announced; defaults to a percentage of the range. */
  format?: (value: number, min: number, max: number) => string
  /** Shows the formatted value beside the label. */
  showValue?: boolean
  size?: 'sm' | 'md'
}

type Region = 'low' | 'middle' | 'high'
type Tone = 'neutral' | 'good' | 'fair' | 'poor'

const tones: Record<Tone, string> = {
  neutral: 'bg-accent',
  good: 'bg-green',
  fair: 'bg-orange',
  poor: 'bg-red',
}

/**
 * The reading's tone, worked out the way the native `<meter>` does: the region holding `optimum` is
 * good, the one next to it fair, the far one poor. Without `low` or `high` there are no regions.
 */
function toneOf(
  value: number,
  min: number,
  max: number,
  low?: number,
  high?: number,
  optimum?: number,
): Tone {
  if (low === undefined && high === undefined) return 'neutral'
  const lo = Math.min(Math.max(low ?? min, min), max)
  const hi = Math.min(Math.max(high ?? max, lo), max)
  const region = (at: number): Region => (at < lo ? 'low' : at > hi ? 'high' : 'middle')
  const best = region(optimum ?? (min + max) / 2)
  const now = region(value)
  if (now === best) return 'good'
  if (best === 'middle' || now === 'middle') return 'fair'
  return 'poor'
}

const percent = (value: number, min: number, max: number) =>
  `${Math.round(((value - min) / (max - min || 1)) * 100)}%`

/**
 * A reading on a known scale (storage used, battery, match quality), with a bar that turns green,
 * orange or red by the regions you set. For work that finishes, use `Progress`.
 */
export function Meter({
  label,
  value,
  min = 0,
  max = 100,
  low,
  high,
  optimum,
  format = percent,
  showValue = true,
  size = 'md',
  className,
  ...props
}: MeterProps) {
  const id = useId()
  const reduced = useReducedMotion() ?? false
  const clamped = Math.min(Math.max(value, min), max)
  const share = ((clamped - min) / (max - min || 1)) * 100
  const text = format(clamped, min, max)
  const tone = toneOf(clamped, min, max, low, high, optimum)
  return (
    <div
      {...props}
      role="meter"
      aria-labelledby={`${id}-label`}
      aria-valuenow={clamped}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={text}
      className={cn('grid min-w-0 gap-2', className)}
    >
      <div className="flex items-baseline justify-between gap-3 text-sm leading-body">
        <span id={`${id}-label`} className="font-medium text-ink">
          {label}
        </span>
        {showValue ? <span className="text-ink-2 tabular-nums">{text}</span> : null}
      </div>
      <div
        className={cn(
          'overflow-hidden rounded-full bg-control-track',
          size === 'sm' ? 'h-1' : 'h-1.5',
        )}
      >
        <motion.div
          className={cn(
            'h-full rounded-full transition-colors duration-standard ease-standard motion-reduce:transition-none',
            tones[tone],
          )}
          initial={false}
          animate={{ width: `${share}%` }}
          transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
        />
      </div>
    </div>
  )
}

export default Meter
