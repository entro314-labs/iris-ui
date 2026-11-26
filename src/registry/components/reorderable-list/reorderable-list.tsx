'use client'

import { ChevronDown, ChevronUp, GripVertical } from 'lucide-react'
import {
  AnimatePresence,
  Reorder,
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
} from 'motion/react'
import type { Variants } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface ReorderableItem {
  id: string
  title: string
  detail?: string
}

/** The drop settles on a spring close to `spring.snappy`: quick, with a hint of give. */
const settle = { bounceStiffness: 520, bounceDamping: 40 }
const roll: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: `${0.5 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
  }),
  center: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: (direction: number) => ({
    opacity: 0,
    y: `${-0.5 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: { duration: motionTokens.duration.instant, ease: [...motionTokens.ease.standard] },
  }),
}

/**
 * A list reordered by dragging a handle or with the arrow keys. It hands back the items it was
 * given, in their new order, so a row can carry more than the list shows.
 */
export function ReorderableList<T extends ReorderableItem>({
  items,
  onReorder,
  label = 'Reorder items',
  wrap = false,
  meta,
  steppers = false,
  className,
}: {
  items: T[]
  onReorder: (items: T[]) => void
  label?: string
  /** Lets the title and the detail run over several lines; without it each is cut to one. */
  wrap?: boolean
  /** A quiet note beside the title, worked out from the row and where it stands now: "was 3". */
  meta?: (item: T, index: number) => ReactNode
  /**
   * Adds an up and a down button to each row on a touch screen, where a drag cannot reach a row
   * that is scrolled out of view.
   */
  steppers?: boolean
  className?: string
}) {
  const [moved, setMoved] = useState<string | null>(null)
  const handles = useRef(new Map<string, HTMLButtonElement>())
  useEffect(() => {
    if (!moved) return
    // Reordering moves DOM nodes, which can drop focus. Keep it on the handle that was moved.
    const handle = handles.current.get(moved)
    if (handle && document.activeElement !== handle) handle.focus()
    const timer = window.setTimeout(() => setMoved(null), 260)
    return () => window.clearTimeout(timer)
  }, [moved, items])
  function move(id: string, direction: -1 | 1) {
    const index = items.findIndex((item) => item.id === id)
    const next = index + direction
    if (next < 0 || next >= items.length) return
    const copy = [...items]
    ;[copy[index], copy[next]] = [copy[next]!, copy[index]!]
    setMoved(id)
    onReorder(copy)
  }
  return (
    <Reorder.Group
      axis="y"
      values={items}
      onReorder={onReorder}
      className={cn('m-0 grid w-full list-none gap-2 p-0', className)}
      aria-label={label}
    >
      {items.map((item, index) => (
        <Row
          key={item.id}
          item={item}
          index={index}
          count={items.length}
          onMove={move}
          wrap={wrap}
          meta={meta?.(item, index)}
          steppers={steppers}
          lifted={moved === item.id}
          handleRef={(element) => {
            if (element) handles.current.set(item.id, element)
            else handles.current.delete(item.id)
          }}
        />
      ))}
    </Reorder.Group>
  )
}

function Row({
  item,
  index,
  count,
  onMove,
  wrap,
  meta,
  steppers,
  lifted,
  handleRef,
}: {
  item: ReorderableItem
  index: number
  count: number
  onMove: (id: string, direction: -1 | 1) => void
  wrap: boolean
  meta: ReactNode
  steppers: boolean
  lifted: boolean
  handleRef: (element: HTMLButtonElement | null) => void
}) {
  const controls = useDragControls()
  const reduced = useReducedMotion() ?? false
  const [dragging, setDragging] = useState(false)
  // The row lifts as soon as the handle is pressed, before the drag threshold, and settles if released in place.
  const [pressed, setPressed] = useState(false)
  useEffect(() => {
    if (!pressed) return
    const release = () => setPressed(false)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    return () => {
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
    }
  }, [pressed])
  const [previous, setPrevious] = useState(index)
  const [direction, setDirection] = useState(1)
  if (previous !== index) {
    setDirection(index > previous ? 1 : -1)
    setPrevious(index)
  }
  const raised = dragging || lifted || pressed
  // Reduced motion: the row still follows the pointer, but lands in its slot at once instead of gliding there.
  const y = useMotionValue(0)
  const steps = (
    <>
      <Stepper
        label={`Move ${item.title} up`}
        disabled={index === 0}
        onPress={() => onMove(item.id, -1)}
      >
        <ChevronUp size={16} aria-hidden="true" />
      </Stepper>
      <Stepper
        label={`Move ${item.title} down`}
        disabled={index === count - 1}
        onPress={() => onMove(item.id, 1)}
      >
        <ChevronDown size={16} aria-hidden="true" />
      </Stepper>
    </>
  )
  return (
    <Reorder.Item
      value={item}
      dragControls={controls}
      dragListener={false}
      dragMomentum={false}
      dragTransition={settle}
      data-lifted={raised || undefined}
      style={{ y }}
      animate={{ scale: raised && !reduced ? 1.02 : 1 }}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => {
        setDragging(false)
        if (reduced) y.jump(0)
      }}
      transition={
        reduced
          ? { duration: 0 }
          : { ...motionTokens.spring.smooth, scale: motionTokens.spring.snappy }
      }
      // The lifted shadow lives on its own layer and fades in, so the row never repaints a growing shadow while it moves.
      // Reorder.Item writes z-index inline while dragging; a keyboard lift needs the same stacking.
      className={cn(
        wrap ? 'items-start' : 'items-center',
        "group/row relative flex min-h-14 min-w-0 gap-3 rounded-control border border-line bg-surface py-[7px] pr-4 pl-[7px] text-ink shadow-resting select-none after:pointer-events-none after:absolute after:-inset-px after:rounded-[inherit] after:opacity-0 after:shadow-floating after:transition-opacity after:duration-standard after:ease-standard after:content-[''] data-lifted:z-1! data-lifted:after:opacity-100 data-lifted:after:duration-fast motion-reduce:after:transition-none",
      )}
    >
      <button
        ref={handleRef}
        type="button"
        className="grid size-10 flex-none cursor-grab touch-none place-items-center rounded-button border-0 bg-hover text-ink-3 transition-[color,background-color] duration-fast ease-standard group-data-lifted/row:cursor-grabbing group-data-lifted/row:bg-line group-data-lifted/row:text-ink hover:text-ink active:cursor-grabbing motion-reduce:transition-none"
        aria-label={`Reorder ${item.title}. Position ${index + 1} of ${count}. Use arrow keys.`}
        onPointerDown={(event) => {
          if (event.button === 0) setPressed(true)
          controls.start(event)
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            event.preventDefault()
            onMove(item.id, event.key === 'ArrowUp' ? -1 : 1)
          }
        }}
      >
        <GripVertical size={16} aria-hidden="true" />
      </button>
      {/* Wrapped text starts level with the middle of the handle, so the first line reads as the row's label. */}
      <span className={cn('grid min-w-0 gap-0.5', wrap && 'py-2.5')}>
        <span className={cn('flex min-w-0 items-baseline gap-x-2', wrap && 'flex-wrap gap-y-0.5')}>
          <strong
            className={cn(
              'min-w-0 text-sm/[inherit] font-medium',
              wrap ? 'text-pretty wrap-anywhere' : 'truncate',
            )}
          >
            {item.title}
          </strong>
          {meta ? (
            <span className="flex-none text-xs/[inherit] text-ink-3 tabular-nums">{meta}</span>
          ) : null}
        </span>
        {item.detail && (
          <small
            className={cn(
              'text-xs/[inherit]',
              wrap ? 'text-pretty text-ink-2' : 'truncate text-ink-3',
            )}
          >
            {item.detail}
          </small>
        )}
        {/* Under the words in a wrapped row, so a narrow screen does not squeeze them into a column. */}
        {steppers && wrap && (
          <span className="-ml-2.5 hidden gap-0.5 pt-1 pointer-coarse:flex">{steps}</span>
        )}
      </span>
      {steppers && !wrap && (
        <span className="ml-auto hidden flex-none gap-0.5 pointer-coarse:flex">{steps}</span>
      )}
      <span
        className={cn(
          'relative grid text-xs/[inherit] text-ink-3 tabular-nums',
          wrap && 'pt-3',
          steppers && !wrap ? 'ml-auto pointer-coarse:ml-0' : 'ml-auto',
        )}
      >
        <span className="sr-only">{String(index + 1).padStart(2, '0')}</span>
        {/* The number rolls in the direction the row travelled, so a new position reads as movement. Reduced motion keeps one node and swaps the text:
          removing a keyed digit mid-drag re-measures the row and would throw it off the pointer. */}
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.span
            key={reduced ? 'static' : index}
            aria-hidden="true"
            className="col-start-1 row-start-1 block"
            custom={direction}
            variants={roll}
            initial={reduced ? false : 'enter'}
            animate="center"
            exit={reduced ? undefined : 'exit'}
            transition={{
              duration: reduced ? 0 : motionTokens.duration.standard,
              ease: [...motionTokens.ease.enter],
            }}
          >
            {String(index + 1).padStart(2, '0')}
          </motion.span>
        </AnimatePresence>
      </span>
    </Reorder.Item>
  )
}

/** One step up or down, for a finger: a row that is scrolled out of view cannot be dragged to. */
function Stepper({
  label,
  disabled,
  onPress,
  children,
}: {
  label: string
  disabled: boolean
  onPress: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onPress}
      className="grid size-10 place-items-center rounded-button border-0 bg-transparent text-ink-2 transition-colors duration-fast ease-standard hover:bg-hover hover:text-ink disabled:opacity-40 motion-reduce:transition-none"
    >
      {children}
    </button>
  )
}
