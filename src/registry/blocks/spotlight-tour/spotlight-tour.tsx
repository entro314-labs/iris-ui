'use client'

import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

export interface TourStep {
  /** A CSS selector for the element to light up, such as `[data-tour="new-page"]`. */
  target: string
  title: string
  body: ReactNode
}

export interface SpotlightTourProps {
  steps: TourStep[]
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** The step shown when the tour opens. */
  defaultStep?: number
  /** Called when the last step is done, as distinct from skipping. */
  onFinish?: () => void
  /** Space around the lit element, in pixels. */
  padding?: number
  className?: string
}

interface Box {
  x: number
  y: number
  width: number
  height: number
}

const { spring } = motionTokens
const CARD = 320
const GAP = 12

/**
 * A guided tour: the page dims, a cutout lights the element for each step and glides between them,
 * and a card beside it explains it with Back, Next and Skip. ← and → step through it, Escape skips
 * it, and focus stays in the card while it is open.
 */
export function SpotlightTour({
  steps,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  defaultStep = 0,
  onFinish,
  padding = 6,
  className,
}: SpotlightTourProps) {
  const reduced = useReducedMotion()
  const [innerOpen, setInnerOpen] = useState(defaultOpen)
  const open = openProp ?? innerOpen
  const [rawIndex, setIndex] = useState(defaultStep)
  const index = Math.min(rawIndex, Math.max(0, steps.length - 1))
  // The measured box belongs to one target; a step whose target is missing shows the card centred.
  const [measured, setMeasured] = useState<(Box & { target: string }) | null>(null)
  const [viewport, setViewport] = useState({ width: 0, height: 0 })
  const step = steps[index]
  const card = useRef<HTMLDivElement>(null)
  const box = measured && step && measured.target === step.target ? measured : null

  const setOpen = useCallback(
    (next: boolean) => {
      if (openProp === undefined) setInnerOpen(next)
      onOpenChange?.(next)
    },
    [openProp, onOpenChange],
  )

  // The cutout follows the target through scrolling and resizing.
  useLayoutEffect(() => {
    if (!open || !step) return
    const node = document.querySelector<HTMLElement>(step.target)
    if (!node) return
    node.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    const measure = () => {
      const rect = node.getBoundingClientRect()
      setMeasured({
        target: step.target,
        x: rect.left - padding,
        y: rect.top - padding,
        width: rect.width + padding * 2,
        height: rect.height + padding * 2,
      })
      setViewport({ width: window.innerWidth, height: window.innerHeight })
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [open, step, padding])

  const go = (next: number) => {
    if (next >= steps.length) {
      setOpen(false)
      onFinish?.()
      return
    }
    setIndex(Math.max(0, next))
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      go(index + 1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      go(index - 1)
    }
  }

  // The card sits under the cutout when there is room, above it otherwise, and stays on screen.
  const below = box ? box.y + box.height + GAP + 180 < viewport.height : true
  const cardLeft = box
    ? Math.min(Math.max(GAP, box.x), Math.max(GAP, viewport.width - CARD - GAP))
    : 0
  const cardTop = box ? (below ? box.y + box.height + GAP : undefined) : undefined
  const cardBottom = box && !below ? viewport.height - box.y + GAP : undefined
  const transition = reduced ? { duration: 0 } : spring.smooth

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay asChild>
          {/* The dim is an SVG mask with a rounded hole; the hole's frame glides between targets. */}
          <svg className="fixed inset-0 z-1000 size-full" aria-hidden="true">
            <defs>
              <mask id="iris-tour-mask">
                <rect width="100%" height="100%" fill="white" />
                {box ? (
                  <motion.rect
                    initial={false}
                    animate={{ x: box.x, y: box.y, width: box.width, height: box.height }}
                    transition={transition}
                    rx={10}
                    fill="black"
                  />
                ) : null}
              </mask>
            </defs>
            <rect
              width="100%"
              height="100%"
              mask="url(#iris-tour-mask)"
              className="fill-[oklch(0%_0_0/.45)]"
            />
            {box ? (
              <motion.rect
                initial={false}
                animate={{ x: box.x, y: box.y, width: box.width, height: box.height }}
                transition={transition}
                rx={10}
                fill="none"
                strokeWidth={2}
                className="stroke-accent"
              />
            ) : null}
          </svg>
        </DialogPrimitive.Overlay>
        <DialogPrimitive.Content
          ref={card}
          onKeyDown={onKeyDown}
          // Focus starts on Next, the way forward, rather than on Skip.
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            card.current?.querySelector<HTMLElement>('[data-tour-next]')?.focus()
          }}
          aria-describedby={undefined}
          className={cn(
            'fixed z-1001 grid w-[min(320px,calc(100vw-24px))] gap-3 rounded-panel border border-line bg-surface p-4 font-body text-ink shadow-floating outline-none',
            !box && 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
            className,
          )}
          style={box ? { left: cardLeft, top: cardTop, bottom: cardBottom } : undefined}
        >
          {step ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div className="grid gap-1">
                  <span className="text-xs text-ink-2 tabular-nums">
                    Step {index + 1} of {steps.length}
                  </span>
                  <DialogPrimitive.Title className="m-0 text-sm font-medium">
                    {step.title}
                  </DialogPrimitive.Title>
                </div>
                <DialogPrimitive.Close
                  aria-label="Skip the tour"
                  className="grid size-7 flex-none cursor-pointer place-items-center rounded-button border-0 bg-transparent text-ink-2 hover:bg-hover hover:text-ink"
                >
                  <X size={15} strokeWidth={1.8} aria-hidden="true" />
                </DialogPrimitive.Close>
              </div>
              <div className="text-sm leading-body text-ink-2">{step.body}</div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex gap-1" aria-hidden="true">
                  {steps.map((item, at) => (
                    <span
                      key={item.target}
                      className={cn(
                        'size-1.5 rounded-full',
                        at === index ? 'bg-ink' : 'bg-line-strong',
                      )}
                    />
                  ))}
                </span>
                <span className="flex gap-2">
                  {index > 0 ? (
                    <Button size="sm" variant="ghost" onClick={() => go(index - 1)}>
                      Back
                    </Button>
                  ) : null}
                  <Button size="sm" data-tour-next="" onClick={() => go(index + 1)}>
                    {index === steps.length - 1 ? 'Done' : 'Next'}
                  </Button>
                </span>
              </div>
            </>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

export default SpotlightTour
