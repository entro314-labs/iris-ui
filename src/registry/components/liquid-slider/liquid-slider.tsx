'use client'

import { useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import { haptic } from '@/lib/haptic'
import { RollingNumber } from '@/lib/rolling-number'
import { cn } from '@/lib/utils'

type LiquidSliderTone = 'accent' | 'success' | 'warning' | 'danger'
/**
 * A band that starts at `from`, in the same units as the value: the highest band the value reaches
 * tints the liquid and names the state, so it never rests on colour alone.
 */
export interface LiquidSliderThreshold {
  from: number
  tone: LiquidSliderTone
  label: string
}

export interface LiquidSliderProps {
  /** Visible label; it also names the slider. */
  label: string
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** Shown after the number, such as `ml`. */
  unit?: string
  /** Formats the readout, the graduations and the spoken value. */
  format?: (value: number) => string
  /**
   * A capacity the range maps onto. The line under the glass then reads "4.2 of 10 GiB" from the
   * level, in `unit`, and the readout drops the unit.
   */
  total?: number
  /** Liquid colour when no threshold applies. */
  tone?: LiquidSliderTone
  /** Bands by starting value. The highest band reached tints the liquid and shows its label. */
  thresholds?: LiquidSliderThreshold[]
  /** A display only: dragging and keys leave the value alone. */
  readOnly?: boolean
  className?: string
}

const WIDTH = 280
const HEIGHT = 360
/* The glass is a cylinder seen from a little above: its rim and floor are ellipses RY tall, its walls run from LEFT to RIGHT. */
const LEFT = 84
const RIGHT = 196
const CX = (LEFT + RIGHT) / 2
const RADIUS = (RIGHT - LEFT) / 2
const RY = 9
const RIM_Y = 104
const FLOOR_Y = 312
/** Where the surface sits when the glass is empty and when it is full. */
const EMPTY_Y = FLOOR_Y
const FULL_Y = RIM_Y + 16

/*
 * The surface is a row of columns that each bob up and down and pull on their neighbours: a 1D wave. Heights in px, time
 * in seconds. These are the simulation's own physics, tuned by feel, not interface timings.
 */
const COLUMNS = 34
const STEP = 1 / 120
const SPREAD = 2600
const TENSION = 30
const DAMPING = 2.4
/**
 * Neighbouring columns drag on each other's speed, which smooths short, jagged ripples and leaves
 * the long sloshes.
 */
const VISCOSITY = 22
const MAX_WAVE = 16
/**
 * While dragging, the surface under the finger is pulled toward it this hard, and sideways speed
 * piles liquid up ahead.
 */
const GRAB = 900
const GRAB_REACH = 2.6
const GRAB_MAX = 14
const STIR = 0.55
/**
 * The level chases its target on a spring: fast, but not instant, so a quick drag leaves the liquid
 * behind for a moment.
 */
const LEVEL_STIFFNESS = 220
const LEVEL_DAMPING = 26
const MAX_BUBBLES = 14
const REST_EPSILON = 0.02
const TICKS = [0, 0.25, 0.5, 0.75, 1]

interface Bubble {
  x: number
  y: number
  r: number
  speed: number
  phase: number
}

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high)
const f = (n: number) => n.toFixed(2)
const levelToY = (level: number) => EMPTY_Y - level * (EMPTY_Y - FULL_Y)

// How far in front of and behind the centre line the surface ellipse reaches at each column, rounded so server and
// browser markup match.
const COLUMN_X: number[] = []
const DEPTH: number[] = []
for (let i = 0; i < COLUMNS; i++) {
  const x = LEFT + (i / (COLUMNS - 1)) * (RIGHT - LEFT)
  COLUMN_X.push(Math.round(x * 100) / 100)
  const u = (x - CX) / RADIUS
  DEPTH.push(Math.round(RY * Math.sqrt(Math.max(0, 1 - u * u)) * 100) / 100)
}
const columnX = (i: number) => COLUMN_X[i] ?? CX
const depth = (i: number) => DEPTH[i] ?? 0
const at = (heights: Float64Array, i: number) => heights[i] ?? 0

/** The top of the liquid: along the back edge, then the front edge back. */
function surfacePath(levelY: number, heights: Float64Array) {
  let d = ''
  for (let i = 0; i < COLUMNS; i++)
    d += `${i === 0 ? 'M' : 'L'}${f(columnX(i))} ${f(Math.min(levelY + at(heights, i) - depth(i), FLOOR_Y))}`
  for (let i = COLUMNS - 1; i >= 0; i--)
    d += `L${f(columnX(i))} ${f(Math.min(levelY + at(heights, i) + depth(i), FLOOR_Y + depth(i)))}`
  return `${d}Z`
}

/** The body: the front edge of the surface, down the wall, along the floor. */
function bodyPath(levelY: number, heights: Float64Array) {
  let d = ''
  for (let i = 0; i < COLUMNS; i++)
    d += `${i === 0 ? 'M' : 'L'}${f(columnX(i))} ${f(Math.min(levelY + at(heights, i) + depth(i), FLOOR_Y + depth(i)))}`
  return `${d}L${RIGHT} ${FLOOR_Y} A${RADIUS} ${RY} 0 0 1 ${LEFT} ${FLOOR_Y}Z`
}

/** A thin line along the front lip, where light catches the surface. */
function lipPath(levelY: number, heights: Float64Array) {
  let d = ''
  for (let i = 1; i < COLUMNS - 1; i++)
    d += `${i === 1 ? 'M' : 'L'}${f(columnX(i))} ${f(Math.min(levelY + at(heights, i) + depth(i), FLOOR_Y + depth(i)))}`
  return d
}

/** Surface height, in px from the level, at an x between two columns. */
function heightAt(heights: Float64Array, x: number) {
  const t = clamp((x - LEFT) / (RIGHT - LEFT), 0, 1) * (COLUMNS - 1)
  const i = Math.floor(t)
  const j = Math.min(i + 1, COLUMNS - 1)
  return at(heights, i) + (at(heights, j) - at(heights, i)) * (t - i)
}

const FLAT = new Float64Array(COLUMNS)
/** Each tone sets the liquid, the highlights drawn on it and the colour of its band label. */
const tones: Record<LiquidSliderTone, string> = {
  accent:
    '[--liquid:var(--accent)] [--liquid-ink:var(--on-accent)] [--liquid-text:var(--accent-ink)]',
  success: '[--liquid:var(--green)] [--liquid-ink:var(--on-status)] [--liquid-text:var(--green)]',
  warning: '[--liquid:var(--orange)] [--liquid-ink:var(--ink)] [--liquid-text:var(--orange)]',
  danger: '[--liquid:var(--red)] [--liquid-ink:var(--on-status)] [--liquid-text:var(--red)]',
}
const tint =
  'transition-[fill,stroke] duration-standard ease-standard motion-reduce:transition-none'
const defaultFormat = (value: number) => value.toLocaleString('en-US')

/*
 * Decorative art: the liquid's highlights are its ink colour at partial strength and the glass's reflection is the
 * surface colour, both mixed from tokens. The liquid and its ink follow the tone (accent and on-accent by default).
 */
const bubbleClass =
  'fill-[color-mix(in_oklab,var(--liquid-ink)_25%,transparent)] stroke-[color-mix(in_oklab,var(--liquid-ink)_70%,transparent)]'
const lipClass = 'fill-none stroke-[color-mix(in_oklab,var(--liquid-ink)_60%,transparent)]'
const surfaceClass = 'fill-[color-mix(in_oklab,var(--liquid)_55%,var(--surface))]'

/**
 * A vertical slider drawn as a glass of liquid. Drag up and down inside the glass to pour: the
 * level rides a spring toward the finger, the surface sloshes with sideways movement, and a fast
 * rise drags bubbles up from the floor that pop into ripples. Keys step the level and drop a ripple
 * in the middle. The card is a `role="slider"` with vertical orientation; arrows, Page Up, Page
 * Down, Home and End work. With reduced motion the level moves at once and the surface stays flat.
 */
export function LiquidSlider({
  label,
  value: valueProp,
  defaultValue,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  unit,
  format = defaultFormat,
  total,
  tone = 'accent',
  thresholds,
  readOnly = false,
  className,
}: LiquidSliderProps) {
  const [internal, setInternal] = useState(() => clamp(defaultValue ?? min, min, max))
  const value = clamp(valueProp ?? internal, min, max)
  const [dragging, setDragging] = useState(false)
  const labelId = useId()
  const reduced = useReducedMotion() ?? false

  const rootRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const surfaceRef = useRef<SVGPathElement>(null)
  const bodyRef = useRef<SVGPathElement>(null)
  const lipRef = useRef<SVGPathElement>(null)
  const bubblesRef = useRef<Array<SVGCircleElement | null>>([])

  const fraction = (max - min > 0 ? (value - min) / (max - min) : 0) || 0
  // The paths are drawn once from the first level; after that the simulation writes them, so a render never resets them.
  const [initial] = useState(() => {
    const y = levelToY(fraction)
    return { surface: surfacePath(y, FLAT), body: bodyPath(y, FLAT), lip: lipPath(y, FLAT) }
  })

  const sim = useRef({
    heights: new Float64Array(COLUMNS),
    speeds: new Float64Array(COLUMNS),
    accels: new Float64Array(COLUMNS),
    level: fraction,
    levelSpeed: 0,
    target: fraction,
    bubbles: [] as Bubble[],
    raf: 0,
    last: 0,
    carry: 0,
    // The pointer, while held: where it is in drawing units, and its sideways speed.
    held: false,
    pointerId: -1,
    px: 0,
    py: 0,
    pvx: 0,
    lastPx: 0,
    lastT: 0,
    reduced: false,
    seed: 1,
  })

  // Handlers outlive the render they came from; they read the props here.
  const latest = useRef({ value, min, max, step, onValueChange })
  useLayoutEffect(() => {
    latest.current = { value, min, max, step, onValueChange }
  })

  const commit = useCallback(
    (next: number) => {
      const { min: lo, max: hi, step: inc } = latest.current
      const snapped = clamp(Number((Math.round((next - lo) / inc) * inc + lo).toFixed(10)), lo, hi)
      if (snapped === latest.current.value) return
      // A light tap each time the level crosses a quarter.
      const quarter = (hi - lo) / 4
      if (
        Math.floor((snapped - lo) / quarter) !== Math.floor((latest.current.value - lo) / quarter)
      )
        haptic(4)
      latest.current.value = snapped
      if (valueProp === undefined) setInternal(snapped)
      latest.current.onValueChange?.(snapped)
    },
    [valueProp],
  )

  // Deterministic, so bubbles never depend on Math.random.
  const random = useCallback(() => {
    const s = sim.current
    s.seed = (s.seed * 16_807) % 2_147_483_647
    return s.seed / 2_147_483_647
  }, [])

  const draw = useCallback(() => {
    const s = sim.current
    const y = levelToY(s.level)
    surfaceRef.current?.setAttribute('d', surfacePath(y, s.heights))
    bodyRef.current?.setAttribute('d', bodyPath(y, s.heights))
    lipRef.current?.setAttribute('d', lipPath(y, s.heights))
    for (let i = 0; i < MAX_BUBBLES; i++) {
      const node = bubblesRef.current[i]
      const bubble = s.bubbles[i]
      if (!node) continue
      if (bubble) {
        node.setAttribute('cx', f(bubble.x + Math.sin(bubble.phase) * 1.6))
        node.setAttribute('cy', f(bubble.y))
        node.setAttribute('r', f(bubble.r))
        node.style.opacity = '1'
      } else node.style.opacity = '0'
    }
  }, [])

  // The level rides a spring toward its target. When it rises fast, the pour drags bubbles in from the floor.
  const stepLevel = useCallback(() => {
    const s = sim.current
    const force = (s.target - s.level) * LEVEL_STIFFNESS - s.levelSpeed * LEVEL_DAMPING
    s.levelSpeed += force * STEP
    s.level += s.levelSpeed * STEP
    if (s.levelSpeed > 0.5 && s.bubbles.length < MAX_BUBBLES && random() < s.levelSpeed * 0.05)
      s.bubbles.push({
        x: LEFT + 10 + random() * (RIGHT - LEFT - 20),
        y: FLOOR_Y + 2,
        r: 1.2 + random() * 2,
        speed: 40 + random() * 50,
        phase: random() * Math.PI * 2,
      })
  }, [random])

  // One step of the wave: each column accelerates toward its neighbours' average and back to rest, then the volume is
  // re-levelled so the waves only move liquid around.
  const stepWaves = useCallback(() => {
    const s = sim.current
    const { heights: h, speeds: v, accels: a } = s
    const levelY = levelToY(s.level)
    for (let i = 0; i < COLUMNS; i++) {
      const l = i === 0 ? 0 : i - 1
      const r = i === COLUMNS - 1 ? i : i + 1
      let accel =
        SPREAD * (at(h, l) + at(h, r) - 2 * at(h, i)) +
        VISCOSITY * (at(v, l) + at(v, r) - 2 * at(v, i)) -
        TENSION * at(h, i) -
        DAMPING * at(v, i)
      if (s.held) {
        const reach = (columnX(i) - s.px) / ((RIGHT - LEFT) / COLUMNS)
        const weight = Math.exp(-(reach * reach) / (GRAB_REACH * GRAB_REACH))
        const pull = clamp(s.py - (levelY + at(h, i)), -GRAB_MAX, GRAB_MAX)
        accel += GRAB * pull * weight * 0.05
        accel -= STIR * s.pvx * ((i - (COLUMNS - 1) / 2) / COLUMNS) * 60
      }
      a[i] = accel
    }
    let mean = 0
    for (let i = 0; i < COLUMNS; i++) {
      v[i] = at(v, i) + at(a, i) * STEP
      h[i] = clamp(at(h, i) + at(v, i) * STEP, -MAX_WAVE, MAX_WAVE)
      mean += at(h, i)
    }
    mean /= COLUMNS
    let energy = 0
    for (let i = 0; i < COLUMNS; i++) {
      h[i] = at(h, i) - mean
      energy += Math.abs(at(h, i)) + Math.abs(at(v, i)) * STEP
    }
    return energy / COLUMNS
  }, [])

  // Bubbles rise with a wobble and pop at the surface, leaving a ripple.
  const stepBubbles = useCallback(() => {
    const s = sim.current
    const levelY = levelToY(s.level)
    for (let i = s.bubbles.length - 1; i >= 0; i--) {
      const bubble = s.bubbles[i]
      if (!bubble) continue
      bubble.y -= bubble.speed * STEP
      bubble.phase += STEP * 9
      if (bubble.y <= levelY + heightAt(s.heights, bubble.x) + 1) {
        const column = clamp(
          Math.round(((bubble.x - LEFT) / (RIGHT - LEFT)) * (COLUMNS - 1)),
          0,
          COLUMNS - 1,
        )
        s.speeds[column] = at(s.speeds, column) - 30 * bubble.r
        s.bubbles.splice(i, 1)
      }
    }
  }, [])

  const tick = useCallback(
    (now: number) => {
      const s = sim.current
      s.raf = 0
      const elapsed = s.last ? Math.min((now - s.last) / 1000, 0.05) : STEP
      s.last = now
      s.carry += elapsed
      let energy = 0
      while (s.carry >= STEP) {
        stepLevel()
        energy = stepWaves()
        stepBubbles()
        s.carry -= STEP
      }
      // The sideways speed fades when the pointer stops moving.
      s.pvx *= 0.85
      draw()
      const settled =
        !s.held &&
        energy < REST_EPSILON &&
        Math.abs(s.target - s.level) < 0.0005 &&
        Math.abs(s.levelSpeed) < 0.001 &&
        s.bubbles.length === 0
      if (settled) {
        s.level = s.target
        s.heights.fill(0)
        s.speeds.fill(0)
        s.last = 0
        draw()
        return
      }
      s.raf = requestAnimationFrame(tick)
    },
    [draw, stepBubbles, stepLevel, stepWaves],
  )

  const wake = useCallback(() => {
    const s = sim.current
    if (s.reduced) {
      s.level = s.target
      s.levelSpeed = 0
      s.heights.fill(0)
      s.speeds.fill(0)
      s.bubbles.length = 0
      draw()
      return
    }
    if (!s.raf) s.raf = requestAnimationFrame(tick)
  }, [draw, tick])

  useEffect(() => {
    sim.current.reduced = reduced
    if (reduced) wake()
  }, [reduced, wake])

  useEffect(() => {
    const s = sim.current
    // Paused while the tab is hidden; the loop picks up again on return.
    const onVisibility = () => {
      if (document.hidden && s.raf) {
        cancelAnimationFrame(s.raf)
        s.raf = 0
        s.last = 0
      } else if (!document.hidden) wake()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [wake])

  // A value set from outside a drag (a controlled prop or a key press) moves the target; the liquid follows on its own.
  useEffect(() => {
    const s = sim.current
    if (s.held || Math.abs(s.target - fraction) <= 1e-6) return
    s.target = fraction
    wake()
  }, [fraction, wake])

  const localPoint = (event: PointerEvent) => {
    const rect = svgRef.current?.getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return {
      x: ((event.clientX - rect.left) / rect.width) * WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
    }
  }

  const follow = (event: PointerEvent) => {
    const s = sim.current
    const point = localPoint(event)
    const now = event.timeStamp
    if (s.lastT && now > s.lastT) {
      const vx = ((point.x - s.lastPx) / (now - s.lastT)) * 1000
      s.pvx = s.pvx * 0.6 + clamp(vx, -900, 900) * 0.4
    }
    s.lastPx = point.x
    s.lastT = now
    s.px = clamp(point.x, LEFT, RIGHT)
    s.py = clamp(point.y, FULL_Y, EMPTY_Y)
    const level = clamp((EMPTY_Y - point.y) / (EMPTY_Y - FULL_Y), 0, 1)
    s.target = level
    const { min: lo, max: hi } = latest.current
    commit(lo + level * (hi - lo))
    wake()
  }

  const onPointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (readOnly || (event.pointerType === 'mouse' && event.button !== 0)) return
    const s = sim.current
    // A second finger mid-drag is ignored rather than jumping the level.
    if (s.held) return
    event.preventDefault()
    // Focus without scrolling or a ring, so the keyboard picks up where the hand left off.
    rootRef.current?.focus({ preventScroll: true, focusVisible: false })
    event.currentTarget.setPointerCapture(event.pointerId)
    s.held = true
    s.pointerId = event.pointerId
    s.lastT = 0
    s.pvx = 0
    setDragging(true)
    follow(event)
  }

  const onPointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const s = sim.current
    if (s.held && s.pointerId === event.pointerId) follow(event)
  }

  const onPointerUp = (event: PointerEvent<SVGSVGElement>) => {
    const s = sim.current
    if (!s.held || s.pointerId !== event.pointerId) return
    s.held = false
    setDragging(false)
    // Settle on the step the readout shows.
    const { value: v, min: lo, max: hi } = latest.current
    s.target = hi - lo > 0 ? (v - lo) / (hi - lo) : 0
    wake()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (readOnly) return
    const big = Math.max(step, (max - min) / 10)
    const moves: Record<string, number> = {
      ArrowUp: value + step,
      ArrowRight: value + step,
      ArrowDown: value - step,
      ArrowLeft: value - step,
      PageUp: value + big,
      PageDown: value - big,
      Home: min,
      End: max,
    }
    const next = moves[event.key]
    if (next === undefined) return
    event.preventDefault()
    commit(next)
    // A drop in the middle, so a key press ripples too.
    const s = sim.current
    if (!s.reduced) {
      const middle = Math.floor(COLUMNS / 2)
      s.speeds[middle] = at(s.speeds, middle) + (next > value ? -90 : 90)
      wake()
    }
  }

  const text = format(value)
  const band = (thresholds ?? [])
    .toSorted((a, b) => a.from - b.from)
    .findLast((t) => value >= t.from)
  const capacity =
    total === undefined
      ? undefined
      : `${(Math.round(fraction * total * 10) / 10).toLocaleString('en-US')} of ${total.toLocaleString('en-US')}${unit ? ` ${unit}` : ''}`
  const spoken = [unit && total === undefined ? `${text} ${unit}` : text, capacity, band?.label]
    .filter(Boolean)
    .join(', ')

  return (
    <div
      ref={rootRef}
      role="slider"
      tabIndex={0}
      aria-labelledby={labelId}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={spoken}
      aria-readonly={readOnly || undefined}
      className={cn(
        'relative shrink-0 overflow-hidden rounded-card bg-surface text-ink shadow-card select-none',
        tones[band?.tone ?? tone],
        className,
      )}
      style={{ width: WIDTH, height: HEIGHT }}
      onKeyDown={onKeyDown}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 p-5">
        <p id={labelId} className="text-sm leading-body text-ink-2">
          {label}
        </p>
        <p className="mt-0.5 flex items-baseline gap-1 text-2xl leading-snug font-semibold tracking-display">
          <RollingNumber value={value} text={text} />
          {unit && total === undefined && (
            <span className="text-base font-normal tracking-body text-ink-3">{unit}</span>
          )}
        </p>
      </div>
      {(capacity || band) && (
        <div className="pointer-events-none absolute inset-x-5 bottom-4 flex items-baseline justify-between gap-3">
          <span className="text-xs leading-body text-ink-2 tabular-nums">{capacity}</span>
          {band && (
            <span className="text-label leading-body font-medium text-(--liquid-text) transition-colors duration-standard ease-standard motion-reduce:transition-none">
              {band.label}
            </span>
          )}
        </div>
      )}

      <svg
        ref={svgRef}
        aria-hidden="true"
        className={cn(
          'absolute inset-0 touch-none',
          readOnly ? 'cursor-default' : dragging ? 'cursor-grabbing' : 'cursor-grab',
        )}
        width={WIDTH}
        height={HEIGHT}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onLostPointerCapture={onPointerUp}
      >
        <defs>
          <clipPath id={`${labelId}-glass`}>
            <path
              d={`M${LEFT} ${RIM_Y} L${RIGHT} ${RIM_Y} L${RIGHT} ${FLOOR_Y} A${RADIUS} ${RY} 0 0 1 ${LEFT} ${FLOOR_Y} Z`}
            />
          </clipPath>
        </defs>

        {/* The back of the glass. */}
        <path
          className="fill-inset"
          d={`M${LEFT} ${RIM_Y} A${RADIUS} ${RY} 0 0 1 ${RIGHT} ${RIM_Y} L${RIGHT} ${FLOOR_Y} A${RADIUS} ${RY} 0 0 1 ${LEFT} ${FLOOR_Y} Z`}
        />
        <path
          className="fill-none stroke-line"
          d={`M${LEFT} ${FLOOR_Y} A${RADIUS} ${RY} 0 0 1 ${RIGHT} ${FLOOR_Y}`}
          strokeWidth={1}
        />

        <g clipPath={`url(#${labelId}-glass)`}>
          <path ref={bodyRef} className={cn('fill-(--liquid)', tint)} d={initial.body} />
          {Array.from({ length: MAX_BUBBLES }, (_, i) => (
            <circle
              key={i}
              ref={(node) => {
                bubblesRef.current[i] = node
              }}
              className={cn(bubbleClass, tint)}
              cx={CX}
              cy={FLOOR_Y}
              r={1}
              strokeWidth={0.75}
              style={{ opacity: 0 }}
            />
          ))}
          <path ref={surfaceRef} className={cn(surfaceClass, tint)} d={initial.surface} />
          <path
            ref={lipRef}
            className={cn(lipClass, tint)}
            d={initial.lip}
            strokeLinecap="round"
            strokeWidth={1}
          />
        </g>

        {/* Graduations, printed on the front of the glass. */}
        {TICKS.map((t) => {
          const y = Math.round(levelToY(t) + RY * 0.55)
          return (
            <g key={t}>
              <line
                className="stroke-[color-mix(in_oklab,var(--ink)_25%,transparent)]"
                strokeWidth={1}
                x1={RIGHT - 14}
                x2={RIGHT - 4}
                y1={y}
                y2={y}
              />
              <text
                className="fill-ink-3 text-micro tabular-nums"
                dominantBaseline="middle"
                x={RIGHT + 8}
                y={y}
              >
                {format(min + t * (max - min))}
              </text>
            </g>
          )
        })}

        {/* The glass itself: rim, walls and the front of the floor. */}
        <ellipse
          className="fill-none stroke-line-strong"
          cx={CX}
          cy={RIM_Y}
          rx={RADIUS}
          ry={RY}
          strokeWidth={1.5}
        />
        <path
          className="fill-none stroke-line-strong"
          d={`M${LEFT} ${RIM_Y} L${LEFT} ${FLOOR_Y} A${RADIUS} ${RY} 0 0 0 ${RIGHT} ${FLOOR_Y} L${RIGHT} ${RIM_Y}`}
          strokeWidth={1.5}
        />
        {/* A strip of reflection down the left wall. */}
        <line
          className="stroke-[color-mix(in_oklab,var(--surface)_55%,transparent)]"
          strokeLinecap="round"
          strokeWidth={3}
          x1={LEFT + 9}
          x2={LEFT + 9}
          y1={RIM_Y + 22}
          y2={FLOOR_Y - 14}
        />
      </svg>
    </div>
  )
}

export default LiquidSlider
