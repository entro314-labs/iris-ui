'use client'

import { useReducedMotion } from 'motion/react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, FocusEvent, PointerEvent, ReactNode } from 'react'

import { ProvidedImage, ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'

export interface DriftWallItem {
  /** A picture that fills the tile. */
  src?: string
  /** Describes the picture. Only read when the tile is a link, where it names the link. */
  alt?: string
  /** Any content instead of a picture, drawn on the tile's surface. */
  content?: ReactNode
  /**
   * Turns the tile into a link. A wall with links is no longer decoration: its tiles join the tab
   * order and assistive technology reads them.
   */
  href?: string
}

export interface DriftWallProps {
  /** The tiles, dealt across the columns in order. Each column repeats its tiles to fill the wall. */
  items: DriftWallItem[]
  /** Number of columns; never more than there are items. */
  columns?: number
  /** Tile width in px. */
  tileWidth?: number
  /** Tile height in px. */
  tileHeight?: number
  /**
   * Drift speed in px per second; neighbouring columns run the other way at slightly different
   * speeds.
   */
  speed?: number
  /** Which way the first column travels. */
  direction?: 'up' | 'down'
  /** Stops the drift, for a Pause control beside the wall. */
  paused?: boolean
  /** Names the wall for assistive technology when its tiles are links. */
  label?: string
  /** Extra classes on the root. */
  className?: string
  /** Inline styles on the root. The wall is 384px tall by default; set a height here or by class. */
  style?: CSSProperties
}

/** Space between tiles, in px. */
const GAP = 16
/** The wall leans back and turns a little to the left; these angles and the depth set its look. */
const TILT = 16
const TURN = -14
const DEPTH = 120
/** How far the pointer can lean the wall, in degrees. */
const LEAN = 4.8
/** How much column speeds differ from each other, as a fraction of `speed`. */
const VARIANCE = 0.45
/** Time constants in seconds: lean follows the pointer, columns ease to a stop and back to speed. */
const LEAN_TAU = 0.12
const STOP_TAU = 0.16
const START_TAU = 0.28

/**
 * A spread of column speeds that looks irregular but is the same on every render (golden-ratio
 * steps).
 */
const columnFactor = (index: number) => 1 + VARIANCE * (((index * 0.6180339887 + 0.35) % 1) * 2 - 1)
const wrap = (value: number, span: number) => ((value % span) + span) % span
const planeTransform = (x: number, y: number) =>
  `translate(-50%, -50%) scale(1.18) rotateX(${TILT + y}deg) rotateY(${TURN + x}deg) translateZ(${-DEPTH}px)`

interface Motion {
  offsets: number[]
  velocities: number[]
  /** Column held still under the pointer or keyboard focus, or -1. */
  hold: number
  /** Where a focused column is easing to, so its focused tile sits in the middle of the wall. */
  focus: { column: number; offset: number } | null
  aim: { x: number; y: number }
  lean: { x: number; y: number }
}

/**
 * A tilted wall of tiles drifting in columns, the columns running opposite ways at slightly
 * different speeds. The column under the pointer holds still and the tile under it lifts toward
 * you; the wall leans a little with the pointer. Tiles fade into the page at the edges. With no
 * links among the tiles the wall is decoration and hidden from assistive technology. Under reduced
 * motion the wall stands still.
 */
export function DriftWall({
  items,
  columns = 5,
  tileWidth = 200,
  tileHeight = 132,
  speed = 40,
  direction = 'up',
  paused = false,
  label,
  className,
  style,
}: DriftWallProps) {
  const reduced = useReducedMotion() ?? false
  const rootRef = useRef<HTMLDivElement>(null)
  const planeRef = useRef<HTMLDivElement>(null)
  const trackRefs = useRef<Array<HTMLDivElement | null>>([])
  const [height, setHeight] = useState(0)
  const interactive = items.some((item) => item.href)
  const unit = tileHeight + GAP

  const lanes = useMemo(() => {
    const count = Math.max(1, Math.min(columns, items.length))
    const out: DriftWallItem[][] = Array.from({ length: count }, () => [])
    items.forEach((item, index) => out[index % count]?.push(item))
    return out
  }, [items, columns])

  // An even number of copies fills the wall with room to wrap; the middle copy is the real one, so it sits at the centre.
  const copies = lanes.map((lane) => {
    const span = Math.max(1, lane.length) * unit
    return 2 * Math.ceil(((height * 1.6) / span + 1) / 2)
  })

  const motion = useRef<Motion>({
    offsets: [],
    velocities: [],
    hold: -1,
    focus: null,
    aim: { x: 0, y: 0 },
    lean: { x: 0, y: 0 },
  })

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const observer = new ResizeObserver(([entry]) => setHeight(entry?.contentRect.height ?? 0))
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  // Each column starts at its own point in the loop, so the rows never line up across the wall.
  useLayoutEffect(() => {
    const state = motion.current
    state.offsets = lanes.map((lane, c) => lane.length * unit * ((c * 0.37) % 1))
    state.velocities = lanes.map(() => 0)
    state.focus = null
  }, [lanes, unit])

  useEffect(() => {
    const plane = planeRef.current
    const root = rootRef.current
    if (!plane || !root) return
    const state = motion.current
    const place = () => {
      plane.style.transform = planeTransform(state.lean.x, state.lean.y)
      trackRefs.current.forEach((track, c) => {
        if (track) track.style.transform = `translate3d(0, ${-(state.offsets[c] ?? 0)}px, 0)`
      })
    }
    if (reduced) {
      state.lean = { x: 0, y: 0 }
      place()
      return
    }

    const sign = direction === 'up' ? 1 : -1
    const base = lanes.map((_, c) => speed * columnFactor(c) * sign * (c % 2 === 0 ? 1 : -1))
    let frame = 0
    let last = 0
    let visible = true

    const tick = (now: number) => {
      if (!visible) {
        frame = 0
        return
      }
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000)
      last = now
      const follow = 1 - Math.exp(-dt / LEAN_TAU)
      state.lean.x += (state.aim.x - state.lean.x) * follow
      state.lean.y += (state.aim.y - state.lean.y) * follow
      lanes.forEach((lane, c) => {
        const span = lane.length * unit
        // A focused column stays still even when the pointer leaves or holds another column.
        const held = state.hold === c || state.focus?.column === c
        const target = paused || held ? 0 : (base[c] ?? 0)
        const velocity = state.velocities[c] ?? 0
        const next =
          velocity +
          (target - velocity) * (1 - Math.exp(-dt / (target === 0 ? STOP_TAU : START_TAU)))
        state.velocities[c] = next
        let offset = (state.offsets[c] ?? 0) + next * dt
        if (state.focus?.column === c) {
          // The shortest way round the loop to the focused tile.
          const gap = wrap(state.focus.offset - offset + span / 2, span) - span / 2
          offset += gap * follow
        }
        state.offsets[c] = wrap(offset, span)
      })
      place()
      frame = requestAnimationFrame(tick)
    }
    const start = () => {
      if (frame) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    // Nothing runs while the wall is scrolled out of view.
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false
      if (visible) start()
    })
    observer.observe(root)
    place()
    start()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [reduced, paused, lanes, unit, speed, direction])

  const lean = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || reduced) return
    const rect = event.currentTarget.getBoundingClientRect()
    motion.current.aim = {
      x: ((event.clientX - rect.left) / rect.width - 0.5) * LEAN,
      y: -((event.clientY - rect.top) / rect.height - 0.5) * LEAN,
    }
  }
  const release = () => {
    motion.current.aim = { x: 0, y: 0 }
    motion.current.hold = -1
  }
  const holdColumn = (column: number) => () => {
    motion.current.hold = column
  }
  const releaseColumn = (column: number) => () => {
    if (motion.current.hold === column) motion.current.hold = -1
  }
  // A focused tile's column stops and brings that tile to the middle, so keyboard focus is never off the wall.
  const focusTile = (column: number) => (event: FocusEvent<HTMLDivElement>) => {
    const index = Number((event.target as HTMLElement).dataset.index)
    if (!Number.isFinite(index)) return
    const state = motion.current
    const offset = index * unit + unit / 2
    state.hold = column
    state.focus = { column, offset }
    if (reduced) {
      state.offsets[column] = offset
      const track = trackRefs.current[column]
      if (track) track.style.transform = `translate3d(0, ${-offset}px, 0)`
    }
  }
  const blurTile = () => {
    motion.current.focus = null
    motion.current.hold = -1
  }

  const tile = (item: DriftWallItem, key: string, index: number, real: boolean) => {
    const link = interactive && item.href
    const face = (
      <span
        className={cn(
          'absolute inset-2 overflow-hidden rounded-card bg-canvas shadow-card',
          'transition-[transform,box-shadow] duration-standard ease-standard',
          'group-hover/tile:[transform:translateZ(64px)] group-hover/tile:shadow-raised motion-reduce:transform-none!',
        )}
      >
        {item.src ? (
          <ProvidedImage
            src={item.src}
            alt={link && real ? (item.alt ?? '') : ''}
            fill
            sizes={`${tileWidth}px`}
            draggable={false}
            className="object-cover select-none"
          />
        ) : (
          item.content
        )}
        <span
          className="absolute inset-0 bg-page/45 transition-opacity duration-standard ease-standard group-hover/tile:opacity-0 group-focus-visible/tile:opacity-0"
          aria-hidden="true"
        />
      </span>
    )
    const props = { className: 'group/tile relative block', style: { height: unit } }
    if (!link)
      return (
        <div key={key} {...props}>
          {face}
        </div>
      )
    return (
      <ProvidedLink
        key={key}
        href={item.href ?? ''}
        {...props}
        data-index={real ? index : undefined}
        aria-hidden={real ? undefined : true}
        tabIndex={real ? undefined : -1}
      >
        {face}
      </ProvidedLink>
    )
  }

  return (
    <div
      ref={rootRef}
      className={cn(
        'relative h-96 w-full overflow-clip perspective-[1200px]',
        // Fades the wall out toward its sides and top: an oval, cut by a fade from the bottom up.
        '[mask-image:radial-gradient(ellipse_78%_82%_at_50%_46%,#000_40%,transparent),linear-gradient(to_top,#000_40%,transparent)] [mask-composite:intersect]',
        className,
      )}
      style={style}
      role={interactive ? 'group' : undefined}
      aria-label={interactive ? label : undefined}
      aria-hidden={interactive ? undefined : true}
      onPointerMove={lean}
      onPointerLeave={release}
    >
      <div
        ref={planeRef}
        className="absolute top-1/2 left-1/2 flex items-center will-change-transform transform-3d motion-reduce:will-change-auto"
        style={{ transform: planeTransform(0, 0) }}
      >
        {lanes.map((lane, c) => (
          <div
            key={c}
            className="relative transform-3d"
            style={{ width: tileWidth + GAP }}
            onPointerEnter={holdColumn(c)}
            onPointerLeave={releaseColumn(c)}
            onFocus={focusTile(c)}
            onBlur={blurTile}
          >
            <div
              ref={(node) => {
                trackRefs.current[c] = node
              }}
              className="flex flex-col will-change-transform transform-3d motion-reduce:will-change-auto"
            >
              {Array.from({ length: copies[c] ?? 2 }, (_, copy) => copy).flatMap((copy) =>
                lane.map((item, index) =>
                  tile(item, `${copy}-${index}`, index, copy === (copies[c] ?? 2) / 2),
                ),
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default DriftWall
