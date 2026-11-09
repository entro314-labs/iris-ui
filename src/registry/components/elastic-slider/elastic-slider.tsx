'use client'

import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react'
import type { MotionStyle } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { FocusEvent, KeyboardEvent, PointerEvent, ReactNode } from 'react'

import { haptic } from '@/lib/haptic'
import { motionTokens } from '@/lib/motion-tokens'
import { RollingNumber, physicalSpring } from '@/lib/rolling-number'
import { cn } from '@/lib/utils'
import {
  rubber,
  sliderBubbleAnchorClass,
  sliderBubbleClass,
  sliderBubbleMotion,
  sliderFillClass,
  sliderFillClip,
  sliderHeaderClass,
  sliderLayerClass,
  sliderMarkClass,
  sliderMarksClass,
  sliderRailClass,
  sliderReadoutClass,
  sliderRootClass,
  sliderSurfaceClass,
  sliderThumbClass,
  sliderTickClass,
  sliderTrackClass,
} from '@/registry/components/slider/slider'

export interface ElasticSliderMark {
  value: number
  label?: string
}

export interface ElasticSliderProps {
  /** Visible label; it also names the thumb. */
  label: string
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  /** Runs once a drag is released or a key changes the value. */
  onValueCommit?: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** PageUp, PageDown, and Shift with an arrow move this far. Defaults to a tenth of the range. */
  largeStep?: number
  /**
   * Detents. A dragged thumb clicks into each one and holds for a few pixels before letting go.
   * Labels print under the track.
   */
  marks?: Array<number | ElasticSliderMark>
  /**
   * Without marks: pulls the thumb to the nearest tenth of the range when it passes within a few
   * pixels, with no ticks drawn.
   */
  magnetic?: boolean
  /** Formats the readout, the bubble, and the spoken value. */
  format?: (value: number) => string
  /**
   * Show the value beside the label. The bubble over the thumb still appears while dragging or
   * using keys.
   */
  showValue?: boolean
  /**
   * Icons at either end. The one on the side being pulled past its limit is pushed outward with the
   * track.
   */
  startIcon?: ReactNode
  endIcon?: ReactNode
  /** Submits the value with a form. */
  name?: string
  disabled?: boolean
  className?: string
}

interface Drag {
  pointer: number
  grab: number
  samples: Array<{ t: number; p: number }>
  detent: number | null
  edge: number
  type: string
}

const { spring, duration } = motionTokens
const enterEase = [...motionTokens.ease.enter] as [number, number, number, number]
const thumbSpring = physicalSpring(spring.snappy)
/** The stretch lets go with more life than anything else here: it is the one thing the user threw. */
const snapBack = physicalSpring({ visualDuration: 0.5, bounce: 0.42 }, 0.05)
/**
 * Pixels the track may stretch past a limit, the pixel reach of a detent, and the speed a key press
 * at a limit hits the wall with.
 */
const STRETCH = 26,
  DETENT_PX = 7,
  BUMP_PX = 260
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
const decimalsOf = (value: number) => (String(value).split('.')[1] ?? '').length

/**
 * A single value slider made of something that gives, in the same chrome as Slider. The track
 * stretches like rubber past either end and springs back with the release velocity, a value tag
 * hangs off the thumb and sways with its speed, and marks act as detents the thumb clicks into.
 * Arrows, Shift+arrows, PageUp, PageDown, Home, and End work as in a native range input. Set
 * `--slider-track`, `--slider-thumb`, `--slider-knob` and `--slider-frame` on the root to resize.
 */
export function ElasticSlider({
  label,
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step: stepProp = 1,
  largeStep,
  marks,
  magnetic = false,
  format,
  showValue = true,
  startIcon,
  endIcon,
  name,
  disabled,
  className,
}: ElasticSliderProps) {
  const reduced = useReducedMotion() ?? false
  const labelId = useId()
  const step = stepProp > 0 ? stepProp : 1
  const span = max - min || 1
  const decimals = Math.max(decimalsOf(step), decimalsOf(min))
  const [internal, setInternal] = useState(() => clamp(defaultValue ?? min, min, max))
  const current = value === undefined ? internal : clamp(value, min, max)
  const formatValue =
    format ??
    ((input: number) =>
      input.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }))
  const pct = (input: number) => ((input - min) / span) * 100
  const valueAt = (percent: number) => min + (percent / 100) * span
  const snap = (input: number) =>
    clamp(Number((min + Math.round((input - min) / step) * step).toFixed(decimals)), min, max)
  const markList = (marks ?? [])
    .map((mark) => (typeof mark === 'number' ? { value: mark } : mark))
    .filter((mark) => mark.value >= min && mark.value <= max)
  const ticks = markList.filter((mark) => mark.value > min && mark.value < max)

  const trackRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)
  const tickRefs = useRef(new Map<number, HTMLSpanElement[]>())
  const latest = useRef(current)
  const goal = useRef(pct(current))
  const drag = useRef<Drag | null>(null)
  const pointerFocus = useRef(false)
  // The rail is the scale for the pointer and the detents; the track is what the stretch scales.
  const railWidth = useRef(1)
  const trackWidth = useRef(1)
  const lingerTimer = useRef<number | undefined>(undefined)
  const [dragging, setDragging] = useState(false)
  const [keyFocus, setKeyFocus] = useState(false)
  const [quiet, setQuiet] = useState(false)
  const [linger, setLinger] = useState(false)

  // The thumb is a committed position plus a catch-up offset, so it can glide into a detent or to a pressed spot while the pointer
  // keeps moving the position 1:1. `over` is the rubber-band stretch in pixels, signed by side.
  const pos = useMotionValue(pct(current))
  const lag = useMotionValue(0)
  const over = useMotionValue(0)
  const shown = useTransform(() => pos.get() + lag.get())
  const thumbX = useTransform(shown, (at) => `${at - 100}%`)
  const clipPath = useTransform(shown, (at) => sliderFillClip(clamp(at, 0, 100)))
  // Stretch: the whole track grows away from its anchored end by the pixels the thumb is pulled past the limit, so the knob stays
  // inside it. The fill and ticks ride along as its children.
  const scaleX = useTransform(over, (px) => 1 + Math.abs(px) / trackWidth.current)
  const originX = useTransform(over, (px) => (px < 0 ? 1 : 0))
  const startShift = useTransform(over, (px) => Math.min(0, px))
  const endShift = useTransform(over, (px) => Math.max(0, px))
  // The tag trails the thumb on a soft spring, so it lags more the faster the thumb moves, and swings on its tail with that speed.
  const trailed = useSpring(shown, { stiffness: 420, damping: 30, mass: 0.7 })
  const bubbleAt = reduced ? shown : trailed
  const bubbleX = useTransform(bubbleAt, (at) => `${at - 100}%`)
  const speed = useVelocity(trailed)
  const rotate = useTransform(speed, (velocity) =>
    reduced ? 0 : clamp((-velocity / 100) * railWidth.current * 0.009, -11, 11),
  )

  const emit = (next: number) => {
    if (latest.current === next) return
    latest.current = next
    if (value === undefined) setInternal(next)
    onValueChange?.(next)
  }

  // Values from outside a drag (keys, props) spring the thumb to their place from wherever it is on screen.
  useLayoutEffect(() => {
    latest.current = current
    const target = pct(current)
    if (drag.current || goal.current === target) return
    goal.current = target
    const from = pos.get() + lag.get()
    lag.jump(0)
    pos.jump(from)
    if (reduced) pos.jump(target)
    else animate(pos, target, thumbSpring)
  })
  useEffect(() => {
    const rail = railRef.current,
      track = trackRef.current
    if (!rail || !track || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      railWidth.current = rail.offsetWidth || 1
      trackWidth.current = track.offsetWidth || 1
    })
    observer.observe(rail)
    observer.observe(track)
    return () => observer.disconnect()
  }, [])
  useEffect(() => () => window.clearTimeout(lingerTimer.current), [])

  /**
   * Focus that follows a pointer keeps the thumb quiet: no ring and no bubble until a key is
   * pressed.
   */
  function focusFromPointer() {
    const node = thumbRef.current
    if (!node || document.activeElement === node) return
    setQuiet(true)
    pointerFocus.current = true
    node.focus({ preventScroll: true })
    pointerFocus.current = false
  }
  /**
   * A detent answers with a small pop of its tick (both copies, so the pop shows whichever side of
   * the thumb it is on) and, where the device supports it, a short tap of vibration.
   */
  function pulse(mark: number, touch: boolean) {
    const nodes = tickRefs.current.get(mark) ?? []
    if (!reduced)
      for (const node of nodes)
        animate(node, { scale: [1, 2.1, 1] }, { duration: 0.34, ease: enterEase })
    if (touch) haptic(6)
  }
  const registerTick = (mark: number, node: HTMLSpanElement | null) => {
    const list = tickRefs.current.get(mark) ?? []
    if (node) list.push(node)
    else list.length = 0
    tickRefs.current.set(mark, list)
  }
  /**
   * Moves the thumb to a new resting spot through a spring on the catch-up offset, so the jump
   * reads as travel.
   */
  function glide(placed: number) {
    const from = pos.get() + lag.get()
    pos.set(placed)
    if (reduced) {
      lag.jump(0)
      return
    }
    lag.jump(from - placed)
    animate(lag, 0, thumbSpring)
  }
  // Marks are the detents; a magnetic slider without marks uses the tenths of its range instead.
  const detents =
    markList.length > 0
      ? markList.map((mark) => mark.value)
      : magnetic
        ? Array.from({ length: 11 }, (_, k) => snap(min + (k / 10) * span))
        : []
  const detentAt = (percent: number) => {
    let best: number | null = null,
      gap = DETENT_PX + 1
    for (const detent of detents) {
      const distance = Math.abs(((percent - pct(detent)) / 100) * railWidth.current)
      if (distance <= DETENT_PX && distance < gap) {
        best = detent
        gap = distance
      }
    }
    return best
  }

  function follow(state: Drag, at: number, time: number, first = false) {
    const raw = at - state.grab
    const edge = clamp(raw, 0, 100)
    over.set(reduced ? 0 : rubber(((raw - edge) / 100) * railWidth.current, STRETCH))
    const detent = detentAt(edge)
    const placed = detent === null ? edge : pct(detent)
    if (first || detent !== state.detent) {
      if (detent !== null && !first) pulse(detent, state.type === 'touch')
      glide(placed)
    } else pos.set(placed)
    state.detent = detent
    state.edge = edge
    state.samples.push({ t: time, p: placed })
    if (state.samples.length > 6) state.samples.shift()
    emit(detent ?? snap(valueAt(edge)))
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0 || !event.isPrimary) return
    const rect = railRef.current?.getBoundingClientRect()
    if (!rect) return
    railWidth.current = rect.width || 1
    const at = ((event.clientX - rect.left) / railWidth.current) * 100
    const grabbed = !!(event.target as HTMLElement).closest('[data-thumb]')
    event.currentTarget.setPointerCapture(event.pointerId)
    const from = pos.get() + lag.get()
    lag.jump(0)
    pos.jump(from)
    const state: Drag = {
      pointer: event.pointerId,
      grab: grabbed ? at - from : 0,
      samples: [],
      detent: null,
      edge: from,
      type: event.pointerType,
    }
    drag.current = state
    setDragging(true)
    window.clearTimeout(lingerTimer.current)
    setLinger(false)
    focusFromPointer()
    // A grabbed thumb stays put under the finger; a pressed track pulls the thumb over on a spring.
    follow(state, grabbed ? from + state.grab : at, event.timeStamp, true)
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current
    if (!state || state.pointer !== event.pointerId) return
    const rect = railRef.current?.getBoundingClientRect()
    if (!rect) return
    follow(state, ((event.clientX - rect.left) / (rect.width || 1)) * 100, event.timeStamp)
  }
  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current
    if (!state || state.pointer !== event.pointerId) return
    drag.current = null
    const samples = state.samples,
      first = samples[0],
      last = samples.at(-1)
    const elapsed = last && first ? (last.t - first.t) / 1000 : 0
    const velocity =
      (elapsed > 0.008 && event.timeStamp - last!.t < 60 ? (last!.p - first!.p) / elapsed : 0) +
      lag.getVelocity()
    const next = state.detent ?? snap(valueAt(state.edge))
    const from = pos.get() + lag.get(),
      target = pct(next)
    lag.jump(0)
    pos.jump(from)
    goal.current = target
    if (reduced) {
      pos.jump(target)
      over.jump(0)
    } else {
      animate(pos, target, { ...thumbSpring, velocity })
      animate(over, 0, { ...snapBack, velocity: over.getVelocity() })
    }
    emit(next)
    setDragging(false)
    setLinger(true)
    lingerTimer.current = window.setTimeout(() => setLinger(false), 700)
    onValueCommit?.(next)
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return
    const now = latest.current
    const large = largeStep ?? Math.max(step, snap(min + span / 10) - min)
    const moves: Record<string, number> = {
      ArrowRight: step,
      ArrowUp: step,
      ArrowLeft: -step,
      ArrowDown: -step,
      PageUp: large,
      PageDown: -large,
    }
    let wanted: number
    if (event.key === 'Home') wanted = min
    else if (event.key === 'End') wanted = max
    else if (event.key in moves)
      wanted =
        now +
        (event.shiftKey && event.key.startsWith('Arrow')
          ? Math.sign(moves[event.key]!) * large
          : moves[event.key]!)
    else return
    event.preventDefault()
    setKeyFocus(true)
    setQuiet(false)
    const next = snap(wanted)
    // At a limit the track still stretches toward the press and snaps back, so the key visibly lands on something.
    if (next === now) {
      const toward = Math.sign(wanted - now)
      if (toward && !reduced) animate(over, 0, { ...snapBack, velocity: toward * BUMP_PX })
      return
    }
    emit(next)
    if (markList.some((mark) => mark.value === next)) pulse(next, false)
    onValueCommit?.(next)
  }
  function onFocus(event: FocusEvent<HTMLDivElement>) {
    if (!pointerFocus.current && event.currentTarget.matches(':focus-visible')) setKeyFocus(true)
  }

  const text = formatValue(current)
  const labelled = markList.filter((mark) => mark.label)
  const bubble = dragging || keyFocus || linger

  return (
    <div
      className={cn(sliderRootClass, className)}
      data-disabled={disabled || undefined}
      data-dragging={dragging || undefined}
      data-marks={labelled.length > 0 || undefined}
    >
      <div className={sliderHeaderClass}>
        <span id={labelId} className="min-w-0 font-medium">
          {label}
        </span>
        {showValue && (
          <span className={sliderReadoutClass} aria-hidden="true">
            <RollingNumber value={current} text={text} />
          </span>
        )}
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center">
        {startIcon && (
          <motion.span
            className="mr-3 flex text-ink-3 will-change-transform [grid-area:1/1]"
            style={{ x: startShift }}
            aria-hidden="true"
          >
            {startIcon}
          </motion.span>
        )}
        {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the pointer surface around the track; keyboard access lives on the role="slider" thumb */}
        <div
          className={sliderSurfaceClass}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onLostPointerCapture={onPointerEnd}
          onMouseDown={(event) => event.preventDefault()}
        >
          <motion.div
            ref={trackRef}
            className={cn(sliderTrackClass, 'will-change-transform')}
            style={{ scaleX, originX }}
          >
            <div ref={railRef} className={sliderRailClass}>
              {ticks.map((mark) => (
                <span
                  key={mark.value}
                  ref={(node) => registerTick(mark.value, node)}
                  className={sliderTickClass.off}
                  style={{ left: `${pct(mark.value)}%` }}
                />
              ))}
            </div>
            <motion.div className={sliderFillClass} style={{ clipPath }}>
              <div className={sliderRailClass}>
                {ticks.map((mark) => (
                  <span
                    key={mark.value}
                    ref={(node) => registerTick(mark.value, node)}
                    className={sliderTickClass.on}
                    style={{ left: `${pct(mark.value)}%` }}
                  />
                ))}
              </div>
            </motion.div>
          </motion.div>
          <div className={sliderLayerClass}>
            <motion.div className="absolute inset-0" style={{ x: bubbleX }}>
              {/* The tag hangs from its bottom edge, so a swing pivots on the thumb; it moves with the stretch too. */}
              <motion.span
                className={sliderBubbleAnchorClass}
                style={{ x: over, '--at': bubbleAt } as MotionStyle}
              >
                <AnimatePresence>
                  {bubble && (
                    <motion.span
                      key="bubble"
                      className={cn(sliderBubbleClass, 'origin-[50%_130%]')}
                      aria-hidden="true"
                      style={{ rotate }}
                      initial={reduced ? { opacity: 0 } : sliderBubbleMotion.in}
                      animate={sliderBubbleMotion.rest}
                      exit={
                        reduced
                          ? { opacity: 0, transition: { duration: duration.instant } }
                          : sliderBubbleMotion.out
                      }
                      transition={
                        reduced ? { duration: duration.instant } : sliderBubbleMotion.enter
                      }
                    >
                      <RollingNumber value={current} text={text} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.span>
            </motion.div>
            <motion.div className="absolute inset-0" style={{ x: thumbX }}>
              <motion.div className="absolute inset-0" style={{ x: over }}>
                <motion.div
                  ref={thumbRef}
                  role="slider"
                  data-thumb=""
                  data-active={dragging || undefined}
                  data-quiet={quiet || undefined}
                  className={sliderThumbClass}
                  tabIndex={disabled ? -1 : 0}
                  aria-labelledby={labelId}
                  aria-valuemin={min}
                  aria-valuemax={max}
                  aria-valuenow={current}
                  aria-valuetext={text}
                  aria-orientation="horizontal"
                  aria-disabled={disabled || undefined}
                  initial={false}
                  // Held, the knob gives a little under the finger; it sits inside the track, so it never grows past it.
                  animate={{ scale: dragging ? 0.9 : 1 }}
                  transition={reduced ? { duration: 0 } : spring.snappy}
                  onKeyDown={onKeyDown}
                  onFocus={onFocus}
                  onBlur={() => {
                    setKeyFocus(false)
                    setQuiet(false)
                  }}
                />
              </motion.div>
            </motion.div>
          </div>
        </div>
        {endIcon && (
          <motion.span
            className="ml-3 flex text-ink-3 will-change-transform [grid-area:1/3]"
            style={{ x: endShift }}
            aria-hidden="true"
          >
            {endIcon}
          </motion.span>
        )}
        {labelled.length > 0 && (
          <div className={sliderMarksClass} aria-hidden="true">
            {labelled.map((mark) => (
              // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- mark labels are aria-hidden pointer shortcuts; keys reach every value through the thumb
              <span
                key={mark.value}
                className={sliderMarkClass}
                data-on={mark.value <= current || undefined}
                data-edge={mark.value === min ? 'start' : mark.value === max ? 'end' : undefined}
                style={{ left: `${pct(mark.value)}%` }}
                onClick={() => {
                  if (disabled || mark.value === latest.current) return
                  emit(mark.value)
                  pulse(mark.value, false)
                  onValueCommit?.(mark.value)
                }}
              >
                {mark.label}
              </span>
            ))}
          </div>
        )}
      </div>
      {name && <input type="hidden" name={name} value={current} disabled={disabled} />}
    </div>
  )
}

export default ElasticSlider
