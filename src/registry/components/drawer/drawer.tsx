'use client'

import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import type { PanInfo, Transition } from 'motion/react'
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import type { ComponentPropsWithoutRef, ReactNode, RefObject } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

type Side = 'left' | 'right' | 'top' | 'bottom'

/* While a layer leaves it lets clicks through, so pressing the trigger again during the close reopens the drawer from wherever it is.
   Radix writes pointer-events inline on the overlay, so the closing state has to win over it. */
const overlayClass =
  'fixed inset-0 z-50 bg-[oklch(10%_0_0/.38)] backdrop-blur-[4px] data-[state=closed]:pointer-events-none!'
/* Inside a container the layers anchor to that element instead of the viewport. */
const overlayContained = 'absolute z-1 bg-[oklch(10%_0_0/.16)] backdrop-blur-none'
const panelClass =
  'fixed z-51 flex max-h-dvh w-(--drawer-size) max-w-screen flex-col overflow-hidden border-line bg-surface text-ink shadow-floating focus:outline-none data-[state=closed]:pointer-events-none!'
/* Each edge anchors the panel, rounds its free corners and names the off-screen start (--drawer-from) for the keyframes. */
const panelSides: Record<Side, string> = {
  right:
    'inset-[0_0_0_auto] rounded-[22px_0_0_22px] [--drawer-from:translateX(100%)] max-[40rem]:rounded-[18px_0_0_18px]',
  left: 'inset-[0_auto_0_0] rounded-[0_22px_22px_0] [--drawer-from:translateX(-100%)] max-[40rem]:rounded-[0_18px_18px_0]',
  top: 'inset-[0_0_auto] max-h-[min(32rem,100dvh)] w-full max-w-none rounded-[0_0_22px_22px] [--drawer-from:translateY(-100%)] max-[40rem]:rounded-[0_0_18px_18px]',
  bottom:
    "inset-[auto_0_0] max-h-[min(32rem,100dvh)] w-full max-w-none rounded-[22px_22px_0_0] [--drawer-from:translateY(100%)] max-[40rem]:rounded-[18px_18px_0_0] before:absolute before:top-[9px] before:left-1/2 before:h-1 before:w-9 before:-translate-x-1/2 before:rounded-full before:bg-line-strong before:opacity-75 before:content-['']",
}
/* On the page the panel draws every edge but the one it is anchored to; in a container the container draws the outer edges, so only the inner edge keeps a border. */
const panelBorders: Record<Side, [string, string]> = {
  right: ['[border-width:1px_0_1px_1px]', '[border-width:0_0_0_1px]'],
  left: ['[border-width:1px_1px_1px_0]', '[border-width:0_1px_0_0]'],
  top: ['[border-width:0_0_1px]', '[border-width:0_0_1px]'],
  bottom: ['[border-width:1px_0_0]', '[border-width:1px_0_0]'],
}
/* Motion springs the panel from its edge. These keyframes only run when DrawerContent sits under a bare Radix root. */
const overlayKeyframes =
  'data-[state=closed]:animate-drawer-overlay-out data-[state=open]:animate-drawer-overlay-in motion-reduce:data-[state=closed]:animate-drawer-overlay-fade-out motion-reduce:data-[state=open]:animate-drawer-overlay-fade-in'
const panelKeyframes =
  'data-[state=closed]:animate-drawer-out data-[state=open]:animate-drawer-in motion-reduce:data-[state=closed]:animate-drawer-fade-out motion-reduce:data-[state=open]:animate-drawer-fade-in'
/* A compact icon button centred on the first line of the title rather than its top edge: quick press, spring release. */
const closeClass =
  'mt-[calc((var(--text-lg)_*_var(--leading-body)_-_var(--space-8))_/_2)] grid size-8 flex-none cursor-pointer place-items-center rounded-button border border-line bg-[color-mix(in_oklab,var(--hover)_65%,transparent)] text-ink-2 [transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-spring)_var(--ease-spring)] hover:bg-hover hover:text-ink active:[transform:scale(.96)] active:[transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-instant)_var(--ease-standard)] motion-reduce:transition-none motion-reduce:active:transform-none motion-reduce:active:transition-none'

/**
 * The last item a drawer showed. Pass the selected item (or null when nothing is open) and render
 * the drawer's content from the result, so the content stays on screen while the panel slides out
 * instead of vanishing the moment it closes.
 */
export function useDrawerItem<T>(item: T | null | undefined): T | null | undefined {
  const [last, setLast] = useState(item)
  if (item != null && item !== last) setLast(item)
  return item ?? last
}

/**
 * Mirrors the open state so the panel can stay mounted while it slides out, retarget mid-flight,
 * and close itself after a drag.
 */
const DrawerContext = createContext<{
  open: boolean
  flung: boolean
  setOpen: (open: boolean) => void
  fling: () => void
  openedAt: RefObject<number>
} | null>(null)

export function Drawer({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Root>) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen)
  // A drag that dismisses the panel hands its velocity to the exit spring; every other close uses the shorter tween.
  const [flung, setFlung] = useState(false)
  // When the drawer last opened, so a click that reopens it mid-close is not also read as a click outside the leaving panel.
  const openedAt = useRef(0)
  const open = openProp ?? uncontrolled
  const setOpen = useCallback(
    (next: boolean) => {
      setFlung(false)
      if (next) openedAt.current = performance.now()
      if (openProp === undefined) setUncontrolled(next)
      onOpenChange?.(next)
    },
    [openProp, onOpenChange],
  )
  const fling = useCallback(() => {
    setOpen(false)
    setFlung(true)
  }, [setOpen])
  const value = useMemo(
    () => ({ open, flung, setOpen, fling, openedAt }),
    [open, flung, setOpen, fling],
  )
  return (
    <DrawerContext.Provider value={value}>
      <DialogPrimitive.Root {...props} open={open} onOpenChange={setOpen} />
    </DrawerContext.Provider>
  )
}

export const DrawerTrigger = DialogPrimitive.Trigger
export const DrawerClose = DialogPrimitive.Close

export interface DrawerContentProps extends ComponentPropsWithoutRef<
  typeof DialogPrimitive.Content
> {
  title: string
  description?: string
  children: ReactNode
  side?: Side
  /**
   * Renders the drawer inside this element instead of the page body, anchored to its edges. The
   * element needs position: relative and overflow: hidden.
   */
  container?: HTMLElement | null
}

const fade: Transition = { duration: motionTokens.duration.instant }
/* A click or Escape returns the panel quickly; a flick keeps its velocity in a spring of the same length. The shadow fades over the last stretch so it leaves with the panel instead of popping away at unmount. */
const shadowOut: Transition = {
  duration: motionTokens.duration.standard,
  times: [0, 0.65, 1],
  ease: 'linear',
}
const leave: Transition = {
  default: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.standard] },
  opacity: shadowOut,
}
const flingOut: Transition = {
  default: { ...motionTokens.spring.smooth, visualDuration: motionTokens.duration.standard },
  opacity: shadowOut,
}

/**
 * When the title or description changes while open, the new copy rises in and the old copy leaves
 * upward.
 */
function SwapText({ text }: { text: string }) {
  const reduced = useReducedMotion()
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={text}
        className="block leading-body"
        initial={
          reduced ? false : { opacity: 0, y: '0.3em', filter: `blur(${motionTokens.blur.soft}px)` }
        }
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={
          reduced
            ? { opacity: 0, transition: { duration: 0 } }
            : {
                opacity: 0,
                y: '-0.3em',
                filter: `blur(${motionTokens.blur.subtle}px)`,
                transition: {
                  duration: motionTokens.duration.fast,
                  ease: [...motionTokens.ease.standard],
                },
              }
        }
        transition={{
          duration: motionTokens.duration.standard,
          ease: [...motionTokens.ease.enter],
        }}
      >
        {text}
      </motion.span>
    </AnimatePresence>
  )
}

export function DrawerContent({
  title,
  description,
  children,
  side = 'right',
  container,
  className,
  onInteractOutside,
  ...props
}: DrawerContentProps) {
  const drawer = useContext(DrawerContext)
  const reduced = useReducedMotion()
  const panelRef = useRef<HTMLDivElement>(null)
  const offset = useMotionValue<number | string>(0)
  const pan = useRef<number | null>(null)
  const axis = side === 'left' || side === 'right' ? 'x' : 'y'
  const sign = side === 'right' || side === 'bottom' ? 1 : -1
  const offscreen = { [axis]: `${sign * 100}%` }
  const contained = !!container
  const classes = cn(
    panelClass,
    panelSides[side],
    panelBorders[side][contained ? 1 : 0],
    contained
      ? cn(
          'absolute z-2 max-h-full shadow-none [--drawer-size:min(22rem,calc(100%_-_var(--space-8)))]',
          (side === 'top' || side === 'bottom') && 'max-h-[min(32rem,calc(100%_-_var(--space-8)))]',
        )
      : '[--drawer-size:min(30rem,calc(100vw_-_var(--space-4)))] max-[40rem]:[--drawer-size:calc(100vw_-_var(--space-3))]',
    className,
  )
  const draggable = drawer !== null && !reduced

  const panelSize = () =>
    (axis === 'x' ? panelRef.current?.offsetWidth : panelRef.current?.offsetHeight) ?? 480

  // The header is the grab handle. It follows the pointer toward the edge and rubber-bands the other way.
  function panStart(event: PointerEvent) {
    const target = event.target instanceof Element ? event.target : null
    if (!draggable || target?.closest("button, a, input, select, textarea, [role='button']")) return
    // The entrance animates in percent of the panel, so a grab mid-flight converts it to pixels.
    const value = offset.get()
    pan.current = typeof value === 'number' ? value : (Number.parseFloat(value) / 100) * panelSize()
    offset.stop()
  }
  function panMove(_: PointerEvent, info: PanInfo) {
    if (pan.current === null) return
    const toward = (pan.current + info.offset[axis]) * sign
    offset.set(sign * (toward >= 0 ? toward : -Math.sqrt(-toward)))
  }
  // Past a third of the panel, or on a quick flick toward the edge, the drawer closes and keeps its velocity; otherwise it springs back.
  function panEnd(_: PointerEvent, info: PanInfo) {
    if (pan.current === null) return
    pan.current = null
    const toward = Number(offset.get()) * sign
    if (toward > panelSize() / 3 || (toward > 0 && info.velocity[axis] * sign > 500))
      drawer?.fling()
    else animate(offset, 0, motionTokens.spring.snappy)
  }

  const inner = (
    <>
      {/* The header doubles as the drag handle, so touch drags move the panel instead of the page. */}
      <motion.div
        className={cn(
          'flex flex-none items-start justify-between gap-5 border-b border-line p-6 max-[40rem]:p-5',
          draggable && 'touch-none select-none',
          draggable && (side === 'top' || side === 'bottom') && 'cursor-grab',
        )}
        onPanStart={panStart}
        onPan={panMove}
        onPanEnd={panEnd}
      >
        <div>
          <DialogPrimitive.Title className="relative m-0 font-body text-lg leading-body font-medium tracking-body">
            <SwapText text={title} />
          </DialogPrimitive.Title>
          {description ? (
            <DialogPrimitive.Description className="relative mt-2 mb-0 max-w-lg text-sm leading-body text-ink-2">
              <SwapText text={description} />
            </DialogPrimitive.Description>
          ) : null}
        </div>
        <DialogPrimitive.Close className={closeClass} aria-label="Close drawer">
          <X size={16} strokeWidth={1.75} aria-hidden="true" />
        </DialogPrimitive.Close>
      </motion.div>
      <div className="min-h-0 [scrollbar-width:thin] overflow-auto overscroll-contain p-6 text-sm leading-body max-[40rem]:p-5">
        {children}
      </div>
    </>
  )

  // Under a bare Radix root the open state is unknown here, so CSS keyframes keyed off data-state animate the layers instead.
  if (drawer === null) {
    return (
      <DialogPrimitive.Portal container={container}>
        <DialogPrimitive.Overlay
          className={cn(overlayClass, contained && overlayContained, overlayKeyframes)}
          data-contained={container ? '' : undefined}
        />
        <DialogPrimitive.Content
          {...props}
          onInteractOutside={onInteractOutside}
          data-side={side}
          data-contained={container ? '' : undefined}
          className={cn(classes, panelKeyframes)}
        >
          {inner}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    )
  }

  // The panel springs fully opaque from its own edge and returns to it faster than it arrived, from wherever it is.
  return (
    <AnimatePresence custom={drawer.flung}>
      {drawer.open && (
        <DialogPrimitive.Portal key="drawer" forceMount container={container}>
          <DialogPrimitive.Overlay asChild forceMount>
            <motion.div
              className={cn(overlayClass, contained && overlayContained)}
              data-contained={container ? '' : undefined}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{
                opacity: 0,
                transition: reduced
                  ? fade
                  : { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] },
              }}
              transition={
                reduced
                  ? fade
                  : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }
              }
            />
          </DialogPrimitive.Overlay>
          <DialogPrimitive.Content
            {...props}
            asChild
            forceMount
            // Radix reads a click outside on click, so the press that reopens a closing drawer would dismiss it again.
            onInteractOutside={(event) => {
              onInteractOutside?.(event)
              if (event.detail.originalEvent.timeStamp < drawer.openedAt.current)
                event.preventDefault()
            }}
          >
            <motion.div
              ref={panelRef}
              className={classes}
              data-side={side}
              data-contained={container ? '' : undefined}
              style={{ [axis]: offset }}
              variants={{
                exit: (flung: boolean) =>
                  reduced
                    ? { opacity: 0, transition: fade }
                    : { ...offscreen, opacity: [1, 1, 0], transition: flung ? flingOut : leave },
              }}
              initial={reduced ? { opacity: 0 } : { ...offscreen, opacity: 1 }}
              animate={reduced ? { opacity: 1 } : { [axis]: 0, opacity: 1 }}
              exit="exit"
              transition={reduced ? fade : motionTokens.spring.smooth}
            >
              {inner}
            </motion.div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      )}
    </AnimatePresence>
  )
}

export default Drawer
