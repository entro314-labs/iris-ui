'use client'

import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { Transition } from 'motion/react'
import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState } from 'react'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { usePointerFocus } from '@/lib/use-pointer-focus'
import { cn } from '@/lib/utils'

/* While the layers leave, clicks pass through, so the trigger can reopen the dialog mid-exit. Radix sets pointer-events inline on the overlay. */
const overlayClass =
  'fixed inset-0 z-50 bg-[oklch(10%_0_0/.46)] backdrop-blur-[7px] data-[state=closed]:pointer-events-none!'
/* Centered with auto margins (like a native modal dialog) so transform stays free for the entrance spring. */
const contentClass =
  'fixed inset-0 z-51 m-auto h-fit max-h-[calc(100dvh_-_var(--space-8))] w-[min(calc(100vw_-_var(--space-8)),var(--dialog-width))] overflow-auto rounded-surface border border-line bg-surface text-ink shadow-floating focus:outline-none data-[state=closed]:pointer-events-none!'
/* Motion animates both layers. These keyframes only run when DialogContent sits under a bare Radix root. */
const overlayKeyframes =
  'data-[state=closed]:animate-dialog-overlay-out data-[state=open]:animate-dialog-overlay-in motion-reduce:data-[state=closed]:animate-dialog-overlay-fade-out motion-reduce:data-[state=open]:animate-dialog-fade-in'
const contentKeyframes =
  'data-[state=closed]:animate-dialog-content-out data-[state=open]:animate-dialog-content-in motion-reduce:data-[state=closed]:animate-dialog-content-fade-out motion-reduce:data-[state=open]:animate-dialog-fade-in'

/**
 * Mirrors the open state so the content can stay mounted while it animates out, and retarget
 * mid-flight if it is reopened or closed early.
 */
const OpenContext = createContext<boolean | null>(null)

export function Dialog({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  ...props
}: ComponentPropsWithoutRef<typeof DialogPrimitive.Root>) {
  const [uncontrolled, setUncontrolled] = useState(defaultOpen)
  const open = openProp ?? uncontrolled
  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setUncontrolled(next)
      onOpenChange?.(next)
    },
    [openProp, onOpenChange],
  )
  return (
    <OpenContext.Provider value={open}>
      <DialogPrimitive.Root {...props} open={open} onOpenChange={setOpen} />
    </OpenContext.Provider>
  )
}

export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

export type DialogSize = 'sm' | 'md' | 'lg' | 'xl'

export interface DialogContentProps extends ComponentPropsWithoutRef<
  typeof DialogPrimitive.Content
> {
  title: string
  description?: string
  /**
   * Width: 360px for a short question, 440px by default, 560px for a form, 720px for a table or a
   * preview.
   */
  size?: DialogSize
  children: ReactNode
}

/**
 * Each size sets the width the panel grows to; below it the panel keeps a margin from the screen
 * edges.
 */
const sizes: Record<DialogSize, string> = {
  sm: '[--dialog-width:360px]',
  md: '[--dialog-width:440px]',
  lg: '[--dialog-width:560px]',
  xl: '[--dialog-width:720px]',
}

const fade: Transition = { duration: motionTokens.duration.instant }
const leave: Transition = {
  duration: motionTokens.duration.fast,
  ease: [...motionTokens.ease.standard],
}

/**
 * When the title or description changes while open, the new copy rises in and the old copy leaves
 * upward.
 */
function SwapText({ text, className }: { text: string; className?: string }) {
  const reduced = useReducedMotion()
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={text}
        className={cn('block', className)}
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

export function DialogContent({
  title,
  description,
  size = 'md',
  children,
  className,
  onPointerDownOutside,
  ...props
}: DialogContentProps) {
  const open = useContext(OpenContext)
  const reduced = useReducedMotion()
  // When the open state last changed. Radix waits for the click before treating a press as outside, and a press on the trigger
  // while the dialog leaves reopens it first, so that press must not close it again.
  const change = useRef({ open, at: 0 })
  useLayoutEffect(() => {
    change.current = { open, at: performance.now() }
  }, [open])
  const pointerFocus = usePointerFocus()
  const pressOutside: DialogContentProps['onPointerDownOutside'] = (event) => {
    onPointerDownOutside?.(event)
    if (
      open !== null &&
      (!change.current.open || event.detail.originalEvent.timeStamp < change.current.at)
    )
      event.preventDefault()
  }
  const classes = cn(contentClass, sizes[size], className)
  const inner = (
    <>
      <div className="flex items-start justify-between gap-5 border-b border-line p-6">
        <div>
          {/* Line height sits on the text itself, so a page-level heading reset cannot shrink the title and pull the close button off its line. */}
          <DialogPrimitive.Title className="relative m-0 font-body text-lg leading-body font-medium tracking-body [overflow-wrap:anywhere]">
            <SwapText text={title} className="leading-body" />
          </DialogPrimitive.Title>
          {description ? (
            <DialogPrimitive.Description className="relative mt-2 mb-0 text-sm leading-body [overflow-wrap:anywhere] text-ink-2">
              <SwapText text={description} />
            </DialogPrimitive.Description>
          ) : null}
        </div>
        {/* A compact icon button: quick press, spring release. The negative margin centres it on the title's first line. */}
        <DialogPrimitive.Close
          className="my-[calc((var(--text-lg)_*_var(--leading-body)_-_var(--space-8))_/_2)] grid size-8 flex-none cursor-pointer place-items-center rounded-button border border-line bg-[color-mix(in_oklab,var(--hover)_50%,transparent)] text-ink-2 [transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-spring)_var(--ease-spring)] hover:bg-hover hover:text-ink active:[transform:scale(.96)] active:[transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-instant)_var(--ease-standard)] motion-reduce:transition-none motion-reduce:active:transform-none motion-reduce:active:transition-none"
          aria-label="Close dialog"
        >
          <X size={16} strokeWidth={1.75} aria-hidden="true" />
        </DialogPrimitive.Close>
      </div>
      <div className="p-6 text-sm leading-body">{children}</div>
    </>
  )
  // Under a bare Radix root the open state is unknown here, so CSS keyframes keyed off data-state animate the layers instead.
  if (open === null)
    return (
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={cn(overlayClass, overlayKeyframes)} />
        <DialogPrimitive.Content
          {...props}
          {...pointerFocus.content}
          onPointerDownOutside={pressOutside}
          className={cn(classes, contentKeyframes)}
        >
          {inner}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    )
  // The overlay fades while the dialog rises 8px and scales up on a spring. Closing is shorter and quieter, and starts from wherever the entrance is.
  return (
    <AnimatePresence>
      {open && (
        <DialogPrimitive.Portal key="dialog" forceMount>
          <DialogPrimitive.Overlay asChild forceMount>
            <motion.div
              className={overlayClass}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: reduced ? fade : leave }}
              transition={
                reduced
                  ? fade
                  : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }
              }
            />
          </DialogPrimitive.Overlay>
          <DialogPrimitive.Content
            {...props}
            {...pointerFocus.content}
            onPointerDownOutside={pressOutside}
            asChild
            forceMount
          >
            <motion.div
              className={classes}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reduced
                  ? { opacity: 0, transition: fade }
                  : { opacity: 0, y: 4, scale: 0.98, transition: leave }
              }
              transition={
                reduced
                  ? fade
                  : {
                      default: motionTokens.spring.smooth,
                      opacity: {
                        duration: motionTokens.duration.fast,
                        ease: [...motionTokens.ease.enter],
                      },
                    }
              }
            >
              {inner}
            </motion.div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      )}
    </AnimatePresence>
  )
}
