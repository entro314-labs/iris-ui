'use client'

import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import type { AnimationPlaybackControls } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import { haptic } from '@/lib/haptic'
import { motionTokens } from '@/lib/motion-tokens'
import { RollingNumber, physicalSpring } from '@/lib/rolling-number'
import { cn } from '@/lib/utils'

export interface NotchDialProps {
  /** Visible label inside the knob; it also names the dial. */
  label: string
  min?: number
  max?: number
  step?: number
  /** Initial value when uncontrolled. A double click on the knob returns here. Defaults to `min`. */
  defaultValue?: number
  /** Controlled value. */
  value?: number
  /** Runs each time the dial clicks into a new notch. */
  onValueChange?: (value: number) => void
  /** Formats the readout, the end labels and the spoken value. */
  format?: (value: number) => string
  /** Diameter in px. */
  size?: number
  disabled?: boolean
  className?: string
}

/** The dial sweeps 270°, from 7:30 to 4:30 on a clock face. */
const SWEEP = 270
const START_ANGLE = -135
/**
 * How far, in degrees, the knob winds past either end; the pull flattens toward it, so it slows
 * instead of hitting a wall.
 */
const MAX_OVERSHOOT = 16
/**
 * While dragging, the knob is pulled this much toward the nearest notch, which is what makes it
 * click from step to step.
 */
const NOTCH_PULL = 0.65
const MAX_TICKS = 56
/**
 * The swell that follows the indicator round the ring: extra length in px at its peak, and its
 * spread in degrees.
 */
const WAVE_HEIGHT = 9
const WAVE_WIDTH = 12
/** Pointer movement this close to the centre gives wild angle jumps. */
const DEAD_ZONE = 14
/**
 * Below this speed (a fraction of the range per second) a release settles into the nearest notch
 * instead of coasting.
 */
const FLICK_THRESHOLD = 0.4
const VELOCITY_WINDOW_MS = 80
/** Seconds of travel a flick is worth: release speed × COAST is the distance coasted. */
const COAST = 0.3
/** Trackpads send many tiny deltas; one notch per this many px of wheel. */
const WHEEL_PX = 40

const settleSpring = physicalSpring(motionTokens.spring.snappy, 0.001)
/**
 * A flick hands its release speed to the spring, so it is written physically; it can run a little
 * past an end and settle back.
 */
const flickSpring = physicalSpring(motionTokens.spring.smooth, 0.005)

const damp = (distance: number, limit: number) => limit * (1 - Math.exp(-distance / limit))
const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high)
const snapTo = (value: number, min: number, step: number) =>
  Number((Math.round((value - min) / step) * step + min).toFixed(10))
const decimalsOf = (value: number) => (String(value).split('.')[1] ?? '').length

/**
 * Rounded, so the server and the browser, whose trig can differ in the last digits, render the same
 * markup.
 */
function polar(cx: number, cy: number, radius: number, angle: number) {
  const rad = (angle * Math.PI) / 180
  return {
    x: Math.round((cx + radius * Math.sin(rad)) * 100) / 100,
    y: Math.round((cy - radius * Math.cos(rad)) * 100) / 100,
  }
}

function pointerAngle(event: PointerEvent, rect: DOMRect) {
  const dx = event.clientX - (rect.left + rect.width / 2)
  const dy = event.clientY - (rect.top + rect.height / 2)
  return { angle: (Math.atan2(dx, -dy) * 180) / Math.PI, distance: Math.hypot(dx, dy) }
}

/**
 * A rotary knob for a number on a range, with notches it clicks into. Turn it by dragging round the
 * knob: it is pulled toward the nearest notch, winds a little past either end with growing
 * resistance, and a flick coasts and lands on a notch. A swell runs round the tick ring with the
 * indicator, and the digits of the readout roll. The knob is a `role="slider"`: arrows, Page Up,
 * Page Down, Home and End work, and the wheel turns it once it has focus. A double click returns to
 * `defaultValue`.
 */
export function NotchDial({
  label,
  min = 0,
  max = 100,
  step: stepProp = 1,
  defaultValue,
  value: valueProp,
  onValueChange,
  format,
  size = 240,
  disabled = false,
  className,
}: NotchDialProps) {
  const labelId = useId()
  const knobRef = useRef<HTMLDivElement>(null)
  const tickRefs = useRef<Array<SVGLineElement | null>>([])
  // The length last written to each tick, so a frame touches only the ticks the swell passes over.
  const tickLengths = useRef<number[]>([])
  const reduced = useReducedMotion() ?? false
  const step = stepProp > 0 ? stepProp : 1
  const range = max - min
  const home = clamp(defaultValue ?? min, min, max)
  const decimals = Math.max(decimalsOf(step), decimalsOf(min))
  const formatValue =
    format ??
    ((input: number) =>
      input.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }))

  const initial = clamp(valueProp ?? home, min, max)
  const [value, setValue] = useState(initial)
  const [grabbing, setGrabbing] = useState(false)
  const committed = useRef(initial)
  const pointerType = useRef('mouse')

  // The raw, unsnapped position in value units. It runs past min and max while winding; everything drawn is derived from it.
  const raw = useMotionValue(initial)
  const animation = useRef<AnimationPlaybackControls | null>(null)
  const drag = useRef<{
    id: number
    // Measured once on grab: reading layout on every move forces a recalculation after each frame's writes.
    rect: DOMRect
    lastAngle: number
    samples: Array<{ t: number; v: number }>
  } | null>(null)

  const rotation = useTransform(raw, (r) => {
    const degPerUnit = range === 0 ? 0 : SWEEP / range
    if (r < min) return START_ANGLE - damp((min - r) * degPerUnit, MAX_OVERSHOOT)
    if (r > max) return START_ANGLE + SWEEP + damp((r - max) * degPerUnit, MAX_OVERSHOOT)
    const notch = snapTo(r, min, step)
    const pulled = notch + (r - notch) * (1 - NOTCH_PULL)
    return START_ANGLE + (pulled - min) * degPerUnit
  })

  // React hears about a turn only when the dial crosses into a new notch, not every frame.
  useMotionValueEvent(raw, 'change', (r) => {
    const next = clamp(snapTo(r, min, step), min, max)
    if (next === committed.current) return
    committed.current = next
    setValue(next)
    onValueChange?.(next)
    if (pointerType.current === 'touch') haptic(1)
  })

  // Follow a controlled value when the parent changes it.
  useEffect(() => {
    if (valueProp === undefined || drag.current) return
    const next = clamp(valueProp, min, max)
    if (next === committed.current) return
    animation.current?.stop()
    committed.current = next
    setValue(next)
    raw.jump(next)
  }, [valueProp, min, max, raw])

  useEffect(() => () => animation.current?.stop(), [])

  const settleTo = (target: number) => {
    animation.current?.stop()
    if (reduced) raw.jump(target)
    else animation.current = animate(raw, target, settleSpring)
  }

  // Keys and the wheel jump straight to the value: they repeat fast, and an animation on each would trail behind.
  const stepBy = (delta: number) => {
    animation.current?.stop()
    pointerType.current = 'keyboard'
    raw.jump(clamp(snapTo(committed.current + delta, min, step), min, max))
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || drag.current) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    animation.current?.stop()
    pointerType.current = event.pointerType
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      id: event.pointerId,
      rect,
      lastAngle: pointerAngle(event, rect).angle,
      samples: [{ t: event.timeStamp, v: raw.get() }],
    }
    setGrabbing(true)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    const { angle, distance } = pointerAngle(event, current.rect)
    if (distance < DEAD_ZONE) {
      current.lastAngle = angle
      return
    }
    // Unwrap, so crossing 6 o'clock doesn't read as a 360° jump.
    let delta = angle - current.lastAngle
    if (delta > 180) delta -= 360
    else if (delta < -180) delta += 360
    current.lastAngle = angle
    const next = raw.get() + (delta / SWEEP) * range
    raw.set(next)
    current.samples.push({ t: event.timeStamp, v: next })
    while (
      current.samples.length > 2 &&
      event.timeStamp - (current.samples[0]?.t ?? 0) > VELOCITY_WINDOW_MS
    )
      current.samples.shift()
  }

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    drag.current = null
    setGrabbing(false)
    const first = current.samples[0]
    const last = current.samples.at(-1) ?? first
    const elapsed = first && last ? (last.t - first.t) / 1000 : 0
    // Holding still before letting go is a placement, not a flick.
    const paused = !last || event.timeStamp - last.t > VELOCITY_WINDOW_MS
    const velocity = first && last && elapsed > 0 && !paused ? (last.v - first.v) / elapsed : 0
    const position = raw.get()
    const inBounds = position >= min && position <= max
    if (reduced || !inBounds || Math.abs(velocity) < range * FLICK_THRESHOLD) {
      settleTo(clamp(snapTo(position, min, step), min, max))
      return
    }
    // A flick projects where it would coast to, lands that on a notch and springs there carrying the release speed.
    animation.current?.stop()
    const target = clamp(snapTo(position + velocity * COAST, min, step), min, max)
    animation.current = animate(raw, target, { ...flickSpring, velocity })
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const big = Math.max(step, snapTo(range / 10, 0, step))
    const keySteps: Record<string, number> = {
      ArrowUp: step,
      ArrowRight: step,
      ArrowDown: -step,
      ArrowLeft: -step,
      PageUp: big,
      PageDown: -big,
      Home: min - committed.current,
      End: max - committed.current,
    }
    const delta = keySteps[event.key]
    if (delta === undefined) return
    event.preventDefault()
    stepBy(delta)
  }

  // The wheel turns the dial only once it has focus, so scrolling the page past it never changes the value. The listener
  // is attached once and reads the latest props through a ref.
  const wheelStep = useRef({ disabled, step, stepBy })
  useLayoutEffect(() => {
    wheelStep.current = { disabled, step, stepBy }
  })
  useEffect(() => {
    const knob = knobRef.current
    if (!knob) return
    let accumulated = 0
    const onWheel = (event: WheelEvent) => {
      const latest = wheelStep.current
      if (latest.disabled || document.activeElement !== knob) return
      event.preventDefault()
      accumulated += event.deltaY
      while (Math.abs(accumulated) >= WHEEL_PX) {
        const sign = Math.sign(accumulated)
        accumulated -= sign * WHEEL_PX
        latest.stepBy(-sign * latest.step)
      }
    }
    knob.addEventListener('wheel', onWheel, { passive: false })
    return () => knob.removeEventListener('wheel', onWheel)
  }, [])

  const center = size / 2
  const tickCount = Math.max(1, Math.min(Math.round(range / step), MAX_TICKS))
  const activeTick = Math.round((range === 0 ? 0 : (value - min) / range) * tickCount)
  const knobSize = size * 0.64
  const outer = size / 2 - 6

  // Ticks swell as the indicator passes them, following its exact angle rather than the snapped value, so a wave travels
  // round the ring as it turns.
  const tickLength = (i: number, indicator: number) => {
    const angle = START_ANGLE + (i / tickCount) * SWEEP
    // Min, mid and max read as the scale's anchors, like a ruler's inch marks.
    const anchor = i === 0 || i === tickCount || i * 2 === tickCount
    const base = anchor ? 14 : i % 5 === 0 ? 10 : 6
    const distance = (angle - indicator) / WAVE_WIDTH
    // With reduced motion the ring holds still.
    const swell = reduced ? 0 : WAVE_HEIGHT * Math.exp(-distance * distance)
    // A tenth of a pixel: finer changes aren't visible, and skipping them leaves most ticks untouched each frame.
    return Math.round((base + swell) * 10) / 10
  }
  const tickFoot = (i: number, length: number) =>
    polar(center, center, outer - length, START_ANGLE + (i / tickCount) * SWEEP)

  // A render rewrites every tick, so the next frame starts from a clean slate.
  useLayoutEffect(() => {
    tickLengths.current = []
  })
  // Written straight to the lines each frame; no render while turning.
  useMotionValueEvent(rotation, 'change', (indicator) => {
    for (let i = 0; i <= tickCount; i++) {
      const line = tickRefs.current[i]
      const length = tickLength(i, indicator)
      if (!line || tickLengths.current[i] === length) continue
      tickLengths.current[i] = length
      const foot = tickFoot(i, length)
      line.setAttribute('x1', String(foot.x))
      line.setAttribute('y1', String(foot.y))
    }
  })
  const minLabel = polar(center, center, outer + 2, START_ANGLE - 12)
  const maxLabel = polar(center, center, outer + 2, START_ANGLE + SWEEP + 12)
  const text = formatValue(value)

  return (
    <div
      className={cn('relative shrink-0 select-none', disabled && 'opacity-50', className)}
      style={{ width: size, height: size }}
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
      >
        {Array.from({ length: tickCount + 1 }, (_, i) => {
          const current = i === activeTick
          const length = tickLength(i, rotation.get())
          const foot = tickFoot(i, length)
          const tip = polar(center, center, outer, START_ANGLE + (i / tickCount) * SWEEP)
          return (
            <line
              key={i}
              ref={(node) => {
                tickRefs.current[i] = node
              }}
              className={cn(
                'transition-[stroke] duration-fast ease-standard motion-reduce:transition-none',
                current ? 'stroke-accent' : i < activeTick ? 'stroke-ink' : 'stroke-line-strong',
              )}
              strokeLinecap="round"
              strokeWidth={current ? 2 : 1.5}
              x1={foot.x}
              y1={foot.y}
              x2={tip.x}
              y2={tip.y}
            />
          )
        })}
      </svg>

      <span
        aria-hidden="true"
        className="absolute -translate-x-1/2 text-micro leading-none text-ink-3 tabular-nums"
        style={{ left: minLabel.x, top: minLabel.y }}
      >
        {formatValue(min)}
      </span>
      <span
        aria-hidden="true"
        className="absolute -translate-x-1/2 text-micro leading-none text-ink-3 tabular-nums"
        style={{ left: maxLabel.x, top: maxLabel.y }}
      >
        {formatValue(max)}
      </span>

      <div
        ref={knobRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-labelledby={labelId}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={text}
        aria-disabled={disabled || undefined}
        className={cn(
          'absolute top-1/2 left-1/2 -translate-1/2 touch-none rounded-full bg-surface shadow-raised',
          grabbing ? 'cursor-grabbing' : 'cursor-grab',
          disabled && 'cursor-not-allowed',
        )}
        style={{ width: knobSize, height: knobSize }}
        onDoubleClick={() => {
          if (disabled) return
          pointerType.current = 'mouse'
          settleTo(home)
        }}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onLostPointerCapture={onPointerUp}
      >
        {/* Only the indicator turns; the readout stays upright. */}
        <motion.div aria-hidden="true" className="absolute inset-0" style={{ rotate: rotation }}>
          <span className="absolute top-2.5 left-1/2 h-3 w-0.75 -translate-x-1/2 rounded-full bg-ink" />
        </motion.div>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-1">
          <span id={labelId} className="text-xs leading-none text-ink-2">
            {label}
          </span>
          <span
            aria-hidden="true"
            className="text-3xl leading-none font-semibold tracking-display text-ink"
          >
            <RollingNumber value={value} text={text} />
          </span>
        </div>
      </div>
    </div>
  )
}

export default NotchDial
