'use client'

import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
} from 'motion/react'
import type { Variants } from 'motion/react'
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type { CSSProperties, FocusEvent, KeyboardEvent, PointerEvent, ReactNode } from 'react'

import { AmbientLight } from '@/lib/aurora'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export type ActivityHeatmapView = 'grid' | 'terrain'

export interface ActivityDay {
  /** Calendar day as YYYY-MM-DD. */
  date: string
  count: number
}

/**
 * A contribution style calendar: one square per day, weeks as columns, with four accent tints for
 * how busy a day was. Use it when rhythm, streaks, and quiet weeks matter more than exact
 * comparisons; use a bar chart when the exact comparison is the point. Cells wave in once on view,
 * a tooltip glides between cells on hover or keyboard focus, and a new range recolors the grid in a
 * sweep instead of redrawing it. Arrow keys move by day and week, Enter selects. An optional
 * terrain view raises each day into a column as tall as its count.
 */
export interface ActivityHeatmapProps {
  /** One entry per day, oldest first. Days missing inside the range count as zero. */
  days: ActivityDay[]
  /** Accessible name for the grid, such as "Contributions in 2025". */
  label: string
  /** Finishes the summary line: "1,284 contributions in {period}". */
  period: string
  /** Nouns for the count. */
  unit?: { one: string; other: string }
  /**
   * Upper bounds for levels one to three; anything above the last is level four. Defaults to
   * quarters of the busiest day.
   */
  thresholds?: [number, number, number]
  weekStartsOn?: 0 | 1
  selectedDate?: string | null
  onSelectDate?: (date: string) => void
  /** Controls beside the summary, such as a range switch or a view switch. */
  actions?: ReactNode
  /**
   * How the days are drawn: the flat grid, or a terrain where each day is a column as tall as its
   * count, which tilts up in a wave and orbits under a drag. Controlled; pair with `onViewChange`.
   */
  view?: ActivityHeatmapView
  /** The starting view when `view` is not controlled. */
  defaultView?: ActivityHeatmapView
  /** Called when a drag on the terrain is thrown flat, asking for the grid. */
  onViewChange?: (view: ActivityHeatmapView) => void
  /** Formatting locale. Fixed by default so server and client render the same labels. */
  locale?: string
  className?: string
}

interface Model {
  start: number
  length: number
  lead: number
  weeks: number
  total: number
  counts: number[]
  levels: number[]
  thresholds: [number, number, number]
  months: Array<{ month: number; col: number; label: string }>
  /** How many days in the range sit at each level. */
  perLevel: number[]
}
interface Tip {
  key: string
  primary: string
  secondary: string
  value: number
  anchor: HTMLElement
}
/**
 * How the tooltip text changes: rolls up or down with the count, crossfades on a tie, or appears at
 * once when the bubble opens.
 */
type Change = 1 | -1 | 0 | 'instant'

const DAY = 86_400_000
const LEVELS = [0, 1, 2, 3, 4] as const
/** Splits text into user-perceived characters, so a digit or letter never splits into code points. */
const graphemes = (text: string) =>
  Array.from(new Intl.Segmenter().segment(text), (part) => part.segment)
/**
 * Levels are tints of the accent over a neutral empty square, so the grid follows the selected
 * accent and both themes.
 */
const levelColors =
  '[--level-0:color-mix(in_oklab,var(--ink)_6.5%,var(--surface))] [--level-1:color-mix(in_oklab,var(--accent)_26%,var(--level-0))] [--level-2:color-mix(in_oklab,var(--accent)_50%,var(--level-0))] [--level-3:color-mix(in_oklab,var(--accent)_76%,var(--level-0))] [--level-4:var(--accent)]'
/**
 * Aurora: each level is lit from its top-left corner, the more the busier, and the two busiest
 * levels glow softly from beneath the grid (a pseudo-element under every square, so no glow is
 * drawn over a neighbour). Empty days take no light and recede into the surface.
 */
const levelLight = [
  '',
  'bg-[radial-gradient(120%_90%_at_30%_0%,color-mix(in_oklab,white_5%,transparent),transparent_70%)]',
  'bg-[radial-gradient(120%_90%_at_30%_0%,color-mix(in_oklab,white_9%,transparent),transparent_70%)]',
  'bg-[radial-gradient(120%_90%_at_30%_0%,color-mix(in_oklab,white_14%,transparent),transparent_70%)] before:shadow-[0_0_4px_color-mix(in_oklab,var(--accent)_calc(var(--aurora-glow)*0.4),transparent)]',
  'bg-[radial-gradient(120%_90%_at_30%_0%,color-mix(in_oklab,white_19%,transparent),transparent_70%)] before:shadow-[0_0_6px_1px_color-mix(in_oklab,var(--accent)_calc(var(--aurora-glow)*0.6),transparent)]',
]
/**
 * One square per day. The wave delay rides a custom property so a reveal and a recolor sweep the
 * same diagonal. Before the reveal the squares wait small and transparent; a highlighted level
 * keeps full opacity and the rest step back.
 */
const cellBase =
  // tokens-allow: the 320ms recolor and 360ms reveal are the diagonal wave's choreography
  'block size-(--cell) flex-none cursor-default rounded-[calc(var(--cell)*0.28)] outline-[1.5px] outline-offset-1 outline-transparent outline-solid [-webkit-tap-highlight-color:transparent] [--delay:var(--wave)] group-data-[direction=back]/grid:[--delay:var(--wave-back)] [transition:background-color_320ms_var(--ease-standard)_var(--delay),transform_var(--duration-spring)_var(--ease-spring)_var(--delay),opacity_var(--duration-fast)_var(--ease-standard)] group-data-[reveal=revealing]/grid:[transition:background-color_320ms_var(--ease-standard)_var(--delay),transform_var(--duration-spring)_var(--ease-spring)_var(--delay),opacity_360ms_var(--ease-enter)_var(--delay)] motion-reduce:not-group-data-[reveal=hidden]/grid:[transition:background-color_var(--duration-fast)_var(--ease-standard),opacity_var(--duration-fast)_var(--ease-standard)] group-data-[reveal=hidden]/grid:[transition:none] before:[transition:box-shadow_320ms_var(--ease-standard)_var(--delay)] motion-reduce:before:[transition:none]'
/** Days outside the range shrink away in the sweep and grow back when a range needs them. */
const emptyCell = `${cellBase} bg-(--level-0) transform-[scale(0)] group-data-[reveal=hidden]/grid:opacity-0 motion-reduce:transform-none motion-reduce:opacity-0`
const dayCell = [
  'bg-(--level-0) group-data-highlight/grid:not-group-data-[highlight=0]/grid:opacity-20',
  'bg-(--level-1) group-data-highlight/grid:not-group-data-[highlight=1]/grid:opacity-20',
  'bg-(--level-2) group-data-highlight/grid:not-group-data-[highlight=2]/grid:opacity-20',
  'bg-(--level-3) group-data-highlight/grid:not-group-data-[highlight=3]/grid:opacity-20',
  'bg-(--level-4) group-data-highlight/grid:not-group-data-[highlight=4]/grid:opacity-20',
].map(
  (level, at) =>
    // The day read out takes a soft halo of light over its neighbours.
    `${cellBase} ${level} ${levelLight[at]} relative before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:rounded-[inherit] before:content-[''] hover:z-1 hover:shadow-[0_0_0_2.5px_color-mix(in_oklab,var(--accent)_22%,transparent),0_0_10px_color-mix(in_oklab,var(--accent)_calc(var(--aurora-glow)*0.5),transparent)] focus-visible:z-1 focus-visible:shadow-[0_0_0_2.5px_color-mix(in_oklab,var(--accent)_22%,transparent),0_0_10px_color-mix(in_oklab,var(--accent)_calc(var(--aurora-glow)*0.5),transparent)] hover:outline-[color-mix(in_oklab,var(--ink)_45%,transparent)] group-data-[reveal=hidden]/grid:transform-[scale(.5)] not-group-data-highlight/grid:group-data-[reveal=hidden]/grid:opacity-0 motion-reduce:transform-none`,
)
/** The visible square stays the size of a day while the button keeps a comfortable target around it. */
const swatchBase =
  "relative grid h-5 w-[15px] cursor-pointer place-items-center rounded-chip border-0 bg-transparent p-0 [-webkit-tap-highlight-color:transparent] before:size-[11px] before:rounded-mark before:content-[''] aria-pressed:shadow-[inset_0_0_0_1.5px_var(--ink)]"
const swatchLevel = [
  'before:bg-(--level-0)',
  'before:bg-(--level-1) before:bg-[radial-gradient(120%_90%_at_30%_0%,color-mix(in_oklab,white_5%,transparent),transparent_70%)]',
  'before:bg-(--level-2) before:bg-[radial-gradient(120%_90%_at_30%_0%,color-mix(in_oklab,white_9%,transparent),transparent_70%)]',
  'before:bg-(--level-3) before:bg-[radial-gradient(120%_90%_at_30%_0%,color-mix(in_oklab,white_14%,transparent),transparent_70%)]',
  'before:bg-(--level-4) before:bg-[radial-gradient(120%_90%_at_30%_0%,color-mix(in_oklab,white_19%,transparent),transparent_70%)]',
]
const enter = [...motionTokens.ease.enter] as [number, number, number, number]
const standard = [...motionTokens.ease.standard] as [number, number, number, number]
/**
 * Total wave travel in ms, kept under the system's stagger budget however many weeks the range
 * spans.
 */
const WAVE = 420
const toUtc = (iso: string) => Date.parse(`${iso}T00:00:00Z`)
const toIso = (time: number) => new Date(time).toISOString().slice(0, 10)

function buildModel(
  days: ActivityDay[],
  weekStartsOn: 0 | 1,
  thresholds: [number, number, number] | undefined,
  locale: string,
): Model {
  const dates = days.map((day) => toUtc(day.date)).filter(Number.isFinite)
  const start = dates.length ? Math.min(...dates) : toUtc('2025-01-01')
  const length = dates.length ? Math.round((Math.max(...dates) - start) / DAY) + 1 : 0
  const counts = Array.from({ length }, () => 0)
  days.forEach((day) => {
    const index = Math.round((toUtc(day.date) - start) / DAY)
    if (index >= 0 && index < length) counts[index]! += Math.max(0, day.count)
  })
  const max = counts.reduce((a, b) => Math.max(a, b), 0)
  const bounds =
    thresholds ??
    ([
      Math.max(1, Math.ceil(max * 0.25)),
      Math.max(2, Math.ceil(max * 0.5)),
      Math.max(3, Math.ceil(max * 0.75)),
    ] as [number, number, number])
  const levels = counts.map((count) =>
    count <= 0 ? 0 : count <= bounds[0] ? 1 : count <= bounds[1] ? 2 : count <= bounds[2] ? 3 : 4,
  )
  const lead = (new Date(start).getUTCDay() - weekStartsOn + 7) % 7
  const weeks = Math.ceil((lead + length) / 7)
  const monthName = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' })
  const months: Model['months'] = []
  for (let index = 0; index < length; index++) {
    const date = new Date(start + index * DAY)
    if (index === 0 || date.getUTCDate() === 1)
      months.push({
        month: date.getUTCFullYear() * 12 + date.getUTCMonth(),
        col: Math.floor((lead + index) / 7),
        label: monthName.format(date),
      })
  }
  // A partial first month keeps its label only when there is room before the next one.
  if (months.length > 1 && months[1]!.col - months[0]!.col < 3) months.shift()
  const perLevel = [0, 0, 0, 0, 0]
  levels.forEach((level) => perLevel[level]!++)
  return {
    start,
    length,
    lead,
    weeks,
    total: counts.reduce((a, b) => a + b, 0),
    counts,
    levels,
    thresholds: bounds,
    months,
    perLevel,
  }
}

const CONTRIBUTIONS = { one: 'contribution', other: 'contributions' }
const noun = (count: number, unit: { one: string; other: string }) =>
  count === 1 ? unit.one : unit.other
const noopSubscribe = () => () => {}
/** Reduced motion only after hydration, so the server and the first client render agree. */
function useReducedMotionSafe() {
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  )
  const reduced = useReducedMotion()
  return hydrated && !!reduced
}

const tipText = (reduced: boolean): Variants => ({
  from: (change: Change) =>
    change === 'instant'
      ? { opacity: 1, y: '0em', filter: 'blur(0px)' }
      : reduced
        ? { opacity: 0 }
        : {
            opacity: 0,
            y: `${0.3 * (change || 1)}em`,
            filter: `blur(${change ? motionTokens.blur.soft : motionTokens.blur.subtle}px)`,
          },
  to: { opacity: 1, y: '0em', filter: 'blur(0px)' },
  gone: (change: Change) =>
    change === 'instant' || reduced
      ? { opacity: 0, transition: { duration: 0 } }
      : {
          opacity: 0,
          y: `${-0.3 * (change || 1)}em`,
          filter: `blur(${motionTokens.blur.subtle}px)`,
          transition: { duration: motionTokens.duration.instant, ease: standard },
        },
})

/**
 * A total that rolls digit by digit in the direction it moved. Places keep their identity, so only
 * changed digits turn, and when the number gains or loses a digit the width follows on a spring
 * instead of shifting the sentence in one frame.
 */
function RollingNumber({
  value,
  locale,
  reduced,
}: {
  value: number
  locale: string
  reduced: boolean
}) {
  const [state, setState] = useState({ value, direction: 1 })
  if (state.value !== value) setState({ value, direction: value > state.value ? 1 : -1 })
  const inner = useRef<HTMLSpanElement>(null)
  const width = useMotionValue<number | 'auto'>('auto')
  const armedUntil = useRef(0),
    lastValue = useRef(value)
  useLayoutEffect(() => {
    if (lastValue.current === value) return
    lastValue.current = value
    armedUntil.current = performance.now() + 600
  }, [value])
  useEffect(() => {
    const node = inner.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      const next = node.getBoundingClientRect().width
      if (reduced || width.get() === 'auto' || performance.now() > armedUntil.current)
        width.jump(next)
      else animate(width, next, motionTokens.spring.morph)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [reduced, width])
  const chars = graphemes(new Intl.NumberFormat(locale).format(value))
  const variants: Variants = {
    from: (direction: number) =>
      reduced
        ? { opacity: 0 }
        : { opacity: 0, y: `${0.3 * direction}em`, filter: `blur(${motionTokens.blur.soft}px)` },
    to: { opacity: 1, y: '0em', filter: 'blur(0px)' },
    gone: (direction: number) =>
      reduced
        ? { opacity: 0, transition: { duration: 0 } }
        : {
            opacity: 0,
            y: `${-0.3 * direction}em`,
            filter: `blur(${motionTokens.blur.subtle}px)`,
            transition: { duration: motionTokens.duration.instant, ease: standard },
          },
  }
  return (
    <motion.span
      className="inline-flex justify-end overflow-clip [overflow-clip-margin:.2em]"
      style={{ width }}
      aria-hidden="true"
    >
      <span ref={inner} className="inline-flex flex-none">
        {chars.map((char, index) => {
          const place = chars.length - index
          // Each place is its own window, so a turning digit clips at the line instead of brushing the next line of text.
          return (
            <span
              key={place}
              className="relative inline-flex overflow-clip [overflow-clip-margin:.15em]"
            >
              <AnimatePresence mode="popLayout" initial={false} custom={state.direction}>
                <motion.span
                  key={char}
                  className="inline-block"
                  custom={state.direction}
                  variants={variants}
                  initial="from"
                  animate="to"
                  exit="gone"
                  transition={
                    reduced
                      ? { duration: motionTokens.duration.fast }
                      : {
                          duration: motionTokens.duration.standard,
                          ease: enter,
                          delay: Math.min(place * 0.018, 0.09),
                        }
                  }
                >
                  {char}
                </motion.span>
              </AnimatePresence>
            </span>
          )
        })}
      </span>
    </motion.span>
  )
}

/** A short word that changes rises in from a soft blur while the old one lifts away a little faster. */
function RiseText({
  text,
  reduced,
  children,
}: {
  text: string
  reduced: boolean
  children?: ReactNode
}) {
  return (
    <span className="relative inline-flex" aria-hidden="true">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={text}
          className="inline-block"
          initial={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, y: '0.3em', filter: `blur(${motionTokens.blur.soft}px)` }
          }
          animate={{ opacity: 1, y: '0em', filter: 'blur(0px)' }}
          exit={
            reduced
              ? { opacity: 0, transition: { duration: 0 } }
              : {
                  opacity: 0,
                  y: '-0.3em',
                  filter: `blur(${motionTokens.blur.subtle}px)`,
                  transition: { duration: motionTokens.duration.instant, ease: standard },
                }
          }
          transition={{
            duration: reduced ? motionTokens.duration.fast : motionTokens.duration.standard,
            ease: enter,
          }}
        >
          {children ?? text}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/*
 * The terrain view: the same weeks-by-days board drawn on a canvas, each day a column as tall as
 * its count. The orbit, tilt and bump springs are bespoke physics tuned to the board, so their
 * constants stay literal rather than reading the UI's motion tokens.
 */
const DEG = Math.PI / 180
/** Space between columns, in cells. */
const SEAM = 0.18
/** The busiest day's column, in cells. */
const PEAK = 4.2
/** The resting view: tilted back from looking straight down, and turned a little. */
const PITCH = 56 * DEG
const YAW = 18 * DEG
/** Past these the drag meets rubber-band resistance. */
const YAW_LIMIT = 38 * DEG
const PITCH_LIMIT = 66 * DEG
/** Drag, in radians per px. */
const DRAG_YAW = 0.32 * DEG
const DRAG_PITCH = 0.36 * DEG
/** A flick keeps spinning and slows on this half-life, in seconds. */
const SPIN_HALF_LIFE = 0.16
/** The speed that coasts from square on to the resting turn. */
const SPIN_IN = (YAW * Math.LN2) / SPIN_HALF_LIFE
const PITCH_STIFFNESS = 140
const PITCH_DAMPING = 2 * Math.sqrt(PITCH_STIFFNESS)
const EDGE_STIFFNESS = 180
const BUMP_STIFFNESS = 400
const BUMP_DAMPING = 2 * Math.sqrt(BUMP_STIFFNESS) * 0.7
/** How far the column under the pointer rises, in cells. */
const BUMP = 0.45
/** Columns rise in a wave from where you grabbed; the far end lags by this share of the rise. */
const RIPPLE = 0.7
const PADDING = 20
const REST = 0.0005

type Rgb = [number, number, number]
interface Pose {
  yaw: number
  pitch: number
  scale: number
  cx: number
  cy: number
}
interface Face {
  points: Array<[number, number]>
  /** How much darker than the top the face is drawn. */
  tone: number
}
interface Column {
  index: number
  col: number
  row: number
  level: number
  height: number
}

/** A small overshoot, so each column pops as it lands. */
function easeOutBack(t: number) {
  const u = t - 1
  return 1 + 2.4 * u * u * u + 1.4 * u * u
}
/** Resistance past an edge: the further out, the less it moves. */
function rubber(value: number, min: number, max: number) {
  if (value < min) return min - 0.18 * (1 - Math.exp((value - min) / 0.18))
  if (value > max) return max + 0.18 * (1 - Math.exp((max - value) / 0.18))
  return value
}
function project(pose: Pose, x: number, y: number, z: number): [number, number] {
  const cos = Math.cos(pose.yaw),
    sin = Math.sin(pose.yaw)
  const xr = x * cos - z * sin
  const zr = x * sin + z * cos
  return [
    pose.cx + xr * pose.scale,
    pose.cy + (zr * Math.cos(pose.pitch) - y * Math.sin(pose.pitch)) * pose.scale,
  ]
}
/** The faces of one column that face the camera, top last. */
function visibleFaces(pose: Pose, x0: number, z0: number, h: number): Face[] {
  const x1 = x0 + 1 - SEAM,
    z1 = z0 + 1 - SEAM
  const p = (x: number, y: number, z: number) => project(pose, x, y, z)
  const sin = Math.sin(pose.yaw)
  const faces: Face[] = []
  if (h > 0.02 && pose.pitch > 0.01) {
    const z = Math.cos(pose.yaw) > 0 ? z1 : z0
    faces.push({ points: [p(x0, 0, z), p(x1, 0, z), p(x1, h, z), p(x0, h, z)], tone: 0.22 })
    if (Math.abs(sin) > 0.001) {
      const x = sin > 0 ? x1 : x0
      faces.push({ points: [p(x, 0, z0), p(x, 0, z1), p(x, h, z1), p(x, h, z0)], tone: 0.38 })
    }
  }
  faces.push({ points: [p(x0, h, z0), p(x1, h, z0), p(x1, h, z1), p(x0, h, z1)], tone: 0 })
  return faces
}
function inside(points: Array<[number, number]>, x: number, y: number) {
  let hit = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i]!
    const [xj, yj] = points[j]!
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}
const shade = ([r, g, b]: Rgb, amount: number) =>
  `rgb(${Math.round(r * (1 - amount))} ${Math.round(g * (1 - amount))} ${Math.round(b * (1 - amount))})`

/**
 * The level tints are colour mixes of the accent, which a canvas cannot read from a custom
 * property. A probe inside the heatmap resolves each one, and the canvas itself turns the result
 * into RGB so the side faces can be shaded from it.
 */
function readPalette(host: HTMLElement, ctx: CanvasRenderingContext2D) {
  const probe = document.createElement('span')
  // Under reduced motion every element gets a tiny transition on all properties, so each new colour
  // would start one and read back as the colour before it. The probe never transitions.
  probe.style.transitionProperty = 'none'
  // appendChild, not append: some DOM typings (Cloudflare Workers') give `append` on an element
  // the signature of their HTML rewriter, and an app compiled with them would not build.
  host.appendChild(probe)
  const rgbOf = (token: string): Rgb => {
    probe.style.color = `var(${token})`
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = getComputedStyle(probe).color
    ctx.fillRect(0, 0, 1, 1)
    const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data
    return [r, g, b]
  }
  const palette = {
    levels: LEVELS.map((level) => rgbOf(`--level-${level}`)),
    ink: rgbOf('--ink'),
    accent: rgbOf('--accent'),
    // The Aurora glow's strength for the theme, a percentage on the heatmap.
    glow: (Number.parseFloat(getComputedStyle(host).getPropertyValue('--aurora-glow')) || 0) / 100,
  }
  probe.remove()
  return palette
}

interface TerrainProps {
  model: Model
  label: string
  legendId: string
  reduced: boolean
  /** A legend level to keep at full strength while the rest step back. */
  highlight: number | null
  selectedIndex: number
  /** True once the view switched back to the grid: the board lowers flat, then calls onLowered. */
  lowering: boolean
  onLowered: () => void
  /** A drag thrown toward flat asks for the grid. */
  onFlatten: () => void
  onActive: (index: number | null) => void
  onSelect?: (index: number) => void
}

/**
 * The terrain itself. It tilts up from flat once on view, columns rising in a wave; dragging orbits
 * it, and a throw toward flat asks for the grid. The springs run on requestAnimationFrame and draw
 * straight to the canvas, sleeping once everything settles or the board is off screen.
 */
function Terrain({
  model,
  label,
  legendId,
  reduced,
  highlight,
  selectedIndex,
  lowering,
  onLowered,
  onFlatten,
  onActive,
  onSelect,
}: TerrainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [dragging, setDragging] = useState(false)
  const columns = useMemo(() => {
    const max = Math.max(1, ...model.counts)
    return model.counts.map((count, index): Column => ({
      index,
      col: Math.floor((model.lead + index) / 7),
      row: (model.lead + index) % 7,
      level: model.levels[index]!,
      height: 0.06 + (count / max) ** 0.85 * PEAK,
    }))
  }, [model])
  const weeks = model.weeks
  // One mutable simulation shared by the loop and the handlers. It never drives a render.
  const [s] = useState(() => ({
    yaw: 0,
    yawSpeed: 0,
    pitch: 0,
    pitchSpeed: 0,
    pitchTarget: PITCH,
    bumps: new Float64Array(columns.length),
    bumpSpeeds: new Float64Array(columns.length),
    hovered: -1,
    origin: { col: 0, row: 3 },
    width: 0,
    height: 0,
    dpr: 1,
    drag: null as null | {
      id: number
      x: number
      y: number
      yaw: number
      pitch: number
      moved: boolean
      samples: Array<{ t: number; x: number; y: number }>
    },
    raf: 0,
    last: 0,
    visible: false,
    started: false,
    palette: null as null | { levels: Rgb[]; ink: Rgb; accent: Rgb; glow: number },
    // The loop outlives the render that started it, so it reads the latest props from here.
    reduced,
    columns,
    highlight,
    selectedIndex,
    lowering,
    onLowered,
  }))
  useLayoutEffect(() => {
    Object.assign(s, { reduced, columns, highlight, selectedIndex, lowering, onLowered })
    if (s.bumps.length !== columns.length) {
      s.bumps = new Float64Array(columns.length)
      s.bumpSpeeds = new Float64Array(columns.length)
    }
  })

  const [api] = useState(() => {
    const columnHeight = (column: Column, lift: number, w: number) => {
      const span = Math.hypot(w, 7)
      const d = Math.hypot(column.col - s.origin.col, column.row - s.origin.row) / span
      const local = Math.min(1, Math.max(0, lift * (1 + RIPPLE) - d * RIPPLE))
      return column.height * easeOutBack(local) + (s.bumps[column.index] ?? 0)
    }
    /** Fits the whole board, at its current turn and tilt, into the canvas. */
    const pose = (w: number): Pose & { lift: number } => {
      const lift = Math.min(1.2, Math.max(0, s.pitch / PITCH))
      const probe: Pose = { yaw: s.yaw, pitch: s.pitch, scale: 1, cx: 0, cy: 0 }
      let minX = Infinity,
        maxX = -Infinity,
        minY = Infinity,
        maxY = -Infinity
      for (const [x, z] of [
        [0, 0],
        [w, 0],
        [0, 7],
        [w, 7],
      ] as const)
        for (const y of [0, PEAK * Math.min(lift, 1)]) {
          const [px, py] = project(probe, x - w / 2, y, z - 3.5)
          minX = Math.min(minX, px)
          maxX = Math.max(maxX, px)
          minY = Math.min(minY, py)
          maxY = Math.max(maxY, py)
        }
      const scale = Math.min(
        (s.width - PADDING * 2) / Math.max(1e-6, maxX - minX),
        (s.height - PADDING * 2) / Math.max(1e-6, maxY - minY),
      )
      return {
        yaw: s.yaw,
        pitch: s.pitch,
        scale,
        cx: s.width / 2 - ((minX + maxX) / 2) * scale,
        cy: s.height / 2 - ((minY + maxY) / 2) * scale,
        lift,
      }
    }
    /** Back to front: the further a column's base, the earlier it is drawn. */
    const ordered = (p: Pose, w: number) => {
      const sin = Math.sin(p.yaw),
        cos = Math.cos(p.yaw)
      const depth = (c: Column) => (c.col + 0.5 - w / 2) * sin + (c.row + 0.5 - 3.5) * cos
      return s.columns.toSorted((a, b) => depth(a) - depth(b))
    }
    const facesOf = (p: Pose & { lift: number }, column: Column, w: number) =>
      visibleFaces(p, column.col - w / 2, column.row - 3.5, columnHeight(column, p.lift, w))

    const draw = () => {
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      const host = canvas?.parentElement
      if (!canvas || !ctx || !host || !s.width) return
      s.palette ??= readPalette(host, ctx)
      const { levels, ink, accent, glow } = s.palette
      const w = Math.max(1, (s.columns.at(-1)?.col ?? 0) + 1)
      const p = pose(w)
      ctx.setTransform(s.dpr, 0, 0, s.dpr, 0, 0)
      ctx.clearRect(0, 0, s.width, s.height)
      ctx.lineJoin = 'round'
      const order = ordered(p, w)
      // Aurora: the tops of the two busiest levels, and the day read out, glow. One blurred pass under every column, so
      // the light shows above the peaks and costs a single blur a frame; the columns drawn next cover the rest.
      const lit = order.filter(
        (column) =>
          column.index === s.hovered ||
          (column.level >= 3 && (s.highlight === null || s.highlight === column.level)),
      )
      if (lit.length && glow > 0) {
        const [r, g, b] = accent
        ctx.beginPath()
        for (const column of lit) {
          const top = facesOf(p, column, w).at(-1)
          if (!top) continue
          // Each top is its own shape: a move, not a line, from the last one.
          top.points.forEach(([x, y], at) => (at ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
          ctx.closePath()
        }
        ctx.shadowColor = `rgb(${r} ${g} ${b} / ${(0.7 * glow).toFixed(2)})`
        ctx.shadowBlur = 12 * glow * s.dpr
        ctx.fillStyle = shade(levels[4]!, 0)
        ctx.fill()
        ctx.shadowColor = 'transparent'
        ctx.shadowBlur = 0
      }
      for (const column of order) {
        const hovered = column.index === s.hovered
        const color = hovered ? ink : levels[column.level]!
        ctx.globalAlpha = s.highlight === null || s.highlight === column.level || hovered ? 1 : 0.2
        const faces = facesOf(p, column, w)
        for (const face of faces) {
          ctx.beginPath()
          for (const [x, y] of face.points) ctx.lineTo(x, y)
          ctx.closePath()
          const fill = shade(color, face.tone)
          ctx.fillStyle = fill
          ctx.fill()
          // A hairline in the same colour closes the seams between faces.
          ctx.strokeStyle = fill
          ctx.lineWidth = 0.6
          ctx.stroke()
        }
        if (column.index === s.selectedIndex) {
          ctx.strokeStyle = shade(ink, 0)
          ctx.lineWidth = 1.5
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1
    }
    const hitTest = (x: number, y: number) => {
      const w = Math.max(1, (s.columns.at(-1)?.col ?? 0) + 1)
      const p = pose(w)
      return (
        ordered(p, w).findLast((column) =>
          facesOf(p, column, w).some((face) => inside(face.points, x, y)),
        ) ?? null
      )
    }
    const step = (dt: number) => {
      let energy = 0
      if (!s.drag) {
        // A spin coasts, then the edge pulls it back in range; flat is always square on.
        s.yawSpeed *= 0.5 ** (dt / SPIN_HALF_LIFE)
        const target = s.pitchTarget === 0 ? 0 : Math.min(YAW_LIMIT, Math.max(-YAW_LIMIT, s.yaw))
        if (target !== s.yaw)
          s.yawSpeed +=
            ((target - s.yaw) * EDGE_STIFFNESS - s.yawSpeed * 2 * Math.sqrt(EDGE_STIFFNESS)) * dt
        s.yaw += s.yawSpeed * dt
        s.pitchSpeed +=
          ((s.pitchTarget - s.pitch) * PITCH_STIFFNESS - s.pitchSpeed * PITCH_DAMPING) * dt
        s.pitch += s.pitchSpeed * dt
        energy = Math.max(
          Math.abs(s.yawSpeed),
          Math.abs(target - s.yaw),
          Math.abs(s.pitchSpeed),
          Math.abs(s.pitchTarget - s.pitch),
        )
      }
      for (let i = 0; i < s.bumps.length; i++) {
        const target = i === s.hovered && s.pitch > 0.1 ? BUMP : 0
        s.bumpSpeeds[i]! +=
          ((target - s.bumps[i]!) * BUMP_STIFFNESS - s.bumpSpeeds[i]! * BUMP_DAMPING) * dt
        s.bumps[i]! += s.bumpSpeeds[i]! * dt
        energy = Math.max(energy, Math.abs(s.bumpSpeeds[i]!) * 0.1, Math.abs(target - s.bumps[i]!))
      }
      return energy
    }
    const settleIfLowered = () => {
      if (s.lowering && !s.drag && Math.abs(s.pitch) < 0.01) s.onLowered()
    }
    const tick = (now: number) => {
      s.raf = 0
      const dt = s.last ? Math.min((now - s.last) / 1000, 1 / 30) : 1 / 60
      s.last = now
      const energy = step(dt)
      draw()
      if ((s.drag || energy > REST) && s.visible) s.raf = requestAnimationFrame(tick)
      else {
        s.last = 0
        settleIfLowered()
      }
    }
    /** Swings round from square on as it tilts up, coasting to a stop at the resting turn. */
    const turnIn = () => {
      if (Math.abs(s.yaw) > 2 * DEG) return
      if (s.reduced) s.yaw = YAW
      else s.yawSpeed = SPIN_IN
    }
    const wake = () => {
      if (s.reduced) {
        // No travel: everything lands where it is going.
        s.pitch = s.pitchTarget
        s.yaw = s.pitchTarget === 0 ? 0 : Math.min(YAW_LIMIT, Math.max(-YAW_LIMIT, s.yaw))
        s.pitchSpeed = 0
        s.yawSpeed = 0
        s.bumps.fill(0)
        draw()
        settleIfLowered()
        return
      }
      if (!s.raf && s.visible) s.raf = requestAnimationFrame(tick)
    }
    return { draw, hitTest, turnIn, wake }
  })

  // Size, visibility, theme. The board tilts up the first time it is on screen.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const resize = new ResizeObserver(([entry]) => {
      if (!entry) return
      s.width = entry.contentRect.width
      s.height = entry.contentRect.height
      s.dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(s.width * s.dpr)
      canvas.height = Math.round(s.height * s.dpr)
      api.draw()
    })
    resize.observe(canvas)
    let onScreen = false
    const update = () => {
      s.visible = onScreen && !document.hidden
      if (s.visible) {
        if (!s.started) {
          s.started = true
          if (s.pitchTarget > 0) api.turnIn()
        }
        api.wake()
      } else if (s.raf) {
        cancelAnimationFrame(s.raf)
        s.raf = 0
        s.last = 0
      }
    }
    const intersection = new IntersectionObserver(([entry]) => {
      onScreen = !!entry?.isIntersecting
      update()
    })
    intersection.observe(canvas)
    document.addEventListener('visibilitychange', update)
    // The palette is read from the theme, so a theme or accent switch repaints it.
    const repaint = () => {
      s.palette = null
      api.draw()
    }
    const theme = new MutationObserver(repaint)
    theme.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-accent', 'class', 'style'],
    })
    const scheme = window.matchMedia('(prefers-color-scheme: dark)')
    scheme.addEventListener('change', repaint)
    return () => {
      resize.disconnect()
      intersection.disconnect()
      theme.disconnect()
      scheme.removeEventListener('change', repaint)
      document.removeEventListener('visibilitychange', update)
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [api, s])

  // Lowering flattens the board and squares it up before the grid takes its place.
  useEffect(() => {
    s.pitchTarget = lowering ? 0 : PITCH
    if (lowering) s.origin = { col: weeks, row: 3 }
    else api.turnIn()
    // Off screen nothing animates, so the grid comes back at once.
    if (lowering && !s.visible) s.onLowered()
    else api.wake()
  }, [api, lowering, s, weeks])

  // New data, a legend highlight or a new selection only needs a repaint.
  useEffect(() => api.draw(), [api, columns, highlight, selectedIndex])

  const hover = (index: number) => {
    if (index === s.hovered) return
    s.hovered = index
    onActive(index < 0 ? null : index)
    api.wake()
  }
  const local = (event: PointerEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect()
    return rect ? { x: event.clientX - rect.left, y: event.clientY - rect.top } : { x: 0, y: 0 }
  }
  function onPointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const { x, y } = local(event)
    event.currentTarget.setPointerCapture(event.pointerId)
    const hit = api.hitTest(x, y)
    if (hit) s.origin = { col: hit.col, row: hit.row }
    s.drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      yaw: s.yaw,
      pitch: s.pitch,
      moved: false,
      samples: [{ t: event.timeStamp, x: event.clientX, y: event.clientY }],
    }
    s.yawSpeed = 0
    s.pitchSpeed = 0
    setDragging(true)
    hover(hit?.index ?? -1)
    api.wake()
  }
  function onPointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const drag = s.drag
    if (!drag || drag.id !== event.pointerId) {
      if (event.pointerType === 'mouse') {
        const { x, y } = local(event)
        hover(api.hitTest(x, y)?.index ?? -1)
      }
      return
    }
    const dx = event.clientX - drag.x,
      dy = event.clientY - drag.y
    if (!drag.moved && Math.hypot(dx, dy) > 4) drag.moved = true
    if (!drag.moved) return
    s.yaw = rubber(drag.yaw + dx * DRAG_YAW, -YAW_LIMIT, YAW_LIMIT)
    s.pitch = rubber(drag.pitch + dy * DRAG_PITCH, 0, PITCH_LIMIT)
    drag.samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY })
    if (drag.samples.length > 5) drag.samples.shift()
    if (s.reduced) api.draw()
    else api.wake()
  }
  function onPointerUp(event: PointerEvent<HTMLCanvasElement>) {
    const drag = s.drag
    if (!drag || drag.id !== event.pointerId) return
    s.drag = null
    setDragging(false)
    if (!drag.moved) {
      // A tap selects the day under it.
      if (s.hovered >= 0 && event.type === 'pointerup') onSelect?.(s.hovered)
      api.wake()
      return
    }
    // Velocity from the last few samples, in px per second, carries the throw on.
    const first = drag.samples[0]!
    const last = drag.samples.at(-1) ?? first
    const dt = Math.max((last.t - first.t) / 1000, 0.016)
    const recent = event.timeStamp - last.t < 80
    s.yawSpeed = recent ? ((last.x - first.x) / dt) * DRAG_YAW : 0
    s.pitchSpeed = recent ? ((last.y - first.y) / dt) * DRAG_PITCH : 0
    // A throw heading flat asks for the grid; anything else springs back to the terrain.
    if (s.pitch + s.pitchSpeed * 0.15 < PITCH / 2) onFlatten()
    api.wake()
  }
  function onKeyDown(event: KeyboardEvent<HTMLCanvasElement>) {
    const from =
      s.hovered >= 0
        ? s.hovered
        : selectedIndex >= 0 && selectedIndex < model.length
          ? selectedIndex
          : model.length - 1
    const moves: Record<string, number> = {
      ArrowUp: from - 1,
      ArrowDown: from + 1,
      ArrowLeft: from - 7,
      ArrowRight: from + 7,
      Home: 0,
      End: model.length - 1,
    }
    if (event.key in moves) {
      event.preventDefault()
      hover(s.hovered < 0 ? from : Math.min(Math.max(moves[event.key]!, 0), model.length - 1))
    } else if ((event.key === 'Enter' || event.key === ' ') && s.hovered >= 0) {
      event.preventDefault()
      onSelect?.(s.hovered)
    } else if (event.key === 'Escape' && s.hovered >= 0) {
      event.preventDefault()
      hover(-1)
    }
  }

  return (
    <canvas
      ref={canvasRef}
      role="img"
      tabIndex={0}
      aria-label={`${label}. Use the arrow keys to read each day.`}
      aria-describedby={legendId}
      className={cn(
        'block h-64 w-full touch-pan-y rounded-control outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        dragging ? 'cursor-grabbing' : 'cursor-grab',
      )}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onLostPointerCapture={onPointerUp}
      onPointerLeave={(event) => {
        if (!s.drag && event.pointerType === 'mouse') hover(-1)
      }}
      onBlur={() => {
        // Keyboard reading ends with focus; no day stays lit.
        if (!s.drag) hover(-1)
      }}
      onKeyDown={onKeyDown}
    />
  )
}

export function ActivityHeatmap({
  days,
  label,
  period,
  unit: unitProp = CONTRIBUTIONS,
  thresholds,
  weekStartsOn = 0,
  selectedDate = null,
  onSelectDate,
  actions,
  view: viewProp,
  defaultView = 'grid',
  onViewChange,
  locale = 'en-US',
  className,
}: ActivityHeatmapProps) {
  const reduced = useReducedMotionSafe()
  const id = useId()
  // Keyed by its words, so an inline unit object does not rebuild every cell on each render.
  const unit = useMemo(
    () => ({ one: unitProp.one, other: unitProp.other }),
    [unitProp.one, unitProp.other],
  )
  const rootRef = useRef<HTMLDivElement>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLSpanElement>(null)
  const measureRef = useRef<HTMLSpanElement>(null)
  const inView = useInView(plotRef, { once: true, amount: 0.35 })

  const model = useMemo(
    () => buildModel(days, weekStartsOn, thresholds, locale),
    [days, weekStartsOn, thresholds, locale],
  )
  const formats = useMemo(
    () => ({
      long: new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      }),
      short: new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      }),
      weekday: new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }),
      number: new Intl.NumberFormat(locale),
    }),
    [locale],
  )

  // A new range sweeps forward when it is later than the last one and back when it is earlier.
  const [range, setRange] = useState({ start: model.start, direction: 1 })
  if (range.start !== model.start)
    setRange({ start: model.start, direction: model.start > range.start ? 1 : -1 })

  const [reveal, setReveal] = useState<'hidden' | 'revealing' | 'done'>('hidden')
  useEffect(() => {
    if (reveal !== 'hidden' || !(inView || reduced)) return
    const frame = requestAnimationFrame(() => setReveal(reduced ? 'done' : 'revealing'))
    return () => cancelAnimationFrame(frame)
  }, [inView, reduced, reveal])
  useEffect(() => {
    if (reveal !== 'revealing') return
    const timer = window.setTimeout(() => setReveal('done'), WAVE + 700)
    return () => window.clearTimeout(timer)
  }, [reveal])

  const selectedIndex = selectedDate ? Math.round((toUtc(selectedDate) - model.start) / DAY) : -1
  const hasSelection = selectedIndex >= 0 && selectedIndex < model.length

  // The view asked for, and the one on screen: leaving the terrain, it lowers flat before the grid returns.
  const [ownView, setOwnView] = useState(defaultView)
  const view = viewProp ?? ownView
  const [shown, setShown] = useState(view)
  if (view === 'terrain' && shown !== 'terrain') setShown('terrain')
  const flatten = () => {
    if (viewProp === undefined) setOwnView('grid')
    onViewChange?.('grid')
  }
  const [terrainDay, setTerrainDay] = useState<number | null>(null)
  const [focusIndex, setFocusIndex] = useState<number | null>(null)
  const tabIndexDay =
    focusIndex !== null && focusIndex < model.length
      ? focusIndex
      : hasSelection
        ? selectedIndex
        : model.length - 1

  // Legend: hovering or focusing a level previews it on the grid, clicking pins it. The caption says how many days sit at that level.
  const [preview, setPreview] = useState<number | null>(null)
  const [pinned, setPinned] = useState<number | null>(null)
  const [legendFocus, setLegendFocus] = useState(0)
  const previewTimer = useRef(0)
  const highlight = preview ?? pinned
  const previewLevel = (level: number | null) => {
    window.clearTimeout(previewTimer.current)
    if (level !== null) setPreview(level)
    else previewTimer.current = window.setTimeout(() => setPreview(null), 90)
  }
  useEffect(() => () => window.clearTimeout(previewTimer.current), [])

  // Tooltip: one bubble for the whole grid. It jumps into place when it opens and glides on a spring between cells after that.
  const [tip, setTip] = useState<Tip | null>(null)
  const [open, setOpen] = useState(false)
  const [change, setChange] = useState<Change>('instant')
  const openRef = useRef(false)
  const hideTimer = useRef(0)
  const tipX = useMotionValue(0),
    tipY = useMotionValue(0),
    tipWidth = useMotionValue<number | 'auto'>('auto')

  function contentFor(index: number, anchor: HTMLElement): Tip {
    const count = model.counts[index]!
    const date = new Date(model.start + index * DAY)
    return {
      key: `day-${toIso(date.getTime())}`,
      primary: count ? `${formats.number.format(count)} ${noun(count, unit)}` : `No ${unit.other}`,
      secondary: formats.short.format(date),
      value: count,
      anchor,
    }
  }
  const [a, b, c] = model.thresholds
  const ranges = [
    `no ${unit.other}`,
    a === 1 ? `1 ${unit.one}` : `1 to ${a} ${unit.other}`,
    `${a + 1} to ${b} ${unit.other}`,
    `${b + 1} to ${c} ${unit.other}`,
    `${c + 1} or more ${unit.other}`,
  ]
  const shortRanges = [
    `no ${unit.other}`,
    a === 1 ? `1 ${unit.one}` : `1–${a} ${unit.other}`,
    `${a + 1}–${b} ${unit.other}`,
    `${b + 1}–${c} ${unit.other}`,
    `${c + 1}+ ${unit.other}`,
  ]
  const dayCount =
    highlight === null
      ? ''
      : `${formats.number.format(model.perLevel[highlight]!)} ${model.perLevel[highlight] === 1 ? 'day' : 'days'}`
  const caption = highlight === null ? '' : `${dayCount} with ${shortRanges[highlight]}`
  // On the terrain the caption reads out the day under the pointer or keyboard, in place of a tooltip.
  const terrainCount = terrainDay === null ? 0 : (model.counts[terrainDay] ?? 0)
  const dayCaption =
    shown === 'terrain' && terrainDay !== null && terrainDay < model.length
      ? `${terrainCount ? formats.number.format(terrainCount) : 'No'} ${noun(terrainCount, unit)}, ${formats.short.format(new Date(model.start + terrainDay * DAY))}`
      : ''
  const captionText = dayCaption || caption
  function show(next: Tip) {
    window.clearTimeout(hideTimer.current)
    setChange(tip && openRef.current ? (Math.sign(next.value - tip.value) as Change) : 'instant')
    setTip(next)
    setOpen(true)
  }
  function hideSoon(delay = 110) {
    window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => setOpen(false), delay)
  }
  useEffect(() => () => window.clearTimeout(hideTimer.current), [])

  useLayoutEffect(() => {
    const root = rootRef.current,
      measure = measureRef.current
    if (!tip || !root || !measure) return
    const place = (glide: boolean) => {
      const box = root.getBoundingClientRect(),
        cell = tip.anchor.getBoundingClientRect()
      const width = Math.ceil(measure.getBoundingClientRect().width)
      const half = width / 2 + 13
      const x = Math.min(
        Math.max(cell.left - box.left + cell.width / 2, half + 2),
        box.width - half - 2,
      )
      const y = cell.top - box.top
      if (glide) {
        animate(tipX, x, motionTokens.spring.snappy)
        animate(tipY, y, motionTokens.spring.snappy)
        animate(tipWidth, width, motionTokens.spring.morph)
      } else {
        tipX.jump(x)
        tipY.jump(y)
        tipWidth.jump(width)
      }
    }
    place(open && openRef.current && !reduced)
    openRef.current = open
    if (!open) return
    // The grid scrolls sideways on narrow screens; the bubble stays pinned to its cell while it does.
    const scroller = scrollerRef.current
    const follow = () => place(false)
    scroller?.addEventListener('scroll', follow, { passive: true })
    return () => scroller?.removeEventListener('scroll', follow)
  }, [tip, open, reduced, tipX, tipY, tipWidth])

  const indexOf = (element: Element | null) => {
    const cell = element?.closest<HTMLElement>('[data-index]')
    return cell && gridRef.current?.contains(cell)
      ? { cell, index: Number(cell.dataset.index) }
      : null
  }
  const focusDay = (index: number) =>
    gridRef.current?.querySelector<HTMLElement>(`[data-index="${index}"]`)?.focus()

  function onGridPointerOver(event: PointerEvent<HTMLDivElement>) {
    const hit = indexOf(event.target as Element)
    if (hit) show(contentFor(hit.index, hit.cell))
  }
  function onGridPointerLeave(event: PointerEvent<HTMLDivElement>) {
    // A keyboard user keeps their bubble on the focused day. A tap focuses its day too, so the bubble stays until focus moves on;
    // where a tap does not focus, it lingers long enough to read.
    const focused = indexOf(document.activeElement)
    if (focused?.cell.matches(':focus-visible')) show(contentFor(focused.index, focused.cell))
    else hideSoon(event.pointerType === 'touch' ? 2400 : 110)
  }
  function onGridFocus(event: FocusEvent<HTMLDivElement>) {
    const hit = indexOf(event.target)
    if (!hit) return
    setFocusIndex(hit.index)
    show(contentFor(hit.index, hit.cell))
  }
  function onGridBlur(event: FocusEvent<HTMLDivElement>) {
    if (!gridRef.current?.contains(event.relatedTarget)) hideSoon(0)
  }
  function onGridKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const hit = indexOf(event.target as Element)
    if (!hit) return
    const moves: Record<string, number> = {
      ArrowUp: hit.index - 1,
      ArrowDown: hit.index + 1,
      ArrowLeft: hit.index - 7,
      ArrowRight: hit.index + 7,
      Home: 0,
      End: model.length - 1,
    }
    if (event.key in moves) {
      event.preventDefault()
      focusDay(Math.min(Math.max(moves[event.key]!, 0), model.length - 1))
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelectDate?.(toIso(model.start + hit.index * DAY))
    } else if (event.key === 'Escape' && open) {
      event.preventDefault()
      setOpen(false)
    }
  }

  function onLegendKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const moves: Record<string, number> = {
      ArrowLeft: legendFocus - 1,
      ArrowRight: legendFocus + 1,
      Home: 0,
      End: 4,
    }
    if (event.key === 'Escape') {
      previewLevel(null)
      return
    }
    if (!(event.key in moves)) return
    event.preventDefault()
    const next = Math.min(Math.max(moves[event.key]!, 0), 4)
    rootRef.current?.querySelector<HTMLElement>(`[data-level-key="${next}"]`)?.focus()
  }

  // The selection ring glides between cells on CSS. When it first appears it should fade in where it lands, not fly in from its last spot.
  const ringShown = hasSelection && reveal !== 'hidden'
  const ringWasShown = useRef(ringShown)
  useLayoutEffect(() => {
    const ring = ringRef.current
    if (ring && ringShown && !ringWasShown.current) {
      ring.style.transitionProperty = 'opacity'
      ring.getBoundingClientRect()
      ring.style.transitionProperty = ''
    }
    ringWasShown.current = ringShown
  }, [ringShown])

  const maxDiagonal = Math.max(1, model.weeks - 1 + 6)
  const step = Math.min(12, WAVE / maxDiagonal)
  const cells = useMemo(
    () =>
      Array.from({ length: 7 }, (_, row) => (
        <div key={row} role="row" className="flex gap-(--gap)">
          {Array.from({ length: model.weeks }, (_, col) => {
            const index = col * 7 + row - model.lead
            const inRange = index >= 0 && index < model.length
            const wave = {
              '--wave': `${Math.round((col + row) * step)}ms`,
              '--wave-back': `${Math.round((maxDiagonal - col - row) * step)}ms`,
            } as CSSProperties
            if (!inRange)
              return (
                <span
                  key={col}
                  className={emptyCell}
                  data-empty=""
                  style={wave}
                  aria-hidden="true"
                />
              )
            const count = model.counts[index]!
            const date = new Date(model.start + index * DAY)
            return (
              // oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- the day is the focusable gridcell of the ARIA grid pattern; the grid handles its keys
              <span
                key={col}
                role="gridcell"
                className={dayCell[model.levels[index]!]}
                style={wave}
                data-index={index}
                data-level={model.levels[index]}
                tabIndex={index === tabIndexDay ? 0 : -1}
                aria-selected={onSelectDate ? index === selectedIndex : undefined}
                aria-label={`${count ? formats.number.format(count) : 'No'} ${noun(count, unit)}, ${formats.long.format(date)}`}
                onClick={() => onSelectDate?.(toIso(date.getTime()))}
              />
            )
          })}
        </div>
      )),
    [model, step, maxDiagonal, tabIndexDay, selectedIndex, formats, unit, onSelectDate],
  )

  const weekdayLabels = useMemo(
    () =>
      Array.from({ length: 7 }, (_, row) => {
        const weekday = (row + weekStartsOn) % 7
        // January 4, 1970 was a Sunday.
        return weekday % 2 === 1 ? formats.weekday.format(new Date((3 + weekday) * DAY)) : ''
      }),
    [formats, weekStartsOn],
  )

  const selectedCol = hasSelection ? Math.floor((selectedIndex + model.lead) / 7) : 0
  const selectedRow = hasSelection ? (selectedIndex + model.lead) % 7 : 0
  const summary = `${formats.number.format(model.total)} ${noun(model.total, unit)} in ${period}`

  return (
    <div
      ref={rootRef}
      className={cn(
        levelColors,
        // The glow is subtle on a light surface and stronger on a dark one.
        '@container relative isolate grid min-w-0 gap-4 text-ink [--aurora-glow:45%] dark:[--aurora-glow:100%]',
        className,
      )}
    >
      <AmbientLight hues={['var(--accent)']} className="-z-1" />
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <p className="m-0 flex min-w-0 flex-wrap items-baseline gap-x-[.3em] text-sm leading-body text-ink-2 tabular-nums">
          <span className="font-medium whitespace-nowrap text-ink">
            <RollingNumber value={model.total} locale={locale} reduced={reduced} />{' '}
            {noun(model.total, unit)}
          </span>{' '}
          <span className="whitespace-nowrap">
            in <RiseText text={period} reduced={reduced} />
          </span>
          <span className="sr-only" role="status">
            {summary}
          </span>
        </p>
        {/* The actions may shrink and wrap, so two controls fit a phone. */}
        {actions && <div className="flex max-w-full min-w-0 items-center">{actions}</div>}
      </div>

      {shown === 'terrain' ? (
        <Terrain
          model={model}
          label={`${label}: ${summary}`}
          legendId={`${id}-legend`}
          reduced={reduced}
          highlight={highlight}
          selectedIndex={hasSelection ? selectedIndex : -1}
          lowering={view === 'grid'}
          onLowered={() => {
            setShown('grid')
            setTerrainDay(null)
            // The terrain already showed the data, so the grid returns without its entrance wave.
            setReveal('done')
          }}
          onFlatten={flatten}
          onActive={setTerrainDay}
          onSelect={onSelectDate && ((index) => onSelectDate(toIso(model.start + index * DAY)))}
        />
      ) : (
        /* The scroller starts at its right edge on narrow screens (the most recent weeks) without script, through its writing direction. */
        <div
          ref={scrollerRef}
          className="m-[-6px] scrollbar-thin [scrollbar-color:var(--line-strong)_transparent] overflow-x-auto overflow-y-hidden overscroll-x-contain p-[6px] [direction:rtl]"
        >
          <div
            className="grid w-max grid-cols-[var(--label)_auto] grid-rows-[auto_auto] gap-x-(--gap) gap-y-2 [--cell:clamp(9px,calc((100cqi-var(--label)-var(--gap)*53)/53),15px)] [--gap:3px] [--label:30px] [--step:calc(var(--cell)+var(--gap))] [direction:ltr]"
            style={{ '--weeks': model.weeks } as CSSProperties}
          >
            <div
              className="relative col-2 row-1 h-4 text-xs leading-4 text-ink-3"
              aria-hidden="true"
            >
              {model.months.map((month, order) => (
                <span
                  key={`${month.month % 12}-${model.months.findIndex((item) => item.month % 12 === month.month % 12) === order ? 0 : 1}`}
                  className="absolute top-0 left-0 transform-[translateX(calc(var(--col)*var(--step)))] whitespace-nowrap [transition:transform_var(--duration-spring)_var(--ease-spring)] motion-reduce:[transition:opacity_var(--duration-fast)_var(--ease-standard)]"
                  style={{ '--col': month.col } as CSSProperties}
                >
                  {month.label}
                </span>
              ))}
            </div>
            {/* Weekday labels stay pinned while a narrow grid scrolls under them. Set --heatmap-surface when the heatmap sits on another surface. */}
            <div
              className="sticky left-[-6px] z-1 col-1 row-[1/3] my-0 -mr-(--gap) ml-[-6px] grid grid-rows-[repeat(7,var(--cell))] content-end gap-y-(--gap) bg-(--heatmap-surface,var(--surface)) py-0 pr-(--gap) pl-[6px] text-(length:--text-xs) text-ink-3"
              aria-hidden="true"
            >
              {weekdayLabels.map((text, row) => (
                <span
                  key={row}
                  className="flex h-(--cell) items-center leading-none whitespace-nowrap"
                >
                  {text}
                </span>
              ))}
            </div>
            <div ref={plotRef} className="relative col-2 row-2">
              {/* oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- focus moves to the day cells through a roving tabindex, per the ARIA grid pattern */}
              <div
                ref={gridRef}
                role="grid"
                aria-label={label}
                aria-readonly="true"
                aria-describedby={`${id}-legend`}
                className="group/grid isolate grid gap-(--gap) outline-none"
                data-reveal={reveal}
                data-direction={range.direction < 0 ? 'back' : undefined}
                data-highlight={highlight ?? undefined}
                onPointerOver={onGridPointerOver}
                onPointerLeave={onGridPointerLeave}
                onFocus={onGridFocus}
                onBlur={onGridBlur}
                onKeyDown={onGridKeyDown}
              >
                {cells}
              </div>
              {/* The selection ring glides between days, and follows its day when the range changes. */}
              <span
                ref={ringRef}
                className="pointer-events-none absolute top-[-3px] left-[-3px] size-[calc(var(--cell)+6px)] transform-[translate(calc(var(--col)*var(--step)),calc(var(--row)*var(--step)))] rounded-[calc(var(--cell)*0.28+3px)] border-[1.5px] border-ink opacity-0 [transition:transform_var(--duration-spring)_var(--ease-spring),opacity_var(--duration-fast)_var(--ease-standard)] data-shown:opacity-100 motion-reduce:[transition:opacity_var(--duration-fast)_var(--ease-standard)]"
                data-shown={ringShown || undefined}
                style={{ '--col': selectedCol, '--row': selectedRow } as CSSProperties}
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 items-center justify-between gap-3 text-(length:--text-xs) text-ink-3">
        <span id={`${id}-legend`} className="sr-only">
          Darker squares{shown === 'terrain' && ' and taller columns'} mean more {unit.other}.
          Levels: {ranges.join(', ')}.
        </span>
        {/* The caption names the previewed level; it sits apart from the scale so its changing width never nudges the swatches. Narrow cards keep the day count. */}
        <span className="relative min-w-0 truncate text-ink-2 tabular-nums" aria-live="polite">
          <RiseText text={captionText} reduced={reduced}>
            {captionText && (
              <>
                <span className="[@container(max-width:440px)]:hidden">{captionText}</span>
                <span className="hidden [@container(max-width:440px)]:inline">
                  {dayCaption || dayCount}
                </span>
              </>
            )}
          </RiseText>
          <span className="sr-only">{captionText}</span>
        </span>
        <span className="flex flex-none items-center gap-2">
          <span className="leading-none" aria-hidden="true">
            Less
          </span>
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a group of swatch buttons with delegated arrow-key navigation, not a form */}
          <div
            className="flex"
            role="group"
            aria-label="Highlight days by level"
            onKeyDown={onLegendKeyDown}
          >
            {LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                className={cn(swatchBase, swatchLevel[level])}
                data-level-key={level}
                data-level={level}
                tabIndex={level === legendFocus ? 0 : -1}
                aria-pressed={pinned === level}
                aria-label={`Highlight days with ${ranges[level]}`}
                onClick={() => setPinned((current) => (current === level ? null : level))}
                onPointerEnter={() => previewLevel(level)}
                onPointerLeave={() => previewLevel(null)}
                onFocus={() => {
                  setLegendFocus(level)
                  previewLevel(level)
                }}
                onBlur={() => previewLevel(null)}
              />
            ))}
          </div>
          <span className="leading-none" aria-hidden="true">
            More
          </span>
        </span>
      </div>

      {/* One bubble for the whole grid. The outer layer glides between cells; the bubble fades and scales from its tail. */}
      <motion.div
        className="pointer-events-none absolute top-0 left-0 z-5 size-0"
        style={{ x: tipX, y: tipY }}
        aria-hidden="true"
      >
        <motion.div
          className="absolute bottom-2 left-0 block origin-bottom rounded-control border border-tooltip-border bg-tooltip-bg px-3 pt-[7px] pb-2 text-tooltip-fg shadow-floating will-change-[transform,opacity]"
          style={{ x: '-50%' }}
          initial={false}
          animate={
            open && tip && shown === 'grid'
              ? { opacity: 1, scale: 1 }
              : { opacity: 0, scale: reduced ? 1 : 0.96 }
          }
          transition={
            reduced
              ? { duration: open ? motionTokens.duration.fast : motionTokens.duration.instant }
              : open
                ? {
                    ...motionTokens.spring.snappy,
                    opacity: { duration: motionTokens.duration.fast, ease: enter },
                  }
                : { duration: motionTokens.duration.instant, ease: standard }
          }
        >
          <motion.span
            className="relative block overflow-clip [overflow-clip-margin:8px]"
            style={{ width: tipWidth }}
          >
            <span ref={measureRef} className="invisible absolute top-0 left-0 grid w-max">
              <span className="text-sm leading-snug font-medium whitespace-nowrap tabular-nums">
                {tip?.primary}
              </span>
              <span className="text-xs leading-snug whitespace-nowrap text-tooltip-muted">
                {tip?.secondary}
              </span>
            </span>
            <AnimatePresence mode="popLayout" initial={false} custom={change}>
              {tip && (
                <motion.span
                  key={tip.key}
                  className="grid w-max"
                  custom={change}
                  variants={tipText(reduced)}
                  initial="from"
                  animate="to"
                  exit="gone"
                  transition={{
                    duration: reduced ? motionTokens.duration.fast : motionTokens.duration.standard,
                    ease: enter,
                  }}
                >
                  <span className="text-sm leading-snug font-medium whitespace-nowrap tabular-nums">
                    {tip.primary}
                  </span>
                  <span className="text-xs leading-snug whitespace-nowrap text-tooltip-muted">
                    {tip.secondary}
                  </span>
                </motion.span>
              )}
            </AnimatePresence>
          </motion.span>
        </motion.div>
      </motion.div>
    </div>
  )
}

export default ActivityHeatmap
