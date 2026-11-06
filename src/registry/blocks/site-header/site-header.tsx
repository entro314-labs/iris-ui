'use client'

import {
  ArrowRight,
  BookOpen,
  Boxes,
  ChevronDown,
  History,
  LayoutTemplate,
  Menu,
  MessagesSquare,
  Palette,
  PanelsTopLeft,
  Route,
  X,
} from 'lucide-react'
import { AnimatePresence, LayoutGroup, motion, useIsPresent, useReducedMotion } from 'motion/react'
import type { Transition, Variants } from 'motion/react'
import Image from 'next/image'
import { forwardRef, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type {
  HTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  RefObject,
} from 'react'

import { photo } from '@/lib/media'
import { motionTokens } from '@/lib/motion-tokens'
import { usePointerFocus } from '@/lib/use-pointer-focus'
import { cn } from '@/lib/utils'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'

export type SiteHeaderVariant = 'simple' | 'centered' | 'mega'

/** One destination inside a mega menu panel. */
export interface SiteHeaderLink {
  label: string
  /** One short line under the label. */
  description?: string
  /** A plain decorative icon beside the label. */
  icon?: ReactNode
  href?: string
}

/** A card beside the links in a mega menu panel. */
export interface SiteHeaderFeature {
  title: string
  description?: string
  href?: string
  image?: { src: string; alt: string }
}

/**
 * A top level destination. With `links` and the mega variant it opens a panel; otherwise it is a
 * plain link.
 */
export interface SiteHeaderItem {
  /** Stable value, also used for `current`. */
  value: string
  label: string
  href?: string
  links?: SiteHeaderLink[]
  feature?: SiteHeaderFeature
}

export interface SiteHeaderAction {
  label: string
  href?: string
  onClick?: () => void
}

/** What `onNavigate` receives. */
export interface SiteHeaderDestination {
  label: string
  href?: string
  /** The top level item the destination belongs to. */
  section?: string
}

export interface SiteHeaderProps {
  /**
   * `simple` puts links beside the brand, `centered` centers them in a quiet capsule, `mega` opens
   * panels for items with links.
   */
  variant?: SiteHeaderVariant
  brand?: { name: string; href?: string; mark?: ReactNode }
  items?: SiteHeaderItem[]
  /** Value of the item that holds the current page (controlled). */
  current?: string
  /** Initial current item when uncontrolled. */
  defaultCurrent?: string
  /** Called when a destination inside an item is chosen, with that item's value. */
  onCurrentChange?: (value: string) => void
  /** Called for every destination: items, panel links, the brand, and actions with an href. */
  onNavigate?: (destination: SiteHeaderDestination) => void
  /** A quiet action before the primary one, such as Sign in. Pass null to hide it. */
  secondaryAction?: SiteHeaderAction | null
  /** The one primary action at the end of the bar. Pass null to hide it. */
  primaryAction?: SiteHeaderAction | null
  /** Sticks to the top of its scroll container. Defaults to true. */
  sticky?: boolean
  /** The element that scrolls, when it is not the window. The header turns solid once it scrolls. */
  scrollContainer?: RefObject<HTMLElement | null>
  /** Pixels of scroll before the background turns solid. Defaults to 8. */
  scrollThreshold?: number
  /** Accessible name of the navigation landmark. */
  label?: string
  className?: string
}

type Bezier = [number, number, number, number]
const enter = [...motionTokens.ease.enter] as Bezier
const standard = [...motionTokens.ease.standard] as Bezier
/**
 * Duration based springs restated as stiffness and damping, so a retarget keeps the velocity
 * already in flight.
 */
const physical = (visualDuration: number, bounce: number): Transition => {
  const root = (2 * Math.PI) / (visualDuration * 1.2)
  return { type: 'spring', stiffness: root * root, damping: 2 * (1 - bounce) * root, mass: 1 }
}
const GROW = physical(0.44, 0),
  SHRINK = physical(0.34, 0),
  GLIDE = physical(0.3, 0),
  SLIDE = physical(0.4, 0)
const HOVER_INTENT = 70,
  LEAVE_GRACE = 180,
  TRAVEL = 36
/** Matches the container query in site-header.module.css. */
const COLLAPSE_BELOW = 760

/**
 * Panel content slides in from the side of the newly opened item; opening from closed drops in from
 * the bar.
 */
const faceVariants: Variants = {
  hidden: (direction: number) => ({
    opacity: 0,
    x: direction * TRAVEL,
    y: direction ? 0 : -6,
    filter: `blur(${motionTokens.blur.subtle}px)`,
  }),
  shown: {
    opacity: 1,
    x: 0,
    y: 0,
    filter: 'blur(0px)',
    transition: {
      x: SLIDE,
      y: SLIDE,
      opacity: { duration: motionTokens.duration.fast, ease: enter, delay: 0.02 },
      filter: { duration: motionTokens.duration.standard, ease: enter },
    },
  },
  gone: (direction: number) => ({
    opacity: 0,
    x: direction * -TRAVEL * 0.6,
    filter: `blur(${motionTokens.blur.subtle}px)`,
    transition: {
      x: SLIDE,
      opacity: { duration: motionTokens.duration.instant, ease: standard },
      filter: { duration: motionTokens.duration.instant, ease: standard },
    },
  }),
}
const fadeVariants: Variants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: motionTokens.duration.fast } },
  gone: { opacity: 0, transition: { duration: motionTokens.duration.instant } },
}

const sheetRow =
  'flex min-h-13 w-full cursor-pointer items-center justify-between gap-3 bg-transparent px-1 text-left text-base/[inherit] font-medium text-ink no-underline [-webkit-tap-highlight-color:transparent]'

const ICON = { size: 16, strokeWidth: 1.75, 'aria-hidden': true } as const
const brandBookImage = photo('notdocs-spec')

export const siteHeaderExampleItems: SiteHeaderItem[] = [
  {
    value: 'library',
    label: 'Library',
    links: [
      {
        label: 'Components',
        description: 'Inputs, overlays, charts and data display',
        icon: <Boxes {...ICON} />,
      },
      {
        label: 'Blocks',
        description: 'Headers, heroes, pricing and footers',
        icon: <PanelsTopLeft {...ICON} />,
      },
      {
        label: 'AI interface',
        description: 'Composers, sources and agent runs',
        icon: <MessagesSquare {...ICON} />,
      },
      {
        label: 'Tokens',
        description: 'Colour, radius, type and motion',
        icon: <Palette {...ICON} />,
      },
    ],
    feature: {
      title: 'Brand book',
      description: 'Principles, writing rules, colour and motion.',
      image: { src: brandBookImage.src, alt: brandBookImage.alt },
    },
  },
  {
    value: 'guides',
    label: 'Guides',
    links: [
      {
        label: 'Install',
        description: 'Add any item with the shadcn CLI',
        icon: <Route {...ICON} />,
      },
      {
        label: 'Writing rules',
        description: 'Sentence case, short and literal',
        icon: <BookOpen {...ICON} />,
      },
      {
        label: 'Card guidelines',
        description: 'When to use each piece, with its props',
        icon: <LayoutTemplate {...ICON} />,
      },
      {
        label: 'Changelog',
        description: 'Every release and what it changed',
        icon: <History {...ICON} />,
      },
    ],
  },
  { value: 'registry', label: 'Registry' },
  { value: 'brand', label: 'Brand book' },
]

function useScrolled(threshold: number, container?: RefObject<HTMLElement | null>) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const node = container?.current ?? null
    const target: HTMLElement | Window = node ?? window
    const read = () => (node ? node.scrollTop : window.scrollY)
    // Turns solid past the threshold and clear again only near the top, so it never flickers at the edge.
    const update = () => {
      const y = read()
      setScrolled((previous) => (previous ? y > threshold / 2 : y > threshold))
    }
    update()
    target.addEventListener('scroll', update, { passive: true })
    return () => target.removeEventListener('scroll', update)
  }, [threshold, container])
  return scrolled
}

/**
 * A panel face reports its natural height while current; a leaving face floats out of flow and
 * turns inert.
 */
function Face({
  direction,
  reduced,
  onHeight,
  children,
}: {
  direction: number
  reduced: boolean
  onHeight: (height: number) => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const present = useIsPresent()
  useLayoutEffect(() => {
    const node = ref.current
    if (!node || !present) return
    onHeight(node.offsetHeight)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => onHeight(node.offsetHeight))
    observer.observe(node)
    return () => observer.disconnect()
  }, [present, onHeight])
  return (
    <motion.div
      ref={ref}
      className={cn(
        'relative p-3',
        !present && 'pointer-events-none absolute top-0 right-0 left-0',
      )}
      data-face=""
      data-leaving={present ? undefined : ''}
      inert={!present}
      custom={direction}
      variants={reduced ? fadeVariants : faceVariants}
      initial="hidden"
      animate="shown"
      exit="gone"
    >
      {children}
    </motion.div>
  )
}

type DestinationProps = Omit<HTMLAttributes<HTMLElement>, 'onClick' | 'children'> & {
  link: { href?: string; label: string }
  onChoose: (event: ReactMouseEvent) => void
  children: ReactNode
}
/**
 * Renders an anchor when the destination has an href and a button otherwise, so demos and real
 * sites share one path.
 */
function Destination({ link, onChoose, children, ...rest }: DestinationProps) {
  return link.href ? (
    <a {...rest} href={link.href} onClick={onChoose}>
      {children}
    </a>
  ) : (
    <button {...rest} type="button" onClick={onChoose}>
      {children}
    </button>
  )
}

const DEFAULT_PRIMARY_ACTION: NonNullable<SiteHeaderProps['primaryAction']> = {
  label: 'Browse components',
}
const DEFAULT_SECONDARY_ACTION: NonNullable<SiteHeaderProps['secondaryAction']> = {
  label: 'Install',
}
const DEFAULT_BRAND: NonNullable<SiteHeaderProps['brand']> = { name: 'Iris UI' }

/**
 * A website header in three layouts. It sticks to the top and turns solid once the page scrolls,
 * marks the current section with an indicator that glides between links, opens springy mega menu
 * panels whose content slides in from the side you moved toward, and folds into a menu sheet on
 * narrow containers.
 */
export const SiteHeader = forwardRef<HTMLElement, SiteHeaderProps>(function SiteHeader(
  {
    variant = 'mega',
    brand = DEFAULT_BRAND,
    items = siteHeaderExampleItems,
    current: currentProp,
    defaultCurrent,
    onCurrentChange,
    onNavigate,
    secondaryAction = DEFAULT_SECONDARY_ACTION,
    primaryAction = DEFAULT_PRIMARY_ACTION,
    sticky = true,
    scrollContainer,
    scrollThreshold = 8,
    label = 'Main',
    className,
  },
  ref,
) {
  const id = useId()
  const reduced = !!useReducedMotion()
  const scrolled = useScrolled(scrollThreshold, scrollContainer)
  const [innerCurrent, setInnerCurrent] = useState(defaultCurrent)
  const current = currentProp ?? innerCurrent
  const [hovered, setHovered] = useState<string | null>(null)
  const [open, setOpen] = useState<{ value: string; direction: number } | null>(null)
  const [panel, setPanel] = useState<{ height: number | null; grow: boolean }>({
    height: null,
    grow: true,
  })
  const [menuOpen, setMenuOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const rootRef = useRef<HTMLElement | null>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const triggerRefs = useRef(new Map<string, HTMLButtonElement | HTMLAnchorElement>())
  const panelRef = useRef<HTMLElement>(null)
  const openTimer = useRef<number | undefined>(undefined),
    closeTimer = useRef<number | undefined>(undefined)
  const focusFirst = useRef(false)
  const pointerFocus = usePointerFocus()
  const hasPanels = variant === 'mega'
  const centered = variant === 'centered'
  const openItem = open ? items.find((item) => item.value === open.value) : undefined

  const setRefs = useCallback(
    (node: HTMLElement | null) => {
      rootRef.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
    [ref],
  )

  const clearTimers = useCallback(() => {
    window.clearTimeout(openTimer.current)
    window.clearTimeout(closeTimer.current)
  }, [])
  useEffect(() => clearTimers, [clearTimers])

  const openPanel = useCallback(
    (value: string | null) => {
      setOpen((previous) => {
        if (!value) return null
        if (previous?.value === value) return previous
        const from = previous ? items.findIndex((item) => item.value === previous.value) : -1
        const to = items.findIndex((item) => item.value === value)
        return { value, direction: from < 0 ? 0 : Math.sign(to - from) }
      })
      if (!value) setPanel({ height: null, grow: true })
    },
    [items],
  )

  const close = useCallback(
    (restoreFocus = false) => {
      clearTimers()
      const was = open?.value
      openPanel(null)
      if (restoreFocus && was) pointerFocus.focus(triggerRefs.current.get(was))
    },
    [open, openPanel, clearTimers, pointerFocus],
  )

  const closeMenu = useCallback(
    (restoreFocus = false) => {
      setMenuOpen(false)
      setExpanded(null)
      if (restoreFocus) pointerFocus.focus(menuButtonRef.current)
    },
    [pointerFocus],
  )

  const choose = useCallback(
    (destination: SiteHeaderDestination, section: string | undefined) => {
      if (section) {
        if (currentProp === undefined) setInnerCurrent(section)
        onCurrentChange?.(section)
      }
      onNavigate?.(destination)
      close()
      closeMenu()
    },
    [close, closeMenu, currentProp, onCurrentChange, onNavigate],
  )

  // Outside presses and Escape close whichever layer is open.
  useEffect(() => {
    if (!open && !menuOpen) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        close()
        closeMenu()
      }
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (open) close(true)
        else closeMenu(true)
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, menuOpen, close, closeMenu])

  // The sheet belongs to narrow layouts: widening the container closes it, and it holds the page still while open.
  useEffect(() => {
    const node = rootRef.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      if (entry.contentRect.width >= COLLAPSE_BELOW) {
        setMenuOpen(false)
        setExpanded(null)
      } else setOpen(null)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!menuOpen) return
    const scroller: HTMLElement = scrollContainer?.current ?? document.documentElement
    const previous = scroller.style.getPropertyValue('overflow')
    scroller.style.setProperty('overflow', 'hidden')
    return () => {
      if (previous) scroller.style.setProperty('overflow', previous)
      else scroller.style.removeProperty('overflow')
    }
  }, [menuOpen, scrollContainer])

  useEffect(() => {
    if (!open || !focusFirst.current) return
    focusFirst.current = false
    const frame = requestAnimationFrame(() =>
      pointerFocus.focus(panelRef.current?.querySelector<HTMLElement>('[data-panel-link]')),
    )
    return () => cancelAnimationFrame(frame)
  }, [open, pointerFocus])

  function onTriggerPointerEnter(event: ReactPointerEvent, value: string) {
    if (event.pointerType !== 'mouse') return
    window.clearTimeout(closeTimer.current)
    window.clearTimeout(openTimer.current)
    if (open) openPanel(value)
    else openTimer.current = window.setTimeout(() => openPanel(value), HOVER_INTENT)
  }
  function onRegionPointerLeave(event: ReactPointerEvent) {
    if (event.pointerType !== 'mouse') return
    window.clearTimeout(openTimer.current)
    closeTimer.current = window.setTimeout(() => openPanel(null), LEAVE_GRACE)
  }
  function onRegionPointerEnter(event: ReactPointerEvent) {
    if (event.pointerType === 'mouse') window.clearTimeout(closeTimer.current)
  }

  function onNavKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const triggers = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[data-nav-item]'),
    )
    const index = triggers.indexOf(document.activeElement as HTMLElement)
    if (index === -1) return
    event.preventDefault()
    const nextIndex =
      (index + (event.key === 'ArrowRight' ? 1 : -1) + triggers.length) % triggers.length
    triggers[nextIndex]!.focus()
    if (open) {
      const item = items[nextIndex]
      openPanel(item && hasPanels && item.links?.length ? item.value : null)
    }
  }
  function onTriggerKeyDown(event: ReactKeyboardEvent, value: string) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusFirst.current = true
      openPanel(value)
      if (open?.value === value)
        panelRef.current?.querySelector<HTMLElement>('[data-panel-link]')?.focus()
    }
  }
  function onPanelKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (
      event.key !== 'ArrowDown' &&
      event.key !== 'ArrowUp' &&
      event.key !== 'Home' &&
      event.key !== 'End'
    )
      return
    const unique = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        '[data-face]:not([data-leaving]) [data-panel-link]',
      ),
    )
    if (!unique.length) return
    event.preventDefault()
    const index = unique.indexOf(document.activeElement as HTMLElement)
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? unique.length - 1
          : event.key === 'ArrowDown'
            ? Math.min(index + 1, unique.length - 1)
            : index - 1
    if (next < 0) {
      close(true)
      return
    }
    unique[next]?.focus()
  }

  // Growing carries a little life; shrinking settles without overshoot.
  const onHeight = useCallback(
    (height: number) =>
      setPanel((previous) =>
        previous.height === height
          ? previous
          : { height, grow: previous.height === null || height > previous.height },
      ),
    [],
  )

  const actionNode = (action: SiteHeaderAction, kind: 'secondary' | 'primary', extra = '') => {
    const onClick = () => {
      action.onClick?.()
      if (action.href) onNavigate?.({ label: action.label, href: action.href })
      closeMenu()
    }
    const cls = cn(
      'inline-flex h-9 cursor-pointer items-center justify-center rounded-button border border-transparent px-3.5 text-sm/[inherit] font-medium whitespace-nowrap no-underline transition-[transform,background-color,opacity] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] active:scale-97 motion-reduce:transition-none motion-reduce:active:scale-none',
      kind === 'secondary'
        ? 'bg-transparent text-ink-2 hover:bg-hover hover:text-ink'
        : 'bg-ink text-page hover:opacity-90',
      extra,
    )
    return action.href ? (
      <a className={cls} href={action.href} onClick={onClick}>
        {action.label}
      </a>
    ) : (
      <button type="button" className={cls} onClick={onClick}>
        {action.label}
      </button>
    )
  }

  const brandNode = (
    <Destination
      link={{ label: brand.name, href: brand.href }}
      className="inline-flex cursor-pointer items-center gap-2 rounded-[12px] py-2 pr-2 text-base/[inherit] font-medium text-ink no-underline"
      onChoose={() => {
        onNavigate?.({ label: brand.name, href: brand.href })
        close()
        closeMenu()
      }}
    >
      {brand.mark}
      <span>{brand.name}</span>
    </Destination>
  )

  return (
    <header
      ref={setRefs}
      className={cn(
        '@container/site-header relative z-20 border-b border-transparent bg-transparent font-body tracking-body text-ink transition-[background-color,border-color,box-shadow] duration-standard ease-standard motion-reduce:transition-none',
        sticky && 'sticky top-0',
        (scrolled || menuOpen || !!open) && 'border-line bg-page shadow-resting',
        className,
      )}
      data-variant={variant}
      data-scrolled={scrolled || menuOpen || !!open ? '' : undefined}
    >
      <div
        className="relative mx-auto max-w-[1200px] px-6 @max-[760px]/site-header:px-4"
        onPointerLeave={onRegionPointerLeave}
        onPointerEnter={onRegionPointerEnter}
      >
        <div
          className={cn(
            'flex h-16 items-center gap-2',
            centered && 'grid grid-cols-[1fr_auto_1fr] @max-[760px]/site-header:flex',
          )}
        >
          <div className="flex min-w-0">{brandNode}</div>
          <LayoutGroup id={id}>
            {/* Arrow keys and the hover pill are handled here for every item at once; the events come from the focusable items inside. */}
            {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- delegated from the item buttons and links */}
            <nav
              className={cn('ml-4 min-w-0 @max-[760px]/site-header:hidden', centered && 'm-0')}
              aria-label={label}
              onKeyDown={onNavKeyDown}
              onPointerLeave={() => setHovered(null)}
            >
              <ul
                className={cn(
                  'flex items-center gap-0.5',
                  centered && 'rounded-button border border-line bg-hover p-[3px]',
                )}
              >
                {items.map((item) => {
                  const isCurrent = current === item.value
                  const withPanel = hasPanels && !!item.links?.length
                  const isOpen = open?.value === item.value
                  const panelId = `${id}-panel`
                  const common = {
                    className: cn(
                      'relative isolate inline-flex h-9 cursor-pointer items-center gap-1 rounded-button px-3 text-sm/[inherit] font-medium whitespace-nowrap text-ink-2 no-underline transition-[color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:text-ink motion-reduce:transition-none',
                      centered && 'h-8 px-3.5',
                      (isCurrent || isOpen) && 'text-ink',
                    ),
                    'data-nav-item': '',
                    'data-current': isCurrent ? '' : undefined,
                    'data-open': isOpen ? '' : undefined,
                    onPointerEnter: (event: ReactPointerEvent) => {
                      if (event.pointerType === 'mouse') setHovered(item.value)
                      if (withPanel) onTriggerPointerEnter(event, item.value)
                      else if (event.pointerType === 'mouse' && open)
                        closeTimer.current = window.setTimeout(() => openPanel(null), LEAVE_GRACE)
                    },
                    onFocus: () => setHovered(null),
                  }
                  const decorations = (
                    <>
                      {hovered === item.value && variant !== 'centered' && (
                        <motion.span
                          key={`hover-${variant}`}
                          layoutId={`hover-${variant}`}
                          className="absolute inset-0 -z-1 rounded-[inherit] bg-hover"
                          transition={reduced ? { duration: 0 } : GLIDE}
                          aria-hidden="true"
                        />
                      )}
                      {isCurrent && (
                        <motion.span
                          key={`current-${variant}`}
                          layoutId={`current-${variant}`}
                          className={cn(
                            'absolute right-3 bottom-1 left-3 h-0.5 rounded-[2px] bg-accent',
                            withPanel && 'right-[calc(0.75rem+18px)]',
                            centered &&
                              'inset-0 -z-1 h-auto rounded-[inherit] border border-line bg-surface shadow-resting',
                          )}
                          transition={reduced ? { duration: 0 } : motionTokens.spring.morph}
                          aria-hidden="true"
                        />
                      )}
                    </>
                  )
                  return (
                    <li key={item.value} className="flex">
                      {withPanel ? (
                        <button
                          {...common}
                          ref={(node: HTMLButtonElement | null) => {
                            if (node) triggerRefs.current.set(item.value, node)
                            else triggerRefs.current.delete(item.value)
                          }}
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={isOpen ? panelId : undefined}
                          onClick={() => {
                            clearTimers()
                            openPanel(isOpen ? null : item.value)
                          }}
                          onKeyDown={(event) => onTriggerKeyDown(event, item.value)}
                        >
                          {decorations}
                          <span className="relative">{item.label}</span>
                          <ChevronDown
                            className={cn(
                              'text-ink-3 transition-transform duration-standard ease-standard motion-reduce:transition-none',
                              isOpen && 'rotate-180',
                            )}
                            size={14}
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        </button>
                      ) : (
                        <Destination
                          link={item}
                          {...common}
                          aria-current={isCurrent ? 'page' : undefined}
                          onChoose={() =>
                            choose(
                              { label: item.label, href: item.href, section: item.value },
                              item.value,
                            )
                          }
                        >
                          {decorations}
                          <span className="relative">{item.label}</span>
                        </Destination>
                      )}
                    </li>
                  )
                })}
              </ul>
            </nav>
          </LayoutGroup>
          <div className={cn('ml-auto flex items-center gap-2', centered && 'justify-self-end')}>
            {secondaryAction &&
              actionNode(secondaryAction, 'secondary', '@max-[760px]/site-header:hidden')}
            {primaryAction && actionNode(primaryAction, 'primary')}
            <button
              ref={menuButtonRef}
              type="button"
              className="relative hidden size-10 cursor-pointer place-items-center rounded-button bg-transparent text-ink transition-[background-color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] active:bg-hover @max-[760px]/site-header:grid"
              aria-expanded={menuOpen}
              aria-controls={`${id}-sheet`}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => {
                if (menuOpen) closeMenu()
                else setMenuOpen(true)
              }}
            >
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={menuOpen ? 'close' : 'open'}
                  className="grid place-items-center"
                  initial={
                    reduced
                      ? { opacity: 0 }
                      : { opacity: 0, rotate: menuOpen ? -45 : 45, scale: 0.8 }
                  }
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={
                    reduced
                      ? { opacity: 0 }
                      : { opacity: 0, rotate: menuOpen ? 45 : -45, scale: 0.8 }
                  }
                  transition={
                    reduced
                      ? { duration: 0 }
                      : {
                          ...motionTokens.spring.snappy,
                          opacity: { duration: motionTokens.duration.instant },
                        }
                  }
                >
                  {menuOpen ? (
                    <X size={20} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Menu size={20} strokeWidth={1.75} aria-hidden="true" />
                  )}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>

        {hasPanels && (
          <AnimatePresence>
            {openItem?.links && (
              <motion.section
                key="panel"
                id={`${id}-panel`}
                ref={panelRef}
                className="absolute top-[calc(100%-4px)] right-6 left-6 origin-top overflow-hidden rounded-panel border border-line bg-surface shadow-floating @max-[760px]/site-header:hidden"
                aria-label={openItem.label}
                onKeyDown={onPanelKeyDown}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1, height: panel.height ?? 'auto' }}
                exit={
                  reduced
                    ? { opacity: 0, transition: { duration: motionTokens.duration.instant } }
                    : {
                        opacity: 0,
                        y: -4,
                        scale: 0.99,
                        transition: { duration: motionTokens.duration.exit, ease: standard },
                      }
                }
                transition={
                  reduced
                    ? { duration: 0 }
                    : {
                        height: panel.grow ? GROW : SHRINK,
                        y: GROW,
                        scale: GROW,
                        opacity: { duration: motionTokens.duration.fast, ease: enter },
                      }
                }
              >
                <AnimatePresence initial={false} custom={open?.direction ?? 0}>
                  <Face
                    key={openItem.value}
                    direction={open?.direction ?? 0}
                    reduced={reduced}
                    onHeight={onHeight}
                  >
                    <div
                      className={cn(
                        'grid gap-2',
                        openItem.feature && 'grid-cols-[minmax(0,1fr)_minmax(200px,260px)]',
                      )}
                      data-featured={openItem.feature ? '' : undefined}
                    >
                      <ul className="grid grid-cols-2 gap-0.5">
                        {openItem.links.map((link) => (
                          <li key={link.label}>
                            <Destination
                              link={link}
                              className="flex size-full cursor-pointer items-start gap-3 rounded-[16px] bg-transparent p-3 text-left text-ink no-underline transition-[background-color] duration-fast ease-standard hover:bg-hover focus-visible:bg-hover motion-reduce:transition-none"
                              data-panel-link=""
                              onChoose={() =>
                                choose(
                                  { label: link.label, href: link.href, section: openItem.value },
                                  openItem.value,
                                )
                              }
                            >
                              {link.icon && (
                                <span className="mt-0.5 flex flex-none text-ink-2">
                                  {link.icon}
                                </span>
                              )}
                              <span className="grid min-w-0 gap-0.5">
                                <span className="text-sm/[inherit] font-medium">{link.label}</span>
                                {link.description && (
                                  <span className="text-sm/[inherit] text-ink-3">
                                    {link.description}
                                  </span>
                                )}
                              </span>
                            </Destination>
                          </li>
                        ))}
                      </ul>
                      {openItem.feature && (
                        <Destination
                          link={{ label: openItem.feature.title, href: openItem.feature.href }}
                          className="group/feature grid cursor-pointer content-start gap-1.5 rounded-[18px] bg-hover px-2 pt-2 pb-3 text-left text-ink no-underline"
                          data-panel-link=""
                          onChoose={() =>
                            choose(
                              {
                                label: openItem.feature!.title,
                                href: openItem.feature!.href,
                                section: openItem.value,
                              },
                              openItem.value,
                            )
                          }
                        >
                          {openItem.feature.image && (
                            <span className="relative mb-1 block aspect-[16/10] overflow-hidden rounded-[12px] bg-line">
                              <Image
                                className="object-cover transition-transform duration-considered ease-standard group-hover/feature:scale-103 motion-reduce:transition-none"
                                src={openItem.feature.image.src}
                                alt={openItem.feature.image.alt}
                                fill
                                sizes="260px"
                              />
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5 px-1 text-sm/[inherit] font-medium">
                            {openItem.feature.title}
                            <ArrowRight
                              className="text-ink-3 transition-transform duration-fast ease-standard group-hover/feature:translate-x-0.5 motion-reduce:transition-none"
                              size={14}
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                          </span>
                          {openItem.feature.description && (
                            <span className="px-1 text-sm/[inherit] text-ink-3">
                              {openItem.feature.description}
                            </span>
                          )}
                        </Destination>
                      )}
                    </div>
                  </Face>
                </AnimatePresence>
              </motion.section>
            )}
          </AnimatePresence>
        )}
      </div>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              key="scrim"
              className="absolute top-full right-0 left-0 h-dvh bg-[oklch(0%_0_0/.16)] @min-[760px]/site-header:hidden"
              onClick={() => closeMenu()}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: reduced ? 0 : motionTokens.duration.standard,
                ease: standard,
              }}
              aria-hidden="true"
            />
            <motion.div
              key="sheet"
              id={`${id}-sheet`}
              className="absolute top-full right-0 left-0 overflow-hidden border-b border-line bg-page @min-[760px]/site-header:hidden"
              initial={reduced ? { opacity: 0 } : { height: 0 }}
              animate={reduced ? { opacity: 1 } : { height: 'auto' }}
              exit={reduced ? { opacity: 0 } : { height: 0, transition: SHRINK }}
              transition={reduced ? { duration: 0 } : GROW}
            >
              <nav
                className="max-h-[var(--site-header-sheet-max,calc(100dvh-65px))] overflow-y-auto overscroll-contain px-4 pt-2 pb-5"
                aria-label={label}
              >
                <ul>
                  {items.map((item, index) => {
                    const isCurrent = current === item.value
                    const group = !!item.links?.length && variant === 'mega'
                    const isExpanded = expanded === item.value
                    const rowMotion = {
                      initial: reduced ? false : { opacity: 0, y: -6 },
                      animate: { opacity: 1, y: 0 },
                      transition: {
                        duration: motionTokens.duration.standard,
                        ease: enter,
                        delay: reduced ? 0 : 0.04 + index * motionTokens.stagger.item,
                      },
                    } as const
                    return (
                      <motion.li
                        key={item.value}
                        className="border-b border-line-soft"
                        {...rowMotion}
                      >
                        {group ? (
                          <>
                            <button
                              type="button"
                              className={sheetRow}
                              data-current={isCurrent ? '' : undefined}
                              aria-expanded={isExpanded}
                              aria-controls={`${id}-group-${item.value}`}
                              onClick={() => setExpanded(isExpanded ? null : item.value)}
                            >
                              <span>{item.label}</span>
                              <ChevronDown
                                className={cn(
                                  'text-ink-3 transition-transform duration-standard ease-standard motion-reduce:transition-none',
                                  isExpanded && 'rotate-180',
                                )}
                                size={18}
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            </button>
                            <AnimatePresence initial={false}>
                              {isExpanded && (
                                <motion.div
                                  key="group"
                                  id={`${id}-group-${item.value}`}
                                  className="overflow-hidden"
                                  initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                                  animate={
                                    reduced ? { opacity: 1 } : { height: 'auto', opacity: 1 }
                                  }
                                  exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                                  transition={
                                    reduced
                                      ? { duration: 0 }
                                      : {
                                          height: motionTokens.spring.smooth,
                                          opacity: { duration: motionTokens.duration.fast },
                                        }
                                  }
                                >
                                  <ul className="grid pb-3">
                                    {item.links!.map((link) => (
                                      <li key={link.label}>
                                        <Destination
                                          link={link}
                                          className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-[12px] bg-transparent px-2 text-left text-sm/[inherit] text-ink-2 no-underline active:bg-hover active:text-ink"
                                          onChoose={() =>
                                            choose(
                                              {
                                                label: link.label,
                                                href: link.href,
                                                section: item.value,
                                              },
                                              item.value,
                                            )
                                          }
                                        >
                                          {link.icon}
                                          <span>{link.label}</span>
                                        </Destination>
                                      </li>
                                    ))}
                                  </ul>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </>
                        ) : (
                          <Destination
                            link={item}
                            className={sheetRow}
                            data-current={isCurrent ? '' : undefined}
                            aria-current={isCurrent ? 'page' : undefined}
                            onChoose={() =>
                              choose(
                                { label: item.label, href: item.href, section: item.value },
                                item.value,
                              )
                            }
                          >
                            <span>{item.label}</span>
                            {isCurrent && (
                              <span
                                className="size-1.5 rounded-full bg-accent"
                                aria-hidden="true"
                              />
                            )}
                          </Destination>
                        )}
                      </motion.li>
                    )
                  })}
                </ul>
                {(secondaryAction || primaryAction) && (
                  <motion.div
                    className="mt-5 grid grid-cols-2 gap-2"
                    initial={reduced ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: motionTokens.duration.standard,
                      ease: enter,
                      delay: reduced ? 0 : 0.04 + items.length * motionTokens.stagger.item,
                    }}
                  >
                    {secondaryAction && actionNode(secondaryAction, 'secondary', 'border-line')}
                    {primaryAction && actionNode(primaryAction, 'primary')}
                  </motion.div>
                )}
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  )
})

SiteHeader.displayName = 'SiteHeader'

const variantOptions = [
  { value: 'mega', label: 'Mega menu' },
  { value: 'simple', label: 'Simple' },
  { value: 'centered', label: 'Centered' },
]
const pageLabels: Record<string, string> = {
  library: 'Library',
  guides: 'Guides',
  registry: 'Registry',
  brand: 'Brand book',
}

/** Preview: the header inside a small scrolling page, with a switch between its three layouts. */
export function SiteHeaderBlock({ variant: initial = 'mega' }: { variant?: SiteHeaderVariant }) {
  const [variant, setVariant] = useState<SiteHeaderVariant>(initial)
  const [current, setCurrent] = useState('library')
  const [last, setLast] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  return (
    <div className="grid w-full justify-items-center gap-4">
      <SegmentedControl
        label="Header layout"
        options={variantOptions}
        value={variant}
        onValueChange={(value) => setVariant(value as SiteHeaderVariant)}
      />
      <div
        className="@container relative h-[520px] w-full overflow-y-auto overscroll-contain rounded-[20px] border border-line bg-page [--site-header-sheet-max:calc(520px-67px)]"
        ref={scrollRef}
      >
        <SiteHeader
          variant={variant}
          current={current}
          onCurrentChange={setCurrent}
          onNavigate={(destination) => setLast(destination.label)}
          scrollContainer={scrollRef}
          secondaryAction={{ label: 'Install', onClick: () => setLast('Install') }}
          primaryAction={{
            label: 'Browse components',
            onClick: () => setLast('Browse components'),
          }}
        />
        <div className="-mt-[65px]">
          <div className="grid justify-items-center gap-3 bg-(image:--gradient-soft) px-6 pt-32 pb-18 text-center @max-[520px]:px-4 @max-[520px]:pt-28 @max-[520px]:pb-14">
            <h2 className="font-display text-3xl leading-display font-medium tracking-display">
              {pageLabels[current] ?? 'Iris UI'}
            </h2>
            <p className="sr-only" aria-live="polite">
              {last ? `Opened ${last}` : ''}
            </p>
          </div>
          <div className="grid gap-3 p-6" aria-hidden="true">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="grid grid-cols-3 gap-3 @max-[520px]:grid-cols-1">
                {[0, 1, 2].map((cell) => (
                  <span
                    key={cell}
                    className={cn(
                      'h-30 rounded-[16px] bg-hover',
                      cell > 0 && '@max-[520px]:hidden',
                    )}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default SiteHeaderBlock
