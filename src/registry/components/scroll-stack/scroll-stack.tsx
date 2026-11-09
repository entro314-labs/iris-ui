'use client'

import { useReducedMotion } from 'motion/react'
import { Children, isValidElement, useLayoutEffect, useRef } from 'react'
import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface ScrollStackProps extends Omit<HTMLAttributes<HTMLUListElement>, 'children'> {
  /** One child per card, in order. The stack draws each card's surface; you fill it. */
  children: ReactNode
  /**
   * Where the first card pins, in px from the top of the scroll area. Raise it to clear a sticky
   * header.
   */
  top?: number
  /** How much of each stacked card stays in view above the next, in px. */
  peek?: number
  /** Space between cards before they stack, in px. */
  gap?: number
}

/** Each card that lands on top shrinks the ones beneath by this much, down to MIN_SCALE. */
const SCALE_STEP = 0.05
const MIN_SCALE = 0.8
/** Each card that lands on top dims the ones beneath by this share of the scrim. */
const DIM_STEP = 0.35
/** Space after the last card while the finished stack holds, before it scrolls away together. */
const HOLD = 96

/**
 * The element sticky positioning follows: the nearest ancestor that clips or scrolls, else the
 * page.
 */
function scrollParent(node: HTMLElement) {
  for (let element = node.parentElement; element; element = element.parentElement) {
    if (element === document.body || element === document.documentElement) return null
    const overflow = getComputedStyle(element).overflowY
    if (overflow !== 'visible' && overflow !== 'clip') return element
  }
  return null
}

/**
 * Cards that pin one after another as the page scrolls, each landing a little lower than the last
 * so their tops stay in view, while the cards beneath shrink and dim. Runs on native scroll in
 * whichever scrolls it: a scroll area around it or the window. Under reduced motion it is a plain
 * list.
 */
export function ScrollStack({
  children,
  top = 24,
  peek = 16,
  gap = 96,
  className,
  ...props
}: ScrollStackProps) {
  const reduced = useReducedMotion() ?? false
  const listRef = useRef<HTMLUListElement>(null)
  const endRef = useRef<HTMLLIElement>(null)
  const cards = Children.toArray(children)
  const count = cards.length

  useLayoutEffect(() => {
    const list = listRef.current
    const end = endRef.current
    if (reduced || !list || !end) return
    const scroller = scrollParent(list)
    const target = scroller ?? window
    let frame = 0

    const update = () => {
      frame = 0
      const slots = Array.from(list.querySelectorAll<HTMLElement>(':scope > [data-slot]'))
      const heights = slots.map((slot) => slot.offsetHeight)
      const tops = slots.map((slot) => slot.getBoundingClientRect().top)
      const viewTop = scroller ? scroller.getBoundingClientRect().top + scroller.clientTop : 0
      // In a scroll area the stack is usually all there is, so the end makes room for the last card to reach its pin.
      const room = scroller
        ? Math.max(0, scroller.clientHeight - top - (count - 1) * peek - (heights.at(-1) ?? 0))
        : 0
      const endHeight = `${HOLD + room}px`
      if (end.style.height !== endHeight) end.style.height = endHeight

      // How far each card is buried: the sum of how much of the way each later card has travelled onto its pin.
      const depths = slots.map(() => 0)
      for (let j = 1; j < slots.length; j++) {
        const below = heights[j - 1] ?? 0
        const start = viewTop + top + (j - 1) * peek + below
        const cover = Math.min(1, Math.max(0, (start - (tops[j] ?? 0)) / Math.max(1, below - peek)))
        for (let i = 0; i < j; i++) depths[i] = (depths[i] ?? 0) + cover
      }
      slots.forEach((slot, i) => {
        const card = slot.firstElementChild
        const shade = card?.querySelector<HTMLElement>(':scope > [data-shade]')
        if (!(card instanceof HTMLElement) || !shade) return
        const depth = depths[i] ?? 0
        card.style.transform =
          depth < 0.0005 ? '' : `scale(${Math.max(MIN_SCALE, 1 - depth * SCALE_STEP).toFixed(4)})`
        shade.style.opacity = (1 - (1 - DIM_STEP) ** depth).toFixed(3)
      })
    }
    const schedule = () => {
      frame ||= requestAnimationFrame(update)
    }

    const observer = new ResizeObserver(schedule)
    observer.observe(list)
    if (scroller) observer.observe(scroller)
    target.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    update()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      target.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [reduced, top, peek, count])

  return (
    <ul {...props} ref={listRef} className={cn('m-0 flex list-none flex-col p-0', className)}>
      {cards.map((card, i) => (
        <li
          key={isValidElement(card) && card.key !== null ? card.key : i}
          data-slot=""
          className={reduced ? undefined : 'sticky'}
          // Margins add up in a flex column: each card keeps room below it to leave with the others, and the next one
          // takes that room back, so the cards still sit `gap` apart.
          style={
            reduced
              ? { marginTop: i ? gap : 0 }
              : {
                  top: top + i * peek,
                  marginTop: i ? gap - (count - i) * peek : 0,
                  marginBottom: (count - 1 - i) * peek,
                }
          }
        >
          <div className="relative origin-top rounded-card bg-surface p-6 text-ink shadow-card will-change-transform motion-reduce:will-change-auto">
            {card}
            <span
              data-shade=""
              className="pointer-events-none absolute inset-0 rounded-[inherit] bg-scrim opacity-0"
              aria-hidden="true"
            />
          </div>
        </li>
      ))}
      {reduced ? null : <li ref={endRef} aria-hidden="true" />}
    </ul>
  )
}

export default ScrollStack
