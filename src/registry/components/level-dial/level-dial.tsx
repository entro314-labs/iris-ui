'use client'

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import { useEffect, useId, useState, useSyncExternalStore } from 'react'
import type { CSSProperties, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

/** One step on the dial. */
export interface LevelDialLevel {
  value: string
  label: string
  /** Shown under the dial while this level is chosen; the old content crossfades into the new. */
  description?: ReactNode
}

export interface LevelDialProps {
  /**
   * The levels from lowest to highest; the first sits at the left end of the arc, the last at the
   * right.
   */
  levels: LevelDialLevel[]
  /** What is being chosen; the group's visible label. */
  label: string
  /** The chosen level, when controlled. */
  value?: string
  /** The level chosen at first, when uncontrolled. Defaults to the first level. */
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Form name of the radios. Defaults to a generated one. */
  name?: string
  className?: string
}

/* A semicircle in a 240 wide viewBox: pivot at (120, 120), radius 96. Levels run from 180° (left) to 0° (right). */
const CX = 120,
  CY = 120,
  R = 96
const angleFor = (index: number, count: number) =>
  count < 2 ? 90 : 180 - (180 / (count - 1)) * index
const pointAt = (angle: number, radius: number) => ({
  x: CX + radius * Math.cos((angle * Math.PI) / 180),
  y: CY - radius * Math.sin((angle * Math.PI) / 180),
})
/**
 * The needle is drawn pointing left, at the first level; this is the clockwise turn that points it
 * at a level.
 */
const turnFor = (index: number, count: number) => 180 - angleFor(index, count)

/**
 * The needle sweeps on the shared morph spring, slowed for the long travel; like every Iris spring
 * it settles without overshoot.
 */
const needleSpring = { ...motionTokens.spring.morph, visualDuration: 0.8 } as const
const enter = [...motionTokens.ease.enter] as [number, number, number, number]
const subscribeHydration = () => () => {}
/** Matches the delay of the stylesheet fallback below. */
const FALLBACK_MS = 2400
const lateBoot = typeof window !== 'undefined' && performance.now() > FALLBACK_MS
/**
 * A server rendered needle starts at the first level; if scripts are late, the stylesheet turns it
 * to the chosen one after 2.4s. Dropped on hydration.
 */
const PENDING = 'animate-level-dial-settle motion-reduce:animate-none'

/**
 * A semicircle dial for picking a level on a short, named scale. The ticks mark the levels, the
 * needle points at the chosen one, and the row of level buttons under the arc is the control:
 * native radios in a labelled group, so arrow keys move the choice. The arc draws itself once, the
 * needle sweeps from the first level to the chosen one on mount and springs to each new choice, and
 * a level's `description` crossfades in below. With reduced motion everything is simply in place.
 */
export function LevelDial({
  levels,
  label,
  value,
  defaultValue,
  onValueChange,
  name,
  className,
}: LevelDialProps) {
  const id = useId()
  const [inner, setInner] = useState(defaultValue ?? levels[0]?.value)
  const current = value ?? inner
  const count = levels.length
  const selectedIndex = Math.max(
    0,
    levels.findIndex((level) => level.value === current),
  )
  const selected = levels[selectedIndex]
  const target = turnFor(selectedIndex, count)

  const reduceMotion = !!useReducedMotion()
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  )
  const [serverRendered] = useState(!hydrated)
  const late = hydrated && serverRendered && lateBoot
  const turn = useMotionValue(0)
  useEffect(() => {
    if (!hydrated) return
    if (reduceMotion || late) {
      turn.jump(target)
      return
    }
    const sweep = animate(turn, target, needleSpring)
    return () => sweep.stop()
  }, [hydrated, late, reduceMotion, target, turn])

  const choose = (next: string) => {
    if (value === undefined) setInner(next)
    onValueChange?.(next)
  }
  const tip = pointAt(180, R)
  const dialStyle: CSSProperties & { '--level-dial-to': string } = {
    '--level-dial-to': `${target}deg`,
  }

  return (
    <div className={cn('grid w-full max-w-80 min-w-0 gap-4', className)}>
      <fieldset className="m-0 grid min-w-0 gap-1 border-0 p-0">
        <legend className="mb-2 p-0 text-sm/[inherit] font-medium text-ink">{label}</legend>
        <svg
          className="block h-auto w-full overflow-visible select-none"
          viewBox="0 12 240 120"
          fill="none"
          aria-hidden="true"
          focusable="false"
          style={dialStyle}
        >
          <path
            className="animate-level-dial-draw stroke-line-strong [stroke-dasharray:1] [stroke-dashoffset:1] motion-reduce:animate-none motion-reduce:[stroke-dashoffset:0]"
            d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
            pathLength={1}
            strokeWidth={2}
            strokeLinecap="round"
          />
          {levels.map((level, index) => {
            const angle = angleFor(index, count)
            const outer = pointAt(angle, R - 4)
            const foot = pointAt(angle, R - 14)
            const active = index === selectedIndex
            return (
              <line
                key={level.value}
                className={cn(
                  'transition-[stroke] duration-standard ease-standard motion-reduce:transition-none',
                  active ? 'stroke-accent' : 'stroke-line-strong',
                )}
                x1={foot.x.toFixed(2)}
                y1={foot.y.toFixed(2)}
                x2={outer.x.toFixed(2)}
                y2={outer.y.toFixed(2)}
                strokeWidth={active ? 3 : 2}
                strokeLinecap="round"
              />
            )
          })}
          <motion.g
            className={cn(
              'motion-reduce:[transform:rotate(var(--level-dial-to))]!',
              !hydrated && PENDING,
            )}
            style={{ rotate: turn }}
          >
            {/* Unpainted, it centres the group's box on the pivot, so motion's default origin (50% of the fill box) is the hub. */}
            <circle cx={CX} cy={CY} r={R + 6} />
            <line
              className="stroke-ink"
              x1={CX}
              y1={CY}
              x2={CX - 64}
              y2={CY}
              strokeWidth={2.5}
              strokeLinecap="round"
            />
            <circle className="fill-accent" cx={tip.x} cy={tip.y} r={5.5} />
          </motion.g>
          <circle className="fill-ink" cx={CX} cy={CY} r={4} />
        </svg>
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `repeat(${Math.max(1, count)}, minmax(0, 1fr))` }}
        >
          {levels.map((level) => {
            const checked = level.value === current
            return (
              <label
                key={level.value}
                className={cn(
                  'relative flex min-h-control-sm cursor-pointer items-center justify-center rounded-control px-1 text-center text-xs/[1.3] transition-[background-color,color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] motion-reduce:transition-none',
                  'has-focus-visible:[outline:var(--focus-outline-width,2px)_solid_var(--focus-outline)] has-focus-visible:outline-offset-2',
                  checked
                    ? 'bg-accent-tint font-medium text-accent-ink'
                    : 'text-ink-3 hover:bg-hover hover:text-ink',
                )}
              >
                <input
                  className="absolute inset-0 m-0 cursor-pointer appearance-none opacity-0"
                  type="radio"
                  name={name ?? id}
                  value={level.value}
                  checked={checked}
                  onChange={() => choose(level.value)}
                />
                {level.label}
              </label>
            )
          })}
        </div>
      </fieldset>
      {levels.some((level) => level.description !== undefined) && (
        // Clipped, so longer content on its way out never spills past the shorter content coming in.
        <div className="relative min-w-0 overflow-hidden border-t border-line-soft pt-4">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={selected?.value}
              className="min-w-0"
              initial={{ opacity: 0, y: reduceMotion ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 0 }}
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { duration: motionTokens.duration.considered * 0.6, ease: enter }
              }
            >
              {selected?.description}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

export default LevelDial
