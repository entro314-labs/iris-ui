'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { TargetAndTransition } from 'motion/react'
import { useState } from 'react'
import type { ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { FLOOD_CARD, floodStyle } from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'

import { AnimatedCounter } from '../animated-counter/animated-counter'
import SegmentedControl from '../segmented-control/segmented-control'

export interface MetricDriver {
  /** What moved the number, such as "Search" or "Release notes". */
  name: string
  /** Short detail under or beside the name. */
  note?: string
  /** How much of the change this driver accounts for, in the metric's units. Negative pulls down. */
  amount: number
  /**
   * Words in `reason` that refer to this driver, copied exactly. They are underlined and light up
   * with the driver.
   */
  phrase?: string
}

export interface ExplainedMetric {
  /** Stable identity; selects the metric. */
  id: string
  /** Name on the switcher, such as "Visitors". */
  name: string
  /** Current value. */
  value: number
  /** Value for the period compared against. */
  previous: number
  /** The period compared against, as it reads after "on": "last week". */
  vs: string
  /** A few sentences on why the number moved. */
  reason: string
  /** What moved it. The four with the largest effect are shown, largest first. */
  drivers: MetricDriver[]
  /** Where the number comes from, shown in small type at the foot. */
  basis?: string
  /** Text before every value, such as "€". */
  prefix?: string
  /** Text after every value, such as "%". */
  suffix?: string
  /** Fixed fraction digits for every value. */
  decimals?: number
}

/**
 * Use a metric explainer when a number needs its reasons beside it: the change in words, a reading
 * of why it moved, and the drivers ranked by how much each one counted.
 */
export interface MetricExplainerProps {
  /** One entry per metric. With more than one, a switcher picks between them. */
  metrics: ExplainedMetric[]
  /** Controlled metric id. */
  metric?: string
  /** Metric shown first when uncontrolled. Defaults to the first one. */
  defaultMetric?: string
  /** Called with the id of the metric picked on the switcher. */
  onMetricChange?: (id: string) => void
  /** The period on show, such as "15–21 Oct 2026". */
  period?: string
  /**
   * `flood` makes the card a coloured one that takes the colour of the value being read: a
   * percentage at its own share of the ramp, any other number in the middle.
   */
  surface?: ChartSurface
  className?: string
}

const topDrivers = (metric: ExplainedMetric) =>
  metric.drivers.toSorted((a, b) => Math.abs(b.amount) - Math.abs(a.amount)).slice(0, 4)

const formatFor = (metric: ExplainedMetric) => {
  const digits = metric.decimals ?? 0
  const number = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  return (value: number) => `${metric.prefix ?? ''}${number.format(value)}${metric.suffix ?? ''}`
}

/** Where the number sits on the ramp: a percentage at its own share, any other number in the middle. */
const shareOf = (value: number, suffix = '') =>
  suffix.trim() === '%' ? Math.min(1, Math.max(0, value / 100)) : 0.5

const signed = (value: number, format: (value: number) => string) =>
  `${value < 0 ? '−' : '+'}${format(Math.abs(value))}`

function changeLine(metric: ExplainedMetric) {
  const format = formatFor(metric)
  const diff = metric.value - metric.previous
  const share = metric.previous ? Math.abs(diff / metric.previous) * 100 : 0
  const up = diff >= 0
  return {
    lead: `${up ? 'up' : 'down'} ${format(Math.abs(diff))}`,
    rest: ` on ${metric.vs}, ${share.toFixed(1)}% ${up ? 'more' : 'less'}`,
  }
}

/** Splits the reason around driver phrases, earliest match first. */
function phrasesIn(reason: string, drivers: MetricDriver[]) {
  const parts: Array<{ text: string; driver?: string }> = []
  let rest = reason
  for (;;) {
    let first: { driver: MetricDriver; phrase: string; at: number } | null = null
    for (const driver of drivers) {
      const at = driver.phrase ? rest.indexOf(driver.phrase) : -1
      if (driver.phrase && at >= 0 && (!first || at < first.at))
        first = { driver, phrase: driver.phrase, at }
    }
    if (!first) break
    if (first.at) parts.push({ text: rest.slice(0, first.at) })
    parts.push({ text: first.phrase, driver: first.driver.name })
    rest = rest.slice(first.at + first.phrase.length)
  }
  if (rest) parts.push({ text: rest })
  return parts
}

/**
 * Stacks the live content over invisible copies of every metric's version, so the card keeps the
 * height of its tallest metric and switching never shifts what sits below.
 */
function Reserve({ live, copies }: { live: ReactNode; copies: ReactNode[] }) {
  return (
    <div className="grid min-w-0 [&>*]:[grid-area:1/1]">
      {live}
      {copies.map((copy, index) => (
        <div key={index} className="invisible min-w-0" aria-hidden="true">
          {copy}
        </div>
      ))}
    </div>
  )
}

const leave: TargetAndTransition = {
  opacity: 0,
  transition: { duration: motionTokens.duration.exit, ease: [...motionTokens.ease.standard] },
}

export function MetricExplainer({
  metrics,
  metric,
  defaultMetric,
  onMetricChange,
  period,
  surface = 'plain',
  className,
}: MetricExplainerProps) {
  const reduceMotion = !!useReducedMotion()
  const [own, setOwn] = useState(defaultMetric ?? metrics[0]?.id)
  const [aim, setAim] = useState<{ metric: string; driver: string } | null>(null)
  const shown = metrics.find((item) => item.id === (metric ?? own)) ?? metrics[0]
  if (!shown) return null

  const pick = (id: string) => {
    if (metric === undefined) setOwn(id)
    onMetricChange?.(id)
  }
  const format = formatFor(shown)
  const drivers = topDrivers(shown)
  const up = shown.value >= shown.previous
  const lit = aim?.metric === shown.id ? aim.driver : null
  const without = drivers.find((driver) => driver.name === lit)
  const reading = without ? shown.value - without.amount : shown.value
  const point = (driver: string | null) => setAim(driver ? { metric: shown.id, driver } : null)
  const pointers = (driver: string) => ({
    onPointerEnter: () => point(driver),
    onPointerLeave: () => point(null),
    onFocus: () => point(driver),
    onBlur: () => point(null),
  })
  const parts = phrasesIn(shown.reason, drivers)
  const words = parts.reduce((count, part) => count + part.text.split(/\s+/).length, 0)
  const step = Math.min(motionTokens.stagger.word, 0.6 / Math.max(1, words))
  let word = 0
  const change = changeLine(shown)
  const changeCopies = metrics.flatMap((item) => {
    const top = topDrivers(item)[0]
    const line = changeLine(item)
    return [
      <p key="change" className="m-0 mt-2 text-sm leading-body @min-[520px]:hidden">
        {line.lead}
        {line.rest}
      </p>,
      top ? (
        <p key="without" className="m-0 mt-2 text-sm leading-body @min-[520px]:hidden">
          without {top.name} · {signed(-top.amount, formatFor(item))}, the rest of the change stays
        </p>
      ) : null,
    ]
  })

  return (
    <article
      className={cn(
        surface === 'flood'
          ? cn(FLOOD_CARD, 'border-transparent')
          : 'rounded-card border-line bg-surface text-ink shadow-resting',
        '@container min-w-0 border p-6 font-body tracking-body max-[380px]:p-4',
        className,
      )}
      style={surface === 'flood' ? floodStyle(shareOf(reading, shown.suffix)) : undefined}
      aria-label={`${shown.name}${period ? `, ${period}` : ''}`}
    >
      <div className="flex flex-col gap-2 @min-[520px]:flex-row @min-[520px]:items-center @min-[520px]:justify-between @min-[520px]:gap-4">
        {metrics.length > 1 ? (
          <SegmentedControl
            label="Metric"
            options={metrics.map((item) => ({ value: item.id, label: item.name }))}
            value={shown.id}
            onValueChange={pick}
            className="min-w-0 self-start"
          />
        ) : (
          <span className="text-label leading-body font-medium text-ink">{shown.name}</span>
        )}
        {period && (
          <span className="flex-none text-xs leading-body text-ink-2 tabular-nums">{period}</span>
        )}
      </div>

      <div className="mt-6">
        <span
          className={cn(
            'block transition-opacity duration-fast ease-standard motion-reduce:transition-none',
            without && 'opacity-48',
          )}
        >
          <AnimatedCounter
            value={reading}
            prefix={shown.prefix}
            suffix={shown.suffix}
            decimals={shown.decimals}
            className="font-semibold"
          />
        </span>
        <Reserve
          live={
            <p className="m-0 mt-2 text-sm leading-body text-ink-2 @min-[520px]:truncate">
              {without ? (
                <>
                  <span className="text-ink">without {without.name}</span> ·{' '}
                  {signed(-without.amount, format)}, the rest of the change stays
                </>
              ) : (
                <>
                  <span className="text-ink">{change.lead}</span>
                  {change.rest}
                </>
              )}
            </p>
          }
          copies={changeCopies}
        />
      </div>

      <div className="mt-6">
        <Reserve
          live={
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={shown.id}
                className="m-0 text-base leading-body text-pretty text-ink"
                exit={leave}
              >
                {parts.map((part, index) => {
                  const fading = part.text.split(/(\s+)/).map((piece, at) =>
                    !piece || /^\s+$/.test(piece) ? (
                      piece
                    ) : (
                      <motion.span
                        key={at}
                        initial={reduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{
                          duration: motionTokens.duration.standard,
                          delay: reduceMotion ? 0 : step * word++,
                          ease: [...motionTokens.ease.enter],
                        }}
                      >
                        {piece}
                      </motion.span>
                    ),
                  )
                  if (!part.driver) return <span key={index}>{fading}</span>
                  const on = lit === part.driver
                  return (
                    <span
                      key={index}
                      {...pointers(part.driver)}
                      className={cn(
                        'cursor-default rounded-mark underline decoration-1 underline-offset-[5px] transition-[background-color,text-decoration-color] duration-fast ease-standard motion-reduce:transition-none',
                        on ? 'bg-accent-tint decoration-accent' : 'decoration-line-strong',
                      )}
                    >
                      {fading}
                    </span>
                  )
                })}
              </motion.p>
            </AnimatePresence>
          }
          copies={metrics.map((item) => (
            <p key={item.id} className="m-0 text-base leading-body text-pretty">
              {item.reason}
            </p>
          ))}
        />
      </div>

      <div className="mt-4">
        <Reserve
          live={
            <AnimatePresence mode="wait" initial={false}>
              <motion.ul key={shown.id} className="m-0 list-none p-0" exit={leave}>
                {drivers.map((driver, index) => {
                  const withIt = driver.amount >= 0 === up
                  return (
                    <motion.li
                      key={driver.name}
                      tabIndex={0}
                      aria-label={`${driver.name}, ${signed(driver.amount, format)}. Without it, ${format(shown.value - driver.amount)}.`}
                      {...pointers(driver.name)}
                      className="grid cursor-default grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 rounded-mark border-t border-line py-2.5 @min-[520px]:grid-cols-[minmax(96px,128px)_minmax(0,1fr)_auto] @min-[520px]:gap-4"
                      initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                      animate={{
                        opacity: lit && lit !== driver.name ? 0.45 : 1,
                        y: 0,
                        transition: {
                          ...motionTokens.spring.smooth,
                          delay: reduceMotion || lit ? 0 : 0.06 + index * motionTokens.stagger.item,
                          opacity: {
                            duration: motionTokens.duration.fast,
                            ease: [...motionTokens.ease.standard],
                          },
                        },
                      }}
                    >
                      <span className="truncate text-sm leading-body text-ink">{driver.name}</span>
                      <span className="col-span-2 row-start-2 text-xs leading-body text-ink-2 @min-[520px]:col-span-1 @min-[520px]:row-start-auto @min-[520px]:truncate">
                        {driver.note}
                      </span>
                      <span
                        className={cn(
                          'text-right text-sm leading-body tabular-nums',
                          withIt || lit === driver.name ? 'text-ink' : 'text-ink-2',
                        )}
                      >
                        {signed(driver.amount, format)}
                      </span>
                    </motion.li>
                  )
                })}
              </motion.ul>
            </AnimatePresence>
          }
          copies={metrics.map((item) => (
            <ul key={item.id} className="m-0 list-none p-0">
              {topDrivers(item).map((driver) => (
                <li
                  key={driver.name}
                  className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-0.5 border-t border-transparent py-2.5 @min-[520px]:grid-cols-[minmax(96px,128px)_minmax(0,1fr)_auto] @min-[520px]:gap-4"
                >
                  <span className="truncate text-sm leading-body">{driver.name}</span>
                  <span className="col-span-2 row-start-2 text-xs leading-body @min-[520px]:col-span-1 @min-[520px]:row-start-auto @min-[520px]:truncate">
                    {driver.note}
                  </span>
                  <span className="text-sm leading-body">
                    {signed(driver.amount, formatFor(item))}
                  </span>
                </li>
              ))}
            </ul>
          ))}
        />
      </div>

      {metrics.some((item) => item.basis) && (
        <div className="mt-3">
          <Reserve
            live={<p className="m-0 text-xs leading-body text-ink-2">{shown.basis}</p>}
            copies={metrics.map((item) => (
              <p key={item.id} className="m-0 text-xs leading-body">
                {item.basis}
              </p>
            ))}
          />
        </div>
      )}
    </article>
  )
}

export default MetricExplainer
