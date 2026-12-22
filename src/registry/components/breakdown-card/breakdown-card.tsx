'use client'

import { Ellipsis } from 'lucide-react'
import { LayoutGroup, motion, useReducedMotion } from 'motion/react'
import type { Transition } from 'motion/react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { CSSProperties, FocusEvent, KeyboardEvent, PointerEvent, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { RollingNumber } from '@/lib/rolling-number'
import { TILE_RADIUS, floodStyle, rampColor, rampDomain, rampShare, splitText } from '@/lib/tiles'
import type { ChartSurface, RampDomain } from '@/lib/tiles'
import { cn } from '@/lib/utils'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'

export interface BreakdownItem {
  id: string
  label: string
  value: number
  /** Change against the previous period in percent, such as `12.4` or `-3.1`. */
  change?: number
  /** A 14px line icon; it is the only label under a bar in the bars view. */
  icon: ReactNode
}

/**
 * `list` ranks rows with proportional tiles, `bars` compares shares, `change` charts each row's
 * change.
 */
export type BreakdownView = 'list' | 'bars' | 'change'

/** The words the card draws and announces, for a language other than English. */
export interface BreakdownLabels {
  /** Names the view switch. */
  view: string
  /** The view switch's segments. */
  list: string
  bars: string
  change: string
  /** The row that joins the items beyond `limit`. */
  more: (count: number) => string
  /** The header's name for a row you point at, after its value. */
  from: (label: string) => string
  /** The header's share for a row you point at: "12% of visitors". */
  shareOf: (share: string, unit: string) => string
  /** Shown when no item has a value. */
  empty: (unit: string) => string
  /** Names the rows for assistive technology; `view` is the current view's name. */
  group: (title: string, view: string) => string
}

const defaultLabels: BreakdownLabels = {
  view: 'View',
  list: 'List',
  bars: 'Bars',
  change: 'Change',
  more: (count) => `${count} more`,
  from: (label) => `from ${label}`,
  shareOf: (share, unit) => `${share} of ${unit}`,
  empty: (unit) => `No ${unit} yet`,
  group: (title, view) => `${title}, ${view} view`,
}

export interface BreakdownCardProps {
  /** The card's heading, beside the view switch. */
  title: string
  /** Any order; the card ranks them by value and leaves out zeroes. */
  items: BreakdownItem[]
  /** What is counted, after the total: "visitors". */
  unit?: string
  /** The period the total covers, such as "Last 7 days". */
  period?: string
  /** Change of the total against the previous period in percent. */
  change?: number
  /** Rows shown; the rest join one "N more" row. At least 2. */
  limit?: number
  /** The view, controlled. */
  view?: BreakdownView
  /** The view on first render, uncontrolled. */
  defaultView?: BreakdownView
  onViewChange?: (view: BreakdownView) => void
  /** Shown text for a value. Defaults to a grouped number in `locale`. */
  format?: (value: number) => string
  /**
   * The BCP 47 language tag of the default number format and of the percentages ("el-GR": 12,4%).
   * "en-US" by default.
   */
  locale?: string
  /**
   * Makes a row an action: pressing it calls this with its item, as it would select or open it. A
   * row that is pressed to read, which is what a touch screen does without it, is then only pointed
   * at. The "N more" row never acts.
   */
  onItemAction?: (item: BreakdownItem) => void
  labels?: Partial<BreakdownLabels>
  /** `flood` fills the card with the colour of the value being read, with the data in white. */
  surface?: ChartSurface
  /** The card fills its container; give it a width here when it should not. */
  className?: string
}

const isView = (value: string): value is BreakdownView =>
  value === 'list' || value === 'bars' || value === 'change'

const { duration, spring, stagger } = motionTokens
const ROW = 34
const GAP = 4
const OTHER = '__other'
const STEPS: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }
const trend = (value: number) => (value >= 0 ? 'text-green' : 'text-red')

interface Shared {
  /** Calls the card's `onItemAction`; undefined when rows only inspect. */
  act: ((item: BreakdownItem) => void) | undefined
  /** A change in percent as text: "+12.4%". */
  signed: (value: number) => string
  items: BreakdownItem[]
  scope: string
  max: number
  ramp: RampDomain
  flood: boolean
  area: number
  focused: string | null
  reduced: boolean
  share: (value: number) => string
  format: (value: number) => string
  /** Each row moves on the same spring, a step after the one above it; instant under reduced motion. */
  move: (index: number) => Transition
  hit: (item: BreakdownItem) => HitHandlers
}

interface HitHandlers {
  onPointerEnter: (event: PointerEvent<HTMLButtonElement>) => void
  onPointerLeave: (event: PointerEvent<HTMLButtonElement>) => void
  onPointerDown: (event: PointerEvent<HTMLButtonElement>) => void
  onClick: () => void
  onFocus: (event: FocusEvent<HTMLButtonElement>) => void
  onBlur: () => void
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void
}

/**
 * A total broken down by where it came from, such as visitors by referrer. Rows rank with tiles in
 * proportion; switch to bars to compare shares or to change to see what grew and shrank, and every
 * tile, icon and value glides to its place in the new view. Pointing at or focusing a row puts its
 * own number and share in the header.
 */
export function BreakdownCard({
  title,
  items,
  unit = 'visitors',
  period,
  change,
  limit = 6,
  view,
  defaultView = 'list',
  onViewChange,
  format: givenFormat,
  locale = 'en-US',
  onItemAction,
  labels: givenLabels,
  surface = 'plain',
  className,
}: BreakdownCardProps) {
  const labels = { ...defaultLabels, ...givenLabels }
  const numbers = useMemo(
    () => ({
      grouped: new Intl.NumberFormat(locale),
      whole: new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }),
      tenth: new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    }),
    [locale],
  )
  const format = givenFormat ?? numbers.grouped.format
  const signed = (value: number) =>
    `${value > 0 ? '+' : value < 0 ? '−' : ''}${numbers.tenth.format(Math.abs(value))}%`
  const views = [
    { value: 'list', label: labels.list },
    { value: 'bars', label: labels.bars },
    { value: 'change', label: labels.change },
  ]
  const scope = useId()
  const reduced = useReducedMotion() ?? false
  const [own, setOwn] = useState<BreakdownView>(defaultView)
  const current = view ?? own
  const [focused, setFocused] = useState<string | null>(null)
  const leave = useRef<ReturnType<typeof setTimeout>>(undefined)
  const touch = useRef(false)
  useEffect(() => () => clearTimeout(leave.current), [])

  const data = useMemo(() => {
    const ranked = items.filter((item) => item.value > 0).toSorted((a, b) => b.value - a.value)
    const keep = Math.max(2, limit)
    const rest = ranked.slice(keep - 1)
    const rows: BreakdownItem[] =
      ranked.length > keep
        ? [
            ...ranked.slice(0, keep - 1),
            {
              id: OTHER,
              label: labels.more(rest.length),
              value: rest.reduce((sum, item) => sum + item.value, 0),
              icon: <Ellipsis strokeWidth={1.75} />,
            },
          ]
        : ranked
    const sum = rows.reduce((total, item) => total + item.value, 0)
    return { rows, sum, max: rows[0]?.value ?? 1 }
  }, [items, limit, labels.more])

  const focus = (id: string | null) => {
    clearTimeout(leave.current)
    setFocused(id)
  }
  const share = (value: number) => {
    const part = value / (data.sum || 1)
    return `${(part < 0.1 ? numbers.tenth : numbers.whole).format(part * 100)}%`
  }
  const hit = (item: BreakdownItem): HitHandlers => ({
    onPointerEnter: (event) => {
      if (event.pointerType === 'mouse') focus(item.id)
    },
    // A short grace period, so moving between rows never flashes the total.
    onPointerLeave: (event) => {
      if (event.pointerType !== 'mouse') return
      clearTimeout(leave.current)
      leave.current = setTimeout(() => setFocused((id) => (id === item.id ? null : id)), 120)
    },
    onPointerDown: (event) => {
      touch.current = event.pointerType !== 'mouse'
    },
    // A tap pins a row and a second tap lets it go; a mouse already focuses on hover.
    onClick: () => {
      if (onItemAction && item.id !== OTHER) onItemAction(item)
      else focus(touch.current && focused === item.id ? null : item.id)
    },
    onFocus: (event) => {
      if (event.currentTarget.matches(':focus-visible')) focus(item.id)
    },
    onBlur: () => setFocused((id) => (id === item.id ? null : id)),
    onKeyDown: (event) => {
      const step = STEPS[event.key]
      if (!step) return
      event.preventDefault()
      const all = Array.from(
        event.currentTarget.closest('[role=group]')?.querySelectorAll<HTMLElement>('[data-hit]') ??
          [],
      )
      all[(all.indexOf(event.currentTarget) + step + all.length) % all.length]?.focus()
    },
  })

  const ramp = rampDomain(data.rows.map((item) => item.value))
  const flood = surface === 'flood'
  const area = Math.max(180, data.rows.length * (ROW + GAP) - GAP)
  const shared: Shared = {
    act: onItemAction,
    signed,
    items: data.rows,
    scope,
    max: data.max,
    ramp,
    flood,
    area,
    focused,
    reduced,
    share,
    format,
    move: (index) =>
      reduced ? { duration: 0 } : { ...spring.smooth, delay: index * stagger.item },
    hit,
  }
  const on = data.rows.find((item) => item.id === focused)
  const shownChange = on ? on.change : change

  return (
    <div
      className={cn(
        'flex w-full flex-col rounded-window p-1.5',
        flood
          ? 'bg-surface transition-colors duration-standard ease-standard motion-reduce:transition-none'
          : 'bg-canvas shadow-card',
        className,
      )}
      style={flood ? floodStyle(rampShare(on?.value ?? data.max, ramp)) : undefined}
    >
      <div className="flex items-center justify-between gap-3 py-1 pl-3">
        <h3 className="min-w-0 truncate text-label font-medium text-ink">{title}</h3>
        <SegmentedControl
          label={labels.view}
          options={views}
          value={current}
          onValueChange={(next) => {
            if (!isView(next)) return
            setFocused(null)
            if (view === undefined) setOwn(next)
            onViewChange?.(next)
          }}
        />
      </div>
      <div
        className={cn(
          'mt-1.5 rounded-card px-4 pt-3.5 pb-4 max-[380px]:px-3',
          !flood && 'bg-surface shadow-card',
        )}
      >
        <div className="mb-4 flex items-end justify-between gap-3">
          <p className="flex min-w-0 items-baseline gap-1.5">
            <span className="text-2xl leading-none font-semibold tracking-display text-ink">
              <RollingNumber
                value={on ? on.value : data.sum}
                text={format(on ? on.value : data.sum)}
              />
            </span>
            <span className="truncate text-label-sm text-ink-2">
              {on ? labels.from(on.label) : unit}
            </span>
          </p>
          <p className="flex shrink-0 items-center gap-2 pb-0.5 text-xs tabular-nums">
            {shownChange !== undefined && (
              <span className={cn('font-medium', trend(shownChange))}>{signed(shownChange)}</span>
            )}
            <span className="text-ink-2 max-[360px]:hidden">
              {on ? labels.shareOf(share(on.value), unit) : period}
            </span>
          </p>
        </div>
        {data.rows.length === 0 ? (
          <div
            className="grid place-items-center text-label-sm text-ink-2"
            style={{ height: area }}
          >
            {labels.empty(unit)}
          </div>
        ) : (
          <LayoutGroup id={scope}>
            <div
              role="group"
              aria-label={labels.group(
                title,
                views.find((entry) => entry.value === current)?.label ?? current,
              )}
              className="relative"
              style={{ height: area }}
            >
              {current === 'list' && <List {...shared} />}
              {current === 'bars' && <Bars {...shared} />}
              {current === 'change' && <Change {...shared} />}
            </div>
          </LayoutGroup>
        )}
      </div>
    </div>
  )
}

function Hit({
  item,
  shared,
  className,
  style,
  children,
}: {
  item: BreakdownItem
  shared: Shared
  className: string
  style?: CSSProperties
  children: ReactNode
}) {
  const on = shared.focused === item.id
  const acts = shared.act !== undefined && item.id !== OTHER
  return (
    <button
      type="button"
      data-hit=""
      data-on={on ? '' : undefined}
      aria-pressed={acts ? undefined : on}
      aria-label={`${item.label}, ${shared.format(item.value)}, ${shared.share(item.value)}`}
      {...shared.hit(item)}
      className={cn(
        'group rounded-control text-left [-webkit-tap-highlight-color:transparent]',
        acts ? 'cursor-pointer' : 'cursor-default',
        className,
      )}
      style={style}
    >
      {children}
    </button>
  )
}

/**
 * The tile behind a row's label, the bar in the bars view, the change bar: one shape that morphs
 * between them. The row being read turns to ink.
 */
function Shape({
  item,
  index,
  shared,
  color,
  outlined = false,
}: {
  item: BreakdownItem
  index: number
  shared: Shared
  color: string
  /** Drawn as an outline, for a fall on the flood surface, where green and red are both white. */
  outlined?: boolean
}) {
  const on = shared.focused === item.id
  return (
    <motion.span
      aria-hidden="true"
      layoutId={`${shared.scope}-shape-${item.id}`}
      transition={shared.move(index)}
      className={cn(
        'absolute inset-0 transition-[background-color] duration-fast ease-standard motion-reduce:transition-none',
        outlined && !on && 'inset-ring-2 inset-ring-ink-2',
      )}
      style={{
        borderRadius: TILE_RADIUS,
        backgroundColor: on ? 'var(--ink)' : outlined ? 'transparent' : color,
      }}
    />
  )
}

function Icon({ item, index, shared }: { item: BreakdownItem; index: number; shared: Shared }) {
  return (
    <motion.span
      aria-hidden="true"
      layout="position"
      layoutId={`${shared.scope}-icon-${item.id}`}
      transition={shared.move(index)}
      className="relative grid size-5.5 shrink-0 place-items-center rounded-chip bg-surface text-ink-2 inset-ring inset-ring-line [&_svg]:size-3.5"
    >
      {item.icon}
    </motion.span>
  )
}

function Value({
  item,
  index,
  shared,
  value,
  text,
  className,
}: {
  item: BreakdownItem
  index: number
  shared: Shared
  value: number
  text: string
  className?: string
}) {
  return (
    <motion.span
      aria-hidden="true"
      layout="position"
      layoutId={`${shared.scope}-value-${item.id}`}
      transition={shared.move(index)}
      className={cn('relative flex shrink-0 items-center whitespace-nowrap', className)}
    >
      <RollingNumber value={value} text={text} />
    </motion.span>
  )
}

function List(shared: Shared) {
  const { items, max, ramp, focused, format, move, reduced, signed } = shared
  const changes = items.some((item) => item.change !== undefined)
  return (
    // The rows share their columns, so every tile is measured on the same width and only its label can lie across it.
    <div
      className={cn(
        'grid content-start gap-x-2.5',
        changes
          ? 'grid-cols-[auto_minmax(0,1fr)_auto_auto]'
          : 'grid-cols-[auto_minmax(0,1fr)_auto]',
      )}
      style={{ rowGap: GAP }}
    >
      {items.map((item, index) => {
        const share = (item.value / max) * 100
        const text = focused === item.id ? '--surface' : '--on-ramp'
        return (
          <Hit
            key={item.id}
            item={item}
            shared={shared}
            className="col-span-full grid grid-cols-subgrid items-center"
            style={{ height: ROW }}
          >
            <Icon item={item} index={index} shared={shared} />
            <span className="relative flex h-full min-w-0 items-center">
              <span className="absolute inset-y-0 left-0 min-w-1.5" style={{ width: `${share}%` }}>
                <Shape
                  item={item}
                  index={index}
                  shared={shared}
                  color={rampColor(rampShare(item.value, ramp))}
                />
              </span>
              {/* The label turns from the tile's text to ink at the tile's end, on the spring the tile moves on. */}
              <motion.span
                aria-hidden="true"
                layout="position"
                layoutId={`${shared.scope}-label-${item.id}`}
                transition={move(index)}
                initial={{ opacity: 0, '--fill': share }}
                animate={{ opacity: 1, '--fill': share }}
                className="relative min-w-0 flex-1 truncate bg-clip-text px-2.5 py-1 text-label font-medium [-webkit-text-fill-color:transparent]"
                style={{
                  backgroundImage: splitText(`var(${text})`),
                }}
              >
                {item.label}
              </motion.span>
            </span>
            {item.change !== undefined && (
              <motion.span
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{
                  duration: reduced ? 0 : duration.fast,
                  // After the rows settle, so the change never rides along with a moving tile.
                  delay: reduced ? 0 : 0.18 + index * stagger.item,
                }}
                className={cn(
                  'text-right text-caption tabular-nums max-[340px]:hidden',
                  trend(item.change),
                )}
              >
                {signed(item.change)}
              </motion.span>
            )}
            <Value
              item={item}
              index={index}
              shared={shared}
              value={item.value}
              text={format(item.value)}
              className={cn(
                'justify-end text-label font-semibold text-ink',
                changes ? 'col-start-4' : 'col-start-3',
              )}
            />
          </Hit>
        )
      })}
    </div>
  )
}

function Bars(shared: Shared) {
  const { items, max, ramp, area, share } = shared
  // Room above each bar for its share and below it for the icon.
  const tall = area - 58
  return (
    <div className="flex h-full items-end gap-1">
      {items.map((item, index) => (
        <Hit
          key={item.id}
          item={item}
          shared={shared}
          className="relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
        >
          <Value
            item={item}
            index={index}
            shared={shared}
            value={item.value}
            text={share(item.value)}
            className="text-xs font-semibold text-ink"
          />
          <span
            className="relative block w-full"
            style={{ height: Math.max(8, (item.value / max) * tall) }}
          >
            <Shape
              item={item}
              index={index}
              shared={shared}
              color={rampColor(rampShare(item.value, ramp))}
            />
          </span>
          <Icon item={item} index={index} shared={shared} />
        </Hit>
      ))}
    </div>
  )
}

function Change(shared: Shared) {
  const { items, signed, flood } = shared
  const rows = items.toSorted((a, b) => (b.change ?? 0) - (a.change ?? 0))
  const up = Math.max(0, ...rows.map((row) => row.change ?? 0))
  const down = Math.max(0, ...rows.map((row) => -(row.change ?? 0)))
  // The axis sits left of centre when anything shrank, and each side keeps room for its label.
  const room = 0.24
  const axis = down ? 0.36 : 0
  const scale = Math.max(up / (1 - axis - room), down ? down / (axis - room) : 0, 1)
  return (
    <div className="flex h-full flex-col" style={{ gap: GAP }}>
      {rows.map((item, index) => {
        const value = item.change ?? 0
        const width = Math.max((Math.abs(value) / scale) * 100, 1.5)
        const grew = value >= 0
        const at = `${axis * 100}%`
        const from = `${(1 - axis) * 100}%`
        return (
          <Hit
            key={item.id}
            item={item}
            shared={shared}
            className="relative flex shrink-0 items-center gap-2.5 px-1.5"
            style={{ height: ROW }}
          >
            <Icon item={item} index={index} shared={shared} />
            <span className="relative h-full min-w-0 flex-1">
              <span
                aria-hidden="true"
                className="absolute -inset-y-0.5 w-px bg-line-strong"
                style={{ left: at }}
              />
              <span
                className="absolute inset-y-0.5"
                style={
                  grew ? { left: at, width: `${width}%` } : { right: from, width: `${width}%` }
                }
              >
                <Shape
                  item={item}
                  index={index}
                  shared={shared}
                  color={
                    item.change === undefined
                      ? 'var(--line-strong)'
                      : grew
                        ? 'var(--green)'
                        : 'var(--red)'
                  }
                  outlined={flood && !grew}
                />
              </span>
              <span
                className="absolute inset-y-0 flex items-center"
                style={
                  grew
                    ? { left: `calc(${axis * 100 + width}% + 6px)` }
                    : { right: `calc(${(1 - axis) * 100 + width}% + 6px)` }
                }
              >
                <Value
                  item={item}
                  index={index}
                  shared={shared}
                  value={value}
                  text={item.change === undefined ? '–' : signed(value)}
                  className={cn(
                    'text-xs font-medium tabular-nums',
                    item.change === undefined ? 'text-ink-2' : trend(value),
                  )}
                />
              </span>
            </span>
          </Hit>
        )
      })}
    </div>
  )
}

export default BreakdownCard
