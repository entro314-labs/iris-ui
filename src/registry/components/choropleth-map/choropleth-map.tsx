'use client'

import { Minus, Plus, RotateCcw } from 'lucide-react'
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import { useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'

import { AmbientLight } from '@/lib/aurora'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

import { WORLD_HEIGHT, WORLD_SHAPES, WORLD_WIDTH } from './world'

export interface ChoroplethMapDatum {
  /** The country's ISO 3166-1 alpha-2 code, such as "GR". */
  id: string
  value: number
}

/** The words the map draws and reads out, for a language other than English. */
export interface ChoroplethMapLabels {
  zoomIn: string
  zoomOut: string
  reset: string
  /** Told once when the map takes focus. */
  keys: string
  /** Read out for a country with no value. */
  noData: string
  /** Header of the first column of the hidden table. */
  country: string
}

const DEFAULT_LABELS: ChoroplethMapLabels = {
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  reset: 'Reset zoom',
  keys: 'Use the arrow keys to read each country with data, from the largest value. Plus and minus zoom.',
  noData: 'No data',
  country: 'Country',
}

/**
 * Use a choropleth map for one measure by country, such as visitors by country, when where the
 * values are matters as much as their order.
 */
export interface ChoroplethMapProps {
  /** One value per country. Countries left out are drawn without a tint. */
  data: ChoroplethMapDatum[]
  /** What is measured, such as "Visitors by country". Names the map. */
  label: string
  /** Unit after each value, such as "visitors". */
  unit?: string
  /**
   * BCP 47 language tag of country names and the default number format. Names come from the
   * browser's own list, so they follow the language without a table. "en-US" by default.
   */
  locale?: string
  formatValue?: (value: number) => string
  /** The values at the two ends of the color ramp. Defaults to zero and the largest value. */
  domain?: [number, number]
  /** The ramp from the low end to the high end under the map. */
  legend?: boolean
  /**
   * The visually hidden table of every country and value, for screen readers. Turn it off only when
   * the page shows the same numbers in a table of its own, so they are not read twice.
   */
  dataTable?: boolean
  labels?: Partial<ChoroplethMapLabels>
  className?: string
}

const { spring, duration, ease } = motionTokens
const MAX_ZOOM = 8,
  ZOOM_STEP = 1.6
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
/** Where a shape's outline starts, in map units: its reveal waits by how far east it lies. */
const startX = (d: string) => Number(/^M(-?[\d.]+)/.exec(d)?.[1] ?? 0)
const LEGEND_STEPS = [0, 0.25, 0.5, 0.75, 1]

/** As in HeatGrid: any value above the low end takes a visible tint. */
function shareOf(value: number, [low, high]: [number, number]) {
  if (value <= low || high <= low) return 0
  return 0.12 + 0.88 * clamp((value - low) / (high - low), 0, 1)
}
const heat = (share: number) =>
  share === 0
    ? 'var(--map-0)'
    : `color-mix(in oklab, var(--accent) ${Math.round(share * 100)}%, var(--map-0))`
/** As in HeatGrid: a swatch lit from its top-left corner, the more the higher its value. */
const sheen = (share: number) =>
  share === 0
    ? 'none'
    : `radial-gradient(120% 90% at 30% 0%, color-mix(in oklab, white ${Math.round(share * 18)}%, transparent), transparent 70%)`
/** How much a country glows, from 0 to 1: only the upper part of the ramp does. */
const glowOf = (share: number) => clamp((share - 0.3) / 0.7, 0, 1)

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

interface Tip {
  id: string
  name: string
  value: string
  x: number
  y: number
}

export function ChoroplethMap({
  data,
  label,
  unit = '',
  locale = 'en-US',
  formatValue,
  domain,
  legend = true,
  dataTable = true,
  labels: labelsProp,
  className,
}: ChoroplethMapProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  const reduced = useReducedMotionSafe()
  const id = useId()
  // SVG ids are referenced from url(#…), so they keep to letters, digits and dashes.
  const uid = `cm${id.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const rootRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const inView = useInView(rootRef, { once: true, amount: 0.25 })
  const suffix = unit ? ` ${unit}` : ''
  const number = useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }),
    [locale],
  )
  const format = formatValue ?? ((value: number) => number.format(value))
  const names = useMemo(() => {
    const display = new Intl.DisplayNames([locale], { type: 'region', fallback: 'none' })
    return (code: string, fallback: string) => {
      try {
        return display.of(code) ?? fallback
      } catch {
        return fallback
      }
    }
  }, [locale])

  const values = useMemo(
    () => new Map(data.map((item) => [item.id.toUpperCase(), item.value])),
    [data],
  )
  const peak = data.reduce((max, item) => Math.max(max, item.value), 0)
  const range: [number, number] = domain ?? [0, peak]
  /** The countries with data, largest first: the keyboard reads them in this order. */
  const ranked = useMemo(
    () =>
      data
        .map((item) => {
          const code = item.id.toUpperCase()
          const shape = WORLD_SHAPES.find((candidate) => candidate.id === code)
          return {
            id: code,
            value: item.value,
            name: names(code, shape?.name ?? code),
            drawn: !!shape,
          }
        })
        .toSorted((a, b) => b.value - a.value),
    [data, names],
  )
  const drawn = ranked.filter((item) => item.drawn)

  // Zoom and pan move the viewBox on springs: k is the zoom, x and y the view's top-left corner.
  const vk = useMotionValue(1),
    vx = useMotionValue(0),
    vy = useMotionValue(0)
  const [zoom, setZoom] = useState(1)
  const viewBox = useTransform(
    () =>
      `${vx.get().toFixed(2)} ${vy.get().toFixed(2)} ${(WORLD_WIDTH / vk.get()).toFixed(2)} ${(WORLD_HEIGHT / vk.get()).toFixed(2)}`,
  )
  const view = (k: number, cx: number, cy: number) => {
    const w = WORLD_WIDTH / k,
      h = WORLD_HEIGHT / k
    return {
      k,
      x: clamp(cx - w / 2, 0, WORLD_WIDTH - w),
      y: clamp(cy - h / 2, 0, WORLD_HEIGHT - h),
    }
  }
  const moveTo = (next: { k: number; x: number; y: number }) => {
    setZoom(next.k)
    if (reduced) {
      vk.jump(next.k)
      vx.jump(next.x)
      vy.jump(next.y)
      return
    }
    animate(vk, next.k, spring.smooth)
    animate(vx, next.x, spring.smooth)
    animate(vy, next.y, spring.smooth)
  }
  const centre = () => ({
    cx: vx.get() + WORLD_WIDTH / vk.get() / 2,
    cy: vy.get() + WORLD_HEIGHT / vk.get() / 2,
  })
  const zoomBy = (factor: number) => {
    const { cx, cy } = centre()
    moveTo(view(clamp(vk.get() * factor, 1, MAX_ZOOM), cx, cy))
  }

  // The readout: the country under the pointer, else the one the keyboard is on.
  const [pointed, setPointed] = useState<Tip | null>(null)
  const [cursor, setCursor] = useState<number | null>(null)
  const keyed = cursor === null ? null : drawn[cursor]
  const tipX = useMotionValue(0),
    tipY = useMotionValue(0)
  const [shownTip, setShownTip] = useState<Tip | null>(null)
  const place = (next: Tip, glide: boolean) => {
    if (glide && !reduced) {
      animate(tipX, next.x, spring.snappy)
      animate(tipY, next.y, spring.snappy)
    } else {
      tipX.jump(next.x)
      tipY.jump(next.y)
    }
  }
  const tipFor = (code: string, x: number, y: number): Tip => {
    const value = values.get(code)
    const shape = WORLD_SHAPES.find((candidate) => candidate.id === code)
    return {
      id: code,
      name: names(code, shape?.name ?? code),
      value: value === undefined ? labels.noData : `${format(value)}${suffix}`,
      x,
      y,
    }
  }
  const active = pointed?.id ?? keyed?.id ?? null
  const open = pointed !== null || keyed !== null

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const root = rootRef.current
    if (!root || drag.current) return
    const box = root.getBoundingClientRect()
    const x = event.clientX - box.left,
      y = event.clientY - box.top
    const code = event.target instanceof SVGPathElement ? (event.target.dataset.id ?? null) : null
    if (!code) {
      setPointed(null)
      return
    }
    const next = tipFor(code, x, y)
    place(next, false)
    if (code !== pointed?.id) {
      setPointed(next)
      setShownTip(next)
    }
  }

  // Dragging pans the zoomed map; a press that does not move leaves the readout where it is.
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null)
  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (zoom <= 1) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, y: event.clientY, vx: vx.get(), vy: vy.get(), moved: false }
  }
  const onDrag = (event: PointerEvent<SVGSVGElement>) => {
    const start = drag.current,
      svg = svgRef.current
    if (!start || !svg) {
      onPointerMove(event)
      return
    }
    const units = WORLD_WIDTH / vk.get() / svg.getBoundingClientRect().width
    const dx = (event.clientX - start.x) * units,
      dy = (event.clientY - start.y) * units
    if (Math.abs(dx) + Math.abs(dy) > 1) start.moved = true
    if (start.moved) setPointed(null)
    vx.jump(clamp(start.vx - dx, 0, WORLD_WIDTH - WORLD_WIDTH / vk.get()))
    vy.jump(clamp(start.vy - dy, 0, WORLD_HEIGHT - WORLD_HEIGHT / vk.get()))
  }
  const endDrag = () => {
    drag.current = null
  }

  /**
   * Puts the keyboard on a ranked country: the bubble moves to it, and a zoomed map pans to show
   * it.
   */
  const keyTo = (index: number) => {
    const next = drawn[index]
    const path = next && svgRef.current?.querySelector<SVGPathElement>(`[data-id="${next.id}"]`)
    const root = rootRef.current
    setCursor(next ? index : null)
    if (!next || !path || !root) return
    if (vk.get() > 1) {
      const box = path.getBBox()
      moveTo(view(vk.get(), box.x + box.width / 2, box.y + box.height / 2))
    }
    // Measured once the pan has started, from where the country will be.
    requestAnimationFrame(() => {
      const outer = root.getBoundingClientRect(),
        rect = path.getBoundingClientRect()
      const tip = tipFor(
        next.id,
        rect.left - outer.left + rect.width / 2,
        rect.top - outer.top + rect.height / 2,
      )
      place(tip, keyed !== null)
      setShownTip(tip)
    })
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const last = drawn.length - 1
    const from = cursor ?? -1
    const moves: Partial<Record<string, number>> = {
      ArrowRight: from + 1,
      ArrowDown: from + 1,
      ArrowLeft: from - 1,
      ArrowUp: from - 1,
      Home: 0,
      End: last,
    }
    const next = moves[event.key]
    if (next !== undefined && last >= 0) {
      event.preventDefault()
      keyTo(clamp(next, 0, last))
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault()
      zoomBy(ZOOM_STEP)
    } else if (event.key === '-') {
      event.preventDefault()
      zoomBy(1 / ZOOM_STEP)
    } else if (event.key === 'Escape' && cursor !== null) {
      event.preventDefault()
      setCursor(null)
    }
  }

  const shown = inView || reduced
  /** The countries with data, drawn again for their glow beneath and their light above. */
  const litShapes = WORLD_SHAPES.flatMap((shape) => {
    const value = shape.id ? values.get(shape.id) : undefined
    const share = value === undefined ? 0 : shareOf(value, range)
    return share > 0 && shape.id ? [{ shape: { id: shape.id, d: shape.d }, share }] : []
  })
  const valueText = keyed
    ? `${keyed.name}: ${format(keyed.value)}${suffix}, ${cursor! + 1} of ${drawn.length}`
    : label
  const activeShape = active ? WORLD_SHAPES.find((shape) => shape.id === active) : undefined
  const controlClass =
    'grid size-8 place-items-center rounded-[calc(var(--radius-control)-4px)] text-ink-2 transition-colors duration-fast ease-standard outline-none hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-40'

  return (
    <div
      ref={rootRef}
      className={cn(
        // The glow is subtle on a light surface and stronger on a dark one.
        'relative grid min-w-0 gap-3 text-ink [--aurora-glow:45%] [--map-0:color-mix(in_oklab,var(--ink)_7%,var(--surface))] dark:[--aurora-glow:100%]',
        className,
      )}
    >
      {/* The zoom controls sit beside the map, not inside it, so they are not part of the slider and their shadow is not clipped. */}
      <div className="relative min-w-0">
        <div
          className="relative isolate overflow-hidden rounded-control outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          style={{ aspectRatio: `${WORLD_WIDTH} / ${WORLD_HEIGHT}` }}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-describedby={`${id}-keys`}
          aria-orientation="horizontal"
          aria-valuemin={Math.min(1, drawn.length)}
          aria-valuemax={drawn.length}
          aria-valuenow={cursor === null ? Math.min(1, drawn.length) : cursor + 1}
          aria-valuetext={valueText}
          onKeyDown={onKeyDown}
          onBlur={() => setCursor(null)}
        >
          <AmbientLight hues={['var(--accent)']} className="-z-1" />
          <motion.svg
            ref={svgRef}
            className={cn(
              'block size-full touch-pan-y select-none',
              zoom > 1 && 'cursor-grab touch-none active:cursor-grabbing',
            )}
            viewBox={viewBox}
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
            onPointerMove={onDrag}
            onPointerDown={onPointerDown}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onPointerLeave={(event) => {
              if (event.pointerType === 'mouse' && !drag.current) setPointed(null)
            }}
          >
            <defs>
              {/* The blur runs over the whole world rather than each shape's box, so a small country's glow is never cut square. It thins as the map zooms, so the glow keeps its size on screen. */}
              <filter
                id={`${uid}-glow`}
                filterUnits="userSpaceOnUse"
                x={-40}
                y={-40}
                width={WORLD_WIDTH + 80}
                height={WORLD_HEIGHT + 80}
              >
                <feGaussianBlur stdDeviation={5 / zoom} />
              </filter>
              <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="0" y2="1">
                <stop offset={0} stopColor="white" stopOpacity={0.24} />
                <stop offset={0.65} stopColor="white" stopOpacity={0} />
              </linearGradient>
              <mask
                id={`${uid}-unlit`}
                maskUnits="userSpaceOnUse"
                x={-40}
                y={-40}
                width={WORLD_WIDTH + 80}
                height={WORLD_HEIGHT + 80}
              >
                <rect
                  x={-40}
                  y={-40}
                  width={WORLD_WIDTH + 80}
                  height={WORLD_HEIGHT + 80}
                  fill="white"
                />
                {litShapes.map(({ shape }) => (
                  <path key={shape.id} d={shape.d} fill="black" />
                ))}
              </mask>
            </defs>
            {/* Aurora: the countries with data glow over the sea and the empty land around them, but never over a lit neighbour (the mask cuts them out), and light falls on each from above, the more the higher its value. Every country stays one element, so its fill always transitions. */}
            <g className="group/map" data-reveal={shown ? 'shown' : 'hidden'}>
              {WORLD_SHAPES.map((shape) => {
                const value = shape.id ? values.get(shape.id) : undefined
                const share = value === undefined ? 0 : shareOf(value, range)
                return (
                  <path
                    key={shape.id ?? shape.name}
                    d={shape.d}
                    data-id={shape.id ?? undefined}
                    className={cn(
                      // tokens-allow: the 420ms fill sweep is the reveal's west-to-east choreography
                      'stroke-surface [stroke-width:0.6] [transition:fill_420ms_var(--ease-standard)_var(--delay)] [vector-effect:non-scaling-stroke] group-data-[reveal=hidden]/map:fill-(--map-0) motion-reduce:[transition:fill_var(--duration-fast)_var(--ease-standard)]',
                      shape.id && 'cursor-pointer',
                    )}
                    style={
                      {
                        '--delay': `${((startX(shape.d) / WORLD_WIDTH) * 0.36).toFixed(3)}s`,
                        fill: heat(share),
                      } as CSSProperties
                    }
                  />
                )
              })}
              <g
                className="pointer-events-none [transition:opacity_var(--duration-considered)_var(--ease-standard)] motion-reduce:transition-none"
                mask={`url(#${uid}-unlit)`}
                style={{ opacity: shown ? 1 : 0 }}
              >
                <g
                  filter={`url(#${uid}-glow)`}
                  style={{ opacity: 'calc(var(--aurora-glow) * 0.6)' }}
                >
                  {litShapes.map(({ shape, share }) => (
                    <path
                      key={shape.id}
                      d={shape.d}
                      style={{ fill: 'var(--accent)' }}
                      fillOpacity={glowOf(share)}
                    />
                  ))}
                </g>
              </g>
              <g
                className="pointer-events-none [transition:opacity_var(--duration-considered)_var(--ease-standard)] motion-reduce:transition-none"
                style={{ opacity: shown ? 1 : 0 }}
              >
                {litShapes.map(({ shape, share }) => (
                  <path key={shape.id} d={shape.d} fill={`url(#${uid}-sheen)`} opacity={share} />
                ))}
              </g>
            </g>
            {/* The country read out is drawn again on top, so its outline is never hidden under a neighbour's, with a soft halo of light around it. */}
            {activeShape && (
              <>
                <path
                  d={activeShape.d}
                  className="pointer-events-none fill-none stroke-accent"
                  filter={`url(#${uid}-glow)`}
                  strokeWidth={4 / zoom}
                  style={{ opacity: 'calc(var(--aurora-glow) * 0.65)' }}
                />
                <path
                  d={activeShape.d}
                  className="pointer-events-none fill-none stroke-ink [stroke-width:1.5] [vector-effect:non-scaling-stroke]"
                />
              </>
            )}
          </motion.svg>
        </div>

        <div className="absolute bottom-2 left-2 grid gap-0.5 rounded-control border border-line bg-surface p-0.5 shadow-floating">
          <button
            type="button"
            className={controlClass}
            aria-label={labels.zoomIn}
            disabled={zoom >= MAX_ZOOM}
            onClick={() => zoomBy(ZOOM_STEP)}
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={controlClass}
            aria-label={labels.zoomOut}
            disabled={zoom <= 1}
            onClick={() => zoomBy(1 / ZOOM_STEP)}
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <AnimatePresence initial={false}>
            {zoom > 1 && (
              <motion.button
                type="button"
                className={controlClass}
                aria-label={labels.reset}
                onClick={() => moveTo({ k: 1, x: 0, y: 0 })}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={reduced ? { duration: 0 } : spring.snappy}
              >
                <RotateCcw className="size-4" aria-hidden="true" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
      <span id={`${id}-keys`} className="sr-only">
        {labels.keys}
      </span>

      {legend && (
        <div
          className="flex items-center justify-end gap-2 text-xs leading-none text-ink-3 tabular-nums"
          aria-hidden="true"
        >
          <span>{format(range[0])}</span>
          <span className="flex gap-[3px]">
            {LEGEND_STEPS.map((step) => (
              <span
                key={step}
                className="size-[11px] rounded-mark"
                style={{
                  backgroundColor: heat(step === 0 ? 0 : 0.12 + 0.88 * step),
                  backgroundImage: sheen(step === 0 ? 0 : 0.12 + 0.88 * step),
                }}
              />
            ))}
          </span>
          <span>
            {format(range[1])}
            {suffix}
          </span>
        </div>
      )}

      {/* One bubble for the whole map: it follows the pointer, and glides between countries read from the keyboard. */}
      <motion.div
        className="pointer-events-none absolute top-0 left-0 z-5 size-0"
        style={{ x: tipX, y: tipY }}
        aria-hidden="true"
      >
        <motion.div
          className="absolute bottom-3 left-0 block origin-bottom rounded-control border border-tooltip-border bg-tooltip-bg px-3 pt-[7px] pb-2 whitespace-nowrap text-tooltip-fg shadow-floating will-change-[transform,opacity]"
          style={{ x: '-50%' }}
          initial={false}
          animate={open ? { opacity: 1, scale: 1 } : { opacity: 0, scale: reduced ? 1 : 0.96 }}
          transition={
            open
              ? { ...spring.snappy, opacity: { duration: duration.fast, ease: [...ease.enter] } }
              : { duration: duration.instant, ease: [...ease.standard] }
          }
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {shownTip && (
              <motion.span
                key={shownTip.id}
                className="grid"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: duration.fast } }}
                exit={{ opacity: 0, transition: { duration: duration.instant } }}
              >
                <span className="text-sm leading-snug font-medium tabular-nums">
                  {shownTip.value}
                </span>
                <span className="text-xs leading-snug text-tooltip-muted">{shownTip.name}</span>
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>

      {dataTable && (
        <div className="sr-only">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">{labels.country}</th>
                <th scope="col">{label}</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((item) => (
                <tr key={item.id}>
                  <th scope="row">{item.name}</th>
                  <td>
                    {format(item.value)}
                    {suffix}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default ChoroplethMap
