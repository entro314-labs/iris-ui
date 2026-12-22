'use client'

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect, useRef } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { FLOOD_CARD, floodStyle } from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/registry/components/popover/popover'
import { ProgressRing } from '@/registry/components/progress-ring/progress-ring'
import { UsageMeter } from '@/registry/components/usage-meter/usage-meter'

export interface TokenMeterProps {
  /** The model's context window, in tokens. */
  window: number
  /** Tokens in the system prompt and instructions. */
  prompt?: number
  /** Tokens in the conversation so far. */
  history?: number
  /** Tokens in tool definitions and tool results. */
  tools?: number
  /** Tokens held back for the reply. */
  reply?: number
  /** Share of the window at which the meter warns that older messages will soon be dropped. */
  warnAt?: number
  label?: string
  /**
   * `meter` shows the full meter in place. `ring` shows a small ring and percentage, sized for a
   * prompt bar's footer, that opens the full meter in a popover.
   */
  variant?: 'meter' | 'ring'
  /** Opens the `ring` variant's popover on first render. */
  defaultOpen?: boolean
  /**
   * Shows a Compact now button that summarizes older turns. It is off while there is no history to
   * summarize.
   */
  onCompact?: () => void
  /**
   * `flood` makes the meter a coloured card that takes the colour of how full the window is. With
   * the `ring` variant it is the popover's panel that takes it.
   */
  surface?: ChartSurface
  className?: string
}

const thousands = (tokens: number) => tokens / 1000
const short = (tokens: number) =>
  tokens >= 1_000_000
    ? `${Number((tokens / 1_000_000).toFixed(1))}M`
    : `${Number((tokens / 1000).toFixed(tokens < 10_000 ? 1 : 0))}k`

/** The percentage rolls to each new value instead of jumping. */
function Percent({ value }: { value: number }) {
  const reduced = useReducedMotion()
  const shown = useMotionValue(value)
  const text = useTransform(shown, (current) => `${Math.round(current)}%`)
  useEffect(() => {
    if (reduced) {
      shown.jump(value)
      return
    }
    const controls = animate(shown, value, {
      duration: motionTokens.duration.considered,
      ease: [...motionTokens.ease.standard],
    })
    return () => controls.stop()
  }, [value, reduced, shown])
  return <motion.span aria-hidden="true">{text}</motion.span>
}

/**
 * How full a model's context window is: the prompt, the history, tools and the room held for the
 * reply, against the window. Near the limit it says how much room is left before older messages are
 * dropped; over it, how much will be.
 */
export function TokenMeter({
  window: size,
  prompt = 0,
  history = 0,
  tools = 0,
  reply = 0,
  warnAt = 0.85,
  label = 'Context window, tokens',
  variant = 'meter',
  defaultOpen = false,
  onCompact,
  surface = 'plain',
  className,
}: TokenMeterProps) {
  const parts = [
    { id: 'prompt', label: 'Prompt', value: prompt },
    { id: 'history', label: 'History', value: history },
    { id: 'tools', label: 'Tools', value: tools },
    { id: 'reply', label: 'Reply', value: reply },
  ].filter((part) => part.value > 0)
  const used = prompt + history + tools + reply
  const left = size - used
  const status = left < 0 ? 'over' : used >= size * warnAt ? 'near' : 'ok'
  const popup = useRef<HTMLDivElement>(null)
  // One card holds the meter and the lines under it, so the colour is set here, not on the meter.
  const flood = surface === 'flood' ? floodStyle(Math.min(1, used / size)) : undefined

  const meter = (
    <div
      className={cn(
        'grid min-w-0 gap-2',
        variant === 'meter' && flood && FLOOD_CARD,
        variant === 'meter' && className,
      )}
      style={variant === 'meter' ? flood : undefined}
    >
      <UsageMeter
        label={label}
        unit="k"
        decimals={1}
        limit={thousands(size)}
        warnAt={warnAt}
        freeLabel="Room left"
        overLabel="Over the window"
        segments={parts.map(({ id, label: name, value }) => ({
          id,
          label: name,
          value: thousands(value),
        }))}
      />
      {/* The consequence in words, so the warning never rests on the meter's colour. */}
      {status === 'over' ? (
        <p className="m-0 text-xs leading-body text-red" role="status">
          The oldest {short(-left)} tokens of history will be dropped before the next reply.
        </p>
      ) : status === 'near' ? (
        <p className="m-0 text-xs leading-body text-orange" role="status">
          About {short(left)} tokens left before older messages are dropped.
        </p>
      ) : null}
      {onCompact ? (
        <div className="mt-1 flex items-center justify-between gap-3 border-t border-line-soft pt-3">
          <span className="text-xs leading-body text-ink-2">
            Summarize older turns to make room
          </span>
          <Button variant="secondary" size="xs" disabled={history === 0} onClick={onCompact}>
            Compact now
          </Button>
        </div>
      ) : null}
    </div>
  )

  if (variant === 'meter') return meter

  const percent = (used / size) * 100
  const state = status === 'over' ? ', over the window' : status === 'near' ? ', almost full' : ''
  return (
    <Popover defaultOpen={defaultOpen}>
      <PopoverTrigger
        aria-label={`${label}: ${Math.round(percent)}% full${state}. Show breakdown`}
        className={cn(
          'inline-flex min-h-control-sm cursor-pointer items-center gap-1.5 rounded-button border-0 bg-transparent px-2.5 text-xs font-medium text-ink tabular-nums transition-[background-color] duration-fast ease-standard hover:bg-hover data-popup-open:bg-hover motion-reduce:transition-none',
          className,
        )}
      >
        <ProgressRing
          size={16}
          progress={percent / 100}
          tone={status === 'over' ? 'red' : status === 'near' ? 'orange' : 'accent'}
        />
        <Percent value={percent} />
      </PopoverTrigger>
      {/* Focus lands on the panel itself, not the first legend entry, so opening never draws a focus ring; Tab enters the legend. */}
      <PopoverContent
        ref={popup}
        initialFocus={popup}
        align="end"
        className={cn('w-88', flood && 'border-transparent')}
        style={flood}
      >
        {meter}
      </PopoverContent>
    </Popover>
  )
}

export default TokenMeter
