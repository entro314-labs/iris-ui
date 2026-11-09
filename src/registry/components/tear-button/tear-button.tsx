'use client'

import { Check, Trash2 } from 'lucide-react'
import { animate, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'

import { haptic } from '@/lib/haptic'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface TearButtonProps {
  /** The action, for example "Delete workspace". Also names the stub for assistive technology. */
  label: string
  /** The line under the label, saying how to confirm. */
  description?: string
  /** The word on the stub. */
  stubLabel?: string
  /** Replaces the label once the stub comes away, for example "Workspace deleted". */
  confirmedLabel?: string
  /** The line under `confirmedLabel`, for example where the deleted thing went. */
  confirmedDescription?: string
  /** Called once when the stub comes away. */
  onConfirm: () => void
  /** Prints a fresh stub this many ms after confirming. Leave it out to stay torn. */
  resetAfter?: number
  /** Shown in the round chip until the stub is torn. Defaults to a trash can. */
  icon?: ReactNode
  /** Paper fill: ink, the accent, or red for an irreversible action. */
  tone?: 'neutral' | 'accent' | 'danger'
  className?: string
}

const HEIGHT = 64
const BODY_WIDTH = 236
const STUB_WIDTH = 76
/*
 * Bespoke physics, tuned by hand, in degrees, px and seconds. The stub swings about the foot of the
 * perforation and comes away at TEAR_ANGLE. The perforation gives hole by hole: each hole holds for
 * a moment, then slips, and that stick-slip is what makes it feel like paper. The swing chases the
 * hand on a stiff spring so the slips snap; once free the stub falls under gravity.
 */
const TEAR_ANGLE = 34
const HOLES = 7
const HOLD = 0.55
const HOLD_SHARE = 0.3
const SWING_STIFFNESS = 900
const SWING_DAMPING = 42
const RETURN_STIFFNESS = 520
const RETURN_DAMPING = 22
const GRAVITY = 2600
const FALL_DISTANCE = 220
const STEP = 1 / 120
/** Ragged edge of the tear, as offsets in px along the perforation. */
const FIBRES = [
  1.6, 0.4, 2.2, 0.9, 1.8, 0.2, 2.4, 1.1, 0.5, 2, 1.4, 0.3, 2.3, 0.8, 1.7, 0.1, 2.1, 1.2, 0.6, 1.9,
]
/** Ticket notches, cut where the perforation meets the top and bottom edges. */
const NOTCH = 7
// tokens-allow: alpha mask, black keeps and transparent cuts
const bodyMask = `radial-gradient(circle at 100% 0, #0000 ${NOTCH}px, #000 ${NOTCH + 0.5}px) top / 100% 51% no-repeat, radial-gradient(circle at 100% 100%, #0000 ${NOTCH}px, #000 ${NOTCH + 0.5}px) bottom / 100% 51% no-repeat`
// tokens-allow: alpha mask, black keeps and transparent cuts
const stubMask = `radial-gradient(circle at 0 0, #0000 ${NOTCH}px, #000 ${NOTCH + 0.5}px) top / 100% 51% no-repeat, radial-gradient(circle at 0 100%, #0000 ${NOTCH}px, #000 ${NOTCH + 0.5}px) bottom / 100% 51% no-repeat`

const tones = {
  neutral: { paper: 'bg-ink text-page', done: 'bg-page text-ink' },
  accent: { paper: 'bg-accent text-on-accent', done: 'bg-on-accent text-accent' },
  danger: { paper: 'bg-red text-on-status', done: 'bg-on-status text-red' },
} as const

const trash = <Trash2 size={16} strokeWidth={2} aria-hidden="true" />

type Phase = 'idle' | 'tearing' | 'flying' | 'torn'

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

/** Raw pull (0 to 1) to how far the tear has run, holding at each hole. */
function stickSlip(pull: number) {
  const scaled = clamp(pull, 0, 1) * HOLES
  const hole = Math.min(Math.floor(scaled), HOLES - 1)
  const f = scaled - hole
  const given =
    f < HOLD ? (f / HOLD) * HOLD_SHARE : HOLD_SHARE + ((f - HOLD) / (1 - HOLD)) * (1 - HOLD_SHARE)
  return (hole + given) / HOLES
}

/**
 * One side of the tear as a clip-path: ragged down to `tip` px from the top, straight below. `side`
 * is 1 for the body's right edge, -1 for the stub's left edge.
 */
function tornEdge(tip: number, width: number, side: 1 | -1) {
  const edge = side === 1 ? width : 0
  const far = side === 1 ? 0 : width
  const points = [`${far}px 0px`]
  const rows = Math.ceil((tip / HEIGHT) * FIBRES.length)
  for (let k = 0; k <= rows; k++) {
    const y = Math.min((k / FIBRES.length) * HEIGHT, tip)
    const x = edge - side * (FIBRES[k % FIBRES.length] ?? 0)
    points.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`)
  }
  points.push(`${edge}px ${tip.toFixed(1)}px`, `${edge}px ${HEIGHT}px`, `${far}px ${HEIGHT}px`)
  return `polygon(${points.join(',')})`
}

/** The stub's glyph: a curl that shows which way it tears. */
function TearGlyph() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 6c6 0 12 3 12 11M14 14l4 4 4-4" />
    </svg>
  )
}

/**
 * A ticket whose stub you tear off to confirm, for a destructive step that should take a deliberate
 * hand: drag the stub away from the ticket and the perforation gives hole by hole; let go early and
 * it swings back. From the keyboard, Enter or Space tears it on its own.
 */
export function TearButton({
  label,
  description = 'Tear off the stub to confirm',
  stubLabel = 'Tear',
  confirmedLabel = 'Done',
  confirmedDescription,
  onConfirm,
  resetAfter,
  icon = trash,
  tone = 'neutral',
  className,
}: TearButtonProps) {
  const reduced = useReducedMotion() ?? false
  const [phase, setPhase] = useState<Phase>('idle')
  const [generation, setGeneration] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const stubRef = useRef<HTMLButtonElement>(null)
  /** Set when the stub tears away with focus on it, so focus can follow. */
  const hadFocus = useRef(false)
  const confirmRef = useRef(onConfirm)
  useLayoutEffect(() => {
    confirmRef.current = onConfirm
  })

  const sim = useRef({
    angle: 0,
    speed: 0,
    target: 0,
    held: false,
    grabAngle: 0,
    hole: 0,
    raf: 0,
    last: 0,
    carry: 0,
    /** Free flight, once torn. */
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    spin: 0,
    flying: false,
    /** The hand's recent movement, for the throw. */
    px: 0,
    py: 0,
    pt: 0,
    pvx: 0,
    pvy: 0,
    /** Tearing on its own, from the keyboard. */
    auto: false,
  })

  const hinge = () => {
    const rect = rootRef.current?.getBoundingClientRect()
    return rect ? { x: rect.left + BODY_WIDTH, y: rect.top + HEIGHT } : { x: 0, y: 0 }
  }

  const drawTear = useCallback(() => {
    const s = sim.current
    const tip = clamp(s.angle / TEAR_ANGLE, 0, 1) * HEIGHT
    if (bodyRef.current)
      bodyRef.current.style.clipPath = tip > 0.5 ? tornEdge(tip, BODY_WIDTH, 1) : ''
    const stub = stubRef.current
    if (!stub) return
    stub.style.clipPath = tip > 0.5 ? tornEdge(tip, STUB_WIDTH, -1) : ''
    stub.style.transform = `rotate(${s.angle.toFixed(2)}deg)`
  }, [])

  const drawFlight = useCallback(() => {
    const s = sim.current
    const stub = stubRef.current
    if (!stub) return
    const fade = clamp(1 - (s.y - FALL_DISTANCE * 0.5) / (FALL_DISTANCE * 0.5), 0, 1)
    stub.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) rotate(${s.angle.toFixed(1)}deg)`
    stub.style.opacity = fade.toFixed(3)
  }, [])

  const detach = useCallback(() => {
    const s = sim.current
    s.held = false
    s.auto = false
    haptic(14)
    // The stub leaves with the swing it had, plus the hand's throw.
    const rad = (s.angle * Math.PI) / 180
    const tangential = ((s.speed * Math.PI) / 180) * HEIGHT
    s.x = 0
    s.y = 0
    s.vx = Math.cos(rad) * tangential + clamp(s.pvx, -900, 900) * 0.6 + 90
    s.vy = Math.sin(rad) * tangential + clamp(s.pvy, -900, 900) * 0.6 - 120
    s.spin = s.speed * 0.6 + 140
    s.flying = true
    // The fall is drawn frame by frame; the stub's entrance transition would make it lag.
    if (stubRef.current) stubRef.current.style.transition = 'none'
    hadFocus.current = document.activeElement === stubRef.current
    setPhase('flying')
    confirmRef.current()
  }, [])

  /**
   * While attached, the swing chases its target, held or springing home; true once it tears
   * through.
   */
  const stepSwing = useCallback(() => {
    const s = sim.current
    const pulling = s.held || s.auto
    const stiffness = pulling ? SWING_STIFFNESS : RETURN_STIFFNESS
    const damping = pulling ? SWING_DAMPING : RETURN_DAMPING
    s.speed += ((s.target - s.angle) * stiffness - s.speed * damping) * STEP
    s.angle += s.speed * STEP
    // A tick for each hole that gives.
    const hole = Math.floor(clamp(s.angle / TEAR_ANGLE, 0, 1) * HOLES)
    if (hole > s.hole) haptic(3)
    s.hole = hole
    return s.angle >= TEAR_ANGLE * 0.995
  }, [])

  /** Free fall; true once the stub has dropped out of sight. */
  const stepFlight = useCallback(() => {
    const s = sim.current
    s.vy += GRAVITY * STEP
    s.x += s.vx * STEP
    s.y += s.vy * STEP
    s.angle += s.spin * STEP
    return s.y > FALL_DISTANCE
  }, [])

  const tick = useCallback(
    (now: number) => {
      const s = sim.current
      s.raf = 0
      const elapsed = s.last ? Math.min((now - s.last) / 1000, 0.05) : STEP
      s.last = now
      s.carry += elapsed
      const flying = s.flying
      let finished = false
      while (s.carry >= STEP && !finished) {
        s.carry -= STEP
        if (flying) finished = stepFlight()
        else if (s.auto) {
          // From the keyboard the target creeps forward, so the tear still runs hole by hole.
          s.target = Math.min(s.target + STEP * 60, TEAR_ANGLE * 1.05)
          finished = stepSwing()
        } else finished = stepSwing() && s.held
      }
      if (flying) {
        drawFlight()
        if (finished) {
          s.last = 0
          setPhase('torn')
        } else s.raf = requestAnimationFrame(tick)
        return
      }
      drawTear()
      if (finished) {
        detach()
        s.raf = requestAnimationFrame(tick)
        return
      }
      const resting = !(s.held || s.auto) && Math.abs(s.angle) < 0.02 && Math.abs(s.speed) < 0.05
      if (!resting) {
        s.raf = requestAnimationFrame(tick)
        return
      }
      s.angle = 0
      s.speed = 0
      s.last = 0
      drawTear()
      setPhase('idle')
    },
    [detach, drawFlight, drawTear, stepFlight, stepSwing],
  )

  const wake = () => {
    const s = sim.current
    if (!s.raf) s.raf = requestAnimationFrame(tick)
  }

  useEffect(() => {
    const s = sim.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [])

  // Reduced motion: the stub does not fall, it fades where it tore.
  useEffect(() => {
    if (phase !== 'flying' || !reduced) return
    const s = sim.current
    cancelAnimationFrame(s.raf)
    s.raf = 0
    s.last = 0
    const stub = stubRef.current
    if (!stub) return
    const fade = animate(stub, { opacity: 0 }, { duration: motionTokens.duration.exit })
    void fade.then(() => setPhase('torn'))
    return () => fade.stop()
  }, [phase, reduced])

  // A fresh stub, a while after the last one came away. A new key gives it no leftover inline style.
  useEffect(() => {
    if (phase !== 'torn' || resetAfter === undefined) return
    const timer = window.setTimeout(() => {
      Object.assign(sim.current, { angle: 0, speed: 0, target: 0, hole: 0, flying: false })
      setGeneration((value) => value + 1)
      setPhase('idle')
    }, resetAfter)
    return () => window.clearTimeout(timer)
  }, [phase, resetAfter])

  // The torn stub unmounts, which would drop focus on the page. Hold it on the ticket meanwhile and
  // hand it to the fresh stub when one is printed.
  useEffect(() => {
    if (!hadFocus.current) return
    if (phase === 'torn') rootRef.current?.focus({ preventScroll: true })
    else if (phase === 'idle') {
      hadFocus.current = false
      stubRef.current?.focus({ preventScroll: true })
    }
  }, [phase])

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    const s = sim.current
    if (phase === 'flying' || phase === 'torn' || s.auto || event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    const h = hinge()
    s.grabAngle = (Math.atan2(event.clientY - h.y, event.clientX - h.x) * 180) / Math.PI - s.angle
    s.held = true
    s.px = event.clientX
    s.py = event.clientY
    s.pt = event.timeStamp
    s.pvx = 0
    s.pvy = 0
    setPhase('tearing')
    wake()
  }

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const s = sim.current
    if (!s.held) return
    const dt = event.timeStamp - s.pt
    if (dt > 0) {
      s.pvx = s.pvx * 0.5 + ((event.clientX - s.px) / dt) * 500
      s.pvy = s.pvy * 0.5 + ((event.clientY - s.py) / dt) * 500
    }
    s.px = event.clientX
    s.py = event.clientY
    s.pt = event.timeStamp
    const h = hinge()
    const raw = (Math.atan2(event.clientY - h.y, event.clientX - h.x) * 180) / Math.PI - s.grabAngle
    // Pushing the stub back into the ticket only gives a little.
    const pull = raw < 0 ? raw * 0.15 : raw
    s.target =
      pull >= TEAR_ANGLE
        ? TEAR_ANGLE * 1.05
        : stickSlip(Math.max(pull, 0) / TEAR_ANGLE) * TEAR_ANGLE + Math.min(pull, 0)
    wake()
  }

  const onPointerUp = () => {
    const s = sim.current
    if (!s.held) return
    // Not torn through: the stub swings back and the perforation holds.
    s.held = false
    s.target = 0
    if (reduced) {
      // No swing back: the stub snaps home.
      cancelAnimationFrame(s.raf)
      Object.assign(s, { raf: 0, last: 0, angle: 0, speed: 0, hole: 0 })
      drawTear()
      setPhase('idle')
      return
    }
    wake()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    if (phase !== 'idle' || event.repeat) return
    const s = sim.current
    if (reduced) {
      // No swing: the stub comes away at once and fades.
      s.angle = TEAR_ANGLE
      detach()
      return
    }
    s.auto = true
    s.target = 0
    setPhase('tearing')
    wake()
  }

  const done = phase === 'flying' || phase === 'torn'
  const colors = tones[tone]
  const lines = [
    { key: 'ask', on: !done, title: label, sub: description },
    { key: 'done', on: done, title: confirmedLabel, sub: confirmedDescription },
  ]

  return (
    <div
      ref={rootRef}
      tabIndex={-1}
      className={cn('relative h-16 w-78 outline-none select-none', className)}
    >
      <div
        ref={bodyRef}
        className={cn(
          'absolute inset-y-0 left-0 flex items-center gap-3 rounded-l-button pr-4 pl-4',
          colors.paper,
        )}
        style={{ width: BODY_WIDTH, mask: bodyMask, WebkitMask: bodyMask }}
      >
        <span
          aria-hidden="true"
          className={cn(
            'grid size-9 flex-none place-items-center rounded-full transition-colors duration-standard ease-standard',
            done ? colors.done : 'bg-[color-mix(in_oklab,currentColor_14%,transparent)]',
          )}
        >
          {done ? <Check size={16} strokeWidth={2} aria-hidden="true" /> : icon}
        </span>
        <span className="relative grid min-w-0 flex-1">
          {lines.map((line) => (
            <span
              key={line.key}
              aria-hidden={!line.on}
              className={cn(
                'col-start-1 row-start-1 min-w-0 transition-[opacity,filter,translate] duration-standard ease-standard',
                line.on
                  ? 'translate-y-0 opacity-100 blur-none'
                  : 'translate-y-1 opacity-0 blur-[2px]',
              )}
            >
              <span className="block truncate text-sm leading-body font-medium">{line.title}</span>
              {line.sub ? (
                <span className="block truncate text-xs leading-body opacity-70">{line.sub}</span>
              ) : null}
            </span>
          ))}
        </span>
      </div>

      {phase === 'torn' ? null : (
        <button
          key={generation}
          ref={stubRef}
          type="button"
          aria-label={description ? `${label}: ${description}` : label}
          className={cn(
            'absolute inset-y-0 touch-none rounded-r-button transition-[opacity,translate] duration-standard ease-standard starting:-translate-x-3 starting:opacity-0',
            phase === 'tearing' ? 'cursor-grabbing' : 'cursor-grab',
          )}
          style={{ left: BODY_WIDTH, width: STUB_WIDTH, transformOrigin: '0 100%' }}
          onKeyDown={onKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onLostPointerCapture={onPointerUp}
        >
          {/* The notches are cut from the paper, not the button, so the focus outline still draws round the stub. */}
          <span
            className={cn(
              'absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-r-button',
              colors.paper,
            )}
            style={{ mask: stubMask, WebkitMask: stubMask }}
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-2.5 left-0 border-l-2 border-dotted border-current opacity-40"
            />
            <span className="grid justify-items-center gap-1 opacity-80">
              <TearGlyph />
              <span className="text-xs leading-none font-medium">{stubLabel}</span>
            </span>
          </span>
        </button>
      )}
      <span aria-live="polite" className="sr-only">
        {done ? confirmedLabel : ''}
      </span>
    </div>
  )
}

export default TearButton
