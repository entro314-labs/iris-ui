'use client'

import { motion, useAnimationControls, useInView, useReducedMotion } from 'motion/react'
import type { TargetAndTransition, Transition } from 'motion/react'
import { Children, createContext, use, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { ComponentProps, HTMLAttributes, ReactNode, RefObject } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

/** A 384 × 240 pocket on the `window` radius, with a thumb notch cut from its top edge. */
const POCKET_PATH =
  'M14 0H140C158 0 164 32 192 32C220 32 226 0 244 0H370A14 14 0 0 1 384 14V226A14 14 0 0 1 370 240H14A14 14 0 0 1 0 226V14A14 14 0 0 1 14 0Z'

/** The stitching, open along the top where the cards go in. */
const STITCH_PATH = 'M10 24V224A6 6 0 0 0 16 230H368A6 6 0 0 0 374 224V24'

// Distances are spacing steps of the stage, matching `h-56` on the card.
const CARD_HEIGHT = 56
const CARD_REVEAL = 9
const PEEK_REVEAL = 4
const PULL_REVEAL = 52

const ENTER_DELAY = 0.12
const ENTER_STAGGER = 0.08
const ENTER_SHINE_DELAY = 0.5

const { spring, duration, ease } = motionTokens
const REDUCED: Transition = { duration: 0 }

/** A slight squash of the pocket as a card leaves it. `null` starts from the current scale. */
const SQUEEZE = {
  scaleX: [null, 1.006, 1],
  scaleY: [null, 0.985, 1],
  transition: { duration: 0.36, times: [0, 0.36, 1], ease: 'easeOut' },
} satisfies TargetAndTransition

/** A percent of the card's own height, so the travel follows the rendered size. */
function getCardY(steps: number) {
  return `${(-steps / CARD_HEIGHT) * 100}%`
}

function getTargetY(index: number, count: number, active: number | null, peek: number | null) {
  if (active !== null) return getCardY(index === active ? PULL_REVEAL : 0)
  // Cards behind the peeked one rise with it, so none of them is covered.
  const peeking = peek !== null && index <= peek
  return getCardY((count - index) * CARD_REVEAL + (peeking ? PEEK_REVEAL : 0))
}

interface WalletContextValue {
  activeIndex: number | null
  peekIndex: number | null
  inView: boolean
  entering: boolean
  pocketControls: ReturnType<typeof useAnimationControls>
  selectCard: (index: number | null) => void
  peekCard: (index: number | null) => void
  finishEntering: () => void
}

const WalletContext = createContext<WalletContextValue | null>(null)

function useWallet() {
  const context = use(WalletContext)
  if (!context) throw new Error('Wallet parts must be used within <Wallet>')
  return context
}

const WalletSlotContext = createContext<{ index: number; count: number } | null>(null)

interface WalletCardContextValue {
  index: number
  active: boolean
  triggerRef: RefObject<HTMLButtonElement | null>
}

const WalletCardContext = createContext<WalletCardContextValue | null>(null)

function useWalletCard() {
  const context = use(WalletCardContext)
  if (!context) throw new Error('WalletCard parts must be used within <WalletCard>')
  return context
}

/**
 * A pocket holding a short stack of cards with their tops showing. Hovering a card raises it a
 * little; choosing its title pulls it out to show its content, and Escape or a click elsewhere puts
 * it back. Everything inside scales with the wallet's width.
 */
export function Wallet({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  const rootRef = useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { once: true, amount: 0.5 })
  const reduced = useReducedMotion()
  const pocketControls = useAnimationControls()

  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [peekIndex, setPeekIndex] = useState<number | null>(null)
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    if (inView && !reduced) void pocketControls.start(SQUEEZE)
  }, [inView, pocketControls, reduced])

  const context = useMemo<WalletContextValue>(
    () => ({
      activeIndex,
      peekIndex,
      inView,
      entering: inView && !entered,
      pocketControls,
      // Any interaction ends the intro, so its stagger never holds a card back.
      selectCard: (index) => {
        setEntered(true)
        setActiveIndex(index)
        // A card that moved away leaves its hover behind under a still pointer.
        setPeekIndex(null)
        if (index !== null && !reduced) void pocketControls.start(SQUEEZE)
      },
      peekCard: (index) => {
        if (reduced) return
        setEntered(true)
        setPeekIndex(index)
      },
      finishEntering: () => setEntered(true),
    }),
    [activeIndex, peekIndex, inView, entered, pocketControls, reduced],
  )

  return (
    <WalletContext value={context}>
      <div
        {...props}
        ref={rootRef}
        data-slot="wallet"
        className={cn('@container w-96 max-w-full select-none', className)}
      >
        {/* Every length inside is a spacing step of this width, so the wallet scales as one. */}
        <div className="relative [--spacing:calc(100cqw/96)]">{children}</div>
      </div>
    </WalletContext>
  )
}

/** The stack of cards, back to front: the last card sits at the front. */
export function WalletCards({
  className,
  children,
  onPointerLeave,
  ...props
}: HTMLAttributes<HTMLUListElement>) {
  const { peekCard } = useWallet()
  const cards = Children.toArray(children)

  return (
    // The height is the headroom a pulled card rises into.
    <ul
      {...props}
      data-slot="wallet-cards"
      className={cn('relative m-0 h-52 list-none p-0', className)}
      onPointerLeave={(event) => {
        onPointerLeave?.(event)
        peekCard(null)
      }}
    >
      {cards.map((card, index) => (
        // The cards are a fixed set in a fixed order, so their position is their identity.
        // oxlint-disable-next-line react/no-array-index-key
        <WalletSlotContext key={index} value={{ index, count: cards.length }}>
          {card}
        </WalletSlotContext>
      ))}
    </ul>
  )
}

export type WalletCardProps = Omit<ComponentProps<typeof motion.li>, 'children'> & {
  children?: ReactNode
}

/** A card in the pocket. Colour it with `style` or a class; it defaults to the surface. */
export function WalletCard({ className, children, onPointerMove, ...props }: WalletCardProps) {
  const slot = use(WalletSlotContext)
  if (!slot) throw new Error('WalletCard must be used within <WalletCards>')

  const { index, count } = slot
  const { activeIndex, peekIndex, inView, entering, selectCard, peekCard, finishEntering } =
    useWallet()
  const reduced = useReducedMotion()
  const triggerRef = useRef<HTMLButtonElement>(null)

  const active = index === activeIndex
  const front = index === count - 1

  useEffect(() => {
    if (!active) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      // The card's content turns inert, which would drop focus to the body.
      const trigger = triggerRef.current
      if (trigger?.closest('li')?.contains(document.activeElement)) trigger.focus()
      selectCard(null)
    }

    function handlePointerDown(event: PointerEvent) {
      const cards = triggerRef.current?.closest('[data-slot="wallet-cards"]')
      const card =
        event.target instanceof Element ? event.target.closest('[data-slot="wallet-card"]') : null
      if (!card || !cards?.contains(card)) selectCard(null)
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [active, selectCard])

  const context = useMemo(() => ({ index, active, triggerRef }), [index, active])

  const transition: Transition = reduced
    ? REDUCED
    : entering
      ? { ...spring.smooth, delay: ENTER_DELAY + index * ENTER_STAGGER }
      : activeIndex === null
        ? spring.snappy
        : spring.smooth

  return (
    <WalletCardContext value={context}>
      <motion.li
        {...props}
        data-slot="wallet-card"
        data-active={active || undefined}
        className={cn(
          // The shadow falls upward, so each card shades the one behind it rather than the pocket.
          // tokens-allow: shade and white edge light on a card the caller colours; no shadow token falls upward
          'absolute inset-x-4 top-full h-56 overflow-hidden rounded-card bg-surface text-ink shadow-[0_-6px_16px_-8px_rgb(0_0_0/0.35),inset_0_1px_0_rgb(255_255_255/0.18)] inset-ring inset-ring-white/10',
          className,
        )}
        initial={false}
        animate={{ y: inView ? getTargetY(index, count, activeIndex, peekIndex) : getCardY(0) }}
        transition={transition}
        onAnimationComplete={() => {
          if (front && entering) finishEntering()
        }}
        // Not pointerenter: a settling card would leave a stale hover under a still pointer.
        onPointerMove={(event) => {
          onPointerMove?.(event)
          if (event.pointerType !== 'touch') peekCard(index)
        }}
      >
        <span
          aria-hidden="true"
          // tokens-allow: white gloss over a card the caller colours
          className="absolute inset-0 bg-linear-160 from-white/15 to-transparent to-45%"
        />
        {children}
        {front ? <WalletCardShine /> : null}
      </motion.li>
    </WalletCardContext>
  )
}

/** One pass of light across the front card when the wallet first comes into view. */
function WalletCardShine() {
  const { inView } = useWallet()
  const reduced = useReducedMotion()
  const controls = useAnimationControls()

  useEffect(() => {
    if (!inView || reduced) return
    void controls.start({
      x: ['-170%', '430%'],
      opacity: [0, 1, 1, 0],
      transition: {
        delay: ENTER_SHINE_DELAY,
        duration: duration.considered * 1.6,
        ease: ease.inOut,
      },
    })
  }, [controls, inView, reduced])

  return (
    <motion.span
      aria-hidden="true"
      // tokens-allow: a white light sweep across a card the caller colours
      className="pointer-events-none absolute inset-y-0 left-0 w-[46%] bg-linear-to-r from-transparent via-white/50 to-transparent"
      initial={{ x: '-170%', skewX: -16, opacity: 0 }}
      animate={controls}
    />
  )
}

/** The row along the card's top edge, the part that shows in the pocket. */
export function WalletCardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      data-slot="wallet-card-header"
      className={cn('flex h-9 items-center justify-between gap-2 px-3.5', className)}
    />
  )
}

export interface WalletCardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  /** The heading's element, so it fits the page outline. */
  as?: 'h2' | 'h3' | 'h4'
}

/**
 * The card's name. It holds the button that pulls the card out, stretched over the whole card, so
 * links and buttons in the content stay outside it.
 */
export function WalletCardTitle({
  as: Heading = 'h3',
  className,
  children,
  ...props
}: WalletCardTitleProps) {
  const { index, active, triggerRef } = useWalletCard()
  const { selectCard, peekCard } = useWallet()

  return (
    <Heading
      {...props}
      data-slot="wallet-card-title"
      className={cn('m-0 min-w-0 text-[3.75cqw] leading-normal font-medium', className)}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={active}
        // The focus ring is drawn on the stretched span, around the whole card.
        className="group/wallet-trigger block max-w-full cursor-pointer truncate [--focus-outline-width:0px]"
        onClick={() => selectCard(active ? null : index)}
        onFocus={(event) => {
          if (event.target.matches(':focus-visible')) peekCard(index)
        }}
        onBlur={() => peekCard(null)}
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-card group-focus-visible/wallet-trigger:outline-2 group-focus-visible/wallet-trigger:-outline-offset-2 group-focus-visible/wallet-trigger:outline-(--focus-outline) group-focus-visible/wallet-trigger:outline-solid"
        />
        {children}
      </button>
    </Heading>
  )
}

/** A short code or kind at the end of the header, such as a number or a level. */
export function WalletCardDescription({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      data-slot="wallet-card-description"
      className={cn(
        'flex shrink-0 items-center gap-1.5 font-mono text-[2.5cqw] leading-none tracking-wider uppercase opacity-75 [&_svg]:size-[3.75cqw]',
        className,
      )}
    />
  )
}

/** What shows once the card is pulled out. It is inert while the card sits in the pocket. */
export function WalletCardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  const { active } = useWalletCard()
  return (
    // Clicks fall through to the trigger, except on links and buttons inside.
    <div
      {...props}
      data-slot="wallet-card-content"
      inert={!active}
      className={cn(
        'pointer-events-none absolute inset-x-3.5 bottom-7 [&_a,&_button]:pointer-events-auto',
        className,
      )}
    />
  )
}

export type WalletPocketProps = Omit<ComponentProps<typeof motion.div>, 'children'> & {
  children?: ReactNode
}

/** The pocket in front of the cards, with a grain, stitching and a thumb notch. */
export function WalletPocket({ className, children, ...props }: WalletPocketProps) {
  const { pocketControls } = useWallet()
  const id = useId()
  const grainId = `${id}-grain`
  const shadeId = `${id}-shade`

  return (
    <motion.div
      {...props}
      data-slot="wallet-pocket"
      className={cn(
        'pointer-events-none relative z-10 h-60 origin-bottom will-change-transform',
        className,
      )}
      animate={pocketControls}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 384 240"
        // tokens-allow: the pocket's shade falls upward onto the cards; no shadow token falls upward
        className="absolute inset-0 size-full overflow-visible drop-shadow-[0_-3px_6px_rgb(0_0_0/0.15)]"
      >
        <defs>
          {/* Lit noise becomes alpha, so the grain takes the fill's colour. */}
          <filter id={grainId} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="3" seed="7" />
            {/* tokens-allow: white light only sets the grain's luminance; the next matrix turns it into alpha */}
            <feDiffuseLighting surfaceScale="0.6" lightingColor="#fff">
              <feDistantLight azimuth="235" elevation="55" />
            </feDiffuseLighting>
            <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 0 0 0 1" />
            <feComposite in="SourceGraphic" operator="in" />
          </filter>
          <linearGradient id={shadeId} x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="white" stopOpacity="0.1" />
            <stop offset="0.3" stopColor="white" stopOpacity="0" />
            <stop offset="1" stopColor="black" stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Only the pocket shape blocks the cards, so the notch stays clickable. */}
        <path d={POCKET_PATH} className="pointer-events-auto fill-surface" />
        <path d={POCKET_PATH} filter={`url(#${grainId})`} className="fill-ink opacity-15" />
        <path d={POCKET_PATH} fill={`url(#${shadeId})`} />
        <path d={POCKET_PATH} className="fill-none stroke-line" vectorEffect="non-scaling-stroke" />
        <path d={STITCH_PATH} fill="none" strokeWidth={2} className="stroke-ink/10" />
        <path
          d={STITCH_PATH}
          fill="none"
          strokeWidth={1.5}
          strokeDasharray="5 5"
          strokeLinecap="round"
          className="stroke-ink/25"
        />
      </svg>
      {children}
    </motion.div>
  )
}

/** A name or mark on the pocket's front, in its lower left. */
export function WalletLabel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      data-slot="wallet-label"
      className={cn(
        'absolute bottom-7 left-7 flex items-center gap-2 text-[5.25cqw] leading-none font-medium text-ink-2 [&_svg]:h-[4.5cqw] [&_svg]:w-auto',
        className,
      )}
    />
  )
}

export default Wallet
