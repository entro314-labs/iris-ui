'use client'

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import type { Variants } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { FLOOD_CARD, floodStyle } from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'

import { AnimatedCounter } from '../animated-counter/animated-counter'
export interface MetricCardProps {
  label: string
  /** The number, or null while there is none to show: the card then holds a dash. */
  value: number | null
  suffix?: string
  /** Fixed decimal places of the value, such as 1 for "3.4 h". */
  decimals?: number
  context: string
  change?: string
  /** Formatting locale of the value. Fixed to en-US by default so server and client agree. */
  locale?: string
  /**
   * `flood` makes the card a coloured one that takes the colour of its value: a percentage at its
   * own share of the ramp, any other number in the middle.
   */
  surface?: ChartSurface
}

/**
 * Copy that holds a number enters from the side it moved toward: a larger value rises from below, a
 * smaller one drops from above.
 */
const rise: Variants = {
  hidden: (direction: number) => ({
    opacity: 0,
    y: `${0.3 * direction}em`,
    filter: `blur(${motionTokens.blur.soft}px)`,
  }),
  shown: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] },
  },
  gone: (direction: number) => ({
    opacity: 0,
    y: `${-0.3 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] },
  }),
}
const fade: Variants = {
  hidden: { opacity: 0, y: 0, filter: 'blur(0px)' },
  shown: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: motionTokens.duration.instant },
  },
  gone: {
    opacity: 0,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: motionTokens.duration.instant },
  },
}
const amountIn = (text: string) =>
  Number(/-?\d+(?:\.\d+)?/.exec(text.replace(/,/g, ''))?.[0] ?? Number.NaN)

/**
 * New copy rises in while the old copy leaves; `morph` springs the wrapper to the new text's width
 * instead of letting it snap. The outgoing copy is popped out of flow, so the wrapper never holds
 * both widths.
 */
function Swap({
  text,
  morph = false,
  block = false,
}: {
  text: string
  morph?: boolean
  block?: boolean
}) {
  const reduceMotion = !!useReducedMotion()
  const sizer = useRef<HTMLSpanElement>(null)
  const width = useMotionValue<number | 'auto'>('auto')
  const [shown, setShown] = useState({ text, direction: 1 })
  if (shown.text !== text)
    setShown({ text, direction: amountIn(text) < amountIn(shown.text) ? -1 : 1 })
  useEffect(() => {
    const node = sizer.current
    if (!node || typeof ResizeObserver === 'undefined') return
    let measured: string | null = null
    // Layout size, not the transformed rect, so a scaling parent never leaves the text clipped. Only a new text springs; font loads jump.
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const next = entry.borderBoxSize?.[0]?.inlineSize ?? node.offsetWidth
      if (next && measured !== null && measured !== node.textContent && !reduceMotion)
        animate(width, next, motionTokens.spring.morph)
      else width.jump(next || 'auto')
      measured = next ? node.textContent : null
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [morph, reduceMotion, width])
  return (
    <motion.span
      className={cn(
        'relative max-w-full',
        block ? 'block' : 'inline-flex overflow-x-clip align-top whitespace-nowrap',
      )}
      style={morph ? { width } : undefined}
    >
      {morph && (
        <span
          ref={sizer}
          className="pointer-events-none invisible absolute top-0 left-0 whitespace-nowrap"
          aria-hidden="true"
        >
          {text}
        </span>
      )}
      <AnimatePresence mode="popLayout" initial={false} custom={shown.direction}>
        <motion.span
          key={text}
          className={block ? 'block' : 'inline-block'}
          custom={shown.direction}
          variants={reduceMotion ? fade : rise}
          initial="hidden"
          animate="shown"
          exit="gone"
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </motion.span>
  )
}

/** Where the number sits on the ramp: a percentage at its own share, any other number in the middle. */
const shareOf = (value: number | null, suffix = '') =>
  value !== null && suffix.trim() === '%' ? Math.min(1, Math.max(0, value / 100)) : 0.5

export function MetricCard({
  label,
  value,
  suffix,
  decimals,
  context,
  change,
  locale = 'en-US',
  surface = 'plain',
}: MetricCardProps) {
  const reduceMotion = !!useReducedMotion()
  return (
    <article
      className={cn(
        surface === 'flood'
          ? cn(FLOOD_CARD, 'border-transparent')
          : 'rounded-card border-line bg-surface shadow-resting',
        'min-w-0 border p-6 max-[380px]:p-4',
      )}
      style={surface === 'flood' ? floodStyle(shareOf(value, suffix)) : undefined}
    >
      <div className="mb-8 flex items-center justify-between gap-3 max-[380px]:mb-6 max-[380px]:flex-wrap max-[380px]:items-start">
        <span className="text-sm/[inherit] text-ink-2">
          <Swap text={label} block />
        </span>
        <AnimatePresence initial={false}>
          {change && (
            <motion.small
              key="change"
              className="inline-flex flex-none rounded-full border border-line px-2 py-[3px] text-sm/[inherit] text-ink-2 tabular-nums transition-[color,background-color] duration-fast ease-standard data-trend:border-transparent data-[trend=down]:bg-[color-mix(in_oklab,var(--red)_11%,transparent)] data-[trend=down]:text-red data-[trend=up]:bg-[color-mix(in_oklab,var(--green)_11%,transparent)] data-[trend=up]:text-green"
              data-trend={/^[+]/.test(change) ? 'up' : /^[-−]/.test(change) ? 'down' : undefined}
              initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{
                opacity: 0,
                scale: reduceMotion ? 1 : 0.96,
                transition: {
                  duration: motionTokens.duration.fast,
                  ease: [...motionTokens.ease.standard],
                },
              }}
              transition={reduceMotion ? { duration: 0 } : motionTokens.spring.snappy}
            >
              <Swap text={change} morph />
            </motion.small>
          )}
        </AnimatePresence>
      </div>
      {value === null ? (
        <span className="block font-display text-3xl leading-none font-semibold tracking-display text-ink-3">
          —
        </span>
      ) : (
        <AnimatedCounter
          value={value}
          suffix={suffix}
          decimals={decimals}
          locale={locale}
          animateOnView
          className="font-semibold"
        />
      )}
      <p className="mt-4 text-sm leading-body text-ink-3">
        <Swap text={context} block />
      </p>
    </article>
  )
}
