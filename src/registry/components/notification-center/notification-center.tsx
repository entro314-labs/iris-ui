'use client'

import { Popover as PopoverPrimitive } from '@base-ui/react/popover'
import {
  Bell,
  Check,
  CheckCheck,
  CircleCheck,
  CircleDot,
  MessageCircle,
  TriangleAlert,
  X,
} from 'lucide-react'
import {
  AnimatePresence,
  animate,
  motion,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
} from 'motion/react'
import type {
  AnimationPlaybackControls,
  HTMLMotionProps,
  TargetAndTransition,
  Transition,
  Variants,
} from 'motion/react'
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ButtonHTMLAttributes, CSSProperties, ReactElement, ReactNode, Ref } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { usePointerFocus } from '@/lib/use-pointer-focus'
import { cn } from '@/lib/utils'
import { Avatar } from '@/registry/components/avatar/avatar'
import { Tooltip } from '@/registry/components/tooltip/tooltip'

export interface NotificationItem {
  id: string
  title: string
  description?: string
  time: string
  read?: boolean
  tone?: 'info' | 'success' | 'warning'
  /** A local portrait asset for person-generated updates. */
  actor?: { name: string; photo: string }
}

/**
 * Other button attributes and handlers go to the bell trigger, so `Tooltip` and other Base UI
 * triggers can wrap it.
 */
export interface NotificationCenterProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'type'
> {
  /** Replace the list when the host supplies a new array. */
  notifications: NotificationItem[]
  label?: string
  onReadChange?: (notification: NotificationItem, read: boolean) => void
  onDismiss?: (notification: NotificationItem) => void
  open?: boolean
  onOpenChange?: (open: boolean) => void
  avoidCollisions?: boolean
  /** Shows `label` in a tooltip on hover and keyboard focus. */
  tooltip?: boolean
  /** The bell trigger. */
  ref?: Ref<HTMLButtonElement>
}

type View = 'all' | 'unread'

const enter: Transition = {
  duration: motionTokens.duration.standard,
  ease: [...motionTokens.ease.enter],
}
const exitFast: Transition = {
  duration: motionTokens.duration.fast,
  ease: [...motionTokens.ease.standard],
}
const instant: Transition = { duration: 0 }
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
const fadeOut: TargetAndTransition = {
  opacity: 0,
  transition: { duration: motionTokens.duration.instant },
}
/** Bulk actions cascade down the list, capped so the whole sweep stays under a quarter second. */
const cascade = (index: number) => Math.min(index * motionTokens.stagger.item, 0.2)
/** Quick press, spring release: the resting transition carries the spring back after the press. */
const actionButton =
  'inline-flex h-[30px] cursor-pointer items-center gap-[5px] overflow-clip rounded-button border border-line bg-transparent px-3 py-0 text-(length:--text-xs) leading-none whitespace-nowrap text-ink transition-[scale,border-color,background] duration-[var(--duration-spring),var(--duration-fast),var(--duration-fast)] ease-[var(--ease-spring),var(--ease-standard),var(--ease-standard)] hover:border-line-strong hover:bg-surface active:scale-97 active:duration-instant active:ease-standard motion-reduce:transition-none motion-reduce:active:scale-100 max-[380px]:px-[7px]'
const quietButton =
  'cursor-pointer border-0 bg-transparent text-(length:--text-xs) text-ink-2 transition-[scale,color] duration-[var(--duration-spring),var(--duration-fast)] ease-[var(--ease-spring),var(--ease-standard)] hover:text-ink active:scale-97 active:duration-instant active:ease-standard motion-reduce:transition-none motion-reduce:active:scale-100'
const toneIcon = { info: 'text-accent', success: 'text-green', warning: 'text-orange' } as const

/**
 * Outgoing copies are hidden from assistive tech while they fade, so live text reads only the
 * current value.
 */
function Swap(props: HTMLMotionProps<'span'>) {
  const present = useIsPresent()
  return <motion.span {...props} aria-hidden={present ? props['aria-hidden'] : true} />
}

function SwapText({ children, reduce }: { children: string; reduce: boolean | null }) {
  return (
    <span className="relative inline-block max-w-full align-top">
      <AnimatePresence mode="popLayout" initial={false}>
        <Swap
          key={children}
          className="block"
          initial={reduce ? { opacity: 0 } : textIn}
          animate={shown}
          exit={reduce ? fadeOut : textOut}
          transition={reduce ? instant : enter}
        >
          {children}
        </Swap>
      </AnimatePresence>
    </span>
  )
}

const rollVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: direction >= 0 ? '0.7em' : '-0.7em',
    filter: `blur(${motionTokens.blur.subtle}px)`,
  }),
  center: { opacity: 1, y: '0em', filter: 'blur(0px)' },
  exit: (direction: number) => ({
    opacity: 0,
    y: direction >= 0 ? '-0.7em' : '0.7em',
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: exitFast,
  }),
}

/** Counts roll like an odometer: a higher number rises from below, a lower one drops from above. */
function RollingCount({
  value,
  display = String(value),
  reduce,
}: {
  value: number
  display?: string
  reduce: boolean | null
}) {
  const [previous, setPrevious] = useState(value)
  const [direction, setDirection] = useState(0)
  if (value !== previous) {
    setDirection(value > previous ? 1 : -1)
    setPrevious(value)
  }
  return (
    <span className="relative inline-grid align-top">
      <AnimatePresence mode="popLayout" initial={false} custom={direction}>
        <Swap
          key={display}
          className="block"
          custom={direction}
          variants={reduce ? undefined : rollVariants}
          initial={reduce ? { opacity: 0 } : 'enter'}
          animate={reduce ? { opacity: 1 } : 'center'}
          exit={reduce ? fadeOut : 'exit'}
          transition={
            reduce
              ? instant
              : { y: motionTokens.spring.snappy, opacity: exitFast, filter: exitFast }
          }
        >
          {display}
        </Swap>
      </AnimatePresence>
    </span>
  )
}

/**
 * Follows the width of its content. After `morphKey` changes the width springs from the old size to
 * the new one, then returns to auto, so a longer label grows the control instead of snapping it.
 */
function MorphWidth({
  reduce,
  morphKey,
  children,
}: {
  reduce: boolean | null
  morphKey: string
  children: ReactNode
}) {
  const frame = useRef<HTMLSpanElement>(null)
  const content = useRef<HTMLSpanElement>(null)
  const width = useMotionValue<number | 'auto'>('auto')
  const changedAt = useRef(0)
  useLayoutEffect(() => {
    changedAt.current = performance.now()
  }, [morphKey])
  useEffect(() => {
    const node = content.current
    if (!node || typeof ResizeObserver === 'undefined') return
    let last: number | undefined
    let controls: AnimationPlaybackControls | undefined
    const settle = () => {
      width.jump('auto')
      if (frame.current) frame.current.style.width = 'auto'
    }
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const next = entry.borderBoxSize?.[0]?.inlineSize ?? node.offsetWidth
      const current = width.get()
      const from = typeof current === 'number' ? current : last
      last = next
      controls?.stop()
      if (
        reduce ||
        from === undefined ||
        from === next ||
        performance.now() - changedAt.current > 120
      ) {
        settle()
        return
      }
      // Pin the old width before this frame paints, then spring to the new one.
      if (frame.current) frame.current.style.width = `${from}px`
      controls = animate(width, [from, next], { ...motionTokens.spring.morph, onComplete: settle })
    })
    observer.observe(node)
    return () => {
      observer.disconnect()
      controls?.stop()
    }
  }, [width, reduce])
  return (
    <motion.span ref={frame} className="inline-flex items-center" style={{ width }}>
      <span ref={content} className="relative inline-flex w-max items-center gap-[5px]">
        {children}
      </span>
    </motion.span>
  )
}

function NotificationVisual({ item }: { item: NotificationItem }) {
  if (item.actor) return <Avatar name={item.actor.name} src={item.actor.photo} size="md" />
  return (
    <span
      className={cn('grid size-9 flex-none place-items-center', toneIcon[item.tone ?? 'info'])}
      aria-hidden="true"
    >
      {item.tone === 'warning' ? (
        <TriangleAlert size={18} strokeWidth={1.7} />
      ) : item.tone === 'success' ? (
        <CircleCheck size={18} strokeWidth={1.7} />
      ) : (
        <MessageCircle size={18} strokeWidth={1.7} />
      )}
    </span>
  )
}

export function NotificationCenter({
  notifications: initial,
  label = 'Notifications',
  onReadChange,
  onDismiss,
  open,
  onOpenChange,
  avoidCollisions = true,
  tooltip = false,
  ref,
  className,
  ...triggerProps
}: NotificationCenterProps) {
  const reduce = useReducedMotion()
  const layoutId = useId()
  const [internalOpen, setInternalOpen] = useState(false)
  const [source, setSource] = useState(initial)
  const [items, setItems] = useState(initial)
  const [view, setView] = useState<View>('all')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  if (source !== initial) {
    setSource(initial)
    // Keep local edits while the parent repeats the same data. An explicit
    // change in the incoming read flag wins, and an absent ID leaves the list.
    const previous = new Map(source.map((item) => [item.id, item]))
    const local = new Map(items.map((item) => [item.id, item]))
    setItems(
      initial.flatMap((item) => {
        const before = previous.get(item.id)
        if (!before) return [item]
        const current = local.get(item.id)
        if (!current) return []
        return [
          Boolean(before.read) === Boolean(item.read) ? { ...item, read: current.read } : item,
        ]
      }),
    )
    if (expandedId && !initial.some((item) => item.id === expandedId)) setExpandedId(null)
  }
  const [bulk, setBulk] = useState(false)
  const itemRefs = useRef(new Map<string, HTMLButtonElement>())
  const allTabRef = useRef<HTMLButtonElement>(null)
  const unreadTabRef = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement | null>(null)
  const pointerFocus = usePointerFocus(undefined, popup)
  const isOpen = open ?? internalOpen
  const unreadCount = useMemo(() => items.filter((item) => !item.read).length, [items])
  const readCount = items.length - unreadCount
  const visible = view === 'unread' ? items.filter((item) => !item.read) : items
  const summary = unreadCount
    ? `${unreadCount} update${unreadCount === 1 ? '' : 's'} waiting for you`
    : 'You’re all caught up'

  function setOpen(next: boolean) {
    if (open === undefined) setInternalOpen(next)
    onOpenChange?.(next)
  }

  function toggleRead(item: NotificationItem) {
    const next = !item.read
    if (next && view === 'unread') {
      const index = visible.findIndex((entry) => entry.id === item.id)
      const nextId = visible[index + 1]?.id ?? visible[index - 1]?.id
      requestAnimationFrame(() =>
        pointerFocus.focus(nextId ? itemRefs.current.get(nextId) : unreadTabRef.current),
      )
    }
    setBulk(false)
    setItems((current) =>
      current.map((entry) => (entry.id === item.id ? { ...entry, read: next } : entry)),
    )
    if (next && view === 'unread') setExpandedId(null)
    onReadChange?.(item, next)
  }

  function markAllRead() {
    items.filter((item) => !item.read).forEach((item) => onReadChange?.(item, true))
    setBulk(true)
    setItems((current) => current.map((item) => ({ ...item, read: true })))
    setExpandedId(null)
    requestAnimationFrame(() =>
      pointerFocus.focus((view === 'unread' ? unreadTabRef : allTabRef).current),
    )
  }

  function dismiss(item: NotificationItem) {
    const index = visible.findIndex((entry) => entry.id === item.id)
    const nextId = visible[index + 1]?.id ?? visible[index - 1]?.id
    requestAnimationFrame(() =>
      pointerFocus.focus(nextId ? itemRefs.current.get(nextId) : unreadTabRef.current),
    )
    setBulk(false)
    setItems((current) => current.filter((entry) => entry.id !== item.id))
    if (expandedId === item.id) setExpandedId(null)
    onDismiss?.(item)
  }

  function clearRead() {
    items.filter((item) => item.read).forEach((item) => onDismiss?.(item))
    setBulk(true)
    setItems((current) => current.filter((item) => !item.read))
    requestAnimationFrame(() => pointerFocus.focus(allTabRef.current))
  }

  const height: Transition = reduce
    ? instant
    : { height: motionTokens.spring.smooth, opacity: enter }

  const wrapTooltip = (element: ReactElement) =>
    tooltip ? (
      <Tooltip content={label} disabled={isOpen}>
        {element}
      </Tooltip>
    ) : (
      element
    )
  return (
    <PopoverPrimitive.Root open={isOpen} onOpenChange={setOpen}>
      {/* The trigger anchors the panel, so it gives press feedback with color only; scaling it would shift the panel. */}
      {wrapTooltip(
        <PopoverPrimitive.Trigger
          {...triggerProps}
          ref={ref}
          className={cn(
            'relative grid size-[42px] cursor-pointer place-items-center rounded-button border border-line bg-surface text-ink transition-[border-color,background] duration-fast ease-standard hover:border-line-strong hover:bg-hover active:border-line-strong active:bg-hover data-popup-open:border-line-strong data-popup-open:bg-hover motion-reduce:transition-none [&>span:first-child]:grid [&>span:first-child]:place-items-center',
            className,
          )}
          type="button"
          aria-label={`${label}${unreadCount ? `, ${unreadCount} unread` : ''}`}
        >
          <motion.span
            animate={{ rotate: isOpen && !reduce ? -12 : 0 }}
            transition={reduce ? instant : motionTokens.spring.snappy}
          >
            <Bell size={19} strokeWidth={1.75} aria-hidden="true" />
          </motion.span>
          <AnimatePresence initial={false}>
            {unreadCount > 0 && (
              <motion.span
                key="badge"
                className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center overflow-hidden rounded-full border-2 border-surface bg-ink px-[5px] py-0 text-(length:--text-xs) leading-none font-medium text-page tabular-nums"
                aria-hidden="true"
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? fadeOut : { opacity: 0, scale: 0.6, transition: exitFast }}
                transition={reduce ? instant : motionTokens.spring.snappy}
              >
                <RollingCount
                  value={unreadCount}
                  display={unreadCount > 9 ? '9+' : String(unreadCount)}
                  reduce={reduce}
                />
              </motion.span>
            )}
          </AnimatePresence>
        </PopoverPrimitive.Trigger>,
      )}
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner
          className="isolate z-90"
          align="center"
          side="bottom"
          sideOffset={12}
          collisionPadding={12}
          // Flips above when there is no room below and shifts along the trigger, never onto its sides.
          collisionAvoidance={
            avoidCollisions
              ? { side: 'flip', align: 'shift', fallbackAxisSide: 'none' }
              : { side: 'none', align: 'none', fallbackAxisSide: 'none' }
          }
        >
          <PopoverPrimitive.Popup
            ref={popup}
            className="flex max-h-[min(590px,calc(100vh-24px))] w-[min(424px,calc(100vw-24px))] origin-(--transform-origin) flex-col overflow-hidden rounded-panel border border-line bg-surface font-body tracking-body text-ink shadow-floating [--panel-x:0px] [--panel-y:-6px] data-closed:animate-notification-center-panel-close data-open:animate-notification-center-panel-open data-[side=left]:[--panel-x:6px] data-[side=left]:[--panel-y:0px] data-[side=right]:[--panel-x:-6px] data-[side=right]:[--panel-y:0px] data-[side=top]:[--panel-y:6px] motion-reduce:data-closed:animate-none motion-reduce:data-open:animate-none"
            aria-label={label}
            initialFocus={pointerFocus.content.initialFocus}
            finalFocus={pointerFocus.content.finalFocus}
          >
            <div className="flex items-start justify-between gap-3 px-6 pt-[23px] pb-[18px] max-[380px]:px-4 max-[380px]:pt-5 max-[380px]:pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="m-0 text-(length:--text-xl) leading-tight font-medium tracking-body max-[380px]:text-(length:--text-lg)">
                    {label}
                  </h2>
                  <span className="grid h-[21px] min-w-[21px] place-items-center overflow-hidden rounded-chip bg-hover px-[5px] py-0 text-(length:--text-xs) leading-none text-ink-2 tabular-nums">
                    <RollingCount value={unreadCount} reduce={reduce} />
                  </span>
                </div>
                <p
                  className="relative mx-0 mt-1 mb-0 text-(length:--text-xs) leading-body text-ink-2"
                  aria-live="polite"
                >
                  <SwapText reduce={reduce}>{summary}</SwapText>
                </p>
              </div>
              <PopoverPrimitive.Close
                className="grid size-[30px] flex-none cursor-pointer place-items-center rounded-button border-0 bg-transparent text-ink-3 transition-[scale,color,background] duration-[var(--duration-spring),var(--duration-fast),var(--duration-fast)] ease-[var(--ease-spring),var(--ease-standard),var(--ease-standard)] hover:bg-hover hover:text-ink active:scale-96 active:duration-instant active:ease-standard motion-reduce:transition-none motion-reduce:active:scale-100"
                aria-label="Close notifications"
              >
                <X size={17} strokeWidth={1.75} aria-hidden="true" />
              </PopoverPrimitive.Close>
            </div>

            <div className="flex min-h-[52px] items-center justify-between gap-3 border-b border-line-soft pt-0 pr-[17px] pb-[13px] pl-5 max-[380px]:items-start max-[380px]:px-3 max-[380px]:pb-3">
              <div
                className="inline-flex items-center gap-[3px]"
                role="group"
                aria-label="Show notifications"
              >
                {(['all', 'unread'] as const).map((next) => (
                  <button
                    key={next}
                    ref={next === 'unread' ? unreadTabRef : allTabRef}
                    type="button"
                    className={cn(
                      'relative isolate h-[31px] min-w-[61px] cursor-pointer rounded-button border-0 bg-transparent px-3 py-0 text-(length:--text-xs) transition-[color] duration-fast ease-standard hover:text-ink motion-reduce:transition-none [&>span:last-child]:relative [&>span:last-child]:z-1',
                      view === next ? 'text-ink' : 'text-ink-2',
                    )}
                    aria-pressed={view === next}
                    onClick={() => {
                      setBulk(false)
                      setView(next)
                      setExpandedId(null)
                    }}
                  >
                    {view === next && (
                      <motion.span
                        className="absolute inset-0 -z-1 rounded-button bg-hover"
                        layoutId={`${layoutId}-view`}
                        transition={reduce ? instant : motionTokens.spring.morph}
                      />
                    )}
                    <span>{next === 'all' ? 'All' : 'Unread'}</span>
                  </button>
                ))}
              </div>
              <AnimatePresence initial={false}>
                {unreadCount > 0 && (
                  <motion.button
                    key="mark-all"
                    type="button"
                    className={cn(
                      quietButton,
                      'inline-flex items-center gap-1.5 px-0 py-1.5 whitespace-nowrap max-[380px]:[&_span]:hidden',
                    )}
                    onClick={markAllRead}
                    initial={
                      reduce
                        ? { opacity: 0 }
                        : { opacity: 0, filter: `blur(${motionTokens.blur.subtle}px)` }
                    }
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    exit={
                      reduce
                        ? fadeOut
                        : {
                            opacity: 0,
                            filter: `blur(${motionTokens.blur.subtle}px)`,
                            transition: exitFast,
                          }
                    }
                    transition={reduce ? instant : enter}
                  >
                    <CheckCheck size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>Mark all read</span>
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            {/* Rows collapse their own height on the way out, so the list and the panel close the gap together. */}
            <div
              className="min-h-0 scrollbar-none overflow-y-auto overscroll-contain px-[11px] pt-[9px] pb-2.5 max-[380px]:px-[5px] max-[380px]:py-2 [&::-webkit-scrollbar]:hidden"
              role="list"
              aria-label={view === 'all' ? 'All notifications' : 'Unread notifications'}
            >
              <AnimatePresence initial={false} custom={bulk}>
                {visible.map((item, index) => (
                  <motion.div
                    key={item.id}
                    role="listitem"
                    className="overflow-hidden"
                    custom={bulk}
                    variants={{
                      exit: (isBulk: boolean) =>
                        reduce
                          ? fadeOut
                          : {
                              height: 0,
                              opacity: 0,
                              transition: {
                                height: {
                                  ...motionTokens.spring.smooth,
                                  delay: isBulk ? cascade(index) : 0,
                                },
                                opacity: { ...exitFast, delay: isBulk ? cascade(index) : 0 },
                              },
                            },
                    }}
                    initial={reduce ? { opacity: 0 } : { height: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit="exit"
                    transition={height}
                  >
                    <article
                      className={cn(
                        'relative animate-notification-center-item-in rounded-[calc(var(--radius-panel)-12px)] p-2.5 transition-[background] duration-fast ease-standard hover:bg-hover motion-reduce:animate-none motion-reduce:transition-none max-[380px]:px-[7px]',
                        expandedId === item.id && 'bg-hover',
                      )}
                      style={{ '--index': Math.min(index, 7) } as CSSProperties}
                    >
                      <div className="flex min-w-0 items-start gap-[11px] max-[380px]:gap-[7px]">
                        <NotificationVisual item={item} />
                        <button
                          ref={(node) => {
                            if (node) itemRefs.current.set(item.id, node)
                            else itemRefs.current.delete(item.id)
                          }}
                          type="button"
                          className="grid min-w-0 flex-1 cursor-pointer gap-1 border-0 bg-transparent px-0 pt-0.5 pb-0 text-left text-ink"
                          aria-expanded={expandedId === item.id}
                          aria-label={`${item.title}${item.read ? '' : ', unread'}. ${expandedId === item.id ? 'Hide details' : 'Show details'}`}
                          onClick={() =>
                            setExpandedId((current) => (current === item.id ? null : item.id))
                          }
                        >
                          <span className="flex min-h-5 min-w-0 items-center gap-1.5">
                            <strong
                              className={cn(
                                'overflow-hidden text-(length:--text-sm) leading-body font-medium text-ellipsis whitespace-nowrap',
                                item.read && 'text-ink-2',
                              )}
                            >
                              {item.title}
                            </strong>
                            <AnimatePresence initial={false} custom={bulk}>
                              {!item.read && (
                                <motion.span
                                  key="dot"
                                  className="block size-1.5 flex-none rounded-full bg-ink"
                                  aria-hidden="true"
                                  custom={bulk}
                                  variants={{
                                    exit: (isBulk: boolean) =>
                                      reduce
                                        ? fadeOut
                                        : {
                                            opacity: 0,
                                            scale: 0.3,
                                            transition: {
                                              ...exitFast,
                                              delay: isBulk ? cascade(index) : 0,
                                            },
                                          },
                                  }}
                                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.3 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit="exit"
                                  transition={reduce ? instant : motionTokens.spring.snappy}
                                />
                              )}
                            </AnimatePresence>
                          </span>
                          <span className="overflow-hidden text-(length:--text-xs) leading-body text-ellipsis whitespace-nowrap text-ink-2">
                            {item.description ??
                              (item.actor ? `From ${item.actor.name}` : 'View update details')}
                          </span>
                        </button>
                        <time className="flex-none pt-1 text-(length:--text-xs) leading-body whitespace-nowrap text-ink-3 tabular-nums">
                          {item.time}
                        </time>
                      </div>
                      <AnimatePresence initial={false}>
                        {expandedId === item.id && (
                          <motion.div
                            className="overflow-hidden pl-[47px] max-[380px]:pl-[43px]"
                            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={
                              reduce
                                ? fadeOut
                                : {
                                    height: 0,
                                    opacity: 0,
                                    transition: {
                                      height: motionTokens.spring.smooth,
                                      opacity: exitFast,
                                    },
                                  }
                            }
                            transition={height}
                          >
                            <p className="mx-0 my-3 text-(length:--text-xs) leading-body text-ink-2">
                              {item.description ??
                                (item.actor
                                  ? `${item.actor.name} shared an update with you.`
                                  : 'This update is ready to review.')}
                            </p>
                            <div className="flex flex-wrap gap-1.5 pb-[5px] max-[380px]:gap-[5px]">
                              <button
                                type="button"
                                className={actionButton}
                                aria-label={item.read ? 'Mark unread' : 'Mark read'}
                                onClick={() => toggleRead(item)}
                              >
                                <MorphWidth
                                  reduce={reduce}
                                  morphKey={item.read ? 'read' : 'unread'}
                                >
                                  <span className="relative grid place-items-center">
                                    <AnimatePresence mode="popLayout" initial={false}>
                                      <Swap
                                        key={item.read ? 'unread' : 'read'}
                                        className="relative grid place-items-center"
                                        initial={reduce ? { opacity: 0 } : iconIn}
                                        animate={shown}
                                        exit={
                                          reduce ? fadeOut : { ...iconIn, transition: exitFast }
                                        }
                                        transition={reduce ? instant : motionTokens.spring.snappy}
                                      >
                                        {item.read ? (
                                          <CircleDot
                                            size={14}
                                            strokeWidth={1.75}
                                            aria-hidden="true"
                                          />
                                        ) : (
                                          <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                                        )}
                                      </Swap>
                                    </AnimatePresence>
                                  </span>
                                  <SwapText reduce={reduce}>
                                    {item.read ? 'Mark unread' : 'Mark read'}
                                  </SwapText>
                                </MorphWidth>
                              </button>
                              <button
                                type="button"
                                className={actionButton}
                                onClick={() => dismiss(item)}
                              >
                                <X size={14} strokeWidth={1.75} aria-hidden="true" />
                                Dismiss
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </article>
                  </motion.div>
                ))}
                {/* The empty state opens its height on the same spring the rows close on, so the panel morphs between them instead of stacking both. After a bulk action it waits for the cascade to get going, so the panel never grows before it shrinks. */}
                {visible.length === 0 && (
                  <motion.div
                    key="empty"
                    className="overflow-hidden"
                    initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={
                      reduce
                        ? fadeOut
                        : {
                            height: 0,
                            opacity: 0,
                            transition: { height: motionTokens.spring.smooth, opacity: exitFast },
                          }
                    }
                    transition={
                      reduce
                        ? instant
                        : {
                            height: { ...motionTokens.spring.smooth, delay: bulk ? cascade(3) : 0 },
                            opacity: { ...enter, delay: motionTokens.duration.fast },
                          }
                    }
                  >
                    <motion.div
                      className="grid min-h-[190px] content-center justify-items-center px-3 py-[22px] text-center"
                      initial={reduce ? false : { y: 6 }}
                      animate={{ y: 0 }}
                      transition={
                        reduce ? instant : { ...enter, delay: motionTokens.duration.fast }
                      }
                    >
                      <CircleCheck
                        size={24}
                        strokeWidth={1.5}
                        className="mb-[13px] text-ink-3"
                        aria-hidden="true"
                      />
                      <strong className="text-(length:--text-sm) font-medium">
                        <SwapText reduce={reduce}>
                          {view === 'unread' ? 'Nothing unread' : 'All clear'}
                        </SwapText>
                      </strong>
                      <p className="mx-0 mt-1 mb-0 text-(length:--text-xs) text-ink-2">
                        <SwapText reduce={reduce}>
                          {view === 'unread'
                            ? 'You’ve seen every update.'
                            : 'New updates will appear here.'}
                        </SwapText>
                      </p>
                      {view === 'unread' && items.length > 0 && (
                        <button
                          type="button"
                          className="mt-4 cursor-pointer border-0 bg-transparent p-0 text-(length:--text-xs) text-ink underline underline-offset-3"
                          onClick={() => {
                            setBulk(false)
                            setView('all')
                          }}
                        >
                          View all updates
                        </button>
                      )}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <AnimatePresence initial={false}>
              {readCount > 0 && (
                <motion.div
                  key="footer"
                  className="flex-none overflow-hidden"
                  initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={
                    reduce
                      ? fadeOut
                      : {
                          height: 0,
                          opacity: 0,
                          transition: { height: motionTokens.spring.smooth, opacity: exitFast },
                        }
                  }
                  transition={height}
                >
                  <div className="flex min-h-[46px] items-center justify-between gap-3 border-t border-line-soft px-[22px] py-2 text-(length:--text-xs) text-ink-3 max-[380px]:px-4">
                    <span>
                      <RollingCount value={readCount} reduce={reduce} /> read
                    </span>
                    <button
                      type="button"
                      className={cn(quietButton, 'px-0 py-1')}
                      onClick={clearRead}
                    >
                      Clear read
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

export default NotificationCenter
