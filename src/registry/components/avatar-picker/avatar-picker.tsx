'use client'

import { Dices } from 'lucide-react'
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import type { AnimationPlaybackControls } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Avatar } from '@/registry/components/avatar/avatar'
import { Button } from '@/registry/components/button/button'

export interface AvatarPickerOption {
  value: string
  /** Names the option for assistive technology and under the coin, such as "Harbour at dusk". */
  label: string
  /** A picture. Without one the option shows the person's initials. */
  src?: string
}

export interface AvatarPickerProps {
  /** The avatars to choose from, in order. Turning the coin steps through them. */
  options: AvatarPickerOption[]
  /** The person's name: initials for options without a picture, and the caption under the coin. */
  displayName: string
  /** The chosen option's value, when controlled. Pair with `onValueChange`. */
  value?: string
  /** The option chosen on first render, when `value` is not controlled. Defaults to the first. */
  defaultValue?: string
  /** Called with the new value when an option is picked or the coin lands on one. */
  onValueChange?: (value: string) => void
  /** Form field name. Renders a hidden input with the chosen value. */
  name?: string
  /** Names the group of options for assistive technology. */
  label?: string
  className?: string
}

/** Coin and bezel diameters in px. */
const COIN = 128
const BEZEL = 176
const TICKS = 60
/** One option per half turn; dragging the coin its own width turns it half a turn. */
const DEG_PER_PX = 180 / COIN
const MAX_FLICK_STEPS = 10
const TAP_SLOP = 4
// Bespoke coin physics: a drag coasts on a firm spring, a shuffle on a loose one that spins longer.
const DRAG_SPRING = { type: 'spring', stiffness: 140, damping: 22 } as const
const SHUFFLE_SPRING = { type: 'spring', stiffness: 50, damping: 11 } as const

const round2 = (v: number) => Math.round(v * 100) / 100
const wrap = (i: number, n: number) => ((i % n) + n) % n

// Bezel tick marks, rounded so server and client markup match.
const TICK_LINES = Array.from({ length: TICKS }, (_, i) => {
  const a = (i / TICKS) * Math.PI * 2
  const long = i % 5 === 0
  const r1 = BEZEL / 2 - 3
  const r0 = r1 - (long ? 7 : 4)
  const c = BEZEL / 2
  return {
    key: i,
    long,
    x1: round2(c + Math.sin(a) * r0),
    y1: round2(c - Math.cos(a) * r0),
    x2: round2(c + Math.sin(a) * r1),
    y2: round2(c - Math.cos(a) * r1),
  }
})

/** Which option each half turn shows: stepping through the list from `from`, or one flip to `to`. */
interface Spin {
  from: number
  to: number | null
}

interface Drag {
  id: number
  x: number
  start: number
  moved: boolean
  spin: Spin
  samples: Array<{ x: number; t: number }>
}

const faceAt = (spin: Spin, s: number, count: number) =>
  spin.to === null ? wrap(spin.from + s, count) : s === 0 ? spin.from : spin.to

/**
 * An avatar chooser built around a coin. The chosen avatar sits on a coin with real thickness that
 * turns edge-on to swap faces: drag or flick it sideways to step through the options, tap it for
 * the next, or shuffle for a random one. Below it the options are a radio group, so a click or the
 * arrow keys pick one and the coin flips to it.
 */
export function AvatarPicker({
  options,
  displayName,
  value,
  defaultValue,
  onValueChange,
  name,
  label = 'Avatar',
  className,
}: AvatarPickerProps) {
  const uid = useId()
  const reduced = !!useReducedMotion()
  const [internal, setInternal] = useState(defaultValue ?? options[0]?.value)
  const chosen = value ?? internal
  const selected = Math.max(
    0,
    options.findIndex((option) => option.value === chosen),
  )
  const count = options.length
  const [announcement, setAnnouncement] = useState('')
  const radioRefs = useRef<Array<HTMLButtonElement | null>>([])

  const angle = useMotionValue(0)
  // The half turn the coin is on, and the run it belongs to; no run means the coin is at rest.
  const [step, setStep] = useState(0)
  const [spin, setSpin] = useState<Spin | null>(null)
  const controls = useRef<AnimationPlaybackControls | null>(null)
  const drag = useRef<Drag | null>(null)

  useMotionValueEvent(angle, 'change', (a) => {
    const s = Math.round(a / 180)
    if (s !== step) setStep(s)
  })
  useEffect(() => () => controls.current?.stop(), [])

  const shown = spin ? faceAt(spin, step, count) : selected

  const choose = (index: number, announce: boolean) => {
    const option = options[index]
    if (!option || option.value === chosen) return
    if (value === undefined) setInternal(option.value)
    onValueChange?.(option.value)
    if (announce) setAnnouncement(`Avatar: ${option.label}`)
  }

  const stop = () => {
    controls.current?.stop()
    controls.current = null
  }

  /** Brings the coin to rest at angle 0 on a new run, or with none. */
  const reset = (next: Spin | null) => {
    stop()
    angle.jump(0)
    setStep(0)
    setSpin(next)
  }

  /** Turns the coin to `steps` half turns, then rests on that face and picks it if the run stepped. */
  const spinTo = (
    run: Spin,
    steps: number,
    spring: typeof DRAG_SPRING | typeof SHUFFLE_SPRING,
    velocity: number,
  ) => {
    stop()
    setSpin(run)
    controls.current = animate(angle, steps * 180, {
      ...spring,
      velocity,
      restDelta: 0.5,
      restSpeed: 4,
      onComplete: () => {
        controls.current = null
        const landed = faceAt(run, Math.round(angle.get() / 180), count)
        reset(null)
        if (run.to === null) choose(landed, true)
      },
    })
  }

  /** A picked option: the coin flips once toward it, or swaps at once under reduced motion. */
  const pick = (index: number) => {
    if (index === shown && !spin) return
    const from = shown
    choose(index, false)
    reset(null)
    if (reduced || index === from) return
    spinTo({ from, to: index }, index > from ? 1 : -1, DRAG_SPRING, 0)
  }

  const shuffle = () => {
    if (count < 2) return
    // Five to eight half turns, never a whole number of laps, so it always lands on another face.
    let steps = 5 + Math.floor(Math.random() * 4)
    if (steps % count === 0) steps += 1
    reset(null)
    if (reduced) {
      choose(wrap(selected + steps, count), true)
      return
    }
    spinTo({ from: selected, to: null }, steps, SHUFFLE_SPRING, steps * 180 * 1.6)
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || count < 2) return
    // A drag that catches a coasting coin keeps its run; any other starts stepping from the chosen face.
    const run: Spin = spin?.to === null ? spin : { from: selected, to: null }
    if (run === spin) stop()
    else reset(run)
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      start: angle.get(),
      moved: false,
      spin: run,
      samples: [{ x: event.clientX, t: event.timeStamp }],
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    const dx = event.clientX - d.x
    if (Math.abs(dx) > TAP_SLOP) d.moved = true
    if (!reduced) angle.set(d.start + dx * DEG_PER_PX)
    d.samples.push({ x: event.clientX, t: event.timeStamp })
    if (d.samples.length > 6) d.samples.shift()
  }

  const release = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current
    if (!d || d.id !== event.pointerId) return
    drag.current = null
    if (reduced) {
      // No turning: a tap or a drag steps one face in its direction.
      const dx = event.clientX - d.x
      const steps = cancelled ? 0 : !d.moved ? 1 : dx < 0 ? -1 : 1
      reset(null)
      if (steps) choose(wrap(selected + steps, count), true)
      return
    }
    const current = angle.get()
    let target = Math.round(current / 180)
    let velocity = 0
    if (!cancelled && !d.moved) {
      // A tap turns to the next face.
      target += 1
      velocity = 900
    } else if (!cancelled) {
      // A drag coasts on its release speed, a few faces at most. A cancelled one (the page took a vertical scroll) settles on the nearest.
      const first = d.samples[0] ?? { x: event.clientX, t: event.timeStamp }
      const dt = Math.max(16, event.timeStamp - first.t) / 1000
      velocity = ((event.clientX - first.x) / dt) * DEG_PER_PX
      const begin = Math.round(d.start / 180)
      target = Math.max(
        begin - MAX_FLICK_STEPS,
        Math.min(begin + MAX_FLICK_STEPS, Math.round((current + velocity * 0.28) / 180)),
      )
    }
    spinTo(d.spin, target, DRAG_SPRING, velocity)
  }

  const onRadioKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
    const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
    if (!forward && !backward && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? count - 1
          : wrap(index + (forward ? 1 : -1), count)
    radioRefs.current[next]?.focus()
    pick(next)
  }

  // Fold the running angle into -90..90 so the front always faces the viewer.
  const tilt = useTransform(angle, (a) => a - 180 * Math.round(a / 180))
  const coinTransform = useTransform(tilt, (t) => `rotateY(${round2(t)}deg)`)
  const shade = useTransform(tilt, (t) => round2((Math.abs(t) / 90) * 0.75))
  const bezelRotate = useTransform(angle, (a) => round2(a / 15))
  const diceRotate = useTransform(angle, (a) => round2(a / 4))
  const face = options[shown]

  return (
    <div className={cn('flex flex-col items-center gap-4 font-body text-ink', className)}>
      <div className="flex flex-col items-center gap-2">
        <div className="relative grid place-items-center" style={{ width: BEZEL, height: BEZEL }}>
          <motion.svg
            className="absolute inset-0 text-line-strong"
            viewBox={`0 0 ${BEZEL} ${BEZEL}`}
            style={{ rotate: bezelRotate }}
            aria-hidden="true"
          >
            {TICK_LINES.map((t) => (
              <line
                key={t.key}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke="currentColor"
                strokeLinecap="round"
                strokeOpacity={t.long ? 1 : 0.6}
                strokeWidth={t.long ? 1.5 : 1}
              />
            ))}
          </motion.svg>
          {/* The fixed index mark the bezel turns under. */}
          <span
            className="absolute top-0 left-1/2 h-3 w-0.5 -translate-x-1/2 rounded-full bg-ink"
            aria-hidden="true"
          />
          {/* The coin repeats the chosen option for the eye; the radio group below carries it for assistive technology and the keyboard. */}
          {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- a pointer-only drag surface; the radios and the shuffle button are its keyboard equivalent */}
          <div
            className="relative z-1 cursor-grab touch-pan-y rounded-full select-none active:cursor-grabbing"
            style={{ width: COIN, height: COIN, perspective: 600 }}
            aria-hidden="true"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(event) => release(event, false)}
            onPointerCancel={(event) => release(event, true)}
          >
            <motion.div
              className="relative size-full"
              style={{ transform: coinTransform, transformStyle: 'preserve-3d' }}
            >
              {/* The coin's edge: a stack of discs behind the face. */}
              {[6, 5, 4, 3, 2, 1].map((z) => (
                <div
                  key={z}
                  className="absolute inset-0 rounded-full bg-line-strong"
                  style={{ transform: `translateZ(-${z}px)` }}
                />
              ))}
              <div className="absolute inset-0 overflow-hidden rounded-full">
                {face ? (
                  <Avatar
                    name={displayName}
                    src={face.src}
                    size="xl"
                    className="size-full border-0 text-3xl/[inherit]"
                  />
                ) : null}
                <motion.div className="absolute inset-0 bg-scrim" style={{ opacity: shade }} />
              </div>
            </motion.div>
          </div>
        </div>
        <p className="m-0 flex max-w-full items-baseline gap-2 text-xs leading-body">
          <span className="max-w-44 truncate font-medium">{displayName.trim() || 'Your name'}</span>
          {face ? <span className="truncate text-ink-2">{face.label}</span> : null}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex gap-2" role="radiogroup" aria-label={label}>
          {options.map((option, index) => {
            const checked = index === selected
            return (
              <button
                key={option.value}
                ref={(node) => {
                  radioRefs.current[index] = node
                }}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={option.label}
                tabIndex={checked ? 0 : -1}
                className="group/radio relative grid size-9 cursor-pointer place-items-center rounded-full [-webkit-tap-highlight-color:transparent]"
                onClick={() => pick(index)}
                onKeyDown={(event) => onRadioKeyDown(event, index)}
              >
                <Avatar
                  name={displayName}
                  src={option.src}
                  className="transition-[border-color] duration-fast ease-standard group-hover/radio:border-line-strong motion-reduce:transition-none"
                  aria-hidden="true"
                />
                {/* One ring glides from option to option, so the eye follows the change. */}
                {checked ? (
                  <motion.span
                    layoutId={`${uid}-ring`}
                    className="pointer-events-none absolute -inset-1 rounded-full border-[1.5px] border-control-on"
                    transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            )
          })}
        </div>
        <Button
          type="button"
          variant="secondary"
          size="md"
          aria-label="Shuffle avatar"
          disabled={count < 2}
          onClick={shuffle}
        >
          <motion.span className="grid place-items-center" style={{ rotate: diceRotate }}>
            <Dices size={16} strokeWidth={1.75} aria-hidden="true" />
          </motion.span>
        </Button>
      </div>

      {name ? <input type="hidden" name={name} value={chosen ?? ''} /> : null}
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </div>
  )
}

export default AvatarPicker
