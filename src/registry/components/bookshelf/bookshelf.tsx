'use client'

import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react'
import type { MotionValue } from 'motion/react'
import { createContext, use, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { CSSProperties, HTMLAttributes, ReactNode, RefObject } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

const OPEN_ANGLE = 90
const LIFT_DISTANCE = 8
const { visualDuration, bounce } = motionTokens.spring.smooth
const SPRING = { visualDuration, bounce }

type CSSVariables = CSSProperties & Record<`--${string}`, string | number>

function toRadians(deg: number) {
  return (deg * Math.PI) / 180
}

/**
 * The projected width of a book turned by `deg`: its spine foreshortens while its cover comes into
 * view, so the neighbours move aside by exactly the space the turned book takes.
 */
function getItemWidth(deg: number, spineWidth: number, coverWidth: number) {
  const rad = toRadians(deg)
  return spineWidth * Math.cos(rad) + coverWidth * Math.sin(rad)
}

/**
 * The book pivots on the edge between spine and cover, then shifts left so the turned spine starts
 * at the item's left edge instead of leaving a gap.
 */
function getBookTransform(deg: number, spineWidth: number) {
  const shift = spineWidth * (Math.cos(toRadians(deg)) - 1)
  return `perspective(1200px) translateX(${shift}px) rotateY(${-deg}deg)`
}

interface BookshelfContextValue {
  openValue: string | null
  instant: boolean
  toggle: (value: string, fromKeyboard: boolean) => void
}

const BookshelfContext = createContext<BookshelfContextValue | null>(null)

function useBookshelf() {
  const context = use(BookshelfContext)
  if (!context) throw new Error('Bookshelf parts must be used within <Bookshelf>')
  return context
}

interface BookshelfItemContextValue {
  value: string
  open: boolean
  angle: MotionValue<number>
  spineWidth: number
}

const BookshelfItemContext = createContext<BookshelfItemContextValue | null>(null)

function useBookshelfItem() {
  const context = use(BookshelfItemContext)
  if (!context) throw new Error('BookshelfItem parts must be used within <BookshelfItem>')
  return context
}

export interface BookshelfProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue'> {
  /** The open book. At most one book is open at a time. */
  value?: string | null
  /** The book open on first render, when `value` is not controlled. */
  defaultValue?: string | null
  /** Called when a book opens or closes, with `null` when none is open. */
  onValueChange?: (value: string | null) => void
}

/**
 * A row of books standing on their spines. Choosing one turns it to show its cover and pushes its
 * neighbours aside; choosing it again, or Escape, puts it back. One book is open at a time.
 */
export function Bookshelf({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  className,
  onKeyDown,
  ...props
}: BookshelfProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue)
  // Keyboard changes can repeat faster than a turn, so they snap instead of animating.
  const [instant, setInstant] = useState(false)

  const isControlled = valueProp !== undefined
  const openValue = isControlled ? valueProp : uncontrolledValue

  const setOpenValue = useCallback(
    (next: string | null, fromKeyboard: boolean) => {
      if (!isControlled) setUncontrolledValue(next)
      setInstant(fromKeyboard)
      onValueChange?.(next)
    },
    [isControlled, onValueChange],
  )

  const toggle = useCallback(
    (value: string, fromKeyboard: boolean) => {
      setOpenValue(openValue === value ? null : value, fromKeyboard)
    },
    [openValue, setOpenValue],
  )

  const context = useMemo<BookshelfContextValue>(
    () => ({ openValue, instant, toggle }),
    [instant, openValue, toggle],
  )

  return (
    <BookshelfContext value={context}>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape delegated from the book buttons inside */}
      <div
        {...props}
        role="group"
        data-slot="bookshelf"
        className={cn('flex items-end justify-center gap-1', className)}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (event.key !== 'Escape' || openValue === null) return
          // Keeps an enclosing dialog open when Escape only closed a book.
          event.stopPropagation()
          setOpenValue(null, true)
        }}
      />
    </BookshelfContext>
  )
}

export interface BookshelfItemProps extends HTMLAttributes<HTMLDivElement> {
  /** Identifies the book for `value`. Generated when omitted. */
  value?: string
  /** Thickness of the spine in pixels: the item's width when closed. */
  spineWidth: number
  /** Width of the cover in pixels: the item's width when open. */
  coverWidth: number
}

/** One book. Set its height with `style` or a class; the width follows the turn. */
export function BookshelfItem({
  value: valueProp,
  spineWidth,
  coverWidth,
  className,
  style,
  ...props
}: BookshelfItemProps) {
  const { openValue, instant } = useBookshelf()
  const generatedValue = useId()
  const value = valueProp ?? generatedValue
  const open = openValue === value

  const itemRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const [initialAngle] = useState(open ? OPEN_ANGLE : 0)
  const angle = useSpring(initialAngle, SPRING)
  const previousOpen = useRef(open)

  useEffect(() => {
    // Only a change of `open` moves the book; `instant` flipping alone must not snap a turn in flight.
    if (previousOpen.current === open) return
    previousOpen.current = open
    const target = open ? OPEN_ANGLE : 0
    if (reduceMotion || instant) angle.jump(target)
    else angle.set(target)
  }, [angle, instant, open, reduceMotion])

  // Written straight to the element: a spring frame must not re-render React.
  useEffect(() => {
    const apply = (deg: number) => {
      if (itemRef.current) {
        itemRef.current.style.width = `${getItemWidth(deg, spineWidth, coverWidth)}px`
      }
    }
    apply(angle.get())
    return angle.on('change', apply)
  }, [angle, coverWidth, spineWidth])

  const itemContext = useMemo(
    () => ({ value, open, angle, spineWidth }),
    [angle, open, spineWidth, value],
  )

  return (
    <BookshelfItemContext value={itemContext}>
      <div
        {...props}
        ref={itemRef}
        data-slot="bookshelf-item"
        data-open={open || undefined}
        className={cn('relative shrink-0', className)}
        style={
          {
            '--bookshelf-spine-width': `${spineWidth}px`,
            '--bookshelf-cover-width': `${coverWidth}px`,
            width: getItemWidth(initialAngle, spineWidth, coverWidth),
            ...style,
          } as CSSVariables
        }
      />
    </BookshelfItemContext>
  )
}

export interface BookshelfTriggerProps extends HTMLAttributes<HTMLButtonElement> {
  /** A `BookshelfSpine` and a `BookshelfCover`. */
  children: ReactNode
}

/** The button that turns the book. It lifts the book on hover and keyboard focus. */
export function BookshelfTrigger({
  className,
  children,
  onClick,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  ...props
}: BookshelfTriggerProps) {
  const { toggle, instant } = useBookshelf()
  const { value, open, angle, spineWidth } = useBookshelfItem()
  const liftRef = useRef<HTMLSpanElement>(null)
  const bookRef = useRef<HTMLSpanElement>(null)
  const [initialAngle] = useState(() => angle.get())

  const reduceMotion = useReducedMotion()
  const [hovered, setHovered] = useState(false)
  const [focusVisible, setFocusVisible] = useState(false)
  // An open book stays raised, so opening it never drops it back down.
  const raised = !reduceMotion && (hovered || focusVisible || open)
  const [initialLift] = useState(open ? 1 : 0)
  // A spring rather than a CSS ease, so the lift can be caught mid-way when the pointer moves on.
  const lift = useSpring(initialLift, SPRING)
  const previousLiftInputs = useRef({ focusVisible, open })

  useEffect(() => {
    const previous = previousLiftInputs.current
    previousLiftInputs.current = { focusVisible, open }
    const fromKeyboard =
      previous.focusVisible !== focusVisible || (previous.open !== open && instant)
    const target = raised ? 1 : 0
    if (fromKeyboard || reduceMotion) lift.jump(target)
    else lift.set(target)
  }, [focusVisible, instant, lift, open, raised, reduceMotion])

  useEffect(() => {
    const apply = (amount: number) => {
      if (liftRef.current) {
        liftRef.current.style.transform = `translateY(${-amount * LIFT_DISTANCE}px)`
      }
    }
    apply(lift.get())
    return lift.on('change', apply)
  }, [lift])

  useEffect(() => {
    const apply = (deg: number) => {
      if (bookRef.current) bookRef.current.style.transform = getBookTransform(deg, spineWidth)
    }
    apply(angle.get())
    return angle.on('change', apply)
  }, [angle, spineWidth])

  useReducedMotionFade(bookRef, open)

  return (
    <button
      {...props}
      type="button"
      aria-expanded={open}
      data-slot="bookshelf-trigger"
      className={cn(
        'relative block size-full cursor-pointer rounded-chip focus-visible:[--focus-outline-offset:3px]',
        className,
      )}
      // `detail` is 0 when Enter or Space fired the click.
      onClick={(event) => {
        onClick?.(event)
        toggle(value, event.detail === 0)
      }}
      onPointerEnter={(event) => {
        onPointerEnter?.(event)
        if (event.pointerType === 'mouse') setHovered(true)
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        setHovered(false)
      }}
      onFocus={(event) => {
        onFocus?.(event)
        setFocusVisible(event.currentTarget.matches(':focus-visible'))
      }}
      onBlur={(event) => {
        onBlur?.(event)
        setFocusVisible(false)
      }}
    >
      {/* The inner span lifts, not the button, so the hit area stays under the pointer and the
          hover cannot flicker. */}
      <span
        ref={liftRef}
        data-slot="bookshelf-lift"
        className="absolute inset-0"
        style={{ transform: `translateY(${-initialLift * LIFT_DISTANCE}px)` }}
      >
        <span
          ref={bookRef}
          data-slot="bookshelf-book"
          className="absolute inset-y-0 left-0 w-(--bookshelf-spine-width) origin-right transform-3d"
          style={{ transform: getBookTransform(initialAngle, spineWidth) }}
        >
          {children}
        </span>
      </span>
    </button>
  )
}

/**
 * Reduced motion snaps the book without turning it, so a short fade keeps the change legible
 * without movement.
 */
function useReducedMotionFade(ref: RefObject<HTMLElement | null>, open: boolean) {
  const reduceMotion = useReducedMotion()
  const previousOpen = useRef(open)

  useEffect(() => {
    if (previousOpen.current === open) return
    previousOpen.current = open
    if (reduceMotion) {
      ref.current?.animate(
        { opacity: [0, 1] },
        { duration: motionTokens.duration.fast * 1000, easing: 'ease' },
      )
    }
  }, [open, reduceMotion, ref])
}

/**
 * A shade over a face of the book, darkest when that face is turned furthest from the viewer: it
 * follows the turn itself, so it needs no reduced-motion path of its own.
 */
function Shade({ face }: { face: 'spine' | 'cover' }) {
  const { angle } = useBookshelfItem()
  const opacity = useTransform(angle, (deg) =>
    face === 'spine' ? 0.45 * Math.sin(toRadians(deg)) : 0.6 * Math.cos(toRadians(deg)),
  )
  return (
    <motion.span
      aria-hidden="true"
      // tokens-allow: the turning book's shading is a black light falloff in both themes
      className="pointer-events-none absolute inset-0 bg-black"
      style={{ opacity }}
    />
  )
}

/** The spine: what the shelf shows while the book is closed. It names the book. */
export function BookshelfSpine({ className, children, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      {...props}
      data-slot="bookshelf-spine"
      className={cn('absolute inset-0 overflow-hidden', className)}
    >
      {children}
      <Shade face="spine" />
    </span>
  )
}

/** The cover, turned to face the viewer while the book is open. */
export function BookshelfCover({ className, children, ...props }: HTMLAttributes<HTMLSpanElement>) {
  const { open } = useBookshelfItem()
  return (
    <span
      {...props}
      data-slot="bookshelf-cover"
      // Hidden from assistive tech while it faces away; the spine names the book.
      inert={!open}
      className={cn(
        'absolute top-0 left-full h-full w-(--bookshelf-cover-width) origin-left rotate-y-90 overflow-hidden',
        className,
      )}
    >
      {children}
      <Shade face="cover" />
    </span>
  )
}

export default Bookshelf
