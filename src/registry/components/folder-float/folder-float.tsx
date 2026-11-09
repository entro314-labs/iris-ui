'use client'

import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { usePointerFocus } from '@/lib/use-pointer-focus'
import { cn } from '@/lib/utils'

export interface FolderFloatItem {
  value: string
  label: string
}

export interface FolderFloatProps {
  /** The notes inside the folder. Four to six short labels read best. */
  items: FolderFloatItem[]
  /** Name on the folder's front, also the name of the notes group. */
  label: string
  /** Second line on the front. Defaults to the count, such as "4 items". */
  sublabel?: string
  /** `hover` opens on mouse hover (and on click or Enter); `click` only on click or Enter. */
  trigger?: 'hover' | 'click'
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Closes the folder after a note is chosen. */
  closeOnSelect?: boolean
  onSelect?: (item: FolderFloatItem) => void
  className?: string
}

interface Body {
  x: number
  y: number
  vx: number
  vy: number
  w: number
  h: number
  phase: number
}

interface Point {
  x: number
  y: number
}

interface Zone {
  left: number
  right: number
  top: number
  bottom: number
}

interface Sim {
  bodies: Body[]
  mode: 'idle' | 'open' | 'close'
  t0: number
  last: number
  raf: number
  drag: { index: number; pointer: number; dx: number; dy: number; sx: number; sy: number } | null
  /** Set when a drag ends, so the click that follows the pointerup does not choose the note. */
  dragged: boolean
}

/**
 * Layout, in px from the top centre of the folder: notes fan out in rows up to SPREAD either side,
 * the lowest row LIFT above the folder, rows ROW apart. MOUTH is where they rest inside, behind the
 * front.
 */
const SPREAD = 180
const LIFT = 26
const ROW = 46
const GAP = 12
const TILT = 8
const MOUTH = 44
const ZONE_PAD = 8
/** First-render estimate of a note's size, before it is measured. */
const CHAR = 6.8
const NOTE_H = 32

/**
 * Hand-tuned physics, in px and seconds. Opening springs each note from the mouth to its place
 * (slightly underdamped, so it lands with a small overshoot), one after another; once all have
 * landed they drift on slow sine currents, collide as boxes with restitution and can be dragged and
 * flung. Closing springs them back to the mouth.
 */
const SPRING = { open: { k: 170, c: 18 }, close: { k: 260, c: 32 } }
const STAGGER = motionTokens.stagger.item
const SETTLE = 0.6
const CLOSE_TIME = 0.4
const DRIFT = 26
const AIR = 5
const RESTITUTION = 0.55
const DRAG_MIN = 4
const NUDGE = 160

const jitter = (index: number) => {
  const x = Math.sin(index * 12.9898 + 4.1414) * 43_758.5453
  return x - Math.floor(x)
}

/** Rows centred over the folder, alternate rows shifted a little, each note jittered and tilted. */
function layout(sizes: Array<{ w: number; h: number }>) {
  const rows: Array<{ indexes: number[]; width: number }> = []
  for (const [index, size] of sizes.entries()) {
    const row = rows.at(-1)
    if (row && row.width + GAP + size.w <= SPREAD * 2) {
      row.indexes.push(index)
      row.width += GAP + size.w
    } else rows.push({ indexes: [index], width: size.w })
  }
  const targets: Array<Point & { tilt: number }> = []
  for (const [rowIndex, row] of rows.entries()) {
    let x = -row.width / 2
    const shift = (rowIndex % 2 ? 1 : -1) * Math.min(16, SPREAD * 0.1)
    for (const index of row.indexes) {
      const { w, h } = sizes[index] ?? { w: 0, h: NOTE_H }
      const j = jitter(index)
      targets[index] = {
        x: x + w / 2 + shift + (j - 0.5) * 6,
        y: -LIFT - h / 2 - rowIndex * ROW - j * 6,
        tilt: TILT * (j * 2 - 1),
      }
      x += w + GAP
    }
  }
  return targets
}

function zoneOf(targets: Point[], sizes: Array<{ h: number }>): Zone {
  const top = Math.min(...targets.map((t, index) => t.y - (sizes[index]?.h ?? NOTE_H) / 2))
  return {
    left: -SPREAD - ZONE_PAD,
    right: SPREAD + ZONE_PAD,
    top: top - ZONE_PAD,
    bottom: -LIFT + NOTE_H / 2,
  }
}

function clampToZone(body: Body, zone: Zone) {
  const minX = zone.left + body.w / 2
  const maxX = zone.right - body.w / 2
  const minY = zone.top + body.h / 2
  const maxY = zone.bottom - body.h / 2
  if (body.x < minX || body.x > maxX) {
    body.x = Math.min(maxX, Math.max(minX, body.x))
    body.vx *= -RESTITUTION
  }
  if (body.y < minY || body.y > maxY) {
    body.y = Math.min(maxY, Math.max(minY, body.y))
    body.vy *= -RESTITUTION
  }
}

/** Pushes overlapping boxes apart along the shallower axis and bounces their approach speed. */
function collide(bodies: Body[], held: number) {
  for (let i = 0; i < bodies.length; i++) {
    for (let k = i + 1; k < bodies.length; k++) {
      const a = bodies[i]
      const b = bodies[k]
      if (!a || !b) continue
      const dx = b.x - a.x
      const dy = b.y - a.y
      const ox = (a.w + b.w) / 2 - Math.abs(dx)
      const oy = (a.h + b.h) / 2 - Math.abs(dy)
      if (ox <= 0 || oy <= 0) continue
      // Inverse masses by area; a held note is immovable.
      const ia = i === held ? 0 : 1 / (a.w * a.h)
      const ib = k === held ? 0 : 1 / (b.w * b.h)
      if (ia + ib === 0) continue
      const [nx, ny, depth] = ox < oy ? [Math.sign(dx) || 1, 0, ox] : [0, Math.sign(dy) || 1, oy]
      a.x -= (nx * depth * ia) / (ia + ib)
      a.y -= (ny * depth * ia) / (ia + ib)
      b.x += (nx * depth * ib) / (ia + ib)
      b.y += (ny * depth * ib) / (ia + ib)
      const approach = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny
      if (approach >= 0) continue
      const impulse = (-(1 + RESTITUTION) * approach) / (ia + ib)
      a.vx -= impulse * ia * nx
      a.vy -= impulse * ia * ny
      b.vx += impulse * ib * nx
      b.vy += impulse * ib * ny
    }
  }
}

function place(element: HTMLElement | null | undefined, body: Body | undefined) {
  if (element && body)
    element.style.translate = `${(body.x - body.w / 2).toFixed(1)}px ${(body.y - body.h / 2).toFixed(1)}px`
}

const settled = (sim: Sim, now: number, count: number) =>
  sim.mode === 'open' && (now - sim.t0) / 1000 >= SETTLE + count * STAGGER

/**
 * A folder that opens to let its notes float out: the front flap tips forward, the notes spring up
 * into loose rows above it, then drift, bump into each other and can be dragged around. Choosing a
 * note calls `onSelect`. With reduced motion the notes fade in at their places and stay still.
 */
export function FolderFloat({
  items,
  label,
  sublabel,
  trigger = 'hover',
  defaultOpen = false,
  onOpenChange,
  closeOnSelect = true,
  onSelect,
  className,
}: FolderFloatProps) {
  const reduced = useReducedMotion() ?? false
  const groupId = useId()
  const [open, setOpenState] = useState(defaultOpen)
  const [sizes, setSizes] = useState(() =>
    items.map((item) => ({ w: 28 + item.label.length * CHAR, h: NOTE_H })),
  )
  const triggerRef = useRef<HTMLButtonElement>(null)
  const anchorRef = useRef<HTMLDivElement>(null)
  const noteRefs = useRef<Array<HTMLButtonElement | null>>([])
  const pointerFocus = usePointerFocus()
  const sim = useRef<Sim>({
    bodies: [],
    mode: 'idle',
    t0: 0,
    last: 0,
    raf: 0,
    drag: null,
    dragged: false,
  })
  const count = items.length
  const sub = sublabel ?? `${count} ${count === 1 ? 'item' : 'items'}`
  const targets = layout(sizes)
  const zone = zoneOf(targets, sizes)
  const latest = useRef({ targets, zone, open })
  useLayoutEffect(() => {
    latest.current = { targets, zone, open }
  })

  const setOpen = (next: boolean) => {
    if (next === open) return
    setOpenState(next)
    onOpenChange?.(next)
  }

  const labelsKey = items.map((item) => item.label).join('\n')
  useLayoutEffect(() => {
    const measure = () => {
      const next = noteRefs.current
        .slice(0, count)
        .map((element) => (element ? { w: element.offsetWidth, h: element.offsetHeight } : null))
      if (next.some((size) => !size)) return
      const measured = next.filter((size) => size !== null)
      setSizes((previous) =>
        previous.length === measured.length &&
        previous.every(
          (size, index) => size.w === measured[index]?.w && size.h === measured[index]?.h,
        )
          ? previous
          : measured,
      )
    }
    measure()
    void document.fonts.ready.then(measure)
  }, [count, labelsKey])

  // Keeps one body per note, sized to the note; new bodies start in the mouth, or in place when open.
  useLayoutEffect(() => {
    const s = sim.current
    const { targets: goals, open: isOpen } = latest.current
    s.bodies = sizes.map((size, index) => {
      const target = goals[index] ?? { x: 0, y: MOUTH }
      const previous = s.bodies[index]
      const atRest = reduced || (isOpen && s.mode === 'idle')
      if (previous && !reduced) return { ...previous, w: size.w, h: size.h }
      return {
        x: atRest ? target.x : 0,
        y: atRest ? target.y : MOUTH,
        vx: 0,
        vy: 0,
        w: size.w,
        h: size.h,
        phase: jitter(index) * Math.PI * 2,
      }
    })
    s.bodies.forEach((body, index) => place(noteRefs.current[index], body))
  }, [sizes, reduced])

  useEffect(() => {
    const s = sim.current
    if (reduced) {
      cancelAnimationFrame(s.raf)
      s.raf = 0
      s.mode = 'idle'
      return
    }
    if (!open && s.mode === 'idle') return
    s.mode = open ? 'open' : 'close'
    s.t0 = performance.now()
    s.last = 0
    const step = (now: number) => {
      const dt = s.last ? Math.min(0.032, (now - s.last) / 1000) : 1 / 60
      s.last = now
      const t = (now - s.t0) / 1000
      const { targets: goals, zone: bounds } = latest.current
      const held = s.drag?.index ?? -1
      const floating = settled(s, now, s.bodies.length)
      for (const [index, body] of s.bodies.entries()) {
        if (index === held) continue
        let ax = 0
        let ay = 0
        if (floating) {
          const ramp = Math.min(1, (t - SETTLE - s.bodies.length * STAGGER) / 2)
          ax = Math.sin(t * 0.9 + body.phase) * DRIFT * ramp
          ay = Math.cos(t * 1.3 + body.phase * 1.7) * DRIFT * ramp
          const damping = Math.exp(-AIR * dt)
          body.vx *= damping
          body.vy *= damping
        } else {
          if (s.mode === 'open' && t < index * STAGGER) continue
          const goal = s.mode === 'open' ? (goals[index] ?? { x: 0, y: MOUTH }) : { x: 0, y: MOUTH }
          const { k, c } = s.mode === 'open' ? SPRING.open : SPRING.close
          ax = k * (goal.x - body.x) - c * body.vx
          ay = k * (goal.y - body.y) - c * body.vy
        }
        body.vx += ax * dt
        body.vy += ay * dt
        body.x += body.vx * dt
        body.y += body.vy * dt
      }
      if (floating) {
        collide(s.bodies, held)
        for (const [index, body] of s.bodies.entries())
          if (index !== held) clampToZone(body, bounds)
      }
      s.bodies.forEach((body, index) => place(noteRefs.current[index], body))
      if (s.mode === 'close' && t > CLOSE_TIME) {
        for (const body of s.bodies) Object.assign(body, { x: 0, y: MOUTH, vx: 0, vy: 0 })
        s.bodies.forEach((body, index) => place(noteRefs.current[index], body))
        s.mode = 'idle'
        s.raf = 0
        return
      }
      s.raf = requestAnimationFrame(step)
    }
    cancelAnimationFrame(s.raf)
    s.raf = requestAnimationFrame(step)
  }, [open, reduced])

  useEffect(() => () => cancelAnimationFrame(sim.current.raf), [])

  const close = () => {
    setOpen(false)
    // The notes go inert as the folder closes; keep focus on the folder instead of losing it.
    if (anchorRef.current?.contains(document.activeElement)) pointerFocus.focus(triggerRef.current)
  }

  const choose = (item: FolderFloatItem) => {
    onSelect?.(item)
    if (closeOnSelect) close()
  }

  const pointerAt = (event: PointerEvent) => {
    const rect = anchorRef.current?.getBoundingClientRect()
    return rect ? { x: event.clientX - rect.left, y: event.clientY - rect.top } : { x: 0, y: 0 }
  }

  const grab = (event: PointerEvent<HTMLButtonElement>, index: number) => {
    const s = sim.current
    s.dragged = false
    const body = s.bodies[index]
    if (event.button !== 0 || !body || !settled(s, performance.now(), s.bodies.length)) return
    const p = pointerAt(event)
    s.drag = {
      index,
      pointer: event.pointerId,
      dx: body.x - p.x,
      dy: body.y - p.y,
      sx: event.clientX,
      sy: event.clientY,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const drag = (event: PointerEvent<HTMLButtonElement>) => {
    const s = sim.current
    const d = s.drag
    if (!d || d.pointer !== event.pointerId) return
    const body = s.bodies[d.index]
    if (!body) return
    if (!s.dragged && Math.hypot(event.clientX - d.sx, event.clientY - d.sy) < DRAG_MIN) return
    s.dragged = true
    const p = pointerAt(event)
    const { zone: bounds } = latest.current
    const x = Math.min(bounds.right - body.w / 2, Math.max(bounds.left + body.w / 2, p.x + d.dx))
    const y = Math.min(bounds.bottom - body.h / 2, Math.max(bounds.top + body.h / 2, p.y + d.dy))
    // Velocity follows the pointer (per-frame step at 60fps, softened), so a release flings the note.
    body.vx = (x - body.x) * 36
    body.vy = (y - body.y) * 36
    body.x = x
    body.y = y
  }

  const drop = (event: PointerEvent<HTMLButtonElement>) => {
    const s = sim.current
    if (s.drag?.pointer !== event.pointerId) return
    s.drag = null
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId)
  }

  /** Arrow keys push the focused note, the keyboard's way to move it around. */
  const nudge = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const push = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key]
    const s = sim.current
    const body = s.bodies[index]
    if (!push || !body || !settled(s, performance.now(), s.bodies.length)) return
    event.preventDefault()
    body.vx += (push[0] ?? 0) * NUDGE
    body.vy += (push[1] ?? 0) * NUDGE
  }

  const hover = trigger === 'hover'
  const still = { duration: 0 } as const
  const fade = {
    duration: motionTokens.duration.fast,
    ease: [...motionTokens.ease.standard],
  } as const

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- hover opening is a pointer convenience (the folder button is the keyboard path); Escape is delegated from the button and notes inside
    <div
      role="group"
      aria-label={label}
      className={cn('relative isolate inline-block pt-3.5', className)}
      onPointerEnter={(event) => {
        if (hover && event.pointerType === 'mouse') setOpen(true)
      }}
      onPointerLeave={(event) => {
        if (hover && event.pointerType === 'mouse' && !sim.current.drag) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        event.stopPropagation()
        close()
      }}
    >
      <div className="relative h-37 w-50">
        <span
          aria-hidden="true"
          className="absolute inset-0 z-0 origin-bottom transform-[perspective(600px)_rotateX(8deg)] rounded-card bg-line-strong"
        >
          <span className="absolute -top-3.5 left-0 h-7.5 w-[42%] rounded-t-card bg-line-strong" />
        </span>
        <motion.span
          aria-hidden="true"
          className="absolute inset-x-[8%] top-[10%] z-1 h-1/2 rounded-chip bg-surface shadow-hairline"
          initial={false}
          animate={{ opacity: open ? 1 : 0, y: open || reduced ? 0 : 10 }}
          transition={reduced ? fade : { ...motionTokens.spring.smooth, opacity: fade }}
        />
        <motion.span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 z-2 flex h-[76%] flex-col justify-end gap-1.5 rounded-card bg-surface px-4 py-3.5 shadow-raised"
          style={{ transformPerspective: 600, originY: 1 }}
          initial={false}
          animate={{ rotateX: open && !reduced ? -34 : -16 }}
          transition={reduced ? still : motionTokens.spring.smooth}
        >
          <span className="truncate text-label leading-none font-medium text-ink">{label}</span>
          <span className="text-caption leading-none text-ink-2">{sub}</span>
        </motion.span>
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={open}
          aria-controls={groupId}
          aria-label={`${label}, ${sub}`}
          className="absolute inset-x-0 bottom-0 z-3 h-[76%] cursor-pointer rounded-card border-0 bg-transparent p-0 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          onClick={() => setOpen(!open)}
        />
      </div>
      <div
        ref={anchorRef}
        id={groupId}
        inert={!open}
        className="absolute top-3.5 left-1/2 z-1 size-0"
      >
        {open && (
          // Keeps the pointer inside the component across the gaps between notes, for hover mode.
          <span
            aria-hidden="true"
            className="absolute"
            style={{
              top: zone.top - 16,
              left: zone.left - 40,
              width: zone.right - zone.left + 80,
              height: -(zone.top - 16),
            }}
          />
        )}
        {items.map((item, index) => {
          const target = targets[index]
          const delay = open ? index * STAGGER : (count - 1 - index) * STAGGER * 0.5
          return (
            <motion.button
              key={item.value}
              ref={(element) => {
                noteRefs.current[index] = element
              }}
              type="button"
              className={cn(
                'absolute top-0 left-0 h-8 cursor-pointer touch-none rounded-button border-0 bg-surface px-3.5 text-label leading-none font-medium whitespace-nowrap text-ink shadow-raised outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                !reduced && 'cursor-grab active:cursor-grabbing',
              )}
              initial={false}
              animate={
                open
                  ? { opacity: 1, scale: 1, rotate: target?.tilt ?? 0 }
                  : {
                      opacity: 0,
                      scale: reduced ? 1 : 0.6,
                      rotate: reduced ? (target?.tilt ?? 0) : 0,
                    }
              }
              whileTap={reduced ? undefined : { scale: 0.97 }}
              transition={
                reduced
                  ? { ...still, opacity: fade }
                  : {
                      ...motionTokens.spring.smooth,
                      delay,
                      opacity: { ...fade, delay: open ? delay : delay + CLOSE_TIME * 0.4 },
                    }
              }
              onPointerDown={(event) => grab(event, index)}
              onPointerMove={drag}
              onPointerUp={drop}
              onPointerCancel={drop}
              onKeyDown={(event) => nudge(event, index)}
              onClick={() => {
                if (sim.current.dragged) {
                  sim.current.dragged = false
                  return
                }
                choose(item)
              }}
            >
              {item.label}
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

export default FolderFloat
