'use client'

import { motion, useReducedMotion } from 'motion/react'
import { memo, useEffect, useRef } from 'react'
import type { MouseEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'

export interface LineNavItem {
  title: string
  href: string
}

export interface LineNavProps {
  items: LineNavItem[]
  /** The `href` of the current item. */
  activeHref?: string
  /** Scrolls the current item into the middle of its scroll container on mount. */
  scrollActiveIntoView?: boolean
  onItemClick?: (item: LineNavItem, event: MouseEvent<HTMLAnchorElement>) => void
  /** Accessible name of the navigation. */
  label?: string
  className?: string
}

/**
 * Short ticks at rest; the current and hovered items reach further, like a ruler mark being read.
 * `normal` matches --line-nav-width.
 */
const WIDTH = { normal: 24, active: 40 } as const
/** The app's link (see IrisProvider), animated so the tick grows with it. */
const MotionLink = motion.create(ProvidedLink)

/**
 * A vertical list of links drawn as a ruler: every item is a hairline tick with its title beside
 * it, two shorter ticks sit between items, and the current or hovered tick stretches out. Suits a
 * page index or a long settings page.
 */
export function LineNav({
  items,
  activeHref,
  scrollActiveIntoView = true,
  onItemClick,
  label = 'On this page',
  className,
}: LineNavProps) {
  const active = useRef<HTMLAnchorElement | null>(null)
  useEffect(() => {
    if (scrollActiveIntoView) active.current?.scrollIntoView({ block: 'center' })
  }, [scrollActiveIntoView])

  return (
    <nav
      aria-label={label}
      className={cn('flex flex-col gap-2 py-5 [--line-nav-width:24px]', className)}
    >
      {items.map((item, index) => {
        const current = item.href === activeHref
        return (
          <LineNavLink
            key={item.href}
            ref={current ? active : undefined}
            item={item}
            current={current}
            last={index === items.length - 1}
            onClick={onItemClick ? (event) => onItemClick(item, event) : undefined}
          />
        )
      })}
    </nav>
  )
}

const LineNavLink = memo(function LineNavLink({
  ref,
  item,
  current,
  last,
  onClick,
}: {
  ref?: React.Ref<HTMLAnchorElement>
  item: LineNavItem
  current: boolean
  last: boolean
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void
}) {
  const reduced = !!useReducedMotion()
  return (
    <>
      {/* The link is a hairline tall; its ::after pads the hit area. */}
      <MotionLink
        ref={ref}
        href={item.href}
        aria-current={current ? 'page' : undefined}
        onClick={onClick}
        initial={false}
        animate={current ? 'active' : 'normal'}
        whileHover="active"
        className="group relative flex h-px items-center gap-3 no-underline outline-none after:absolute after:top-1/2 after:left-0 after:size-full after:-translate-y-1/2 after:p-3.5 focus-visible:[&>span:last-child]:rounded-chip focus-visible:[&>span:last-child]:outline-2 focus-visible:[&>span:last-child]:outline-offset-2 focus-visible:[&>span:last-child]:outline-accent"
      >
        <motion.span
          aria-hidden="true"
          className="block h-px shrink-0 bg-ink/20 transition-[background-color] duration-fast ease-standard group-hover:bg-ink group-aria-[current=page]:bg-ink"
          variants={{ normal: { width: WIDTH.normal }, active: { width: WIDTH.active } }}
          transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
        />
        <span className="text-sm whitespace-nowrap text-ink-2 transition-[color] duration-fast ease-standard group-hover:text-ink group-aria-[current=page]:text-ink">
          {item.title}
        </span>
      </MotionLink>
      {!last && (
        <>
          <span aria-hidden="true" className="block h-px w-(--line-nav-width) bg-ink/20" />
          <span aria-hidden="true" className="block h-px w-(--line-nav-width) bg-ink/20" />
        </>
      )}
    </>
  )
})

export default LineNav
