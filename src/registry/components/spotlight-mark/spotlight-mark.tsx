'use client'

import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react'
import { useEffect, useId, useRef } from 'react'

import { haptic } from '@/lib/haptic'
import { cn } from '@/lib/utils'

export interface SpotlightMarkProps {
  /** Rendered width in px; the mark is square. */
  size?: number
  /**
   * Names the mark for assistive technology. Leave it out where the mark is decoration beside the
   * name.
   */
  label?: string
  className?: string
}

const press = { type: 'spring', mass: 0.5, damping: 18, stiffness: 200 } as const
const follow = { stiffness: 300, damping: 30, mass: 0.1 } as const
const PETALS = [0, 120, 240]

/** The three petals of the Bloom mark, turned 15° like the favicon. */
function Petals(props: React.SVGProps<SVGGElement>) {
  return (
    <g transform="rotate(15 32 32)" {...props}>
      {PETALS.map((angle) => (
        <ellipse
          key={angle}
          cx="32"
          cy="21"
          rx="8.5"
          ry="13.5"
          transform={`rotate(${angle} 32 32)`}
        />
      ))}
    </g>
  )
}

/**
 * The Iris UI mark drawn as an etched outline whose highlight follows the pointer anywhere on the
 * page, springing after it, with a hatched fill. Pressing it turns the bloom a little and tightens
 * it, with a haptic tap on touch devices. With reduced motion the highlight rests at the centre and
 * the press stays still.
 */
export function SpotlightMark({ size = 240, label, className }: SpotlightMarkProps) {
  const id = useId()
  const ids = { hatch: `${id}-hatch`, spot: `${id}-spot` }
  const ref = useRef<SVGSVGElement>(null)
  const reduced = !!useReducedMotion()
  const inView = useInView(ref, { margin: '80px' })
  // The pointer's place in the window, 0 to 1 on each axis, mapped onto the mark so the highlight is always on it.
  const pointerX = useMotionValue(0.5)
  const pointerY = useMotionValue(0.5)
  const cx = useSpring(useTransform(pointerX, [0, 1], [-4, 68]), follow)
  const cy = useSpring(useTransform(pointerY, [0, 1], [-4, 68]), follow)

  useEffect(() => {
    if (reduced || !inView || window.matchMedia('(hover: none)').matches) return
    const move = (event: PointerEvent) => {
      pointerX.set(event.clientX / window.innerWidth)
      pointerY.set(event.clientY / window.innerHeight)
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [reduced, inView, pointerX, pointerY])

  return (
    <motion.svg
      ref={ref}
      width={size}
      height={size}
      viewBox="-2 -2 68 68"
      fill="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      initial="normal"
      whileTap={reduced ? undefined : 'pressed'}
      onTap={() => haptic(10)}
      className={cn(
        'block max-w-full touch-manipulation [--hatch:color-mix(in_oklab,var(--ink)_14%,transparent)] [--spot:var(--accent)] [--stroke:var(--line-strong)]',
        className,
      )}
    >
      <defs>
        <pattern
          id={ids.hatch}
          width="2.4"
          height="2.4"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <path d="M0 0V2.4" stroke="var(--hatch)" strokeWidth="0.5" />
        </pattern>
        <motion.radialGradient id={ids.spot} cx={cx} cy={cy} r="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="var(--spot)" />
          <stop offset="1" stopColor="var(--spot)" stopOpacity="0" />
        </motion.radialGradient>
      </defs>
      {/* One group carries the press, so every layer of the outline moves together. */}
      <motion.g
        style={{ originX: '32px', originY: '32px' }}
        variants={{ normal: { rotate: 0, scale: 1 }, pressed: { rotate: 18, scale: 0.92 } }}
        transition={press}
      >
        <Petals fill="var(--surface)" />
        <Petals fill={`url(#${ids.hatch})`} />
        <Petals stroke="var(--stroke)" strokeWidth="0.6" />
        <Petals stroke={`url(#${ids.spot})`} strokeWidth="1.1" />
      </motion.g>
    </motion.svg>
  )
}

export default SpotlightMark
