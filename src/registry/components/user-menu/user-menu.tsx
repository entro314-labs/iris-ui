'use client'

import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  LogOut,
  Monitor,
  Moon,
  Plus,
  Sun,
  SunMoon,
} from 'lucide-react'
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react'
import type { PanInfo, Transition, Variants } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type {
  ButtonHTMLAttributes,
  CSSProperties,
  FocusEvent,
  KeyboardEvent,
  MouseEvent,
  PointerEvent,
  ReactNode,
  Ref,
} from 'react'
import { createPortal } from 'react-dom'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export type UserStatus = 'available' | 'busy' | 'away'
export type ThemePreference = 'light' | 'dark' | 'system'

/**
 * Statuses in menu order. Each one has its own dot shape as well as color: solid, barred, or
 * hollow.
 */
export const userStatuses: Array<{ value: UserStatus; label: string }> = [
  { value: 'available', label: 'Available' },
  { value: 'busy', label: 'Busy' },
  { value: 'away', label: 'Away' },
]

/** The theme options; their names come from `labels`. */
const themes: Array<{ value: ThemePreference; icon: ReactNode }> = [
  { value: 'light', icon: <Sun size={14} strokeWidth={1.75} aria-hidden="true" /> },
  { value: 'dark', icon: <Moon size={14} strokeWidth={1.75} aria-hidden="true" /> },
  { value: 'system', icon: <Monitor size={14} strokeWidth={1.75} aria-hidden="true" /> },
]

export interface UserMenuUser {
  /** Identifies the account in `accounts`; the signed-in `user` carries the same id. */
  id?: string
  name: string
  email: string
  plan?: string
  avatarSrc?: string
  avatarSrcSet?: string
}
/** The menu's own words, for an interface that is not in English. */
export interface UserMenuLabels {
  /** Names the trigger, given the person's name and, with presence shown, their status label. */
  trigger: (name: string, status?: string) => string
  /** The presence switch and its options. */
  status: string
  available: string
  busy: string
  away: string
  /** The theme switch and its options. */
  theme: string
  light: string
  dark: string
  system: string
  signOut: string
  signingOut: string
  /** The hint beside a sign out that has to be held, before and after a short press. */
  hold: string
  keepHolding: string
  /** Read with a sign out that has to be held. */
  holdHint: string
  switchAccount: string
  /** Names the row that leads back from the account list. */
  back: string
  addAccount: string
}

const defaultLabels: UserMenuLabels = {
  trigger: (name, status) => `Account menu, ${name}${status ? `, ${status}` : ''}`,
  status: 'Status',
  available: 'Available',
  busy: 'Busy',
  away: 'Away',
  theme: 'Theme',
  light: 'Light',
  dark: 'Dark',
  system: 'System',
  signOut: 'Sign out',
  signingOut: 'Signing out',
  hold: 'Hold',
  keepHolding: 'Keep holding',
  holdHint: 'Press and hold to sign out',
  switchAccount: 'Switch account',
  back: 'Back to the menu',
  addAccount: 'Add account',
}

export interface UserMenuItem {
  label: string
  icon?: ReactNode
  keys?: string[]
  onSelect?: () => void
}

/**
 * The account menu behind a person's photo in an app's top bar. It holds a compact identity header,
 * a short group of account destinations, an inline theme switch, and sign out. On screens narrower
 * than 640px it opens as a bottom sheet instead. Theme and status choices keep the menu open;
 * everything else closes it and returns focus to the trigger. When `onSignOut` returns a promise,
 * the item shows its progress and the menu closes once it settles.
 */
/**
 * Other button attributes and handlers go to the trigger, so `Tooltip` and other Base UI triggers
 * can wrap it.
 */
export interface UserMenuProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'type'
> {
  user: UserMenuUser
  /**
   * Presence status. Passing `status` or `onStatusChange` shows the presence dot and an inline
   * status switch.
   */
  status?: UserStatus
  defaultStatus?: UserStatus
  onStatusChange?: (status: UserStatus) => void
  theme?: ThemePreference
  defaultTheme?: ThemePreference
  /** Reports the choice. Applying it to the page is up to the app. */
  onThemeChange?: (theme: ThemePreference) => void
  /** Shows the inline light, dark, and system switch. */
  showTheme?: boolean
  /**
   * Account destinations with optional shortcut hints, such as ["⌘", ","]. Keep it to three or
   * four.
   */
  items?: UserMenuItem[]
  onSignOut?: () => void | Promise<unknown>
  signOutKeys?: string[]
  /**
   * Milliseconds Sign out has to be held before it runs; the row fills while it is held. Leave it
   * out for a single press.
   */
  signOutHold?: number
  /**
   * Every account this person can switch between, the signed-in one included. With two or more, a
   * Switch account row opens a page listing them.
   */
  accounts?: UserMenuUser[]
  /** Called with the account chosen on the Switch account page. Pass it back as `user`. */
  onAccountChange?: (account: UserMenuUser) => void
  /** Shows Add account at the end of the Switch account page. */
  onAddAccount?: () => void
  align?: 'start' | 'center' | 'end'
  /** Shows the name and a chevron beside the avatar from 640px up. */
  showName?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /**
   * Renders the desktop panel in a portal on the body. Pass false to keep it inside the trigger's
   * wrapper.
   */
  portal?: boolean
  /** The trigger button, for returning focus after the menu is swapped out. */
  ref?: Ref<HTMLButtonElement>
  labels?: Partial<UserMenuLabels>
  className?: string
}

interface Highlight {
  top: number
  height: number
  tone?: string
  glide: boolean
}
type OpenReason = 'first' | 'last' | 'pointer' | null

const compactQuery = '(max-width: 639px)'
const subscribeCompact = (change: () => void) => {
  const query = window.matchMedia(compactQuery)
  query.addEventListener('change', change)
  return () => query.removeEventListener('change', change)
}
const subscribeNothing = () => () => {}
const enter = [...motionTokens.ease.enter] as [number, number, number, number]
const standard = [...motionTokens.ease.standard] as [number, number, number, number]
const exitEase = [...motionTokens.ease.exit] as [number, number, number, number]

/**
 * The panel grows out of the trigger on a critically damped spring; rows follow a beat later.
 * Closing is a short fade.
 */
const panelMotion: Variants = {
  closed: { opacity: 0, scale: 0.94 },
  open: {
    opacity: 1,
    scale: 1,
    transition: {
      ...motionTokens.spring.snappy,
      opacity: { duration: motionTokens.duration.fast, ease: enter },
      delayChildren: 0.03,
      staggerChildren: 0.016,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    transition: { duration: motionTokens.duration.instant, ease: exitEase },
  },
}
const sheetMotion: Variants = {
  closed: { y: '100%' },
  open: {
    y: 0,
    transition: {
      ...motionTokens.spring.smooth,
      delayChildren: 0.06,
      staggerChildren: 0.02,
    },
  },
  exit: { y: '100%', transition: { duration: motionTokens.duration.standard, ease: exitEase } },
}
const stillMotion: Variants = {
  closed: { opacity: 0 },
  open: { opacity: 1, transition: { duration: motionTokens.duration.instant } },
  exit: { opacity: 0, transition: { duration: motionTokens.duration.instant } },
}
const rowMotion: Variants = {
  closed: { opacity: 0, y: 3 },
  open: { opacity: 1, y: 0, transition: { duration: motionTokens.duration.fast, ease: enter } },
}
/**
 * The accounts page pushes in from the right and the menu slides back from the left. The page that
 * opens with the menu only fades (direction 0); its rows rise as they do without accounts.
 */
const pageMotion: Variants = {
  closed: (direction: number) => ({ x: `${direction * 100}%`, opacity: 0 }),
  open: {
    x: 0,
    opacity: 1,
    transition: {
      ...motionTokens.spring.smooth,
      opacity: { duration: motionTokens.duration.fast, ease: enter },
    },
  },
  exit: (direction: number) => ({
    x: `${direction * -100}%`,
    opacity: 0,
    transition: {
      ...motionTokens.spring.smooth,
      opacity: { duration: motionTokens.duration.instant, ease: exitEase },
    },
  }),
}
const stillPage: Variants = {
  closed: { opacity: 0 },
  open: { opacity: 1, transition: { duration: motionTokens.duration.instant } },
  exit: { opacity: 0, transition: { duration: 0 } },
}

/* The trigger anchors the menu, so it answers hover and press with colour, never with scale. Its surface colour feeds the
   presence dot's cut-outs, so the dot always matches what it sits on. */
const triggerClass =
  'group/trig relative m-0 inline-flex h-10 flex-none cursor-pointer items-center gap-2 rounded-button border-0 bg-transparent p-1 font-body text-sm leading-[inherit] tracking-body text-ink [-webkit-tap-highlight-color:transparent] [--presence-surface:var(--user-menu-surface,var(--surface))] transition-[background-color] duration-fast ease-standard hover:bg-hover hover:[--presence-surface:var(--hover)] active:bg-[color-mix(in_oklab,var(--hover),var(--ink)_8%)] active:[--presence-surface:color-mix(in_oklab,var(--hover),var(--ink)_8%)] data-name:pr-2.5 data-[state=open]:not-active:bg-hover data-[state=open]:not-active:[--presence-surface:var(--hover)] max-sm:data-name:pr-1 motion-reduce:transition-none'
/* One mark, three shapes: solid for available, a bar for busy, a ring for away. Colour and shape change together, so status
   never rests on colour alone. The hole and the bar are cut in the surface colour the dot sits on (--presence-surface). */
const dotClass =
  "relative inline-block size-(--dot-size,10px) flex-none rounded-full bg-(--dot-color) [--dot-color:var(--green)] [transition:background-color_var(--duration-standard)_var(--ease-standard),box-shadow_var(--duration-fast)_var(--ease-standard)] before:absolute before:inset-0 before:m-auto before:size-[46%] before:rounded-full before:bg-(--presence-surface,var(--surface)) before:transform-[scale(0)] before:[transition:transform_var(--duration-spring)_var(--ease-spring),background-color_var(--duration-fast)_var(--ease-standard)] before:content-[''] after:absolute after:inset-0 after:m-auto after:h-[22%] after:min-h-[1.5px] after:w-[58%] after:rounded-mark after:bg-(--presence-surface,var(--surface)) after:transform-[scaleX(0)] after:[transition:transform_var(--duration-spring)_var(--ease-spring),background-color_var(--duration-fast)_var(--ease-standard)] after:content-[''] data-[status=away]:[--dot-color:var(--orange)] data-[status=away]:before:transform-[scale(1)] data-[status=busy]:[--dot-color:var(--red)] data-[status=busy]:after:transform-[scaleX(1)] data-[status=offline]:[--dot-color:var(--ink-3)] data-[status=offline]:before:transform-[scale(1)] motion-reduce:transition-none motion-reduce:before:transition-none motion-reduce:after:transition-none"
const portraitClass =
  'block size-full rounded-full bg-hover object-cover object-[50%_15%] outline -outline-offset-1 outline-[color-mix(in_oklab,var(--ink)_9%,transparent)] select-none'
/* Inside the bottom sheet (aria-modal) rows grow and text steps up to the base size. */
const iconClass =
  'inline-grid w-4 flex-none place-items-center text-ink-2 transition-[color] duration-fast ease-standard group-focus/item:text-ink motion-reduce:transition-none'
const itemClass =
  'group/item relative m-0 box-border flex h-(--menu-row) w-full cursor-pointer items-center gap-2.5 rounded-[calc(var(--menu-radius)-6px)] border-0 bg-transparent px-2 text-left text-label text-ink outline-none select-none [-webkit-tap-highlight-color:transparent] transition-[color] duration-fast ease-standard group-aria-modal/panel:text-base group-aria-modal/panel:leading-[inherit] motion-reduce:transition-none [@media(hover:none)]:active:bg-hover'
const separatorClass =
  '-mx-(--menu-inset) border-0 my-(--menu-inset) h-[.5px] bg-(--menu-line) [@media(max-resolution:1dppx)]:h-px [@media(max-resolution:1dppx)]:bg-[color-mix(in_oklab,var(--ink)_6%,transparent)]'
/* The panel scales out of the avatar it belongs to; the component sets the origin once it is placed. */
const panelClass =
  'group/panel fixed top-0 left-0 z-60 box-border w-62 max-w-[calc(100vw-24px)] origin-[var(--origin-x,100%)_var(--origin-y,0px)] rounded-(--menu-radius) border-[.5px] border-line bg-surface p-(--menu-inset) text-left font-body leading-snug tracking-body text-ink shadow-floating outline-none [--menu-inset:4px] [--menu-line:color-mix(in_oklab,var(--ink)_9%,transparent)] [--menu-radius:var(--radius-panel)] [--menu-row:32px] [--presence-surface:var(--surface)] data-inline:absolute data-inline:top-[calc(100%+8px)] data-inline:left-auto data-inline:data-[align=center]:left-1/2 data-inline:data-[align=center]:-ml-31 data-inline:data-[align=end]:right-0 data-inline:data-[align=start]:left-0'
/* Below 640px the same content rises as a bottom sheet with larger rows. */
const sheetClass = cn(
  panelClass,
  'top-auto right-0 bottom-0 left-0 z-71 max-h-[88dvh] w-auto max-w-none overflow-y-auto overscroll-contain rounded-t-panel rounded-b-none border-b-0 px-(--menu-inset) pt-2 pb-[calc(12px+env(safe-area-inset-bottom))] [--menu-inset:10px] [--menu-row:46px]',
)

/**
 * A presence mark that morphs between statuses: the color crossfades while a hole opens for away
 * and a bar slides in for busy.
 */
export function PresenceDot({
  status,
  className,
}: {
  status: UserStatus | 'offline'
  className?: string
}) {
  return <span className={cn(dotClass, className)} data-status={status} aria-hidden="true" />
}

function Portrait({ user }: { user: UserMenuUser }) {
  const [failed, setFailed] = useState<string>()
  if (!user.avatarSrc || failed === user.avatarSrc) {
    const initials = user.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('')
    return (
      <span
        className={cn(
          portraitClass,
          'grid place-items-center text-[calc(var(--face-size)*0.36)] leading-none font-medium text-ink-2',
        )}
      >
        {initials}
      </span>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- registry components stay framework agnostic; pass optimized URLs as avatarSrc and avatarSrcSet.
    <img
      className={portraitClass}
      src={user.avatarSrc}
      srcSet={user.avatarSrcSet}
      alt=""
      decoding="async"
      draggable={false}
      onError={() => setFailed(user.avatarSrc)}
    />
  )
}

function Face({
  user,
  status,
  size,
}: {
  user: UserMenuUser
  status?: UserStatus
  size: 'xs' | 'sm' | 'md'
}) {
  return (
    <span
      className="relative inline-grid size-(--face-size) flex-none data-[size=md]:[--dot-size:10px] data-[size=md]:[--face-size:34px] data-[size=sm]:[--dot-size:11px] data-[size=sm]:[--face-size:32px] data-[size=xs]:[--face-size:18px]"
      data-size={size}
    >
      <Portrait user={user} />
      {status && (
        <PresenceDot
          status={status}
          className="absolute -right-px -bottom-px shadow-[0_0_0_2px_var(--presence-surface,var(--surface))]"
        />
      )}
    </span>
  )
}

/** Changing text rises out of a small blur while the old text lifts away. */
function Rise({ text, reduced }: { text: string; reduced: boolean }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={text}
        className="inline-block whitespace-nowrap"
        initial={
          reduced
            ? { opacity: 0 }
            : { opacity: 0, y: '0.35em', filter: `blur(${motionTokens.blur.subtle}px)` }
        }
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={
          reduced
            ? { opacity: 0, transition: { duration: 0 } }
            : {
                opacity: 0,
                y: '-0.35em',
                filter: `blur(${motionTokens.blur.subtle}px)`,
                transition: { duration: motionTokens.duration.fast, ease: standard },
              }
        }
        transition={
          reduced ? { duration: 0 } : { duration: motionTokens.duration.standard, ease: enter }
        }
      >
        {text}
      </motion.span>
    </AnimatePresence>
  )
}

function Keys({ keys }: { keys: string[] }) {
  return (
    <kbd
      className="ml-auto inline-flex flex-none items-center gap-px font-body text-xs leading-[inherit] tracking-normal text-ink-3 tabular-nums opacity-80 group-aria-modal/panel:hidden"
      aria-hidden="true"
    >
      {keys.map((key, index) => (
        <kbd
          key={`${key}-${index}`}
          className="inline-block min-w-[1.05em] text-center font-[inherit]"
        >
          {key}
        </kbd>
      ))}
    </kbd>
  )
}

/**
 * A compact inline switch. It is one stop in the menu: up and down pass over it, left and right
 * choose within it.
 */
function Segmented<T extends string>({
  label,
  icon,
  value,
  options,
  onChange,
  variants,
}: {
  label: string
  icon: ReactNode
  value: T
  options: Array<{ value: T; label: string; icon: ReactNode }>
  onChange: (value: T) => void
  variants?: Variants
}) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )
  return (
    <motion.div
      className="relative flex h-9 items-center gap-2.5 pr-1 pl-2 group-aria-modal/panel:h-13"
      data-stop="group"
      data-label={label}
      variants={variants}
    >
      <span className={cn(iconClass, '[--dot-size:10px]')} aria-hidden="true">
        {icon}
      </span>
      <span
        className="flex-1 text-label text-ink group-aria-modal/panel:text-base group-aria-modal/panel:leading-[inherit]"
        aria-hidden="true"
      >
        {label}
      </span>
      <div
        className="relative isolate inline-grid h-[26px] flex-none auto-cols-(--segment) grid-flow-col rounded-button bg-[color-mix(in_oklab,var(--ink)_5%,transparent)] p-0.5 [--segment:28px] group-aria-modal/panel:h-[34px] group-aria-modal/panel:[--segment:40px]"
        role="group"
        aria-label={label}
        style={{ '--index': index, '--count': options.length } as CSSProperties}
      >
        {/* The thumb slides under the icons; the group owns the stacking context. */}
        <span
          className="absolute top-0.5 bottom-0.5 left-0.5 -z-1 w-(--segment) transform-[translateX(calc(var(--index)*100%))] rounded-button bg-surface shadow-[var(--shadow-resting),0_0_0_.5px_var(--menu-line)] [transition:transform_var(--duration-spring)_var(--ease-spring)] motion-reduce:transition-none dark:bg-[color-mix(in_oklab,var(--ink)_20%,var(--surface))] dark:shadow-none"
          aria-hidden="true"
        />
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            role="menuitemradio"
            tabIndex={-1}
            aria-checked={option.value === value}
            aria-label={option.label}
            title={option.label}
            className="m-0 grid cursor-pointer place-items-center rounded-button border-0 bg-transparent p-0 text-ink-3 transition-[color] duration-fast ease-standard outline-none [--dot-size:9px] [--presence-surface:var(--surface)] [-webkit-tap-highlight-color:transparent] hover:text-ink-2 aria-checked:text-ink motion-reduce:transition-none"
            onClick={() => onChange(option.value)}
          >
            {option.icon}
          </button>
        ))}
      </div>
    </motion.div>
  )
}

const getStops = (root: HTMLElement | null) =>
  Array.from(root?.querySelectorAll<HTMLElement>('[data-stop]') ?? []).filter(
    (stop) => !stop.closest('[inert]'),
  )
function focusStop(stop: HTMLElement | undefined) {
  if (!stop) return
  const target =
    stop.dataset.stop === 'group'
      ? (stop.querySelector<HTMLElement>('[aria-checked="true"]') ??
        stop.querySelector<HTMLElement>('button'))
      : stop
  target?.focus({ preventScroll: true })
}

/**
 * One page of the menu while switching accounts. A page on its way out is inert, so the keyboard
 * only ever walks the page arriving; the page in view reports its height for the frame to follow.
 */
function MenuPage({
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
  const present = useIsPresent()
  const node = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const page = node.current
    if (!page || !present) return
    onHeight(page.offsetHeight)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => onHeight(page.offsetHeight))
    observer.observe(page)
    return () => observer.disconnect()
  }, [present, onHeight])
  return (
    <motion.div
      ref={node}
      // flow-root keeps the separators' margins inside the page, so its height counts them.
      className="flow-root"
      inert={!present}
      custom={direction}
      variants={reduced ? stillPage : pageMotion}
      initial="closed"
      animate="open"
      exit="exit"
    >
      {children}
    </motion.div>
  )
}

const DEFAULT_ITEMS: NonNullable<UserMenuProps['items']> = []

export function UserMenu({
  user,
  status: statusProp,
  defaultStatus = 'available',
  onStatusChange,
  theme: themeProp,
  defaultTheme = 'system',
  onThemeChange,
  showTheme = true,
  items = DEFAULT_ITEMS,
  onSignOut,
  signOutKeys,
  signOutHold,
  accounts,
  onAccountChange,
  onAddAccount,
  align = 'end',
  showName = false,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  portal = true,
  ref,
  labels: givenLabels,
  className,
  onClick: onTriggerClickProp,
  onKeyDown: onTriggerKeyDownProp,
  ...triggerProps
}: UserMenuProps) {
  const labels = { ...defaultLabels, ...givenLabels }
  const statusLabel = (value: UserStatus) => labels[value]
  const themeOptions = themes.map(({ value, icon }) => ({ value, icon, label: labels[value] }))
  const id = useId()
  const menuId = `${id}-menu`
  const triggerId = `${id}-trigger`
  const reduced = !!useReducedMotion()
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  )
  const compact = useSyncExternalStore(
    subscribeCompact,
    () => window.matchMedia(compactQuery).matches,
    () => false,
  )
  const [innerOpen, setInnerOpen] = useState(defaultOpen)
  const [innerStatus, setInnerStatus] = useState(defaultStatus)
  const [innerTheme, setInnerTheme] = useState(defaultTheme)
  const [signingOut, setSigningOut] = useState(false)
  const [highlight, setHighlight] = useState<Highlight | null>(null)
  const [page, setPage] = useState<'main' | 'accounts'>('main')
  const [direction, setDirection] = useState(0)
  const [pageHeight, setPageHeight] = useState<number | 'auto'>('auto')
  const [holding, setHolding] = useState(false)
  const [nudge, setNudge] = useState(false)
  const open = openProp ?? innerOpen
  const showStatus = statusProp !== undefined || onStatusChange !== undefined
  const status = statusProp ?? innerStatus
  const theme = themeProp ?? innerTheme
  const rootRef = useRef<HTMLSpanElement>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const surfaceRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const reason = useRef<OpenReason>(null)
  const typed = useRef({ text: '', timer: 0 })
  const mounted = useRef(true)
  const pending = useRef(false)
  const pageFocus = useRef(false)
  const hold = useRef({ timer: 0, nudge: 0, key: false })
  const switching = (accounts?.length ?? 0) > 1
  const holdToSignOut = signOutHold !== undefined && signOutHold > 0
  const sheet = hydrated && compact
  const inline = !portal && !sheet

  useEffect(() => {
    mounted.current = true
    const current = typed.current
    const held = hold.current
    return () => {
      mounted.current = false
      window.clearTimeout(current.timer)
      window.clearTimeout(held.timer)
      window.clearTimeout(held.nudge)
    }
  }, [])

  function setTriggerRef(node: HTMLButtonElement | null) {
    triggerRef.current = node
    if (typeof ref === 'function') ref(node)
    else if (ref) (ref as { current: HTMLButtonElement | null }).current = node
  }

  function setOpen(next: boolean, why: OpenReason = null) {
    reason.current = next ? why : null
    if (next) setSigningOut(pending.current)
    setHighlight(null)
    setPage('main')
    setDirection(0)
    setPageHeight('auto')
    setInnerOpen(next)
    onOpenChange?.(next)
  }
  function close(returnFocus: boolean) {
    setOpen(false)
    if (returnFocus) triggerRef.current?.focus({ preventScroll: true })
  }

  // Focus moves in only when a person opened the menu, so a menu that starts open never steals focus or scrolls the page.
  useEffect(() => {
    if (!open) return
    const why = reason.current
    reason.current = null
    if (!why) return
    const frame = requestAnimationFrame(() => {
      const stops = getStops(listRef.current)
      if (why === 'first') focusStop(stops[0])
      else if (why === 'last') focusStop(stops.at(-1))
      else surfaceRef.current?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [open, sheet])

  // The panel is placed against the trigger and scales from the avatar's center, flipping above when there is no room below.
  useLayoutEffect(() => {
    if (!open || sheet) return
    const place = () => {
      const panel = surfaceRef.current,
        trigger = triggerRef.current
      if (!panel || !trigger) return
      const rect = trigger.getBoundingClientRect()
      const width = panel.offsetWidth,
        height = panel.offsetHeight
      let left: number, top: number
      if (inline) {
        const root = rootRef.current?.getBoundingClientRect()
        left = (root?.left ?? 0) + panel.offsetLeft
        top = (root?.top ?? 0) + panel.offsetTop
      } else {
        const wanted =
          align === 'start'
            ? rect.left
            : align === 'center'
              ? rect.left + rect.width / 2 - width / 2
              : rect.right - width
        left = Math.min(Math.max(12, wanted), window.innerWidth - width - 12)
        const below = rect.bottom + 8
        top =
          below + height > window.innerHeight - 12 && rect.top - 8 - height > 12
            ? rect.top - 8 - height
            : below
        panel.style.left = `${left}px`
        panel.style.top = `${top}px`
      }
      const faceCenter = rect.left + Math.min(rect.width, 40) / 2
      const originX =
        align === 'end' && rect.width > 40 ? rect.right - 20 - left : faceCenter - left
      panel.style.setProperty('--origin-x', `${Math.min(Math.max(0, originX), width)}px`)
      panel.style.setProperty('--origin-y', top < rect.top ? `${height}px` : '0px')
    }
    place()
    if (inline) return
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, sheet, inline, align])

  // Outside presses close the panel. The sheet has its own scrim.
  useEffect(() => {
    if (!open || sheet) return
    const onPointerDown = (event: globalThis.PointerEvent) => {
      const target = event.target as Node
      if (surfaceRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      reason.current = null
      setHighlight(null)
      setPage('main')
      setDirection(0)
      setPageHeight('auto')
      setInnerOpen(false)
      onOpenChange?.(false)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => document.removeEventListener('pointerdown', onPointerDown, true)
  }, [open, sheet, onOpenChange])

  // The page behind the sheet stays put.
  useEffect(() => {
    if (!open || !sheet) return
    const root = document.documentElement
    const previous = root.style.overflow
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = previous
    }
  }, [open, sheet])

  // A hold in progress ends with the menu, so sign out never runs after the menu has closed.
  if (!open && holding) setHolding(false)
  useEffect(() => {
    if (open) return
    const held = hold.current
    window.clearTimeout(held.timer)
    held.timer = 0
    held.key = false
  }, [open])

  // After a page swap, focus lands on the checked account, or back on the Switch account row.
  useEffect(() => {
    if (!pageFocus.current) return
    pageFocus.current = false
    const frame = requestAnimationFrame(() => {
      const stops = getStops(listRef.current)
      focusStop(
        page === 'accounts'
          ? (stops.find((stop) => stop.getAttribute('aria-checked') === 'true') ?? stops[1])
          : stops.find((stop) => stop.dataset.submenu !== undefined),
      )
    })
    return () => cancelAnimationFrame(frame)
  }, [page])

  function goTo(next: 'main' | 'accounts') {
    pageFocus.current = true
    setHighlight(null)
    setDirection(next === 'accounts' ? 1 : -1)
    setPage(next)
  }

  function startHold(key: boolean) {
    const held = hold.current
    if (held.timer || pending.current) return
    window.clearTimeout(held.nudge)
    held.key = key
    setNudge(false)
    setHolding(true)
    held.timer = window.setTimeout(() => {
      held.timer = 0
      held.key = false
      setHolding(false)
      signOut()
    }, signOutHold)
  }
  // Letting go early says to keep holding, then settles back.
  function cancelHold() {
    const held = hold.current
    if (!held.timer) return
    window.clearTimeout(held.timer)
    held.timer = 0
    held.key = false
    setHolding(false)
    setNudge(true)
    // Long enough to read the two words, then the hint settles back.
    held.nudge = window.setTimeout(() => setNudge(false), 1400)
  }

  function changeStatus(value: UserStatus) {
    setInnerStatus(value)
    onStatusChange?.(value)
  }
  function changeTheme(value: ThemePreference) {
    setInnerTheme(value)
    onThemeChange?.(value)
  }

  function signOut() {
    if (pending.current) return
    const result = onSignOut?.()
    if (!result || typeof result.then !== 'function') {
      close(true)
      return
    }
    // Async sign out keeps the menu open with its progress on the item, then closes once it settles.
    pending.current = true
    setSigningOut(true)
    const done = () => {
      pending.current = false
      if (mounted.current) close(false)
    }
    result.then(done, done)
  }

  function onListFocus(event: FocusEvent<HTMLDivElement>) {
    const stop =
      event.target instanceof HTMLElement ? event.target.closest<HTMLElement>('[data-stop]') : null
    if (!stop) {
      setHighlight(null)
      return
    }
    setHighlight((current) => ({
      top: stop.offsetTop,
      height: stop.offsetHeight,
      tone: stop.dataset.tone,
      glide: current !== null,
    }))
  }

  // Focus follows a mouse or pen, so the keyboard carries on from wherever the pointer left the highlight.
  function onItemPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === 'touch') return
    if (document.activeElement !== event.currentTarget)
      event.currentTarget.focus({ preventScroll: true })
  }
  // The inline switches are not rows, so the pointer over them releases the highlight instead of dragging it along.
  function onListPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === 'touch' || !highlight) return
    const group =
      event.target instanceof HTMLElement
        ? event.target.closest<HTMLElement>('[data-stop="group"]')
        : null
    if (!group || group.contains(document.activeElement)) return
    setHighlight(null)
    surfaceRef.current?.focus({ preventScroll: true })
  }
  function onListPointerLeave(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === 'touch') return
    setHighlight(null)
    surfaceRef.current?.focus({ preventScroll: true })
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const stops = getStops(listRef.current)
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const current = active?.closest<HTMLElement>('[data-stop]') ?? null
    const index = current ? stops.indexOf(current) : -1
    const step = (to: HTMLElement | undefined) => {
      event.preventDefault()
      focusStop(to)
    }
    switch (event.key) {
      case 'ArrowDown': {
        step(stops[(index + 1) % stops.length])
        return
      }
      case 'ArrowUp': {
        step(stops[index <= 0 ? stops.length - 1 : index - 1])
        return
      }
      case 'Home': {
        step(stops[0])
        return
      }
      case 'End': {
        step(stops.at(-1))
        return
      }
      case 'Escape':
      case 'Tab':
        event.preventDefault()
        {
          close(true)
          return
        }
      case 'Backspace': {
        if (page !== 'accounts') return
        event.preventDefault()
        goTo('main')
        return
      }
      case 'ArrowLeft':
      case 'ArrowRight': {
        if (current?.dataset.stop !== 'group') {
          // Right opens the Switch account page from its row; left goes back from anywhere on it.
          if (event.key === 'ArrowRight' && current?.dataset.submenu !== undefined) {
            event.preventDefault()
            goTo('accounts')
          } else if (event.key === 'ArrowLeft' && page === 'accounts') {
            event.preventDefault()
            goTo('main')
          }
          return
        }
        event.preventDefault()
        const segments = Array.from(
          current.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'),
        )
        const at = Math.max(
          0,
          segments.findIndex((segment) => segment.getAttribute('aria-checked') === 'true'),
        )
        const next =
          segments[(at + (event.key === 'ArrowRight' ? 1 : -1) + segments.length) % segments.length]
        next?.focus({ preventScroll: true })
        next?.click()
        return
      }
    }
    if (
      event.key.length !== 1 ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.key === ' '
    )
      return
    // Typeahead: letters jump to the next row whose label starts with what was typed.
    const memory = typed.current
    window.clearTimeout(memory.timer)
    memory.text += event.key.toLowerCase()
    memory.timer = window.setTimeout(() => {
      memory.text = ''
    }, 500)
    const ordered = [...stops.slice(index + 1), ...stops.slice(0, index + 1)]
    const search =
      memory.text.length > 1 && current?.dataset.label?.toLowerCase().startsWith(memory.text)
        ? [current]
        : ordered
    const match = search.find((stop) => stop.dataset.label?.toLowerCase().startsWith(memory.text))
    if (match) step(match)
  }

  function onTriggerClick(event: MouseEvent<HTMLButtonElement>) {
    if (open) {
      close(false)
      return
    }
    setOpen(true, event.detail === 0 ? 'first' : 'pointer')
  }
  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    setOpen(true, event.key === 'ArrowDown' ? 'first' : 'last')
  }

  function onDragEnd(_: unknown, info: PanInfo) {
    if (info.offset.y > 80 || info.velocity.y > 500) close(true)
  }

  const glide: Transition =
    highlight?.glide && !reduced ? motionTokens.spring.snappy : { duration: 0 }
  const row = reduced ? undefined : rowMotion
  const menuProps = {
    id: menuId,
    role: 'menu',
    'aria-labelledby': triggerId,
    tabIndex: -1,
    onKeyDown,
  }

  const others = (accounts ?? []).filter((account) => account.id !== user.id)
  const signOutLabel = (
    <>
      <span className={iconClass} aria-hidden="true">
        {signingOut ? (
          <LoaderCircle
            className="animate-user-menu-spin motion-reduce:[animation-duration:2.4s]"
            size={16}
            strokeWidth={1.75}
          />
        ) : (
          <LogOut size={16} strokeWidth={1.75} />
        )}
      </span>
      <span className="relative inline-flex min-w-0 flex-1">
        <Rise text={signingOut ? labels.signingOut : labels.signOut} reduced={reduced} />
      </span>
    </>
  )
  const mainRows = (
    <>
      {items.length > 0 && (
        <>
          <hr className={separatorClass} />
          {items.map((item) => (
            <motion.button
              key={item.label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className={itemClass}
              data-stop="item"
              data-label={item.label}
              variants={row}
              onPointerMove={onItemPointerMove}
              onClick={() => {
                close(true)
                item.onSelect?.()
              }}
            >
              <span className={iconClass} aria-hidden="true">
                {item.icon}
              </span>
              <span className="relative inline-flex min-w-0 flex-1">{item.label}</span>
              {item.keys && <Keys keys={item.keys} />}
            </motion.button>
          ))}
        </>
      )}
      {(showTheme || showStatus) && (
        <>
          <hr className={separatorClass} />
          {showStatus && (
            <Segmented
              label={labels.status}
              icon={<PresenceDot status={status} />}
              value={status}
              onChange={changeStatus}
              options={userStatuses.map((option) => ({
                ...option,
                label: labels[option.value],
                icon: <PresenceDot status={option.value} />,
              }))}
              variants={row}
            />
          )}
          {showTheme && (
            <Segmented
              label={labels.theme}
              icon={<SunMoon size={16} strokeWidth={1.75} />}
              value={theme}
              onChange={changeTheme}
              options={themeOptions}
              variants={row}
            />
          )}
        </>
      )}
      <hr className={separatorClass} />
      {switching && (
        <motion.button
          type="button"
          role="menuitem"
          tabIndex={-1}
          aria-haspopup="menu"
          className={itemClass}
          data-stop="item"
          data-submenu=""
          data-label={labels.switchAccount}
          variants={row}
          onPointerMove={onItemPointerMove}
          onClick={() => goTo('accounts')}
        >
          <span className={iconClass} aria-hidden="true">
            <ArrowLeftRight size={16} strokeWidth={1.75} />
          </span>
          <span className="relative inline-flex min-w-0 flex-1">{labels.switchAccount}</span>
          <span className="ml-auto flex flex-none items-center gap-1" aria-hidden="true">
            <span className="flex -space-x-1.5">
              {others.slice(0, 2).map((account) => (
                <span
                  key={account.id ?? account.email}
                  className="rounded-full shadow-[0_0_0_1.5px_var(--presence-surface,var(--surface))]"
                >
                  <Face user={account} size="xs" />
                </span>
              ))}
            </span>
            <ChevronRight size={14} strokeWidth={1.75} className="text-ink-3" />
          </span>
        </motion.button>
      )}
      <motion.button
        type="button"
        role="menuitem"
        tabIndex={-1}
        className={cn(itemClass, holdToSignOut && 'touch-none [-webkit-touch-callout:none]')}
        data-stop="item"
        data-tone="danger"
        data-label={labels.signOut}
        variants={row}
        aria-busy={signingOut || undefined}
        aria-describedby={holdToSignOut ? `${id}-hold` : undefined}
        onPointerMove={onItemPointerMove}
        onClick={
          holdToSignOut
            ? (event) => {
                // Assistive technology activates without a press to hold, so its click signs out directly.
                if (event.detail === 0 && !hold.current.key) signOut()
              }
            : signOut
        }
        {...(holdToSignOut && {
          onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
            if (event.button !== 0) return
            event.currentTarget.setPointerCapture(event.pointerId)
            startHold(false)
          },
          onPointerUp: cancelHold,
          onPointerCancel: cancelHold,
          onBlur: cancelHold,
          onContextMenu: (event: MouseEvent<HTMLButtonElement>) => event.preventDefault(),
          onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            if (!event.repeat) startHold(true)
          },
          onKeyUp: (event: KeyboardEvent<HTMLButtonElement>) => {
            if (event.key !== 'Enter' && event.key !== ' ') return
            event.preventDefault()
            cancelHold()
          },
        })}
      >
        {signOutLabel}
        {holdToSignOut ? (
          <>
            <span className="ml-auto flex-none text-caption text-ink-3" aria-hidden="true">
              <Rise text={nudge ? labels.keepHolding : labels.hold} reduced={reduced} />
            </span>
            <span id={`${id}-hold`} className="sr-only">
              {labels.holdHint}
            </span>
            {/* The fill: the row in reverse, revealed left to right for as long as it is held. */}
            <motion.span
              className="pointer-events-none absolute inset-0 flex items-center gap-2.5 rounded-[inherit] bg-ink px-2 text-page *:text-inherit!"
              aria-hidden="true"
              initial={false}
              animate={
                reduced
                  ? { opacity: holding || signingOut ? 1 : 0, clipPath: 'inset(0 0% 0 0)' }
                  : { opacity: 1, clipPath: `inset(0 ${holding || signingOut ? 0 : 100}% 0 0)` }
              }
              transition={
                holding
                  ? { duration: (signOutHold ?? 0) / 1000, ease: 'linear' }
                  : { duration: reduced ? 0 : motionTokens.duration.standard, ease: standard }
              }
            >
              {signOutLabel}
              <span className="ml-auto flex-none text-caption">{labels.hold}</span>
            </motion.span>
          </>
        ) : (
          signOutKeys && <Keys keys={signOutKeys} />
        )}
      </motion.button>
    </>
  )
  const accountRows = (
    <>
      <motion.button
        type="button"
        role="menuitem"
        tabIndex={-1}
        aria-label={labels.back}
        className={cn(itemClass, 'font-medium')}
        data-stop="item"
        data-label={labels.back}
        variants={row}
        onPointerMove={onItemPointerMove}
        onClick={() => goTo('main')}
      >
        <span className={iconClass} aria-hidden="true">
          <ChevronLeft size={16} strokeWidth={1.75} />
        </span>
        {labels.switchAccount}
      </motion.button>
      <hr className={separatorClass} />
      {(accounts ?? []).map((account) => {
        const checked = account.id === user.id
        return (
          <motion.button
            key={account.id ?? account.email}
            type="button"
            role="menuitemradio"
            tabIndex={-1}
            aria-checked={checked}
            className={cn(itemClass, 'h-auto min-h-(--menu-row) py-1.5')}
            data-stop="item"
            data-label={account.name}
            variants={row}
            onPointerMove={onItemPointerMove}
            onClick={() => {
              if (!checked) onAccountChange?.(account)
              goTo('main')
            }}
          >
            <Face user={account} status={checked && showStatus ? status : undefined} size="sm" />
            <span className="grid min-w-0 flex-1 gap-0.5">
              <span className="overflow-hidden leading-tight text-ellipsis whitespace-nowrap">
                {account.name}
              </span>
              <span className="overflow-hidden text-xs leading-snug text-ellipsis whitespace-nowrap text-ink-2">
                {account.email}
              </span>
            </span>
            {checked && (
              <Check size={16} strokeWidth={1.75} className="flex-none" aria-hidden="true" />
            )}
          </motion.button>
        )
      })}
      {onAddAccount && (
        <>
          <hr className={separatorClass} />
          <motion.button
            type="button"
            role="menuitem"
            tabIndex={-1}
            className={itemClass}
            data-stop="item"
            data-label={labels.addAccount}
            variants={row}
            onPointerMove={onItemPointerMove}
            onClick={() => {
              close(true)
              onAddAccount()
            }}
          >
            <span className={iconClass} aria-hidden="true">
              <Plus size={16} strokeWidth={1.75} />
            </span>
            {labels.addAccount}
          </motion.button>
        </>
      )}
    </>
  )

  const content = (
    <>
      <motion.div
        className="flex items-center gap-2.5 p-2 group-aria-modal/panel:px-2 group-aria-modal/panel:pt-1 group-aria-modal/panel:pb-3"
        variants={row}
      >
        <Face user={user} status={showStatus ? status : undefined} size="md" />
        <div className="grid min-w-0 flex-1 gap-0.5">
          {/* The name keeps its room; a long plan or role shrinks and truncates first. */}
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="min-w-0 flex-[0_1_auto] overflow-hidden text-label leading-tight font-medium tracking-body text-ellipsis whitespace-nowrap text-ink">
              {user.name}
            </span>
            {user.plan && (
              <span className="inline-block h-[17px] max-w-[55%] min-w-0 flex-[0_100_auto] overflow-hidden rounded-chip border-[.5px] border-(--menu-line) bg-[color-mix(in_oklab,var(--ink)_4%,transparent)] px-[5px] text-caption leading-4 font-medium tracking-body text-ellipsis whitespace-nowrap text-ink-2">
                {user.plan}
              </span>
            )}
          </div>
          <span
            className="overflow-hidden text-xs leading-snug tracking-body text-ellipsis whitespace-nowrap text-ink-2"
            title={user.email}
          >
            {user.email}
          </span>
        </div>
      </motion.div>
      <div
        ref={listRef}
        className="relative"
        onFocus={onListFocus}
        onPointerMove={onListPointerMove}
        onPointerLeave={onListPointerLeave}
      >
        {/* One highlight follows the pointer and the keyboard. It is the only hover treatment in the menu. */}
        <motion.span
          className="pointer-events-none absolute top-0 right-0 left-0 rounded-[calc(var(--menu-radius)-6px)] bg-[color-mix(in_oklab,var(--ink)_6%,transparent)] opacity-0"
          data-tone={highlight?.tone}
          aria-hidden="true"
          initial={false}
          animate={
            highlight ? { y: highlight.top, height: highlight.height, opacity: 1 } : { opacity: 0 }
          }
          transition={{
            default: glide,
            opacity: { duration: reduced ? 0 : motionTokens.duration.instant },
          }}
        />
        {switching ? (
          // The frame follows the height of the page in view and clips the one sliding out.
          <motion.div
            className="relative -mx-(--menu-inset) overflow-hidden px-(--menu-inset)"
            initial={false}
            animate={{ height: pageHeight }}
            transition={reduced ? { duration: 0 } : motionTokens.spring.smooth}
          >
            <AnimatePresence mode="popLayout" custom={direction}>
              <MenuPage key={page} direction={direction} reduced={reduced} onHeight={setPageHeight}>
                {page === 'main' ? mainRows : accountRows}
              </MenuPage>
            </AnimatePresence>
          </motion.div>
        ) : (
          mainRows
        )}
      </div>
    </>
  )

  const panel = (
    <AnimatePresence>
      {open && !sheet && (
        <motion.div
          key="panel"
          ref={surfaceRef}
          {...menuProps}
          className={panelClass}
          data-inline={inline || undefined}
          data-align={align}
          variants={reduced ? stillMotion : panelMotion}
          initial="closed"
          animate="open"
          exit="exit"
        >
          {content}
        </motion.div>
      )}
    </AnimatePresence>
  )

  const bottomSheet = (
    <AnimatePresence>
      {open && sheet && (
        <motion.div
          key="scrim"
          className="fixed inset-0 z-70 bg-scrim [-webkit-tap-highlight-color:transparent]"
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: reduced ? motionTokens.duration.instant : motionTokens.duration.fast,
            ease: standard,
          }}
          onClick={() => close(true)}
        />
      )}
      {open && sheet && (
        <motion.div
          key="sheet"
          ref={surfaceRef}
          {...menuProps}
          className={sheetClass}
          aria-modal="true"
          variants={reduced ? stillMotion : sheetMotion}
          initial="closed"
          animate="open"
          exit="exit"
          drag={reduced ? false : 'y'}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0.04, bottom: 0.9 }}
          dragMomentum={false}
          onDragEnd={onDragEnd}
        >
          <span
            className="mx-auto mt-0 mb-2.5 block h-[5px] w-9 cursor-grab rounded-full bg-line-strong"
            aria-hidden="true"
          />
          {content}
        </motion.div>
      )}
    </AnimatePresence>
  )

  return (
    <span ref={rootRef} className="relative inline-flex flex-none align-middle">
      <button
        {...triggerProps}
        ref={setTriggerRef}
        id={triggerId}
        type="button"
        className={cn(triggerClass, className)}
        data-state={open ? 'open' : 'closed'}
        data-name={showName || undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={labels.trigger(user.name, showStatus ? statusLabel(status) : undefined)}
        onClick={(event) => {
          onTriggerClickProp?.(event)
          if (!event.defaultPrevented) onTriggerClick(event)
        }}
        onKeyDown={(event) => {
          onTriggerKeyDownProp?.(event)
          if (!event.defaultPrevented) onTriggerKeyDown(event)
        }}
      >
        <Face user={user} status={showStatus ? status : undefined} size="sm" />
        {showName && (
          <>
            <span className="max-w-44 overflow-hidden leading-normal font-medium text-ellipsis whitespace-nowrap max-sm:hidden">
              {user.name}
            </span>
            <ChevronDown
              className="-ml-0.5 flex-none text-ink-3 [transition:transform_var(--duration-spring)_var(--ease-spring),color_var(--duration-fast)_var(--ease-standard)] group-hover/trig:text-ink group-data-[state=open]/trig:transform-[rotate(180deg)] group-data-[state=open]/trig:text-ink motion-reduce:transition-none max-sm:hidden"
              size={16}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </>
        )}
      </button>
      {sheet
        ? createPortal(bottomSheet, document.body)
        : inline
          ? panel
          : hydrated
            ? createPortal(panel, document.body)
            : null}
    </span>
  )
}

export default UserMenu
