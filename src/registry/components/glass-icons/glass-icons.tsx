'use client'

import { motion, useInView, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import { useRef, useState } from 'react'
import type { FocusEvent, PointerEvent, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'

export type GlassIconTone =
  | 'series-1'
  | 'series-2'
  | 'series-3'
  | 'series-4'
  | 'accent'
  | 'green'
  | 'orange'
  | 'red'
  | 'ink'

export interface GlassIconItem {
  /** The glyph, such as a lucide icon. It is drawn at 28px in the tile's glyph colour. */
  icon: ReactNode
  /** Shown under the tile and used as its accessible name. */
  label: string
  /** Colour of the tile behind the glass. Defaults to `series-1`. */
  tone?: GlassIconTone
  /** Makes the tile a link, rendered through the IrisProvider link. Without it the tile is a button. */
  href?: string
  /** Runs when the tile is pressed. */
  onClick?: () => void
}

export interface GlassIconsProps {
  /** The tiles, in reading order. */
  items: GlassIconItem[]
  /** Tiles per row before wrapping. The row also wraps earlier on narrow containers. */
  columns?: number
  /** `hover` shows a tile's label on hover and keyboard focus; `always` keeps every label visible. */
  labels?: 'hover' | 'always'
  /** Names the set for assistive technology, such as "Apps". */
  label?: string
  className?: string
}

/** Tile, gap and label offset in px: 72px tiles (`size-18`) with 48px between them (`gap-x-12`). */
const TILE = 72
const GAP = 48
/** The plate leans out from behind the glass, pivoting on its bottom-right corner. */
const TILT = 15
const HOVER_TILT = 25
/** How far the plate drifts against the pointer, as a share of the tile. */
const PARALLAX = 0.07 * TILE
/** Delay between tiles in the entrance, in seconds. */
const STAGGER = 0.07

/** Sets `--tone` for the plate and picks a glyph colour that reads on the glass above it. */
const tones: Record<GlassIconTone, string> = {
  'series-1': '[--tone:var(--series-1)] text-(--glass-light)',
  'series-2': '[--tone:var(--series-2)] text-(--glass-light)',
  'series-3': '[--tone:var(--series-3)] text-(--glass-light)',
  'series-4': '[--tone:var(--series-4)] text-(--glass-light)',
  accent: '[--tone:var(--accent)] text-(--glass-light)',
  green: '[--tone:var(--green)] text-(--glass-light)',
  orange: '[--tone:var(--orange)] text-(--glass-light)',
  red: '[--tone:var(--red)] text-(--glass-light)',
  // Ink flips with the theme (a graphite plate in light, a silver one in dark), so its glyph flips too.
  ink: '[--tone:var(--ink)] text-page',
}

interface GlassTileProps {
  item: GlassIconItem
  index: number
  shown: boolean
  still: boolean
  labels: 'hover' | 'always'
}

function GlassTile({ item, index, shown, still, labels }: GlassTileProps) {
  const [hovered, setHovered] = useState(false)
  /** After the first hover or focus, tiles answer on a spring instead of the staggered entrance. */
  const [touched, setTouched] = useState(false)
  const shiftX = useMotionValue(0)
  const shiftY = useMotionValue(0)
  const x = useSpring(shiftX, motionTokens.spring.smooth)
  const y = useSpring(shiftY, motionTokens.spring.smooth)
  const lifted = hovered && !still

  const enter = () => {
    setTouched(true)
    setHovered(true)
  }
  const leave = () => {
    setHovered(false)
    shiftX.set(0)
    shiftY.set(0)
  }
  /** The plate drifts against the pointer, so the glass seems to float above it. */
  const aim = (event: PointerEvent<HTMLElement>) => {
    if (still || event.pointerType === 'touch') return
    const box = event.currentTarget.getBoundingClientRect()
    shiftX.set(-((event.clientX - box.left) / box.width - 0.5) * 2 * PARALLAX)
    shiftY.set(-((event.clientY - box.top) / box.height - 0.5) * 2 * PARALLAX)
  }

  const transition = still
    ? { duration: 0 }
    : touched
      ? motionTokens.spring.snappy
      : { ...motionTokens.spring.smooth, delay: shown ? index * STAGGER : 0 }

  const body = (
    <motion.span
      className="absolute inset-0 block"
      whileTap={still ? undefined : { scale: 0.96 }}
      transition={motionTokens.spring.snappy}
    >
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 origin-bottom-right rounded-surface bg-[linear-gradient(135deg,color-mix(in_oklab,var(--tone)_72%,var(--glass-light)),var(--tone))]"
        style={{ x, y }}
        animate={{ rotate: shown ? (lifted ? HOVER_TILT : TILT) : 0 }}
        transition={transition}
      />
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 grid place-items-center rounded-surface bg-[linear-gradient(135deg,color-mix(in_oklab,var(--glass-light)_42%,transparent),color-mix(in_oklab,var(--glass-light)_12%,transparent))] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--glass-light)_40%,transparent),inset_0_1px_0_color-mix(in_oklab,var(--glass-light)_70%,transparent),0_12px_24px_-14px_var(--scrim)] backdrop-blur-xs backdrop-saturate-150"
        animate={{ y: lifted ? -3 : 0, scale: shown ? 1 : 0.92 }}
        transition={transition}
      >
        <motion.span
          className="grid size-7 place-items-center drop-shadow-[0_1px_3px_color-mix(in_oklab,var(--scrim)_60%,transparent)] [&_svg]:size-full"
          animate={{ y: shown ? 0 : 7 }}
          transition={transition}
        >
          {item.icon}
        </motion.span>
      </motion.span>
    </motion.span>
  )

  const text = (
    <span
      className={cn(
        'pointer-events-none absolute top-full left-1/2 mt-2.5 -translate-x-1/2 text-label leading-none font-medium whitespace-nowrap text-ink-2',
        labels === 'hover' &&
          '-translate-y-1 opacity-0 transition-[opacity,translate] duration-standard ease-standard group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none',
      )}
    >
      {item.label}
    </span>
  )

  const shared = {
    className: cn(
      'group relative block size-18 shrink-0 cursor-pointer rounded-surface border-0 bg-transparent p-0 text-inherit no-underline [-webkit-tap-highlight-color:transparent]',
      tones[item.tone ?? 'series-1'],
    ),
    onClick: item.onClick,
    onPointerEnter: (event: PointerEvent<HTMLElement>) => {
      if (event.pointerType !== 'touch') enter()
    },
    onPointerMove: aim,
    onPointerLeave: leave,
    onFocus: (event: FocusEvent<HTMLElement>) => {
      if (event.currentTarget.matches(':focus-visible')) enter()
    },
    onBlur: leave,
  }

  return item.href ? (
    <ProvidedLink href={item.href} {...shared}>
      {body}
      {text}
    </ProvidedLink>
  ) : (
    <button type="button" {...shared}>
      {body}
      {text}
    </button>
  )
}

/**
 * A set of app-style icon tiles: a coloured plate leans out from behind a pane of frosted glass
 * that carries the glyph. The tiles settle in one after another the first time they scroll into
 * view; on hover or keyboard focus the plate leans further, drifts against the pointer and the
 * glass lifts. Each tile is a link or a button named by its label. With reduced motion the tiles
 * rest in place.
 */
export function GlassIcons({
  items,
  columns = 3,
  labels = 'hover',
  label,
  className,
}: GlassIconsProps) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.15 })
  const still = useReducedMotion() === true
  const shown = still || inView
  const cols = Math.max(1, Math.round(columns))

  return (
    <div
      ref={ref}
      role={label ? 'group' : undefined}
      aria-label={label}
      className={cn(
        'mx-auto flex flex-wrap justify-center gap-x-12 pb-8 font-body tracking-body',
        '[--glass-light:var(--surface)] dark:[--glass-light:var(--ink)]',
        labels === 'always' ? 'gap-y-18' : 'gap-y-12',
        className,
      )}
      style={{ maxWidth: cols * TILE + (cols - 1) * GAP }}
    >
      {items.map((item, index) => (
        <GlassTile
          key={`${item.label}-${index}`}
          item={item}
          index={index}
          shown={shown}
          still={still}
          labels={labels}
        />
      ))}
    </div>
  )
}

export default GlassIcons
