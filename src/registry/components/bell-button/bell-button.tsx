'use client'

import { animate, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent, Ref } from 'react'

import { haptic } from '@/lib/haptic'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import type { ButtonProps } from '@/registry/components/button/button'
import { SlotText } from '@/registry/components/slot-text/slot-text'
import { Tooltip } from '@/registry/components/tooltip/tooltip'

/**
 * Other button attributes and handlers go to the button, so `Tooltip` and other Base UI triggers
 * can wrap it.
 */
export interface BellButtonProps extends Omit<
  ButtonProps,
  'variant' | 'size' | 'loading' | 'href' | 'children'
> {
  /** What subscribing does, for example "Notify me". Stays the accessible name in both states. */
  label: string
  /** Shown while subscribed. */
  subscribedLabel?: string
  /** Whether notifications are on. Leave it undefined to let the button keep its own state. */
  subscribed?: boolean
  /** The starting state when uncontrolled. */
  defaultSubscribed?: boolean
  /** Called with the new state on each press. */
  onSubscribedChange?: (subscribed: boolean) => void
  /** People already subscribed, not counting this one. Shows a count that rolls by one on subscribe. */
  count?: number
  /** Shows the bell alone, as a round icon button named by `label`. */
  iconOnly?: boolean
  className?: string
  /** Shows `label`, or `subscribedLabel` once subscribed, in a tooltip on hover and keyboard focus. */
  tooltip?: boolean
  ref?: Ref<HTMLButtonElement>
}

/*
 * Bespoke physics, tuned by hand, in degrees and seconds. The bell and its clapper are two
 * pendulums on one pivot, coupled only by collisions: the swinging bell catches the clapper with
 * its lip, flings it across, and it strikes the other side.
 */
const STEP = 1 / 240
const BELL_STIFFNESS = 380
const BELL_DAMPING = 5
const CLAPPER_STIFFNESS = 150
const CLAPPER_DAMPING = 4
/** How far the clapper can swing inside the bell before it meets the lip. */
const LIP = 13
const RESTITUTION = 0.45
/** Share of a hit that goes into the bell, which is much heavier. */
const RECOIL = 0.18
/** Impacts harder than this (deg/s, relative) ring out. */
const STRIKE_SPEED = 260
const RING_KICK = 600
const NUDGE_KICK = 160
const MUTE_KICK = 300
const REST = 0.05
/** A brush past the bell sways it at most this often, in ms. */
const NUDGE_EVERY = 700
const PIVOT = '12 2.5'

/**
 * A subscribe button whose bell rings when you turn notifications on: the bell swings, the clapper
 * strikes its sides and sound arcs flare where it hits. Turning off strikes a slash through the
 * bell and gives it a dull shake. With `count`, the number of subscribers rolls by one.
 */
export function BellButton({
  label,
  subscribedLabel = 'Subscribed',
  subscribed: subscribedProp,
  defaultSubscribed = false,
  onSubscribedChange,
  count,
  iconOnly = false,
  className,
  tooltip = false,
  ref,
  onClick: onClickProp,
  onPointerEnter: onPointerEnterProp,
  ...props
}: BellButtonProps) {
  const reduced = useReducedMotion() ?? false
  const [inner, setInner] = useState(defaultSubscribed)
  const subscribed = subscribedProp ?? inner

  const bellRef = useRef<SVGGElement>(null)
  const clapperRef = useRef<SVGPathElement>(null)
  const leftWaveRef = useRef<SVGPathElement>(null)
  const rightWaveRef = useRef<SVGPathElement>(null)
  const sim = useRef({
    bell: 0,
    bellSpeed: 0,
    clapper: 0,
    clapperSpeed: 0,
    /** Muffled: the clapper is held against the bell and cannot strike. */
    muffled: !subscribed,
    raf: 0,
    last: 0,
    carry: 0,
    lastNudge: -Infinity,
  })

  const draw = useCallback(() => {
    const s = sim.current
    bellRef.current?.setAttribute('transform', `rotate(${s.bell.toFixed(2)} ${PIVOT})`)
    clapperRef.current?.setAttribute('transform', `rotate(${s.clapper.toFixed(2)} ${PIVOT})`)
  }, [])

  /** A short arc flares out on the side that was struck; under reduced motion it only fades. */
  const flare = useCallback(
    (side: 1 | -1, strength: number) => {
      const wave = side > 0 ? rightWaveRef.current : leftWaveRef.current
      if (!wave) return
      const peak = Math.min(1, 0.45 + strength * 0.55)
      void animate(
        wave,
        reduced ? { opacity: [peak, 0] } : { opacity: [peak, 0], x: [0, side * 3] },
        { duration: motionTokens.duration.considered, ease: [...motionTokens.ease.enter] },
      )
    },
    [reduced],
  )

  /** Advances both pendulums one step and resolves a clapper hit. */
  const step = useCallback(() => {
    const s = sim.current
    s.bellSpeed += (-s.bell * BELL_STIFFNESS - s.bellSpeed * BELL_DAMPING) * STEP
    s.bell += s.bellSpeed * STEP
    if (s.muffled) {
      s.clapper = s.bell
      s.clapperSpeed = s.bellSpeed
      return
    }
    s.clapperSpeed += (-s.clapper * CLAPPER_STIFFNESS - s.clapperSpeed * CLAPPER_DAMPING) * STEP
    s.clapper += s.clapperSpeed * STEP
    const relative = s.clapper - s.bell
    if (Math.abs(relative) <= LIP) return
    const side = relative > 0 ? 1 : -1
    const impact = (s.clapperSpeed - s.bellSpeed) * side
    s.clapper = s.bell + side * LIP
    if (impact <= 0) return
    s.clapperSpeed -= side * impact * (1 + RESTITUTION)
    s.bellSpeed += side * impact * RECOIL
    if (impact > STRIKE_SPEED) {
      flare(side, impact / 1600)
      haptic(6)
    }
  }, [flare])

  const tick = useCallback(
    (now: number) => {
      const s = sim.current
      s.raf = 0
      const elapsed = s.last ? Math.min((now - s.last) / 1000, 0.05) : STEP
      s.last = now
      s.carry += elapsed
      while (s.carry >= STEP) {
        step()
        s.carry -= STEP
      }
      const energy =
        Math.abs(s.bell) +
        Math.abs(s.bellSpeed) * 0.02 +
        Math.abs(s.clapper) +
        Math.abs(s.clapperSpeed) * 0.02
      if (energy < REST) {
        Object.assign(s, { bell: 0, bellSpeed: 0, clapper: 0, clapperSpeed: 0, last: 0 })
        draw()
        return
      }
      draw()
      s.raf = requestAnimationFrame(tick)
    },
    [draw, step],
  )

  /** Sets the bell swinging; does nothing under reduced motion. */
  const kick = (speed: number) => {
    const s = sim.current
    if (reduced) return
    s.bellSpeed += speed
    if (!s.raf) s.raf = requestAnimationFrame(tick)
  }

  useEffect(() => {
    const s = sim.current
    return () => {
      cancelAnimationFrame(s.raf)
      s.raf = 0
    }
  }, [])

  // A state set from outside mutes or frees the clapper too.
  useEffect(() => {
    sim.current.muffled = !subscribed
  }, [subscribed])

  const onClick = () => {
    const next = !subscribed
    if (subscribedProp === undefined) setInner(next)
    onSubscribedChange?.(next)
    const s = sim.current
    s.muffled = !next
    if (next) {
      // Swing the bell away from the clapper, so the first hit rings.
      kick(s.bellSpeed >= 0 ? RING_KICK : -RING_KICK)
      if (reduced) {
        flare(1, 0.6)
        flare(-1, 0.6)
      }
      haptic(10)
    } else {
      // Off: a dull shake, the clapper held still against the bell.
      kick(-MUTE_KICK)
    }
  }

  // A brush past a live bell sets it swaying a little. Mouse only: on touch, enter fires right before the tap.
  const onPointerEnter = (event: PointerEvent<HTMLButtonElement>) => {
    const s = sim.current
    if (event.pointerType !== 'mouse' || s.muffled) return
    if (event.timeStamp - s.lastNudge < NUDGE_EVERY) return
    s.lastNudge = event.timeStamp
    kick(s.bellSpeed >= 0 ? NUDGE_KICK : -NUDGE_KICK)
  }

  const shown = count === undefined ? undefined : count + (subscribed ? 1 : 0)

  // The children keep one shape in both states (both labels stay mounted, stacked), so Button never
  // swaps them out and the bell keeps ringing through the change.
  const button = (
    <Button
      {...props}
      ref={ref}
      type="button"
      variant={subscribed ? 'primary' : 'secondary'}
      aria-pressed={subscribed}
      aria-label={iconOnly ? label : undefined}
      className={cn(shown !== undefined && !iconOnly && 'pr-1.5', className)}
      onClick={(event) => {
        onClickProp?.(event)
        if (!event.defaultPrevented) onClick()
      }}
      onPointerEnter={(event) => {
        onPointerEnterProp?.(event)
        onPointerEnter(event)
      }}
    >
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
        className="overflow-visible"
      >
        <path ref={rightWaveRef} className="opacity-0" d="M21.5 4.5c1.2 1.6 1.8 3.4 1.8 5.5" />
        <path ref={leftWaveRef} className="opacity-0" d="M2.5 4.5C1.3 6.1.7 7.9.7 10" />
        <path ref={clapperRef} d="M10.27 21a2 2 0 0 0 3.46 0" />
        <g ref={bellRef}>
          <path
            className={cn(
              'transition-[fill] duration-fast ease-standard',
              subscribed ? 'fill-current' : 'fill-transparent',
            )}
            d="M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.96 18 12.5 18 8A6 6 0 0 0 6 8c0 4.5-1.41 5.96-2.74 7.33"
          />
          {/* The mute slash, struck through while off. */}
          <path
            className="transition-[stroke-dashoffset] duration-standard ease-standard"
            d="M3 3l18 18"
            strokeDasharray="26"
            strokeDashoffset={subscribed ? 26 : 0}
          />
        </g>
      </svg>
      {iconOnly ? null : (
        <>
          {/* aria-pressed carries the state, so the name stays the label in both states. */}
          <span className="sr-only">{label}</span>
          <span aria-hidden="true" className="grid">
            {[
              { key: 'off', on: !subscribed, text: label },
              { key: 'on', on: subscribed, text: subscribedLabel },
            ].map((line) => (
              <span
                key={line.key}
                className={cn(
                  'col-start-1 row-start-1 transition-[opacity,filter] duration-fast ease-standard',
                  line.on ? 'opacity-100 blur-none' : 'opacity-0 blur-[2px]',
                )}
              >
                {line.text}
              </span>
            ))}
          </span>
          {shown === undefined ? null : (
            <span
              className={cn(
                'rounded-button px-2 py-0.5 text-caption leading-body tabular-nums transition-colors duration-fast ease-standard',
                subscribed
                  ? 'bg-[color-mix(in_oklab,var(--on-accent)_18%,transparent)] text-on-accent'
                  : 'bg-hover text-ink-2',
              )}
            >
              <SlotText value={shown} spins={0} />
            </span>
          )}
        </>
      )}
    </Button>
  )
  return tooltip ? (
    <Tooltip content={subscribed ? subscribedLabel : label}>{button}</Tooltip>
  ) : (
    button
  )
}

export default BellButton
