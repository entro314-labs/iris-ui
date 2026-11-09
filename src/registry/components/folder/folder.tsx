'use client'

import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface FolderItem {
  /** The paper's heading, also its accessible name when papers are pressable. */
  title: string
  /** A short second line under the title, such as the type and status. */
  description?: string
}

export type FolderTone = 'neutral' | 'series-1' | 'series-2' | 'series-3' | 'series-4'

export interface FolderProps {
  /** Names the folder: shown on the tab and used as the button's name. */
  label: string
  /** The papers inside, front to back. Up to six are shown; three or four read best. */
  items: FolderItem[]
  /** Colour of the folder. `neutral` follows the surface tones; `series-*` tint it. */
  tone?: FolderTone
  /** Whether the folder is open, controlled. */
  open?: boolean
  /** Whether the folder starts open, when `open` is not controlled. */
  defaultOpen?: boolean
  /** Called when the folder opens or closes. */
  onOpenChange?: (open: boolean) => void
  /** Makes each paper of an open folder a button; called with the paper and its index. */
  onItemSelect?: (item: FolderItem, index: number) => void
  className?: string
}

/** Folder geometry in px: the body below the tab, the tab, and the paper that fits inside. */
const W = 224
const H = 176
const TAB_H = 20
const TAB_W = 104
const R = 16
const FRONT_TOP = TAB_H + H * 0.3
const FRONT_H = TAB_H + H - FRONT_TOP
const DOC_W = W * 0.54
const DOC_H = DOC_W * 1.22
const MAX_ITEMS = 6

/**
 * Hand-laid offsets so the papers never sit square: where each rests in the pocket (x and rise as a
 * share of the folder, turn in degrees), and how each turns and drops when fanned out.
 */
const REST = [
  { x: 0.16, rise: 0, r: 3 },
  { x: -0.17, rise: 0.05, r: -3.5 },
  { x: 0, rise: 0.1, r: 0.5 },
  { x: 0.25, rise: 0.08, r: 5 },
  { x: -0.25, rise: 0.09, r: -5.5 },
  { x: 0.08, rise: 0.12, r: 1.5 },
]
const SPREAD_TURN = [4, -5, 3, -6, 5, -3]
const SPREAD_DROP = [0.03, -0.04, 0.05, -0.02, 0.04, -0.05]
const FLAP_ANGLE = { rest: 0, peek: -15, open: -64 }

/**
 * The flap and papers keep a small overshoot so they land like card stock; the token springs never
 * overshoot. Tilt follows the pointer critically damped.
 */
const FLAP_SPRING = { type: 'spring', stiffness: 158, damping: 18 } as const
const PAPER_SPRING = { type: 'spring', stiffness: 174, damping: 19 } as const
const TILT_SPRING = { stiffness: 100, damping: 20 }
const INSTANT = { duration: 0 } as const

/** The back panel with its tab: a rounded body and a tab whose shoulders curve into the top edge. */
const SHOULDER = TAB_H * 0.75
const TAB_X = W - R - 5 - SHOULDER - TAB_W
const BACK_PATH = [
  `M 0 ${TAB_H + R}`,
  `Q 0 ${TAB_H} ${R} ${TAB_H}`,
  `L ${TAB_X - SHOULDER} ${TAB_H}`,
  `C ${TAB_X} ${TAB_H} ${TAB_X} 0 ${TAB_X + SHOULDER} 0`,
  `L ${TAB_X + TAB_W - SHOULDER} 0`,
  `C ${TAB_X + TAB_W} 0 ${TAB_X + TAB_W} ${TAB_H} ${TAB_X + TAB_W + SHOULDER} ${TAB_H}`,
  `L ${W - R} ${TAB_H}`,
  `Q ${W} ${TAB_H} ${W} ${TAB_H + R}`,
  `L ${W} ${TAB_H + H - R}`,
  `Q ${W} ${TAB_H + H} ${W - R} ${TAB_H + H}`,
  `L ${R} ${TAB_H + H}`,
  `Q 0 ${TAB_H + H} 0 ${TAB_H + H - R}`,
  'Z',
].join(' ')

/** Sets the folder colours: the inside (back), the outside (flap) and the tab text. */
const TONES: Record<FolderTone, string> = {
  neutral:
    '[--folder-back:var(--line-strong)] [--folder-front:var(--hover-2)] [--folder-ink:var(--ink-2)]',
  'series-1':
    '[--folder-back:color-mix(in_oklab,var(--series-1)_34%,var(--surface))] [--folder-front:color-mix(in_oklab,var(--series-1)_22%,var(--surface))] [--folder-ink:color-mix(in_oklab,var(--series-1)_60%,var(--ink))]',
  'series-2':
    '[--folder-back:color-mix(in_oklab,var(--series-2)_34%,var(--surface))] [--folder-front:color-mix(in_oklab,var(--series-2)_22%,var(--surface))] [--folder-ink:color-mix(in_oklab,var(--series-2)_60%,var(--ink))]',
  'series-3':
    '[--folder-back:color-mix(in_oklab,var(--series-3)_34%,var(--surface))] [--folder-front:color-mix(in_oklab,var(--series-3)_22%,var(--surface))] [--folder-ink:color-mix(in_oklab,var(--series-3)_60%,var(--ink))]',
  'series-4':
    '[--folder-back:color-mix(in_oklab,var(--series-4)_34%,var(--surface))] [--folder-front:color-mix(in_oklab,var(--series-4)_22%,var(--surface))] [--folder-ink:color-mix(in_oklab,var(--series-4)_60%,var(--ink))]',
}

type Pose = 'rest' | 'peek' | 'open'
interface Place {
  x: number
  y: number
  rotate: number
  scale: number
}

/**
 * Where a paper's centre goes for a pose. `pointer` is the hovered x, which lifts the paper under
 * it.
 */
function place(rank: number, count: number, pose: Pose, pointer: number | null): Place {
  const rest = REST[rank] ?? { x: 0, rise: 0.1, r: 0 }
  if (pose === 'open') {
    const gap = 12
    const fit = Math.min(0.94, (W * 2.3 - gap * (count - 1)) / (count * DOC_W))
    const step = DOC_W * fit + gap
    return {
      x: W / 2 + (rank - (count - 1) / 2) * step,
      y: TAB_H - H * 0.02 + (SPREAD_DROP[rank] ?? 0) * H * 0.7,
      rotate: (SPREAD_TURN[rank] ?? 0) * 0.55,
      scale: fit,
    }
  }
  const floor = TAB_H + H - 5 - DOC_H / 2
  if (pose === 'rest')
    return { x: W / 2 + rest.x * W, y: floor - rest.rise * H, rotate: rest.r, scale: 1 }
  const x = W / 2 + rest.x * W * 1.3
  const near = pointer === null ? 0 : Math.max(0, 1 - Math.abs(pointer - x) / (W * 0.32))
  return {
    x,
    y: floor - (rest.rise + 0.1) * H - near * near * H * 0.09,
    rotate: rest.r * 1.6,
    scale: 1,
  }
}

/**
 * A folder with a tab that holds a few papers. Pointing at it tips the flap and lets the papers
 * peek out, the one under the pointer highest; pressing it opens the flap and fans the papers out
 * above, where each can be chosen. Pressing it again, Escape or a press outside closes it.
 */
export function Folder({
  label,
  items,
  tone = 'neutral',
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onItemSelect,
  className,
}: FolderProps) {
  const reduced = useReducedMotion() ?? false
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listId = useId()
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen)
  const open = openProp ?? uncontrolledOpen
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  /** Pointer x over the folder while it is hovered closed, else null. */
  const [pointer, setPointer] = useState<number | null>(null)
  /** The paper under the pointer or keyboard focus in an open folder. */
  const [active, setActive] = useState(-1)
  /** True from an open or close until the next hover, so only that change staggers the papers. */
  const [staggered, setStaggered] = useState(false)
  const [lastOpen, setLastOpen] = useState(open)
  if (lastOpen !== open) {
    setLastOpen(open)
    setStaggered(true)
    setActive(-1)
  }

  const papers = items.slice(0, MAX_ITEMS)
  const count = papers.length
  const pose: Pose = open ? 'open' : pointer !== null && !reduced ? 'peek' : 'rest'

  const angle = useMotionValue<number>(FLAP_ANGLE[pose])
  // The flap stops against the back panel: an overshoot past flat bounces back instead of passing through.
  const flapTurn = useTransform(angle, (value) => -Math.abs(value))
  const flapShade = useTransform(angle, [FLAP_ANGLE.open, 0], [0.5, 0])
  const tabText = useTransform(angle, [-44, -18], [0, 1])
  const wasOpen = useRef(open)
  useEffect(() => {
    const closing = wasOpen.current && !open
    wasOpen.current = open
    // Closing waits for the papers to drop back into the pocket before the flap swings up.
    const delay = closing ? 0.06 + count * motionTokens.stagger.item : 0
    const controls = animate(angle, FLAP_ANGLE[pose], reduced ? INSTANT : { ...FLAP_SPRING, delay })
    return () => controls.stop()
  }, [angle, count, open, pose, reduced])

  const tiltX = useMotionValue(0)
  const tiltY = useMotionValue(0)
  const rotateX = useSpring(tiltX, TILT_SPRING)
  const rotateY = useSpring(tiltY, TILT_SPRING)
  const press = useSpring(1, { stiffness: 400, damping: 24 })

  useEffect(() => {
    if (!open) return
    const onDown = (event: PointerEvent) => {
      if (event.target instanceof Node && rootRef.current?.contains(event.target)) return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  })

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || reduced) return
    const box = event.currentTarget.getBoundingClientRect()
    const px = Math.max(-1.5, Math.min(1.5, ((event.clientX - box.left) / box.width) * 2 - 1))
    const py = Math.max(-1.5, Math.min(1.5, ((event.clientY - box.top) / box.height) * 2 - 1))
    tiltX.set(-py * 4)
    tiltY.set(px * 5)
    if (!open) {
      setStaggered(false)
      setPointer(((px + 1) / 2) * W)
    }
  }
  const onPointerLeave = () => {
    tiltX.set(0)
    tiltY.set(0)
    press.set(1)
    setPointer(null)
    setActive(-1)
  }
  const lift = (index: number) => {
    setStaggered(false)
    setActive(index)
  }

  const lead = active >= 0 ? place(active, count, 'open', null) : null

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape delegated from the folder and paper buttons inside
    <div
      ref={rootRef}
      role="group"
      aria-label={label}
      data-slot="folder"
      data-open={open || undefined}
      className={cn('relative shrink-0 select-none', TONES[tone], className)}
      style={{ width: W, height: TAB_H + H }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return
        // Keeps an enclosing dialog open when Escape only closed the folder.
        event.stopPropagation()
        setOpen(false)
        buttonRef.current?.focus()
      }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerUp={() => press.set(1)}
    >
      <motion.div
        className="absolute inset-0"
        style={{ rotateX, rotateY, scale: press, transformPerspective: 1100 }}
      >
        <button
          ref={buttonRef}
          type="button"
          aria-label={label}
          aria-expanded={open}
          aria-controls={listId}
          className="group absolute inset-0 cursor-pointer rounded-card outline-none"
          onClick={() => setOpen(!open)}
          onPointerDown={(event) => {
            if (event.button === 0 && !reduced) press.set(0.975)
          }}
          onPointerCancel={() => press.set(1)}
        >
          <span
            aria-hidden
            className="absolute rounded-full bg-scrim-soft blur-md"
            style={{ left: W * 0.06, width: W * 0.88, top: TAB_H + H - H * 0.07, height: H * 0.14 }}
          />
          <svg
            aria-hidden
            className="absolute inset-0 z-1 overflow-visible"
            width={W}
            height={TAB_H + H}
            viewBox={`0 0 ${W} ${TAB_H + H}`}
          >
            <path
              d={BACK_PATH}
              className="fill-(--folder-back) stroke-accent stroke-0 group-focus-visible:stroke-2"
            />
          </svg>
          <motion.span
            className="absolute top-0 z-1 flex items-center justify-center px-2 text-micro leading-none font-medium text-(--folder-ink)"
            style={{ left: TAB_X, width: TAB_W, height: TAB_H, opacity: tabText }}
          >
            <span className="truncate">{label}</span>
          </motion.span>
          <motion.span
            aria-hidden
            className="absolute left-0 z-30 overflow-hidden rounded-card bg-(--folder-front) shadow-card"
            style={{
              top: FRONT_TOP,
              width: W,
              height: FRONT_H,
              rotateX: flapTurn,
              transformOrigin: 'bottom',
              transformPerspective: 1100,
            }}
          >
            <motion.span className="absolute inset-0 bg-scrim" style={{ opacity: flapShade }} />
          </motion.span>
        </button>

        <ul
          id={listId}
          aria-label={`${label}, ${count} ${count === 1 ? 'item' : 'items'}`}
          className="pointer-events-none absolute inset-0 m-0 list-none p-0"
        >
          {papers.map((item, rank) => {
            let target = place(rank, count, pose, pointer)
            let lifted = false
            if (lead && pose === 'open') {
              if (rank === active) {
                lifted = true
                target = {
                  ...target,
                  y: target.y - 6,
                  rotate: target.rotate * 0.2,
                  scale: target.scale * 1.05,
                }
              } else {
                const distance = target.x - lead.x
                target = {
                  ...target,
                  x:
                    target.x +
                    Math.sign(distance) * 12 * Math.max(0, 1 - Math.abs(distance) / (W * 1.1)),
                }
              }
            }
            const delay = staggered ? (open ? 0.05 : 0) + rank * motionTokens.stagger.item : 0
            const content = (
              <>
                <span className="truncate text-caption leading-body font-medium text-ink">
                  {item.title}
                </span>
                {item.description && (
                  <span className="-mt-1 line-clamp-2 text-micro leading-body text-ink-2">
                    {item.description}
                  </span>
                )}
                <span className="h-1 w-[92%] shrink-0 rounded-full bg-line-strong" />
                <span className="h-1 w-[84%] shrink-0 rounded-full bg-line-strong" />
                <span className="h-1 w-[88%] shrink-0 rounded-full bg-line-strong" />
                <span className="my-0.5 h-8 shrink-0 rounded-chip bg-line" />
                <span className="h-1 w-[62%] shrink-0 rounded-full bg-line-strong" />
              </>
            )
            const paperClass = cn(
              'flex size-full flex-col gap-1.5 overflow-hidden rounded-control bg-surface px-3 py-3 text-left',
              'transition-shadow duration-fast ease-standard',
              lifted ? 'shadow-raised' : 'shadow-card',
            )
            return (
              <motion.li
                key={`${item.title}-${rank}`}
                inert={!open}
                className={cn('absolute top-0 left-0', open && 'pointer-events-auto')}
                style={{ width: DOC_W, height: DOC_H, zIndex: lifted ? 25 : 10 + count - rank }}
                initial={false}
                animate={{
                  x: target.x - DOC_W / 2,
                  y: target.y - DOC_H / 2,
                  rotate: target.rotate,
                  scale: target.scale,
                }}
                transition={reduced ? INSTANT : { ...PAPER_SPRING, delay }}
                onPointerEnter={(event) => {
                  if (open && event.pointerType !== 'touch') lift(rank)
                }}
                onPointerLeave={() => setActive((current) => (current === rank ? -1 : current))}
              >
                {onItemSelect ? (
                  <button
                    type="button"
                    className={cn(
                      paperClass,
                      'cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                    )}
                    onClick={() => onItemSelect(item, rank)}
                    onFocus={() => lift(rank)}
                    onBlur={() => setActive((current) => (current === rank ? -1 : current))}
                  >
                    {content}
                  </button>
                ) : (
                  <div className={paperClass}>{content}</div>
                )}
              </motion.li>
            )
          })}
        </ul>
      </motion.div>
    </div>
  )
}

export default Folder
