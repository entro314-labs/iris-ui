'use client'

import { CircleCheck, CircleX, Info, TriangleAlert, X } from 'lucide-react'
import {
  AnimatePresence,
  animate,
  motion,
  useIsPresent,
  useMotionValue,
  usePresence,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import type { HTMLMotionProps, MotionProps, TargetAndTransition, Transition } from 'motion/react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type {
  FocusEvent,
  KeyboardEvent,
  MouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
} from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

export type ToastType = 'success' | 'info' | 'warning' | 'error' | 'loading'

export interface ToastAction {
  label: string
  /**
   * Runs the action. The toast closes afterwards unless the handler updates it, so an Undo can
   * morph the toast into its result.
   */
  onClick: (id: string) => void
}

export interface ToastOptions {
  /** Reuse an id to update a toast in place instead of stacking a new one. */
  id?: string
  type?: ToastType
  title: string
  description?: string
  action?: ToastAction
  /**
   * Milliseconds before the toast closes itself. Defaults by type; loading toasts wait for an
   * update. Pass Infinity to keep it until closed.
   */
  duration?: number
}

export interface ToastStackApi {
  /** Shows a toast and returns its id. */
  toast: (options: ToastOptions) => string
  /**
   * Morphs a toast in place: icon, copy, and height animate to the new content and its timer
   * restarts. Pass `action: undefined` to remove the action.
   */
  update: (id: string, patch: Partial<Omit<ToastOptions, 'id'>>) => void
  /** Dismisses one toast, or every toast when called without an id. */
  dismiss: (id?: string) => void
}

export interface ToastStackProviderProps {
  children: ReactNode
  /** Base lifetime in milliseconds. Warnings and errors stay 1.6 times longer. */
  duration?: number
  /** Oldest toasts beyond this count are dropped from the queue. */
  limit?: number
}

/**
 * The viewport for a toast stack. Render it once inside a `ToastStackProvider` and call
 * `useToastStack()` anywhere below. Use it for short, non-blocking results of what someone just
 * did: new toasts rise from the bottom edge, older ones tuck behind, and hovering or focusing the
 * stack fans it out into a list. Toasts pause while the stack is open or the tab is hidden, and
 * swipe right to dismiss.
 */
export type ToastStackPosition =
  | 'bottom-right'
  | 'bottom-center'
  | 'bottom-left'
  | 'top-right'
  | 'top-center'
  | 'top-left'

export interface ToastStackProps {
  /** Accessible name of the notification region. */
  label?: string
  /** Bottom positions stack upward from the bottom edge; top positions mirror it and stack downward. */
  position?: ToastStackPosition
  /**
   * Pins the stack inside the nearest positioned ancestor instead of the window, for panels and
   * previews.
   */
  contained?: boolean
  /** How many toasts show at once. Older ones wait behind and return as the front ones close. */
  visibleToasts?: number
  /** Alt+T moves focus into the stack. */
  hotkey?: boolean
  /**
   * Draws a thin bar along each toast's outer edge that drains as its time runs out, and holds
   * whenever the timer pauses. Hidden with reduced motion.
   */
  timerBar?: boolean
  className?: string
}

interface ToastRecord {
  id: string
  type: ToastType
  title: string
  description?: string
  action?: ToastAction
  duration: number
  seq: number
  version: number
}
type ToastStore = ToastStackApi & {
  subscribe: (listener: () => void) => () => void
  getSnapshot: () => ToastRecord[]
  runAction: (id: string) => void
}
interface Target {
  y: number
  scale: number
  height: number
  opacity: number
  content: number
}

/** Each tucked toast shows this many pixels above the one in front of it. */
const PEEK = 14
/** Space between toasts when the stack is open. */
const GAP = 12
/** Tucked toasts shrink by this much per step back. */
const STEP = 0.05
/** The card's top and bottom borders, added to the measured content height. */
const BORDER = 2
/** A swipe this far right has faded most of the way out. */
const SWIPE_FADE = 280
const EMPTY: ToastRecord[] = []
const typeLabels: Record<ToastType, string> = {
  success: 'Success',
  info: 'Info',
  warning: 'Warning',
  error: 'Error',
  loading: 'In progress',
}
const icons = { success: CircleCheck, info: Info, warning: TriangleAlert, error: CircleX }
const typeColor: Record<ToastType, string> = {
  success: 'text-green',
  info: 'text-accent',
  warning: 'text-orange',
  error: 'text-red',
  loading: 'text-ink-3',
}
const viewportAt = {
  window: {
    'bottom-right': 'right-6',
    'bottom-left': 'left-6',
    'bottom-center': 'inset-x-0 mx-auto',
    'top-right': 'right-6',
    'top-left': 'left-6',
    'top-center': 'inset-x-0 mx-auto',
  },
  contained: {
    'bottom-right': 'right-4',
    'bottom-left': 'left-4',
    'bottom-center': 'inset-x-0 mx-auto',
    'top-right': 'right-4',
    'top-left': 'left-4',
    'top-center': 'inset-x-0 mx-auto',
  },
} as const

const standard = [...motionTokens.ease.standard] as [number, number, number, number]
const enterEase = [...motionTokens.ease.enter] as [number, number, number, number]
const fade: Transition = { duration: motionTokens.duration.fast, ease: standard }
const enterFade: Transition = { duration: motionTokens.duration.standard, ease: enterEase }
const reducedFade: Transition = { duration: motionTokens.duration.fast, ease: standard }
const exitFast: Transition = { duration: motionTokens.duration.fast, ease: standard }
const textIn: TargetAndTransition = {
  opacity: 0,
  y: '0.3em',
  filter: `blur(${motionTokens.blur.soft}px)`,
}
const textOut: TargetAndTransition = {
  opacity: 0,
  y: '-0.3em',
  filter: `blur(${motionTokens.blur.subtle}px)`,
  transition: exitFast,
}
const iconIn: TargetAndTransition = {
  opacity: 0,
  scale: 0.6,
  filter: `blur(${motionTokens.blur.subtle}px)`,
}
const shown: TargetAndTransition = { opacity: 1, y: '0em', scale: 1, filter: 'blur(0px)' }
const fadeOnly: MotionProps = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0, transition: reducedFade },
  transition: reducedFade,
}
const textSwap: MotionProps = {
  initial: textIn,
  animate: shown,
  exit: textOut,
  transition: { duration: motionTokens.duration.standard, ease: enterEase },
}
/** Scale rides the spring; opacity and blur tween so the blur never overshoots below zero. */
const iconSwap: MotionProps = {
  initial: iconIn,
  animate: shown,
  exit: { ...iconIn, transition: exitFast },
  transition: { ...motionTokens.spring.snappy, opacity: fade, filter: fade },
}

const durationFor = (type: ToastType, base: number) =>
  type === 'loading' ? Infinity : type === 'warning' || type === 'error' ? base * 1.6 : base
/** Where a release at this velocity would come to rest, using a fast scroll deceleration. */
const project = (velocity: number) => ((velocity / 1000) * 0.99) / (1 - 0.99)
/**
 * Resistance past an edge: the pull keeps moving, but less and less, the way a scroll view
 * overscrolls.
 */
const rubberBand = (distance: number, dimension: number) =>
  (1 - 1 / ((distance * 0.55) / dimension + 1)) * dimension
const subscribeVisibility = (listener: () => void) => {
  document.addEventListener('visibilitychange', listener)
  return () => document.removeEventListener('visibilitychange', listener)
}
const getServerSnapshot = () => EMPTY
const focusVisible = (element: Element) => {
  try {
    return element.matches(':focus-visible')
  } catch {
    return true
  }
}

/**
 * Closed, tucked toasts take the front toast's height so their edges line up; open, each takes its
 * own and they stack with a gap. The list is the hover target and is sized to cover the gaps, so
 * moving between open toasts never collapses the stack.
 */
function layoutStack(
  toasts: ToastRecord[],
  heights: Record<string, number>,
  expanded: boolean,
  visibleToasts: number,
  side: 1 | -1,
) {
  const front = toasts.length ? (heights[toasts[0]!.id] ?? 0) : 0
  const tops = toasts.reduce<number[]>(
    (sum, item, index) => [
      ...sum,
      sum[index]! + (index < visibleToasts ? (heights[item.id] ?? 0) + GAP : 0),
    ],
    [0],
  )
  const targets = toasts.map((item, index): Target => {
    const visible = index < visibleToasts
    const depth = Math.min(index, visibleToasts)
    return expanded
      ? {
          y: -side * tops[index]!,
          scale: 1,
          height: heights[item.id] ?? 0,
          opacity: visible ? 1 : 0,
          content: 1,
        }
      : {
          y: -side * PEEK * depth,
          scale: 1 - STEP * depth,
          height: index === 0 ? (heights[item.id] ?? 0) : front,
          opacity: visible ? 1 : 0,
          content: index === 0 ? 1 : 0,
        }
  })
  const listHeight = !toasts.length
    ? 0
    : expanded
      ? tops[toasts.length]! - GAP
      : front + PEEK * (Math.min(toasts.length, visibleToasts) - 1)
  return { targets, listHeight }
}

function createToastStore(base: number, limit: number): ToastStore {
  let toasts: ToastRecord[] = []
  let seq = 0
  const listeners = new Set<() => void>()
  const commit = (next: ToastRecord[]) => {
    toasts = next
    listeners.forEach((listener) => listener())
  }
  const update: ToastStackApi['update'] = (id, patch) => {
    const found = toasts.find((item) => item.id === id)
    if (!found) return
    const type = patch.type ?? found.type
    const record: ToastRecord = {
      ...found,
      ...patch,
      type,
      duration: patch.duration ?? durationFor(type, base),
      version: found.version + 1,
    }
    commit(toasts.map((item) => (item.id === id ? record : item)))
  }
  const toast: ToastStackApi['toast'] = ({ id, ...options }) => {
    if (id && toasts.some((item) => item.id === id)) {
      update(id, options)
      return id
    }
    const type = options.type ?? 'info'
    seq += 1
    const record: ToastRecord = {
      ...options,
      id: id ?? `toast-${seq}`,
      type,
      duration: options.duration ?? durationFor(type, base),
      seq,
      version: 0,
    }
    commit([record, ...toasts].slice(0, limit))
    return record.id
  }
  const dismiss: ToastStackApi['dismiss'] = (id) => {
    if (id === undefined) {
      if (toasts.length) commit([])
      return
    }
    if (toasts.some((item) => item.id === id)) commit(toasts.filter((item) => item.id !== id))
  }
  const runAction = (id: string) => {
    const found = toasts.find((item) => item.id === id)
    if (!found?.action) return
    found.action.onClick(id)
    if (toasts.find((item) => item.id === id)?.version === found.version) dismiss(id)
  }
  return {
    toast,
    update,
    dismiss,
    runAction,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    getSnapshot: () => toasts,
  }
}

const ToastStackContext = createContext<ToastStore | null>(null)

function useStore() {
  const store = useContext(ToastStackContext)
  if (!store) throw new Error('Render toast stack consumers inside <ToastStackProvider>.')
  return store
}

/** Scopes a toast queue to its subtree, so two stacks on one page never share toasts. */
export function ToastStackProvider({
  children,
  duration = 5000,
  limit = 12,
}: ToastStackProviderProps) {
  const [store] = useState(() => createToastStore(duration, limit))
  return <ToastStackContext.Provider value={store}>{children}</ToastStackContext.Provider>
}

/**
 * Shows, updates, and dismisses toasts from anywhere inside the provider. `count` is how many
 * toasts are queued.
 */
export function useToastStack(): ToastStackApi & { count: number } {
  const store = useStore()
  const count = useSyncExternalStore(
    store.subscribe,
    () => store.getSnapshot().length,
    () => 0,
  )
  return { toast: store.toast, update: store.update, dismiss: store.dismiss, count }
}

/**
 * Outgoing copies are hidden from assistive tech while they fade, so the live region reads only the
 * current text.
 */
function Swap(props: HTMLMotionProps<'span'>) {
  const present = useIsPresent()
  return <motion.span {...props} aria-hidden={present ? props['aria-hidden'] : true} />
}

interface Gesture {
  pointerId: number
  startX: number
  startY: number
  origin: number
  active: boolean
  samples: Array<{ t: number; x: number }>
}

interface ToastItemProps {
  toast: ToastRecord
  target: Target
  expanded: boolean
  front: boolean
  hidden: boolean
  paused: boolean
  reduce: boolean
  store: ToastStore
  onMeasure: (id: string, height: number) => void
  onDragChange: (dragging: boolean) => void
  onTap: () => void
  onHandOff: (leaving: HTMLElement, keyboard: boolean) => void
  /** 1 when the stack grows up from the bottom edge, -1 when it grows down from the top. */
  side: 1 | -1
  timerBar: boolean
}

function ToastItem({
  toast,
  target,
  expanded,
  front,
  hidden,
  paused,
  reduce,
  store,
  onMeasure,
  onDragChange,
  onTap,
  onHandOff,
  side,
  timerBar,
}: ToastItemProps) {
  const { id } = toast
  const [isPresent, safeToRemove] = usePresence()
  const itemRef = useRef<HTMLLIElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const actionRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  // Stack geometry lives in motion values, so following the stack, a finger, or a timer never re-renders React per frame.
  const y = useMotionValue(0)
  const scale = useMotionValue(1)
  const height = useMotionValue(0)
  const opacity = useMotionValue(0)
  const contentOpacity = useMotionValue(1)
  const x = useMotionValue(0)
  const swipeFade = useTransform(x, (value) =>
    value > 0 ? 1 - Math.min(value / SWIPE_FADE, 1) * 0.75 : 1,
  )
  /** The expanded state the last target was applied under; null until the toast has entered. */
  const applied = useRef<boolean | null>(null)
  const swiped = useRef(false)
  const remaining = useRef(toast.duration)
  /** Share of the toast's time still left, drawn by the timer bar. */
  const timeLeft = useMotionValue(1)
  const gesture = useRef<Gesture | null>(null)
  const suppressClick = useRef(false)
  const pointerType = useRef('mouse')

  // Measure before the first paint, so the toast enters from exactly its own height below the edge.
  useLayoutEffect(() => {
    const node = contentRef.current
    if (!node) return
    onMeasure(id, node.offsetHeight + BORDER)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => onMeasure(id, node.offsetHeight + BORDER))
    observer.observe(node)
    return () => observer.disconnect()
  }, [id, onMeasure])

  // Every stack change retargets the running springs from wherever they are, so rapid toasts and hover changes never queue.
  useLayoutEffect(() => {
    if (!isPresent || target.height <= 0) return
    const entering = applied.current === null
    const morph = !entering && applied.current !== expanded
    applied.current = expanded
    if (reduce) {
      y.jump(target.y)
      scale.jump(target.scale)
      height.jump(target.height)
      animate(opacity, target.opacity, reducedFade)
      animate(contentOpacity, target.content, reducedFade)
      return
    }
    if (entering) {
      y.jump(target.y + side * target.height)
      scale.jump(target.scale)
      height.jump(target.height)
      contentOpacity.jump(target.content)
      opacity.jump(0)
    }
    const spring = morph ? motionTokens.spring.morph : motionTokens.spring.smooth
    animate(y, target.y, spring)
    animate(scale, target.scale, spring)
    if (!entering) animate(height, target.height, spring)
    animate(opacity, target.opacity, entering ? enterFade : fade)
    animate(contentOpacity, target.content, fade)
  }, [
    contentOpacity,
    expanded,
    height,
    isPresent,
    opacity,
    reduce,
    scale,
    target.content,
    target.height,
    target.opacity,
    target.scale,
    target.y,
    y,
  ])

  // An update restarts the clock; pausing keeps whatever time is left.
  useEffect(() => {
    remaining.current = toast.duration
    timeLeft.jump(1)
  }, [timeLeft, toast.version, toast.duration])
  useEffect(() => {
    if (!isPresent || paused || !Number.isFinite(remaining.current) || toast.duration <= 0) return
    const started = performance.now()
    const timer = window.setTimeout(() => store.dismiss(id), Math.max(remaining.current, 0))
    // The bar drains over exactly the time left, so a pause freezes it where the clock stopped.
    const drain =
      timerBar && !reduce
        ? animate(timeLeft, 0, { duration: Math.max(remaining.current, 0) / 1000, ease: 'linear' })
        : null
    return () => {
      window.clearTimeout(timer)
      drain?.stop()
      remaining.current -= performance.now() - started
    }
  }, [timeLeft, id, isPresent, paused, reduce, store, timerBar, toast.version, toast.duration])

  // Leaving: hand focus on before the toast turns inert, then fade out quickly. A closed toast sinks toward its edge; a thrown one keeps flying.
  useEffect(() => {
    if (isPresent) return
    const node = itemRef.current
    if (node) {
      const active = document.activeElement
      if (active instanceof HTMLElement && node.contains(active))
        onHandOff(node, focusVisible(active))
      node.setAttribute('inert', '')
    }
    const done = () => safeToRemove?.()
    if (reduce) {
      void animate(opacity, 0, reducedFade).then(done)
      return
    }
    if (!swiped.current) {
      animate(y, y.get() + side * 10, motionTokens.spring.smooth)
      animate(scale, scale.get() * 0.96, motionTokens.spring.smooth)
    }
    void animate(opacity, 0, {
      duration: swiped.current ? 0.22 : motionTokens.duration.exit,
      ease: standard,
    }).then(done)
  }, [isPresent, onHandOff, opacity, reduce, safeToRemove, scale, y])

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    pointerType.current = event.pointerType
    suppressClick.current = false
    if (event.button !== 0 || !isPresent || (event.target as Element).closest('button, a')) return
    // Catch a toast that is still springing back, from exactly where it is.
    x.stop()
    gesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      origin: x.get(),
      active: false,
      samples: [],
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const current = gesture.current
    if (!current || current.pointerId !== event.pointerId) return
    if (!current.active) {
      const dx = event.clientX - current.startX,
        dy = event.clientY - current.startY
      if (Math.hypot(dx, dy) < 6) return
      if (Math.abs(dy) > Math.abs(dx)) {
        gesture.current = null
        return
      }
      // Start following from here, so crossing the slop never makes the toast jump.
      current.active = true
      current.startX = event.clientX
      suppressClick.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
      event.currentTarget.dataset.dragging = ''
      window.getSelection()?.removeAllRanges()
      onDragChange(true)
    }
    const raw = current.origin + event.clientX - current.startX
    // Right follows the finger 1:1; left is the wrong way, so it resists like an overscroll.
    x.set(raw >= 0 ? raw : -rubberBand(-raw, event.currentTarget.offsetWidth))
    current.samples.push({ t: event.timeStamp, x: raw })
    while (current.samples.length > 2 && event.timeStamp - current.samples[0]!.t > 100)
      current.samples.shift()
  }

  function onPointerEnd(event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) {
    const current = gesture.current
    if (!current || current.pointerId !== event.pointerId) return
    gesture.current = null
    if (!current.active) return
    delete event.currentTarget.dataset.dragging
    onDragChange(false)
    const first = current.samples[0],
      last = current.samples.at(-1)
    // A finger that stopped before lifting carries no throw.
    const velocity =
      cancelled || !first || !last || last.t === first.t || event.timeStamp - last.t > 60
        ? 0
        : ((last.x - first.x) / (last.t - first.t)) * 1000
    const width = event.currentTarget.offsetWidth
    const offset = x.get()
    if (!cancelled && offset > 0 && velocity > -200 && offset + project(velocity) > width * 0.4) {
      swiped.current = true
      if (!reduce)
        animate(x, width + 40, {
          type: 'spring',
          visualDuration: 0.32,
          bounce: 0,
          velocity: Math.max(velocity, 0),
        })
      store.dismiss(id)
      return
    }
    if (reduce) x.jump(0)
    else
      animate(x, 0, {
        ...motionTokens.spring.snappy,
        velocity: offset < 0 ? velocity * 0.3 : velocity,
      })
  }

  function onCardClick(event: MouseEvent<HTMLDivElement>) {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    // Touch has no hover, so a tap on the card opens or closes the stack instead.
    if (pointerType.current !== 'mouse' && !(event.target as Element).closest('button, a')) onTap()
  }

  // An action that updates its toast usually folds itself away; keyboard focus lands on the close button instead of the page.
  function runAction(event: MouseEvent<HTMLButtonElement>) {
    const keyboard = focusVisible(event.currentTarget)
    store.runAction(id)
    if (keyboard && !store.getSnapshot().find((item) => item.id === id)?.action)
      closeRef.current?.focus()
  }

  function onKeyDown(event: KeyboardEvent<HTMLLIElement>) {
    if (event.key !== 'Escape') return
    event.stopPropagation()
    store.dismiss(id)
  }

  const markMoving = (moving: boolean) => {
    if (actionRef.current) actionRef.current.dataset.moving = moving ? 'true' : 'false'
  }
  const Icon = toast.type === 'loading' ? null : icons[toast.type]
  const swap = reduce ? fadeOnly : textSwap

  return (
    <motion.li
      ref={itemRef}
      // Older toasts tuck behind the front one toward the far side, so the scale anchors there.
      className={cn(
        'absolute right-0 left-0',
        side === 1 ? 'bottom-0 origin-top' : 'top-0 origin-bottom',
      )}
      style={{ y, scale, height, opacity, zIndex: toast.seq }}
      data-front={front}
      data-expanded={expanded}
      inert={hidden}
      onKeyDown={onKeyDown}
    >
      <motion.div
        ref={cardRef}
        className={cn(
          '@container absolute inset-0 touch-pan-y overflow-hidden rounded-panel border border-line text-ink shadow-raised transition-[background-color,border-color] duration-standard ease-standard [-webkit-tap-highlight-color:transparent] data-dragging:cursor-grabbing data-dragging:select-none motion-reduce:transition-none',
          front || expanded ? 'bg-surface shadow-floating' : 'bg-hover',
        )}
        style={{ x, opacity: swipeFade }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => onPointerEnd(event, false)}
        onPointerCancel={(event) => onPointerEnd(event, true)}
        onClick={onCardClick}
      >
        <motion.div
          ref={contentRef}
          className="flex items-start gap-3 py-3 pr-3 pl-4 @max-[21rem]:flex-wrap @max-[21rem]:gap-y-2"
          style={{ opacity: contentOpacity }}
        >
          {/* A new type morphs its icon in place: the old glyph shrinks into a blur while the new one grows out of it. */}
          <span
            className={cn(
              'relative grid h-5 w-[18px] flex-none place-items-center transition-[color] duration-fast ease-standard motion-reduce:transition-none',
              typeColor[toast.type],
            )}
            data-type={toast.type}
            aria-hidden="true"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <Swap
                key={toast.type}
                className="grid place-items-center [grid-area:1/1] [&_svg]:block"
                {...(reduce ? fadeOnly : iconSwap)}
              >
                {Icon ? (
                  <Icon width={18} height={18} strokeWidth={1.75} />
                ) : (
                  <span className="block size-[15px] animate-toast-stack-spin rounded-full border-[1.75px] border-current border-r-transparent motion-reduce:animate-none" />
                )}
              </Swap>
            </AnimatePresence>
          </span>
          <div className="relative min-w-0 flex-1 text-(length:--text-sm) leading-5 tracking-body">
            <span className="absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]">
              {typeLabels[toast.type]}:{' '}
            </span>
            <span className="relative block font-medium">
              <AnimatePresence mode="popLayout" initial={false}>
                <Swap key={toast.title} className="block" {...swap}>
                  {toast.title}
                </Swap>
              </AnimatePresence>
            </span>
            <AnimatePresence mode="popLayout" initial={false}>
              {toast.description ? (
                <Swap key={toast.description} className="mt-0.5 block text-ink-2" {...swap}>
                  {toast.description}
                </Swap>
              ) : null}
            </AnimatePresence>
          </div>
          {/* The action folds its width away when an update removes it, so the copy widens instead of snapping. */}
          <AnimatePresence initial={false}>
            {toast.action ? (
              <motion.div
                key="action"
                ref={actionRef}
                className="-mt-1 flex flex-none justify-end data-[moving=true]:overflow-hidden @max-[21rem]:order-1 @max-[21rem]:mt-0 @max-[21rem]:basis-full @max-[21rem]:justify-start @max-[21rem]:pl-[calc(18px+var(--space-3))]"
                initial={reduce ? { opacity: 0 } : { width: 0, opacity: 0 }}
                animate={{ width: 'auto', opacity: 1 }}
                exit={reduce ? { opacity: 0 } : { width: 0, opacity: 0 }}
                transition={
                  reduce ? reducedFade : { width: motionTokens.spring.smooth, opacity: fade }
                }
                onAnimationStart={() => markMoving(true)}
                onAnimationComplete={() => markMoving(false)}
              >
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  className="flex-none px-3 text-sm"
                  onClick={runAction}
                >
                  {toast.action.label}
                </Button>
              </motion.div>
            ) : null}
          </AnimatePresence>
          <Button
            ref={closeRef}
            type="button"
            variant="ghost"
            size="xs"
            className="-mt-1 mr-[-2px] flex-none text-ink-3"
            aria-label="Dismiss notification"
            onClick={() => store.dismiss(id)}
          >
            <X width={16} height={16} strokeWidth={1.75} aria-hidden="true" />
          </Button>
          {/* Positioned against the card and inside the content, so it fades with the copy when the toast tucks behind. */}
          {timerBar && !reduce && Number.isFinite(toast.duration) && toast.duration > 0 ? (
            <motion.span
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute inset-x-0 h-0.5 origin-left bg-current transition-[color] duration-fast ease-standard',
                side === 1 ? 'bottom-0' : 'top-0',
                typeColor[toast.type],
              )}
              style={{ scaleX: timeLeft }}
            />
          ) : null}
        </motion.div>
      </motion.div>
    </motion.li>
  )
}

export function ToastStack({
  label = 'Notifications',
  position = 'bottom-right',
  contained = false,
  visibleToasts = 3,
  hotkey = true,
  timerBar = false,
  className,
}: ToastStackProps) {
  const store = useStore()
  const toasts = useSyncExternalStore(store.subscribe, store.getSnapshot, getServerSnapshot)
  const reduce = !!useReducedMotion()
  const pageHidden = useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState === 'hidden',
    () => false,
  )
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [tapped, setTapped] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [heights, setHeights] = useState<Record<string, number>>({})
  const regionRef = useRef<HTMLElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  if (tapped && toasts.length === 0) setTapped(false)
  const expanded = toasts.length > 0 && (hovered || focused || tapped)
  const paused = expanded || dragging || pageHidden

  const measure = useCallback(
    (id: string, height: number) =>
      setHeights((current) => (current[id] === height ? current : { ...current, [id]: height })),
    [],
  )
  const prune = useCallback(
    () =>
      setHeights((current) =>
        Object.fromEntries(
          store
            .getSnapshot()
            .filter((item) => item.id in current)
            .map((item) => [item.id, current[item.id]!]),
        ),
      ),
    [store],
  )
  const toggleTap = useCallback(() => setTapped((open) => !open), [])

  /**
   * Keyboard users land on the next toast; with none left they return to where they were before
   * entering the stack.
   */
  const handOff = useCallback((leaving: HTMLElement, keyboard: boolean) => {
    const items = Array.from(listRef.current?.children ?? []) as HTMLElement[]
    const at = items.indexOf(leaving)
    const candidates = items.filter((item) => item !== leaving && !item.hasAttribute('inert'))
    const next = candidates.find((item) => items.indexOf(item) > at) ?? candidates.at(-1)
    const button = next?.querySelector<HTMLElement>('button')
    if (keyboard && button) button.focus()
    else if (keyboard && returnFocus.current?.isConnected) returnFocus.current.focus()
    else (document.activeElement as HTMLElement | null)?.blur()
  }, [])

  useEffect(() => {
    if (!hotkey) return
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!event.altKey || event.metaKey || event.ctrlKey || event.code !== 'KeyT') return
      const target = listRef.current?.querySelector<HTMLElement>(':scope > li:not([inert]) button')
      if (!target) return
      event.preventDefault()
      // Browsers skip the focus ring after a modifier shortcut, so the hotkey asks for it and opens the stack itself.
      target.focus({ focusVisible: true })
      setFocused(true)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [hotkey])

  useEffect(() => {
    if (!tapped) return
    const onDown = (event: PointerEvent) => {
      if (!regionRef.current?.contains(event.target as Node)) setTapped(false)
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [tapped])

  const side = position.startsWith('top') ? -1 : 1
  const { targets, listHeight } = layoutStack(toasts, heights, expanded, visibleToasts, side)

  function onFocus(event: FocusEvent<HTMLElement>) {
    const from = event.relatedTarget
    if (!(from instanceof Node) || !event.currentTarget.contains(from))
      returnFocus.current = from instanceof HTMLElement ? from : null
    // Only keyboard focus opens the stack; a mouse click on a button should not pin it open.
    if (focusVisible(event.target)) setFocused(true)
  }

  function onBlur(event: FocusEvent<HTMLElement>) {
    if (
      !(event.relatedTarget instanceof Node) ||
      !event.currentTarget.contains(event.relatedTarget)
    )
      setFocused(false)
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- focus tracking only: keyboard focus inside the region fans the stack out
    <section
      ref={regionRef}
      className={cn(
        'pointer-events-none w-[min(22.5rem,calc(100%-var(--space-8)))]',
        contained
          ? cn('absolute z-2', side === 1 ? 'bottom-4' : 'top-4')
          : cn(
              'fixed z-60 max-[30rem]:right-0 max-[30rem]:left-0 max-[30rem]:mx-auto',
              side === 1 ? 'bottom-6 max-[30rem]:bottom-4' : 'top-6 max-[30rem]:top-4',
            ),
        viewportAt[contained ? 'contained' : 'window'][position],
        className,
      )}
      aria-label={hotkey ? `${label} (Alt+T)` : label}
      aria-live="polite"
      aria-relevant="additions text"
      aria-atomic="false"
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <ol
        ref={listRef}
        className="pointer-events-auto relative m-0 list-none p-0"
        style={{ height: listHeight }}
        data-expanded={expanded}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') setHovered(true)
        }}
        onPointerMove={(event) => {
          if (event.pointerType === 'mouse' && !hovered) setHovered(true)
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') setHovered(false)
        }}
      >
        <AnimatePresence onExitComplete={prune}>
          {toasts.map((item, index) => (
            <ToastItem
              key={item.id}
              toast={item}
              target={targets[index]!}
              expanded={expanded}
              front={index === 0}
              hidden={index >= visibleToasts}
              paused={paused}
              reduce={reduce}
              store={store}
              onMeasure={measure}
              side={side}
              onDragChange={setDragging}
              onTap={toggleTap}
              onHandOff={handOff}
              timerBar={timerBar}
            />
          ))}
        </AnimatePresence>
      </ol>
    </section>
  )
}

export default ToastStack
