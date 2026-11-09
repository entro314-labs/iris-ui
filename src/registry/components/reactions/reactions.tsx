'use client'

import { Popover as PopoverPrimitive } from '@base-ui/react/popover'
import { Check, SmilePlus, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import {
  AnimatePresence,
  LayoutGroup,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react'
import type {
  AnimationPlaybackControls,
  TargetAndTransition,
  Transition,
  Variants,
} from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent, RefObject } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

/* Compact pills: an icon and a tabular count. The viewer's own reactions take the accent and a filled glyph, so the state never
   rests on colour alone. Pill and add button share one shape; a hovered or focused one rises above its neighbours for its tip. */
const chipClass =
  'group/pill relative m-0 inline-flex h-8 flex-none cursor-pointer touch-manipulation items-center rounded-button border border-line bg-surface text-ink-2 [-webkit-tap-highlight-color:transparent] transition-[background-color,border-color,color] duration-fast ease-standard hover:z-2 hover:border-line-strong hover:bg-hover hover:text-ink focus-visible:z-2 motion-reduce:transition-none'
const pillClass = cn(
  chipClass,
  'gap-1.5 pr-[11px] pl-[9px] text-sm leading-none font-medium tracking-body tabular-nums active:bg-hover aria-pressed:border-[color-mix(in_oklab,var(--accent)_45%,var(--line))] aria-pressed:bg-accent-tint aria-pressed:text-accent-ink aria-pressed:hover:border-[color-mix(in_oklab,var(--accent)_65%,var(--line))] aria-pressed:hover:bg-[color-mix(in_oklab,var(--accent)_17%,var(--surface))] aria-pressed:hover:text-accent-ink aria-pressed:active:bg-[color-mix(in_oklab,var(--accent)_18%,var(--surface))]',
)
/* The add button anchors the picker, so it answers a press with colour and never scales. */
const addClass = cn(
  chipClass,
  'w-[38px] justify-center p-0 text-ink-3 active:bg-hover active:text-ink data-popup-open:border-line-strong data-popup-open:bg-hover data-popup-open:text-ink',
)
/* The label appears after a short hover (or keyboard focus on a pill). It floats, so it earns a quiet shadow. */
const tipClass =
  'pointer-events-none absolute bottom-[calc(100%+8px)] left-1/2 z-1 rounded-full border border-tooltip-border bg-tooltip-bg px-[9px] py-[5px] text-xs leading-tight font-normal tracking-body whitespace-nowrap text-tooltip-fg opacity-0 shadow-raised transform-[translate(-50%,3px)] [transition:opacity_var(--duration-instant)_var(--ease-standard),transform_var(--duration-fast)_var(--ease-standard)] group-hover/pill:opacity-100 group-hover/pill:transform-[translate(-50%,0)] group-hover/pill:delay-(--duration-considered) motion-reduce:transition-none'
const pillTipClass = cn(
  tipClass,
  'group-focus-visible/pill:transform-[translate(-50%,0)] group-focus-visible/pill:opacity-100 group-focus-visible/pill:delay-(--duration-fast)',
)
/* Chosen options carry a ring as well as the tint, so they never read as the hover highlight. */
const optionClass =
  'relative grid size-10 flex-none cursor-pointer place-items-center rounded-button border-0 bg-transparent p-0 text-ink-2 [-webkit-tap-highlight-color:transparent] transition-[color,background-color] duration-fast ease-standard hover:text-ink aria-pressed:bg-accent-tint aria-pressed:text-accent-ink aria-pressed:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--accent)_45%,transparent)] aria-pressed:hover:text-accent-ink aria-pressed:[&_svg]:fill-[color-mix(in_oklab,currentColor_22%,transparent)] motion-reduce:transition-none'
const glyphGridClass = 'grid size-4 flex-none place-items-center'

/**
 * A reaction bar for comments, posts, and release notes. Each pill shows one reaction and how many
 * people chose it; the viewer's own reactions carry the accent. Tapping a pill adds or removes the
 * viewer's reaction, and the add button opens a compact picker that grows from it. Use it for quick
 * acknowledgement; when people need to say something specific, give them a reply field instead.
 */
export interface ReactionOption {
  id: string
  label: string
  icon: LucideIcon
}
export interface Reaction {
  id: string
  count: number
  reacted: boolean
}
export interface ReactionsProps {
  /** Every reaction the picker offers, in picker order. */
  options: ReactionOption[]
  /**
   * Controlled reactions. Pills keep this order, and a reaction whose count reaches zero leaves the
   * bar.
   */
  value?: Reaction[]
  defaultValue?: Reaction[]
  /** Called with the next reactions and the change that produced them. */
  onValueChange?: (next: Reaction[], change: { id: string; reacted: boolean }) => void
  /** Accessible name for the bar. */
  label?: string
  className?: string
}

const enter = [...motionTokens.ease.enter] as [number, number, number, number]
const standard = [...motionTokens.ease.standard] as [number, number, number, number]
const blur = (px: number) => `blur(${px}px)`
const noop = () => () => {}

/**
 * Reduced motion only counts after hydration, so the server and the first client render always
 * agree.
 */
function useReduced() {
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  )
  const reduced = useReducedMotion() ?? false
  return hydrated && reduced
}

/**
 * Follows the natural size of `content`: after `key` changes the size springs to it; any other
 * resize (a late font, a reflow) jumps, so nothing wobbles on load.
 */
function useFollowSize(
  content: RefObject<HTMLElement | null>,
  axis: 'width' | 'height',
  key: string,
  reduced: boolean,
  transition: Transition,
) {
  const size = useMotionValue<number | 'auto'>('auto')
  const lastKey = useRef(key),
    armedUntil = useRef(0)
  useLayoutEffect(() => {
    if (lastKey.current === key) return
    lastKey.current = key
    armedUntil.current = performance.now() + 700
  }, [key])
  useEffect(() => {
    const node = content.current
    if (!node || typeof ResizeObserver === 'undefined') return
    let measured = false
    let sizing: AnimationPlaybackControls | undefined
    // Border-box sizes ignore transforms, so a pill that is still scaling in reports its real width.
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const box = entry.borderBoxSize?.[0]
      const next = box
        ? axis === 'width'
          ? box.inlineSize
          : box.blockSize
        : axis === 'width'
          ? node.offsetWidth
          : node.offsetHeight
      sizing?.stop()
      if (!measured || reduced || performance.now() > armedUntil.current) {
        measured = true
        size.jump(next)
        return
      }
      sizing = animate(size, next, transition)
    })
    observer.observe(node, { box: 'border-box' })
    return () => {
      observer.disconnect()
      sizing?.stop()
    }
  }, [axis, content, reduced, size, transition])
  return size
}

/**
 * Digits roll in the direction the count moved: up and out when it grows, down when it shrinks.
 * Only the digits that change move.
 */
const digitMotion: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: `${direction * 0.55}em`,
    filter: blur(motionTokens.blur.subtle),
  }),
  center: { opacity: 1, y: '0em', filter: blur(0) },
  exit: (direction: number) => ({
    opacity: 0,
    y: `${direction * -0.55}em`,
    filter: blur(motionTokens.blur.subtle),
    transition: { duration: motionTokens.duration.fast, ease: standard },
  }),
}
const digitStill: Variants = {
  enter: { opacity: 1 },
  center: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: 0 } },
}
const digitTransition = {
  y: motionTokens.spring.snappy,
  opacity: { duration: motionTokens.duration.fast, ease: enter },
  filter: { duration: motionTokens.duration.fast, ease: enter },
}

function RollingCount({ value, reduced }: { value: number; reduced: boolean }) {
  const [roll, setRoll] = useState({ value, direction: 1 })
  if (roll.value !== value) setRoll({ value, direction: value > roll.value ? 1 : -1 })
  const row = useRef<HTMLSpanElement>(null)
  const text = String(value)
  const width = useFollowSize(row, 'width', text, reduced, motionTokens.spring.morph)
  return (
    <motion.span className="inline-flex min-w-0" style={{ width }} aria-hidden="true">
      <span ref={row} className="relative inline-flex w-max">
        <AnimatePresence mode="popLayout" initial={false} custom={roll.direction}>
          {text.split('').map((digit, index) => (
            <motion.span
              key={`${text.length - index}:${digit}`}
              className="inline-block"
              custom={roll.direction}
              variants={reduced ? digitStill : digitMotion}
              initial="enter"
              animate="center"
              exit="exit"
              transition={reduced ? { duration: 0 } : digitTransition}
            >
              {digit}
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </motion.span>
  )
}

/**
 * An impulse rather than a keyframe: the icon starts at rest with velocity, overshoots, and
 * settles. A quick second tap adds to the motion instead of restarting it.
 */
const kick = { type: 'spring', stiffness: 420, damping: 39 } as const

function KickIcon({
  icon: Icon,
  pop,
  reduced,
}: {
  icon: LucideIcon
  pop: number
  reduced: boolean
}) {
  const scale = useMotionValue(1),
    rotate = useMotionValue(0)
  const seen = useRef(0)
  useEffect(() => {
    if (pop <= seen.current) return
    seen.current = pop
    if (reduced) return
    animate(scale, 1, { ...kick, velocity: scale.getVelocity() + 11 })
    animate(rotate, 0, { ...kick, velocity: rotate.getVelocity() - 420 })
  }, [pop, reduced, rotate, scale])
  useEffect(
    () => () => {
      scale.stop()
      rotate.stop()
    },
    [rotate, scale],
  )
  return (
    <motion.span
      className={cn(
        glyphGridClass,
        'group-aria-pressed/pill:[&_svg]:fill-[color-mix(in_oklab,currentColor_22%,transparent)]',
      )}
      style={{ scale, rotate }}
      aria-hidden="true"
    >
      <Icon size={16} strokeWidth={1.75} />
    </motion.span>
  )
}

const rest: TargetAndTransition = { opacity: 1, scale: 1, y: 0, filter: blur(0) }
const fadeIn: TargetAndTransition = { opacity: 0 }
const fadeOut: TargetAndTransition = {
  opacity: 0,
  transition: { duration: motionTokens.duration.instant },
}
const pillIn: TargetAndTransition = { opacity: 0, scale: 0.5, filter: blur(motionTokens.blur.soft) }
const pillOut: TargetAndTransition = {
  opacity: 0,
  scale: 0.6,
  filter: blur(motionTokens.blur.subtle),
  transition: { duration: motionTokens.duration.fast, ease: standard },
}
const pillTransition = {
  layout: motionTokens.spring.morph,
  scale: motionTokens.spring.snappy,
  opacity: { duration: motionTokens.duration.fast, ease: enter },
  filter: { duration: motionTokens.duration.fast, ease: enter },
}
const iconIn: TargetAndTransition = {
  opacity: 0,
  scale: 0.6,
  filter: blur(motionTokens.blur.subtle),
}
const iconOut: TargetAndTransition = {
  ...iconIn,
  transition: { duration: motionTokens.duration.fast, ease: standard },
}
const iconEnter = {
  ...motionTokens.spring.snappy,
  opacity: { duration: motionTokens.duration.fast, ease: enter },
  filter: { duration: motionTokens.duration.fast, ease: enter },
}
const textIn: TargetAndTransition = { opacity: 0, y: '0.3em', filter: blur(motionTokens.blur.soft) }
const textOut: TargetAndTransition = {
  opacity: 0,
  y: '-0.3em',
  filter: blur(motionTokens.blur.subtle),
  transition: { duration: motionTokens.duration.fast, ease: standard },
}

/**
 * The tray of every option. A shared highlight glides to the hovered or focused option, and a
 * caption names it, so an icon never has to explain itself.
 */
function Picker({
  options,
  reacted,
  reduced,
  onPick,
}: {
  options: ReactionOption[]
  reacted: Set<string>
  reduced: boolean
  onPick: (id: string) => void
}) {
  const [focusIndex, setFocusIndex] = useState(0)
  const [hovered, setHovered] = useState<number | null>(null)
  const active = Math.min(hovered ?? focusIndex, options.length - 1)
  const buttons = useRef<Array<HTMLButtonElement | null>>([])
  const x = useMotionValue(0)
  const placed = useRef(false)
  useLayoutEffect(() => {
    const target = buttons.current[active]?.offsetLeft ?? 0
    if (!placed.current || reduced) {
      placed.current = true
      x.jump(target)
      return
    }
    // A new target retargets the running spring and keeps its velocity, so a fast sweep glides instead of stepping.
    animate(x, target, motionTokens.spring.morph)
  }, [active, reduced, x])
  useEffect(() => () => x.stop(), [x])

  function onKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
    }
    const count = options.length
    const next =
      event.key in steps
        ? (focusIndex + steps[event.key]! + count) % count
        : event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? count - 1
            : -1
    if (next < 0) return
    event.preventDefault()
    setHovered(null)
    setFocusIndex(next)
    buttons.current[next]?.focus()
  }

  const option = options[active]
  const chosen = option ? reacted.has(option.id) : false
  return (
    <>
      {/* oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- toolbar pattern: focus moves between the options with a roving tabindex, so the container itself is not a tab stop */}
      <div
        className="relative isolate flex gap-0.5"
        role="toolbar"
        aria-label="Reactions"
        aria-orientation="horizontal"
        onKeyDown={onKeyDown}
        onPointerLeave={() => setHovered(null)}
      >
        <motion.span
          className="absolute top-0 left-0 -z-1 size-10 rounded-button bg-hover"
          style={{ x }}
          aria-hidden="true"
        />
        {options.map((item, index) => {
          const Icon = item.icon
          const lit = index === active
          return (
            <motion.button
              key={item.id}
              ref={(node) => {
                buttons.current[index] = node
              }}
              type="button"
              className={optionClass}
              aria-label={item.label}
              aria-pressed={reacted.has(item.id)}
              tabIndex={index === focusIndex ? 0 : -1}
              onFocus={() => setFocusIndex(index)}
              onPointerMove={(event) => {
                if (event.pointerType === 'mouse' && hovered !== index) setHovered(index)
              }}
              onClick={() => onPick(item.id)}
              initial={reduced ? fadeIn : iconIn}
              animate={rest}
              transition={
                reduced
                  ? { duration: motionTokens.duration.fast }
                  : {
                      ...iconEnter,
                      delay: 0.04 + index * motionTokens.stagger.item,
                      opacity: {
                        ...iconEnter.opacity,
                        delay: 0.04 + index * motionTokens.stagger.item,
                      },
                      filter: {
                        ...iconEnter.filter,
                        delay: 0.04 + index * motionTokens.stagger.item,
                      },
                    }
              }
            >
              <motion.span
                className="grid place-items-center"
                animate={{ scale: lit && !reduced ? 1.14 : 1, y: lit && !reduced ? -1 : 0 }}
                transition={motionTokens.spring.snappy}
              >
                <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              </motion.span>
            </motion.button>
          )
        })}
      </div>
      <div
        className="relative flex h-[22px] items-center justify-center text-xs leading-none text-ink-2"
        aria-hidden="true"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {option && (
            <motion.span
              key={`${option.id}:${chosen}`}
              className="inline-flex items-center gap-1 whitespace-nowrap"
              initial={reduced ? fadeIn : textIn}
              animate={rest}
              exit={reduced ? fadeOut : textOut}
              transition={{
                duration: reduced ? motionTokens.duration.fast : motionTokens.duration.standard,
                ease: enter,
              }}
            >
              {chosen && <Check size={12} strokeWidth={2} />}
              {option.label}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </>
  )
}

const DEFAULT_DEFAULT_VALUE: NonNullable<ReactionsProps['defaultValue']> = []

export function Reactions({
  options,
  value,
  defaultValue = DEFAULT_DEFAULT_VALUE,
  onValueChange,
  label = 'Reactions',
  className,
}: ReactionsProps) {
  const reduced = useReduced()
  const groupId = useId()
  const [own, setOwn] = useState(defaultValue)
  const list = value ?? own
  const [pops, setPops] = useState<Record<string, number>>({})
  const [announcement, setAnnouncement] = useState('')
  const [open, setOpen] = useState(false)
  const bar = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const refocus = useRef<string | null>(null)
  const byId = new Map(options.map((option) => [option.id, option]))
  const shown = list.filter((reaction) => reaction.count > 0 && byId.has(reaction.id))
  const reacted = new Set(
    shown.filter((reaction) => reaction.reacted).map((reaction) => reaction.id),
  )
  // Wrapping onto a new row changes the bar's height; the height follows on a spring instead of shoving the content below.
  const height = useFollowSize(
    bar,
    'height',
    shown.map((reaction) => `${reaction.id}${reaction.count}`).join(),
    reduced,
    motionTokens.spring.smooth,
  )

  // A pill that leaves while focused hands focus to its neighbour, or to the add button, so keyboard users never fall back to the page.
  useLayoutEffect(() => {
    const target = refocus.current
    if (!target) return
    refocus.current = null
    const next =
      target === 'add'
        ? trigger.current
        : bar.current?.querySelector<HTMLElement>(`[data-reaction="${CSS.escape(target)}"]`)
    next?.focus()
  })

  function toggle(id: string) {
    const option = byId.get(id)
    if (!option) return
    const current = shown.find((reaction) => reaction.id === id)
    const add = !current?.reacted
    const count = Math.max(0, (current?.count ?? 0) + (add ? 1 : -1))
    const next = current
      ? list
          .map((reaction) => (reaction.id === id ? { ...reaction, count, reacted: add } : reaction))
          .filter((reaction) => reaction.count > 0)
      : [...list.filter((reaction) => reaction.id !== id), { id, count: 1, reacted: true }]
    if (count === 0) {
      const pill = bar.current?.querySelector(`[data-reaction="${CSS.escape(id)}"]`)
      if (pill && pill === document.activeElement) {
        const index = shown.findIndex((reaction) => reaction.id === id)
        refocus.current = shown[index + 1]?.id ?? shown[index - 1]?.id ?? 'add'
      }
    }
    if (add) setPops((previous) => ({ ...previous, [id]: (previous[id] ?? 0) + 1 }))
    if (value === undefined) setOwn(next)
    setAnnouncement(
      add
        ? `Added ${option.label}. ${count} ${count === 1 ? 'reaction' : 'reactions'}.`
        : count
          ? `Removed ${option.label}. ${count} ${count === 1 ? 'reaction' : 'reactions'}.`
          : `Removed ${option.label}.`,
    )
    onValueChange?.(next, { id, reacted: add })
  }

  function pick(id: string) {
    setOpen(false)
    trigger.current?.focus()
    toggle(id)
  }

  return (
    <motion.div className={cn('relative min-w-0', className)} style={{ height }}>
      <div
        ref={bar}
        className="relative flex flex-wrap items-center gap-x-1.5 gap-y-2"
        role="group"
        aria-label={label}
      >
        <LayoutGroup id={groupId}>
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((reaction) => {
              const option = byId.get(reaction.id)!
              const noun = reaction.count === 1 ? 'reaction' : 'reactions'
              return (
                <motion.button
                  key={reaction.id}
                  layout="position"
                  type="button"
                  className={pillClass}
                  data-reaction={reaction.id}
                  aria-pressed={reaction.reacted}
                  aria-label={`${option.label}, ${reaction.count} ${noun}${reaction.reacted ? ', including yours' : ''}`}
                  onClick={() => toggle(reaction.id)}
                  initial={reduced ? fadeIn : pillIn}
                  animate={rest}
                  exit={reduced ? fadeOut : pillOut}
                  whileTap={{ scale: reduced ? 1 : 0.97 }}
                  transition={
                    reduced
                      ? { duration: motionTokens.duration.fast, layout: { duration: 0 } }
                      : pillTransition
                  }
                >
                  <KickIcon icon={option.icon} pop={pops[reaction.id] ?? 0} reduced={reduced} />
                  <RollingCount value={reaction.count} reduced={reduced} />
                  <span className={pillTipClass} aria-hidden="true">
                    {option.label}
                  </span>
                </motion.button>
              )
            })}
          </AnimatePresence>
          <PopoverPrimitive.Root
            open={open}
            onOpenChange={(next, details) => {
              setOpen(next)
              // Focus returns by hand: at once after a pick or Escape, and not at all when people click away.
              if (!next && details.reason === 'escape-key') trigger.current?.focus()
            }}
          >
            {/* The add button anchors the picker, so it answers a press with colour and never scales. */}
            <PopoverPrimitive.Trigger
              render={
                <motion.button
                  ref={trigger}
                  layout="position"
                  transition={
                    reduced ? { layout: { duration: 0 } } : { layout: motionTokens.spring.morph }
                  }
                  type="button"
                  className={addClass}
                  aria-label="Add reaction"
                />
              }
            >
              <span className={glyphGridClass} aria-hidden="true">
                <AnimatePresence initial={false}>
                  <motion.span
                    key={open ? 'close' : 'add'}
                    className="grid place-items-center [grid-area:1/1]"
                    initial={reduced ? fadeIn : iconIn}
                    animate={rest}
                    exit={reduced ? fadeOut : iconOut}
                    transition={reduced ? { duration: motionTokens.duration.fast } : iconEnter}
                  >
                    {open ? (
                      <X size={16} strokeWidth={1.75} />
                    ) : (
                      <SmilePlus size={16} strokeWidth={1.75} />
                    )}
                  </motion.span>
                </AnimatePresence>
              </span>
              {!open && (
                <span className={tipClass} aria-hidden="true">
                  Add reaction
                </span>
              )}
            </PopoverPrimitive.Trigger>
            <AnimatePresence>
              {open && (
                <PopoverPrimitive.Portal keepMounted>
                  {/* Base UI places the transform origin on the trigger's centre once the tray shifts to stay on screen, so it grows out of the button either way. */}
                  <PopoverPrimitive.Positioner
                    className="isolate z-60"
                    side="top"
                    align="center"
                    sideOffset={8}
                    collisionPadding={12}
                  >
                    <PopoverPrimitive.Popup
                      aria-label="Add a reaction"
                      finalFocus={false}
                      className="grid origin-(--transform-origin) gap-0.5 rounded-panel border border-line bg-surface p-[5px] font-body tracking-body text-ink shadow-floating outline-none data-closed:pointer-events-none"
                      render={
                        <motion.div
                          initial={
                            reduced
                              ? fadeIn
                              : { opacity: 0, scale: 0.5, filter: blur(motionTokens.blur.soft) }
                          }
                          animate={rest}
                          exit={
                            reduced
                              ? fadeOut
                              : {
                                  opacity: 0,
                                  scale: 0.9,
                                  filter: blur(motionTokens.blur.subtle),
                                  transition: {
                                    duration: motionTokens.duration.fast,
                                    ease: standard,
                                  },
                                }
                          }
                          transition={
                            reduced
                              ? { duration: motionTokens.duration.fast }
                              : {
                                  scale: motionTokens.spring.snappy,
                                  opacity: { duration: motionTokens.duration.fast, ease: standard },
                                  filter: { duration: motionTokens.duration.fast, ease: enter },
                                }
                          }
                        />
                      }
                    >
                      <Picker options={options} reacted={reacted} reduced={reduced} onPick={pick} />
                    </PopoverPrimitive.Popup>
                  </PopoverPrimitive.Positioner>
                </PopoverPrimitive.Portal>
              )}
            </AnimatePresence>
          </PopoverPrimitive.Root>
        </LayoutGroup>
      </div>
      <output
        className="absolute size-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]"
        aria-live="polite"
      >
        {announcement}
      </output>
    </motion.div>
  )
}

export default Reactions
