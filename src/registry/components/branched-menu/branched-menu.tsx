'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useId, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'

export interface BranchedMenuLink {
  label: string
  href: string
  /** A 16px icon before the label. */
  icon?: ReactNode
}

/** A group that unfolds to its links, or a top-level link of its own. */
export type BranchedMenuSection =
  | { label: string; items: BranchedMenuLink[]; href?: never }
  | { label: string; href: string; items?: never }

export interface BranchedMenuProps {
  sections: BranchedMenuSection[]
  /** The `href` of the current page; its link gets `aria-current="page"` and an accent branch. */
  activeHref?: string
  /** Labels of the groups open at first. Defaults to the group holding `activeHref`. */
  defaultOpen?: string[]
  /** Called on click, before the browser or router follows the link. */
  onItemClick?: (item: BranchedMenuLink, event: MouseEvent<HTMLAnchorElement>) => void
  /** Accessible name of the navigation. */
  label?: string
  className?: string
}

/**
 * Branch geometry, in px. Every link row is ROW tall (h-9) inside a list padded by PAD (py-1.5);
 * the trunk runs down at TRUNK, each branch curves off it with radius BEND and stops at END, just
 * short of the link's icon at INDENT (pl-10).
 */
const ROW = 36
const PAD = 6
const TRUNK = 14
const BEND = 10
const INDENT = 40
const END = INDENT - 8
const still = { duration: 0 } as const

const rowY = (index: number) => PAD + index * ROW + ROW / 2
const branch = (index: number) =>
  `M ${TRUNK} ${rowY(index) - BEND} A ${BEND} ${BEND} 0 0 0 ${TRUNK + BEND} ${rowY(index)} H ${END}`
/**
 * From the top of the trunk all the way to one link, drawn over the base lines for the current
 * link.
 */
const reach = (index: number) =>
  `M ${TRUNK} 0 V ${rowY(index) - BEND} A ${BEND} ${BEND} 0 0 0 ${TRUNK + BEND} ${rowY(index)} H ${END}`

const focusRing =
  'rounded-control outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'

/**
 * Section navigation whose groups unfold with drawn branch lines: each link hangs off a trunk by a
 * curved hairline, and the branch to the current page is drawn over it in accent. A bar on the rail
 * marks the open group that holds the current page.
 */
export function BranchedMenu({
  sections,
  activeHref,
  defaultOpen,
  onItemClick,
  label = 'Sections',
  className,
}: BranchedMenuProps) {
  const reduced = useReducedMotion() ?? false
  const baseId = useId()
  const [open, setOpen] = useState(
    () =>
      new Set(
        defaultOpen ??
          sections
            .filter((section) => section.items?.some((item) => item.href === activeHref))
            .map((section) => section.label),
      ),
  )
  const toggle = (sectionLabel: string) =>
    setOpen((previous) => {
      const next = new Set(previous)
      if (!next.delete(sectionLabel)) next.add(sectionLabel)
      return next
    })

  return (
    <nav aria-label={label} className={cn('relative w-60 max-w-full pl-3.5', className)}>
      <span
        aria-hidden="true"
        className="absolute top-2 bottom-0 left-0 w-0.5 rounded-mark bg-line-strong"
      />
      <ul className="m-0 flex list-none flex-col p-0">
        {sections.map((section, sectionIndex) => {
          const items = section.items
          const panelId = `${baseId}-${sectionIndex}`
          const isOpen = !!items && open.has(section.label)
          const activeIndex = items?.findIndex((item) => item.href === activeHref) ?? -1
          const current = !items && section.href === activeHref
          const head = cn(
            'flex h-9 w-full cursor-pointer items-center border-0 bg-transparent p-0 text-left text-sm leading-none font-medium no-underline transition-[color] duration-fast ease-standard hover:text-ink motion-reduce:transition-none',
            focusRing,
            isOpen || current ? 'text-ink' : 'text-ink-2',
          )
          return (
            <li key={section.label} className="relative">
              {isOpen && activeIndex >= 0 && (
                <motion.span
                  aria-hidden="true"
                  layoutId={`${baseId}-marker`}
                  className="absolute top-2.5 -left-3.5 z-1 h-4 w-0.5 rounded-mark bg-accent"
                  transition={reduced ? still : motionTokens.spring.snappy}
                />
              )}
              {items ? (
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className={head}
                  onClick={() => toggle(section.label)}
                >
                  {section.label}
                </button>
              ) : (
                <ProvidedLink
                  href={section.href}
                  aria-current={current ? 'page' : undefined}
                  onClick={
                    onItemClick
                      ? (event) => onItemClick({ label: section.label, href: section.href }, event)
                      : undefined
                  }
                  className={head}
                >
                  {section.label}
                </ProvidedLink>
              )}
              <AnimatePresence initial={false}>
                {items && isOpen && (
                  <motion.div
                    id={panelId}
                    className="relative overflow-hidden"
                    initial={{ height: 0 }}
                    animate={{ height: 'auto', transitionEnd: { overflow: 'visible' } }}
                    exit={{ height: 0, overflow: 'hidden' }}
                    transition={reduced ? still : motionTokens.spring.smooth}
                  >
                    <motion.svg
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-0 overflow-visible fill-none stroke-[1.5] [stroke-linecap:round]"
                      width={INDENT}
                      height={PAD * 2 + items.length * ROW}
                      initial={reduced ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={
                        reduced
                          ? still
                          : {
                              duration: motionTokens.duration.standard,
                              ease: [...motionTokens.ease.standard],
                              delay: motionTokens.duration.instant,
                            }
                      }
                    >
                      <path
                        className="stroke-line-strong"
                        d={`M ${TRUNK} 0 V ${rowY(items.length - 1) - BEND}`}
                      />
                      {items.map((item, index) => (
                        <path key={item.href} className="stroke-line-strong" d={branch(index)} />
                      ))}
                      {items.map((item, index) => (
                        <motion.path
                          key={item.href}
                          className="stroke-accent"
                          d={reach(index)}
                          initial={false}
                          animate={{
                            pathLength: index === activeIndex ? 1 : 0,
                            opacity: index === activeIndex ? 1 : 0,
                          }}
                          transition={
                            reduced
                              ? still
                              : {
                                  pathLength: {
                                    duration: motionTokens.duration.considered,
                                    ease: [...motionTokens.ease.enter],
                                  },
                                  // A zero-length path still paints its round cap; fade it with the draw.
                                  opacity: { duration: motionTokens.duration.instant },
                                }
                          }
                        />
                      ))}
                    </motion.svg>
                    <ul className="m-0 list-none py-1.5 pl-0">
                      {items.map((item, index) => {
                        const isCurrent = index === activeIndex
                        return (
                          <li key={item.href}>
                            <ProvidedLink
                              href={item.href}
                              aria-current={isCurrent ? 'page' : undefined}
                              onClick={
                                onItemClick ? (event) => onItemClick(item, event) : undefined
                              }
                              className={cn(
                                'flex h-9 items-center gap-2 pl-10 text-sm leading-none whitespace-nowrap no-underline transition-[color] duration-fast ease-standard hover:text-ink motion-reduce:transition-none',
                                focusRing,
                                isCurrent ? 'text-ink' : 'text-ink-2',
                              )}
                            >
                              {item.icon && (
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'inline-flex shrink-0',
                                    isCurrent && 'text-accent-ink',
                                  )}
                                >
                                  {item.icon}
                                </span>
                              )}
                              {item.label}
                            </ProvidedLink>
                          </li>
                        )
                      })}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export default BranchedMenu
