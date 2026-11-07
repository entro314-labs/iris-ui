'use client'

import {
  ArrowDown,
  ArrowUp,
  FileText,
  Paperclip,
  Reply,
  RotateCw,
  SmilePlus,
  X,
} from 'lucide-react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import type { Transition } from 'motion/react'
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type {
  ClipboardEvent as ReactClipboardEvent,
  DragEvent as ReactDragEvent,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
  RefObject,
} from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { ExpandableText } from '@/registry/components/expandable-text/expandable-text'

export interface ChatParticipant {
  id: string
  name: string
  /** Portrait URL. Initials show when it is missing. */
  avatar?: string
}

export interface ChatAttachment {
  id: string
  name: string
  kind: 'image' | 'file'
  url?: string
  /** Bytes. */
  size?: number
  /** Intrinsic image size, used to reserve space before the image loads. */
  width?: number
  height?: number
  alt?: string
}

export interface ChatReaction {
  emoji: string
  count: number
  /** The current user reacted with this emoji. */
  mine?: boolean
}

export type ChatMessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed'

export interface ChatMessage {
  id: string
  authorId: string
  text?: string
  createdAt: Date | string | number
  attachments?: ChatAttachment[]
  reactions?: ChatReaction[]
  /** Delivery state of the current user's own messages. */
  status?: ChatMessageStatus
  /** The id of the message this one answers. It shows as a quote above the text. */
  replyTo?: string
}

export interface ChatDraft {
  text: string
  files: File[]
  /** The id of the message being answered, when the person chose Reply. */
  replyTo?: string
}

/** The message a composer is answering, shown above the field. */
export interface ChatReplyPreview {
  author: string
  text: string
}

/** Words the composer shows or announces. Each has an English default. */
export interface ChatComposerLabels {
  /** Accessible name of the send button. */
  send?: string
  /** Accessible name of the attach button. */
  attach?: string
  /** Accessible name of the list of files waiting to send. */
  attachments?: string
  /** Accessible name of the button that takes a file back out. */
  removeFile?: (name: string) => string
  /** The line above the field while answering a message. */
  replyingTo?: (name: string) => string
  /** Accessible name of the button that stops answering. */
  cancelReply?: string
}

/**
 * Every word the thread shows or announces. Each has an English default; words with a count or
 * names are functions, so an app can apply its own plural rules.
 */
export interface ChatThreadLabels extends ChatComposerLabels {
  sending?: string
  sent?: string
  delivered?: string
  read?: string
  failed?: string
  retry?: string
  /** Accessible name of the read receipts under a message. */
  readBy?: (names: string[]) => string
  /**
   * Day separators for the last two days. Older days are formatted by `locale`. Defaults come from
   * Intl for `locale`.
   */
  today?: string
  yesterday?: string
  /** Screen reader announcement of who is typing. */
  typing?: (names: string[]) => string
  /** The pill when new messages land out of view. The count inside it rolls. */
  newMessages?: (count: number) => string
  jumpToLatest?: string
  /** Name shown for a message whose author is not in `participants`. */
  unknownAuthor?: string
  addReaction?: string
  /** Accessible name of the reaction picker and of the reactions under a message. */
  reactions?: string
  /** Accessible name of an emoji in the picker. */
  reactWith?: (emoji: string) => string
  /** Accessible name of a reaction under a message. */
  reactionCount?: (emoji: string, count: number, includesYou: boolean) => string
  /** Accessible name of the reply button beside a message. */
  reply?: string
  /** Accessible name of a quote, which scrolls to the message it quotes. */
  quoted?: (name: string) => string
  /** Shown for a quote whose message is not in the thread. */
  quoteMissing?: string
  /** The divider before the first unread message. */
  unread?: string
  /** Toggle labels of a long message folded by `collapseAfter`. */
  showMore?: string
  showLess?: string
}

const COMPOSER_LABELS: Required<ChatComposerLabels> = {
  send: 'Send',
  attach: 'Attach files',
  attachments: 'Attachments',
  removeFile: (name) => `Remove ${name}`,
  replyingTo: (name) => `Replying to ${name}`,
  cancelReply: 'Cancel reply',
}

const firstName = (name: string) => name.split(' ')[0]
const THREAD_LABELS: Omit<Required<ChatThreadLabels>, 'today' | 'yesterday'> = {
  ...COMPOSER_LABELS,
  sending: 'Sending',
  sent: 'Sent',
  delivered: 'Delivered',
  read: 'Read',
  failed: 'Not delivered',
  retry: 'Retry',
  readBy: (names) => `Read by ${names.join(', ')}`,
  typing: (names) =>
    names.length === 1
      ? `${firstName(names[0]!)} is typing`
      : names.length === 2
        ? `${firstName(names[0]!)} and ${firstName(names[1]!)} are typing`
        : 'Several people are typing',
  newMessages: (count) => `${count} new ${count === 1 ? 'message' : 'messages'}`,
  jumpToLatest: 'Jump to latest',
  unknownAuthor: 'Unknown',
  addReaction: 'Add reaction',
  reactions: 'Reactions',
  reactWith: (emoji) => `React with ${emoji}`,
  reactionCount: (emoji, count, includesYou) =>
    `${emoji} ${count}${includesYou ? ', including you' : ''}`,
  reply: 'Reply',
  quoted: (name) => `Reply to ${name}, show message`,
  quoteMissing: 'Message not loaded',
  unread: 'New messages',
  showMore: 'Show more',
  showLess: 'Show less',
}

/** A key passed as undefined keeps its default too. */
const withDefaults = <T extends object, D extends object>(defaults: D, given?: T): D => ({
  ...defaults,
  ...Object.fromEntries(Object.entries(given ?? {}).filter(([, value]) => value !== undefined)),
})

/** "Today" and "Yesterday" in the thread's language, from Intl, with a capital first letter. */
function relativeDay(locale: string, offset: 0 | -1) {
  const word = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(offset, 'day')
  return word.charAt(0).toLocaleUpperCase(locale) + word.slice(1)
}

export interface ChatThreadHandle {
  scrollToBottom: (smooth?: boolean) => void
  focusComposer: () => void
}

export interface ChatThreadProps {
  participants: ChatParticipant[]
  currentUserId: string
  /** Controlled messages, oldest first. Leave it out to let the thread keep its own list. */
  messages?: ChatMessage[]
  defaultMessages?: ChatMessage[]
  /** Participant ids currently typing. */
  typing?: string[]
  /**
   * The last message each participant has read, by participant id. Their avatar sits under that
   * message and glides as it moves.
   */
  readBy?: Record<string, string>
  /**
   * Called with the composer's text and files. Uncontrolled threads also append the message
   * themselves.
   */
  onSend?: (draft: ChatDraft) => void | Promise<void>
  onReact?: (messageId: string, emoji: string) => void
  onRetry?: (messageId: string) => void
  /** Emoji offered by the reaction picker. */
  reactions?: string[]
  placeholder?: string
  /** Show the composer. Defaults to true. */
  composer?: boolean
  allowAttachments?: boolean
  /** File types the attach button offers, as for `<input accept>`. */
  accept?: string
  /**
   * Messages from one person closer together than this, in ms, share a group. Defaults to five
   * minutes.
   */
  groupWindow?: number
  /** The id of the first unread message; a divider sits above it. */
  unreadFrom?: string
  /** Folds a message's text after this many lines behind Show more. Off when left out. */
  collapseAfter?: number
  locale?: string
  /** Accessible name of the message log. */
  label?: string
  /** Words for localization. Leave out any key to keep its English default. */
  labels?: ChatThreadLabels
  className?: string
}

type Row =
  | { type: 'day'; key: string; label: string }
  | { type: 'unread'; key: string }
  | {
      type: 'message'
      key: string
      message: ChatMessage
      author: ChatParticipant
      mine: boolean
      first: boolean
      last: boolean
      index: number
    }

const { spring, duration, ease, blur } = motionTokens
const enter = [...ease.enter] as [number, number, number, number]
const standard = [...ease.standard] as [number, number, number, number]
const physical = (visualDuration: number, bounce: number): Transition => {
  const root = (2 * Math.PI) / (visualDuration * 1.2)
  return { type: 'spring', stiffness: root * root, damping: 2 * (1 - bounce) * root, mass: 1 }
}
const SETTLE = physical(0.44, 0),
  GROW = physical(spring.smooth.visualDuration, 0),
  POP = physical(0.3, 0),
  ARRIVE = physical(0.46, 0)
const DEFAULT_REACTIONS = ['👍', '❤️', '😂', '🎉', '👀', '🙏']
const STICK_DISTANCE = 48,
  FAR_DISTANCE = 180

/**
 * A message row; the first of a group, or the first after a day separator, sits further from what
 * came before.
 */
const rowClass = 'group/row relative flex items-end gap-2 [[data-day]+&]:mt-2.5'
const stackClass = 'flex max-w-[min(78%,34rem)] min-w-0 flex-col gap-1 max-[420px]:max-w-[84%]'
const lineClass = 'relative flex max-w-full items-center gap-1.5'
/**
 * The author's face sits in the gutter, level with the bottom of their last bubble rather than the
 * reactions under it.
 */
const faceClass = 'absolute bottom-0 -left-9 flex'
/**
 * Bubbles in a group share a soft edge on the author's side, so a run of messages reads as one
 * voice. Incoming bubbles sit on the raised surface in dark mode, where the hover fill is too close
 * to the thread behind them.
 */
const bubbleClass = (mine: boolean, first: boolean, last: boolean) =>
  cn(
    'max-w-full rounded-[18px] text-(length:--text-sm) wrap-anywhere whitespace-pre-wrap',
    mine ? 'bg-accent text-on-accent' : 'bg-hover text-ink dark:bg-surface',
    !first && (mine ? 'rounded-tr-[6px]' : 'rounded-tl-[6px]'),
    !last && (mine ? 'rounded-br-[6px]' : 'rounded-bl-[6px]'),
  )

const subscribe = () => () => {}
function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
}

const toDate = (value: ChatMessage['createdAt']) =>
  value instanceof Date ? value : new Date(value)
const dayKey = (date: Date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`

function dayLabel(date: Date, locale: string, words: { today: string; yesterday: string }) {
  const today = new Date()
  const start = (value: Date) =>
    new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  const days = Math.round((start(today) - start(date)) / 86_400_000)
  if (days === 0) return words.today
  if (days === 1) return words.yesterday
  if (days > 1 && days < 7) return date.toLocaleDateString(locale, { weekday: 'long' })
  return date.toLocaleDateString(locale, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  })
}

/**
 * Puts `node` where `value` appears in a translated sentence, so a rolling count sits wherever the
 * language puts the number.
 */
function withCount(text: string, value: number, node: ReactNode) {
  const digits = String(value),
    at = text.indexOf(digits)
  return at === -1 ? (
    text
  ) : (
    <>
      {text.slice(0, at)}
      {node}
      {text.slice(at + digits.length)}
    </>
  )
}

export function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function Avatar({ person, size }: { person: ChatParticipant; size: number }) {
  return (
    <span
      className="inline-grid flex-none place-items-center overflow-hidden rounded-full bg-hover font-medium text-ink-2"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {person.avatar ? (
        // eslint-disable-next-line @next/next/no-img-element -- registry components stay framework agnostic
        <img
          className="size-full object-cover"
          src={person.avatar}
          alt=""
          width={size}
          height={size}
          loading="lazy"
        />
      ) : (
        initials(person.name)
      )}
    </span>
  )
}

/** A count that rolls up or down when it changes. */
function Count({ value, reduced }: { value: number; reduced: boolean }) {
  const [last, setLast] = useState({ value, direction: 1 })
  if (last.value !== value) setLast({ value, direction: value > last.value ? 1 : -1 })
  const direction = last.value !== value ? (value > last.value ? 1 : -1) : last.direction
  return (
    <span className="inline-grid overflow-hidden tabular-nums [&>span]:[grid-area:1/1]">
      <AnimatePresence initial={false} mode="popLayout" custom={direction}>
        <motion.span
          key={value}
          custom={direction}
          variants={{
            in: (dir: number) => ({ opacity: 0, y: reduced ? 0 : dir * 8 }),
            rest: { opacity: 1, y: 0 },
            out: (dir: number) => ({ opacity: 0, y: reduced ? 0 : dir * -8 }),
          }}
          initial="in"
          animate="rest"
          exit="out"
          transition={reduced ? { duration: duration.fast } : spring.snappy}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/** Three dots that breathe in sequence. Reduced motion shows them still. */
function TypingDots() {
  const dot =
    'size-1.5 rounded-full bg-ink-3 animate-chat-thread-breathe motion-reduce:animate-none motion-reduce:opacity-60'
  return (
    <span className="inline-flex gap-1" aria-hidden="true">
      <i className={dot} />
      <i className={dot} style={{ animationDelay: '.16s' }} />
      <i className={dot} style={{ animationDelay: '.32s' }} />
    </span>
  )
}

function useAutoHeight(mirror: RefObject<HTMLElement | null>, maxHeight: number, reduced: boolean) {
  const height = useMotionValue<number | 'auto'>('auto')
  const measured = useRef(false)
  useLayoutEffect(() => {
    const node = mirror.current
    if (!node) return
    const fit = () => {
      const target = Math.min(maxHeight, node.offsetHeight)
      if (!measured.current || reduced) {
        height.jump(target)
        measured.current = true
        return
      }
      animate(height, target, GROW)
    }
    fit()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(fit)
    observer.observe(node)
    return () => observer.disconnect()
  }, [height, maxHeight, mirror, reduced])
  return height
}

interface Pending {
  id: string
  file: File
  url?: string
}
/**
 * The textarea and its hidden sizing mirror share one text box, so the mirror measures exactly what
 * the field shows.
 */
const fieldText =
  'm-0 box-border w-full border-0 pt-[9px] pr-1.5 pb-[9px] pl-4 text-(length:--text-base) leading-[22px] tracking-body wrap-break-word whitespace-pre-wrap [word-break:break-word]'

export interface ChatComposerProps {
  onSend: (draft: ChatDraft) => void
  placeholder?: string
  allowAttachments?: boolean
  accept?: string
  disabled?: boolean
  /** The message being answered; it shows above the field with a button to stop. */
  replyTo?: ChatReplyPreview
  onCancelReply?: () => void
  /** Words for localization. Leave out any key to keep its English default. */
  labels?: ChatComposerLabels
  className?: string
}

export interface ChatComposerHandle {
  focus: () => void
}

/**
 * The message box on its own: autosizing text, attachments by button, paste, or drop, and a send
 * button that morphs when there is something to send.
 */
export const ChatComposer = forwardRef<ChatComposerHandle, ChatComposerProps>(function ChatComposer(
  {
    onSend,
    placeholder = 'Message',
    allowAttachments = true,
    accept,
    disabled,
    replyTo,
    onCancelReply,
    labels,
    className,
  },
  ref,
) {
  const t = withDefaults(COMPOSER_LABELS, labels)
  const reduced = !!useReducedMotion()
  const [text, setText] = useState('')
  const [files, setFiles] = useState<Pending[]>([])
  const [dragging, setDragging] = useState(false)
  const [sent, setSent] = useState(0)
  const areaRef = useRef<HTMLTextAreaElement>(null)
  const pickerRef = useRef<HTMLInputElement>(null)
  const mirrorRef = useRef<HTMLDivElement>(null)
  const height = useAutoHeight(mirrorRef, 6 * 22 + 18, reduced)
  const ready = !disabled && (text.trim().length > 0 || files.length > 0)
  const counter = useRef(0)

  useImperativeHandle(ref, () => ({ focus: () => areaRef.current?.focus() }), [])

  const filesRef = useRef(files)
  useEffect(() => {
    filesRef.current = files
  }, [files])
  useEffect(
    () => () => filesRef.current.forEach((entry) => entry.url && URL.revokeObjectURL(entry.url)),
    [],
  )

  const add = (list: FileList | File[] | null) => {
    if (!allowAttachments || !list) return
    const next = Array.from(list)
      .slice(0, 10)
      .map((file) => ({
        id: `file-${++counter.current}`,
        file,
        url: file.type.startsWith('image/') ? URL.createObjectURL(file) : undefined,
      }))
    if (next.length) setFiles((current) => [...current, ...next])
  }
  const remove = (id: string) =>
    setFiles((current) =>
      current.filter((entry) => {
        if (entry.id === id && entry.url) URL.revokeObjectURL(entry.url)
        return entry.id !== id
      }),
    )

  const send = () => {
    if (!ready) return
    onSend({ text: text.trim(), files: files.map((entry) => entry.file) })
    files.forEach((entry) => entry.url && URL.revokeObjectURL(entry.url))
    setFiles([])
    setText('')
    setSent((count) => count + 1)
    areaRef.current?.focus()
  }

  const onKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      send()
    } else if (event.key === 'Escape' && replyTo && onCancelReply) {
      event.preventDefault()
      onCancelReply()
    }
  }
  const onPaste = (event: ReactClipboardEvent<HTMLTextAreaElement>) => {
    if (!allowAttachments || !event.clipboardData.files.length) return
    event.preventDefault()
    add(event.clipboardData.files)
  }
  const onDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!allowAttachments) return
    event.preventDefault()
    setDragging(false)
    add(event.dataTransfer.files)
  }

  const tray = reduced
    ? { opacity: 0 }
    : { opacity: 0, scale: 0.9, filter: `blur(${blur.subtle}px)` }

  return (
    <div
      className={cn(
        'grid border-t border-line-soft px-3 pt-2.5 pb-3 transition-[background-color] duration-fast ease-standard',
        dragging && 'bg-accent-tint',
        className,
      )}
      data-dragging={dragging || undefined}
      onDragOver={(event) => {
        if (allowAttachments && event.dataTransfer.types.includes('Files')) {
          event.preventDefault()
          setDragging(true)
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false)
      }}
      onDrop={onDrop}
    >
      <AnimatePresence initial={false}>
        {replyTo && (
          <motion.div
            key="reply"
            className="overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={
              reduced ? { duration: 0 } : { height: GROW, opacity: { duration: duration.fast } }
            }
          >
            <div className="mb-2 ml-1 flex items-center gap-2.5 border-l-2 border-accent py-0.5 pl-2.5">
              <Reply
                size={15}
                strokeWidth={1.75}
                className="flex-none text-ink-2"
                aria-hidden="true"
              />
              <span className="grid min-w-0 flex-1">
                <span className="truncate text-(length:--text-xs) font-medium text-ink">
                  {t.replyingTo(replyTo.author)}
                </span>
                <span className="truncate text-(length:--text-xs) text-ink-2">{replyTo.text}</span>
              </span>
              {onCancelReply && (
                <button
                  type="button"
                  className="grid size-7 flex-none cursor-pointer place-items-center rounded-button border-0 bg-transparent p-0 text-ink-2 transition-[background-color,color] duration-fast ease-standard hover:bg-hover hover:text-ink"
                  aria-label={t.cancelReply}
                  onClick={() => {
                    onCancelReply()
                    areaRef.current?.focus()
                  }}
                >
                  <X size={14} strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence initial={false}>
        {files.length > 0 && (
          <motion.div
            key="tray"
            className="overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={
              reduced ? { duration: 0 } : { height: GROW, opacity: { duration: duration.fast } }
            }
          >
            <ul
              className="m-0 flex scrollbar-none list-none gap-2 overflow-x-auto pt-2 pr-2 pb-2.5 pl-1"
              aria-label={t.attachments}
            >
              <AnimatePresence initial={false} mode="popLayout">
                {files.map((entry) => (
                  <motion.li
                    key={entry.id}
                    className="relative flex-none"
                    layout={!reduced}
                    initial={tray}
                    animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                    exit={{ ...tray, transition: { duration: duration.exit, ease: standard } }}
                    transition={POP}
                  >
                    {entry.url ? (
                      // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
                      <img
                        className="block size-14 rounded-[12px] object-cover"
                        src={entry.url}
                        alt=""
                      />
                    ) : (
                      <span className="box-border grid h-14 w-[168px] grid-cols-[auto_minmax(0,1fr)] content-center gap-x-2 rounded-[12px] border border-line bg-surface px-3 [&>svg]:row-span-2 [&>svg]:self-center [&>svg]:text-ink-2">
                        <FileText size={16} strokeWidth={1.75} aria-hidden="true" />
                        <span className="truncate text-(length:--text-xs) font-medium">
                          {entry.file.name}
                        </span>
                        <span className="text-(length:--text-xs) text-ink-3 tabular-nums">
                          {formatBytes(entry.file.size)}
                        </span>
                      </span>
                    )}
                    <button
                      type="button"
                      className="absolute -top-1.5 -right-1.5 grid size-5 cursor-pointer place-items-center rounded-button border-2 border-surface bg-ink p-0 text-page"
                      aria-label={t.removeFile(entry.file.name)}
                      onClick={() => remove(entry.id)}
                    >
                      <X size={12} strokeWidth={2.25} />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex items-end gap-1.5">
        {allowAttachments && (
          <>
            <button
              type="button"
              className="mb-px grid size-10 flex-none cursor-pointer place-items-center rounded-button border-0 bg-transparent p-0 text-ink-2 [-webkit-tap-highlight-color:transparent] [transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-instant)_var(--ease-standard)] hover:bg-hover hover:text-ink active:transform-[scale(.94)]"
              aria-label={t.attach}
              disabled={disabled}
              onClick={() => pickerRef.current?.click()}
            >
              <Paperclip size={18} strokeWidth={1.75} />
            </button>
            <input
              ref={pickerRef}
              type="file"
              multiple
              accept={accept}
              hidden
              onChange={(event) => {
                add(event.target.files)
                event.target.value = ''
              }}
            />
          </>
        )}
        {/* The field and the send button share one rounded box; the button rides the bottom edge as the text grows. */}
        <div
          className={cn(
            'relative flex min-w-0 flex-1 items-end rounded-[21px] border bg-surface transition-[border-color,background-color] duration-fast ease-standard',
            dragging
              ? 'border-dashed border-accent'
              : 'border-line focus-within:border-line-strong',
          )}
        >
          <motion.div
            className="relative min-w-0 flex-1 overflow-hidden rounded-[20px]"
            style={{ height }}
          >
            <div
              ref={mirrorRef}
              className={cn(fieldText, 'pointer-events-none invisible absolute top-0 left-0')}
              aria-hidden="true"
            >
              {text}
              {'\u200B'}
            </div>
            <textarea
              ref={areaRef}
              className={cn(
                fieldText,
                'absolute inset-0 block h-full resize-none scrollbar-none overflow-y-auto bg-transparent text-ink outline-none placeholder:text-ink-3',
              )}
              value={text}
              rows={1}
              placeholder={placeholder}
              disabled={disabled}
              aria-label={placeholder}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
            />
          </motion.div>
          <button
            type="button"
            className={cn(
              'relative mr-1 mb-1 grid size-8 flex-none place-items-center overflow-hidden rounded-button border-0 p-0 [-webkit-tap-highlight-color:transparent] [transition:background-color_var(--duration-standard)_var(--ease-standard),color_var(--duration-standard)_var(--ease-standard),transform_var(--duration-instant)_var(--ease-standard)]',
              ready
                ? 'cursor-pointer bg-accent text-on-accent active:transform-[scale(.92)]'
                : 'cursor-default bg-transparent text-ink-3',
            )}
            data-ready={ready || undefined}
            aria-label={t.send}
            aria-disabled={!ready}
            onClick={send}
          >
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={sent}
                className="grid place-items-center [grid-area:1/1]"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={
                  reduced
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        y: -18,
                        transition: { duration: duration.fast, ease: standard },
                      }
                }
                transition={reduced ? { duration: duration.fast } : spring.snappy}
              >
                <ArrowUp size={16} strokeWidth={2.25} />
              </motion.span>
            </AnimatePresence>
          </button>
        </div>
      </div>
    </div>
  )
})

const DEFAULT_TYPING: NonNullable<ChatThreadProps['typing']> = []

/**
 * A chat or support thread: grouped messages with day separators, reactions, read receipts that
 * glide to the latest read message, a typing indicator, and a composer. The list stays pinned to
 * the newest message and offers a pill when new messages land out of view.
 */
export const ChatThread = forwardRef<ChatThreadHandle, ChatThreadProps>(function ChatThread(
  {
    participants,
    currentUserId,
    messages: messagesProp,
    defaultMessages,
    typing = DEFAULT_TYPING,
    readBy,
    onSend,
    onReact,
    onRetry,
    reactions = DEFAULT_REACTIONS,
    placeholder = 'Message',
    composer = true,
    allowAttachments = true,
    accept,
    groupWindow = 5 * 60_000,
    unreadFrom,
    collapseAfter,
    locale = 'en-US',
    label = 'Conversation',
    labels,
    className,
  },
  ref,
) {
  const t = useMemo(
    () =>
      withDefaults(
        { ...THREAD_LABELS, today: relativeDay(locale, 0), yesterday: relativeDay(locale, -1) },
        labels,
      ),
    [labels, locale],
  )
  const reduced = !!useReducedMotion()
  const hydrated = useHydrated()
  const uid = useId()
  const [inner, setInner] = useState<ChatMessage[]>(defaultMessages ?? [])
  const messages = messagesProp ?? inner
  const controlled = messagesProp !== undefined
  const people = useMemo(
    () => new Map(participants.map((entry) => [entry.id, entry])),
    [participants],
  )
  const composerRef = useRef<ChatComposerHandle>(null)

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = []
    let lastDay = ''
    messages.forEach((message, index) => {
      const date = toDate(message.createdAt)
      const key = dayKey(date)
      if (key !== lastDay) {
        out.push({
          type: 'day',
          key: `day-${key}`,
          label: hydrated ? dayLabel(date, locale, t) : '',
        })
        lastDay = key
      }
      if (message.id === unreadFrom) out.push({ type: 'unread', key: 'unread' })
      const joins = (other: ChatMessage | undefined) =>
        !!other &&
        other.authorId === message.authorId &&
        dayKey(toDate(other.createdAt)) === key &&
        Math.abs(toDate(other.createdAt).getTime() - date.getTime()) <= groupWindow
      out.push({
        type: 'message',
        key: message.id,
        message,
        index,
        author: people.get(message.authorId) ?? { id: message.authorId, name: t.unknownAuthor },
        mine: message.authorId === currentUserId,
        // The unread divider starts a new group, so the first unread message shows its author.
        first: !joins(messages[index - 1]) || message.id === unreadFrom,
        last: !joins(messages[index + 1]),
      })
    })
    return out
  }, [currentUserId, groupWindow, hydrated, locale, messages, people, t, unreadFrom])
  const byId = useMemo(() => new Map(messages.map((message) => [message.id, message])), [messages])

  /* Replies. Reply sets the message being answered; the next send carries its id. */
  const [replying, setReplying] = useState<string | null>(null)
  const replyingTo = replying ? byId.get(replying) : undefined
  const preview = (message: ChatMessage) => ({
    author: people.get(message.authorId)?.name ?? t.unknownAuthor,
    text: message.text ?? message.attachments?.map((entry) => entry.name).join(', ') ?? '',
  })
  // A quote scrolls to the message it quotes and tints it for a moment.
  const showMessage = (id: string) => {
    const row = scrollRef.current?.querySelector<HTMLElement>(
      `[data-message-id="${CSS.escape(id)}"]`,
    )
    if (!row) return
    row.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
    row
      .querySelector<HTMLElement>('[data-bubble]')
      ?.animate(
        [{ boxShadow: '0 0 0 3px var(--accent-tint)' }, { boxShadow: '0 0 0 3px transparent' }],
        { duration: 1200, easing: 'ease-out' },
      )
  }

  const receipts = useMemo(() => {
    const map = new Map<string, ChatParticipant[]>()
    for (const [personId, messageId] of Object.entries(readBy ?? {})) {
      const who = people.get(personId)
      const read = messages.find((message) => message.id === messageId)
      // A reader's avatar under their own message says nothing new, so it stays hidden until they read past it.
      if (!who || personId === currentUserId || !read || read.authorId === personId) continue
      map.set(messageId, [...(map.get(messageId) ?? []), who])
    }
    return map
  }, [currentUserId, messages, people, readBy])
  const readIndex = useMemo(() => {
    let furthest = -1
    receipts.forEach((_, messageId) => {
      furthest = Math.max(
        furthest,
        messages.findIndex((message) => message.id === messageId),
      )
    })
    return furthest
  }, [messages, receipts])
  const lastMine = useMemo(() => {
    for (let index = messages.length - 1; index >= 0; index--)
      if (messages[index]!.authorId === currentUserId) return index
    return -1
  }, [currentUserId, messages])

  const time = useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    [locale],
  )

  /* Pinning. While the reader is at the bottom, every growth of the content keeps the newest message in view:
     the scroll jumps to the end before paint and the content springs up from where it was, so nothing snaps. */
  const scrollRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const y = useMotionValue(0)
  const stick = useRef(true)
  const lastHeight = useRef(0)
  const reducedRef = useRef(reduced)
  useEffect(() => {
    reducedRef.current = reduced
  }, [reduced])
  const [atBottom, setAtBottom] = useState(true)
  const [far, setFar] = useState(false)
  const [seen, setSeen] = useState(() => messages.length)

  useLayoutEffect(() => {
    const scroller = scrollRef.current,
      content = contentRef.current
    if (!scroller || !content) return
    lastHeight.current = content.offsetHeight
    scroller.scrollTop = scroller.scrollHeight
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      const height = content.offsetHeight,
        delta = height - lastHeight.current
      lastHeight.current = height
      if (!stick.current) return
      scroller.scrollTop = scroller.scrollHeight
      if (delta > 0 && delta < scroller.clientHeight && !reducedRef.current) {
        y.jump(y.get() + delta)
        animate(y, 0, SETTLE)
      }
    })
    observer.observe(content)
    return () => observer.disconnect()
  }, [y])

  // Your own message always brings the thread back to the bottom.
  const known = useRef(new Set(messages.map((message) => message.id)))
  useLayoutEffect(() => {
    const fresh = messages.filter((message) => !known.current.has(message.id))
    fresh.forEach((message) => known.current.add(message.id))
    if (fresh.some((message) => message.authorId === currentUserId)) stick.current = true
  }, [currentUserId, messages])

  const onScroll = () => {
    const scroller = scrollRef.current
    if (!scroller) return
    const distance = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight
    stick.current = distance < STICK_DISTANCE
    setAtBottom(stick.current)
    setFar(distance > FAR_DISTANCE)
    if (stick.current) setSeen(messages.length)
  }

  const scrollToBottom = useCallback((smooth = true) => {
    const scroller = scrollRef.current
    if (!scroller) return
    stick.current = true
    scroller.scrollTo({
      top: scroller.scrollHeight,
      behavior: smooth && !reducedRef.current ? 'smooth' : 'auto',
    })
  }, [])

  useImperativeHandle(
    ref,
    () => ({ scrollToBottom, focusComposer: () => composerRef.current?.focus() }),
    [scrollToBottom],
  )

  const unread = atBottom
    ? 0
    : messages.slice(seen).filter((message) => message.authorId !== currentUserId).length
  const pill = !atBottom && (unread > 0 || far)

  /* Reactions and the picker. */
  const [picker, setPicker] = useState<string | null>(null)
  const react = (messageId: string, emoji: string) => {
    setPicker(null)
    onReact?.(messageId, emoji)
    if (controlled) return
    setInner((current) =>
      current.map((message) => {
        if (message.id !== messageId) return message
        const list = [...(message.reactions ?? [])]
        const at = list.findIndex((entry) => entry.emoji === emoji)
        const found = list[at]
        if (!found) list.push({ emoji, count: 1, mine: true })
        else if (found.mine) list[at] = { ...found, count: found.count - 1, mine: false }
        else list[at] = { ...found, count: found.count + 1, mine: true }
        return { ...message, reactions: list.filter((entry) => entry.count > 0) }
      }),
    )
  }

  const counter = useRef(0)
  const send = (composed: ChatDraft) => {
    stick.current = true
    const draft = replying ? { ...composed, replyTo: replying } : composed
    setReplying(null)
    const result = onSend?.(draft)
    if (controlled) return result
    const attachments: ChatAttachment[] = draft.files.map((file, index) => ({
      id: `local-file-${++counter.current}-${index}`,
      name: file.name,
      size: file.size,
      kind: file.type.startsWith('image/') ? 'image' : 'file',
      url: URL.createObjectURL(file),
    }))
    setInner((current) => [
      ...current,
      {
        id: `local-${Date.now()}-${++counter.current}`,
        authorId: currentUserId,
        text: draft.text || undefined,
        attachments,
        createdAt: new Date(),
        status: 'sent',
        replyTo: draft.replyTo,
      },
    ])
  }

  const typers = typing
    .map((id) => people.get(id))
    .filter((entry): entry is ChatParticipant => !!entry && entry.id !== currentUserId)
  const typingLabel = typers.length ? t.typing(typers.map((entry) => entry.name)) : ''

  const arrive = (mine: boolean) =>
    reduced
      ? { opacity: 0 }
      : { opacity: 0, scale: 0.92, y: 14, x: mine ? 8 : -8, filter: `blur(${blur.subtle}px)` }

  return (
    <div
      className={cn(
        'flex h-full min-h-0 flex-col font-body text-(length:--text-sm) leading-body tracking-body text-ink',
        className,
      )}
    >
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={scrollRef}
          className="min-h-0 flex-1 scrollbar-thin scrollbar-gutter-stable overflow-x-hidden overflow-y-auto overscroll-contain"
          onScroll={onScroll}
          data-chat-scroller=""
        >
          {/* The content springs up from where it was when the thread grows; the clip keeps that travel out of the scroll range. */}
          <div className="overflow-clip">
            <motion.div
              ref={contentRef}
              className="px-4 pt-3 pb-3.5 will-change-transform max-[420px]:px-3"
              style={{ y }}
            >
              <ol
                className="m-0 flex list-none flex-col p-0"
                role="log"
                aria-label={label}
                aria-live="polite"
                aria-relevant="additions"
              >
                <AnimatePresence initial={false}>
                  {rows.map((row) => {
                    // Before hydration the label is empty; a no-break space keeps the separator's height.
                    if (row.type === 'day')
                      return (
                        <li
                          key={row.key}
                          className="flex items-center gap-3 px-1 pt-5 pb-1 text-(length:--text-xs) font-medium text-ink-3 before:h-px before:flex-1 before:bg-line-soft before:content-[''] after:h-px after:flex-1 after:bg-line-soft after:content-[''] first:pt-1"
                          data-day=""
                        >
                          <span suppressHydrationWarning>{row.label || '\u00A0'}</span>
                        </li>
                      )
                    if (row.type === 'unread')
                      return (
                        <li
                          key={row.key}
                          className="flex items-center gap-3 px-1 pt-5 pb-1 text-(length:--text-xs) font-medium text-accent-ink after:h-px after:flex-1 after:bg-accent after:content-[''] first:pt-1"
                          data-day=""
                          data-unread=""
                        >
                          {t.unread}
                        </li>
                      )
                    const { message, author, mine, first, last, index } = row
                    const quoted = message.replyTo ? byId.get(message.replyTo) : undefined
                    const date = toDate(message.createdAt)
                    const seenBy = receipts.get(message.id) ?? []
                    const showStatus = index === lastMine && mine
                    const status =
                      message.status === 'failed'
                        ? 'failed'
                        : message.status === 'sending'
                          ? 'sending'
                          : readIndex >= index
                            ? 'read'
                            : (message.status ?? 'sent')
                    const images =
                      message.attachments?.filter((entry) => entry.kind === 'image' && entry.url) ??
                      []
                    const files =
                      message.attachments?.filter(
                        (entry) => entry.kind !== 'image' || !entry.url,
                      ) ?? []
                    return (
                      <motion.li
                        key={row.key}
                        className={cn(rowClass, first ? 'mt-3.5' : 'mt-0.5', mine && 'justify-end')}
                        data-chat-row=""
                        data-message-id={message.id}
                        data-mine={mine || undefined}
                        data-first={first || undefined}
                        data-last={last || undefined}
                        data-failed={message.status === 'failed' || undefined}
                        initial={arrive(mine)}
                        animate={{ opacity: 1, scale: 1, y: 0, x: 0, filter: 'blur(0px)' }}
                        exit={{ opacity: 0, transition: { duration: duration.exit } }}
                        transition={
                          reduced
                            ? { duration: duration.fast }
                            : {
                                ...ARRIVE,
                                opacity: { duration: duration.standard, ease: enter },
                                filter: { duration: duration.standard, ease: enter },
                              }
                        }
                        style={{ transformOrigin: mine ? '100% 100%' : '0 100%' }}
                      >
                        {!mine && <div className="w-7 flex-none self-end" />}
                        <div className={cn(stackClass, mine ? 'items-end' : 'items-start')}>
                          {first && (
                            <p className="m-0 mb-0.5 flex items-baseline gap-1.5 px-3 text-(length:--text-xs) text-ink-3 tabular-nums">
                              {!mine && (
                                <span className="font-medium text-ink-2">{author.name}</span>
                              )}
                              <time dateTime={date.toISOString()} suppressHydrationWarning>
                                {hydrated ? time.format(date) : ''}
                              </time>
                            </p>
                          )}
                          <div className={cn(lineClass, mine && 'flex-row-reverse')}>
                            {!mine && last && (
                              <span className={faceClass}>
                                <Avatar person={author} size={28} />
                              </span>
                            )}
                            <div
                              className={cn(
                                'flex min-w-0 flex-col gap-1',
                                mine ? 'items-end' : 'items-start',
                              )}
                            >
                              {message.replyTo && (
                                <button
                                  type="button"
                                  disabled={!quoted}
                                  aria-label={
                                    quoted ? t.quoted(preview(quoted).author) : t.quoteMissing
                                  }
                                  onClick={() => message.replyTo && showMessage(message.replyTo)}
                                  className={cn(
                                    'grid max-w-full min-w-0 cursor-pointer gap-px rounded-chip border-0 border-l-2 border-line-strong bg-transparent py-0.5 pr-2 pl-2.5 text-left text-(length:--text-xs) transition-[background-color] duration-fast ease-standard enabled:hover:bg-hover disabled:cursor-default',
                                  )}
                                >
                                  {quoted ? (
                                    <>
                                      <span className="truncate font-medium text-ink-2">
                                        {preview(quoted).author}
                                      </span>
                                      <span className="line-clamp-2 text-ink-2">
                                        {preview(quoted).text}
                                      </span>
                                    </>
                                  ) : (
                                    <span className="text-ink-3">{t.quoteMissing}</span>
                                  )}
                                </button>
                              )}
                              {images.length > 0 && (
                                <div
                                  className={cn(
                                    'grid w-[min(240px,100%)] gap-[3px]',
                                    images.length === 1
                                      ? 'grid-cols-1'
                                      : 'grid-cols-2 overflow-hidden rounded-[16px]',
                                  )}
                                  data-count={Math.min(images.length, 4)}
                                >
                                  {images.slice(0, 4).map((image, at) => (
                                    <a
                                      key={image.id}
                                      className={cn(
                                        'relative block overflow-hidden bg-hover',
                                        images.length === 1
                                          ? 'aspect-4/3 rounded-[16px]'
                                          : 'rounded-[6px]',
                                        images.length > 1 &&
                                          (Math.min(images.length, 4) === 3 && at === 0
                                            ? 'col-span-2 aspect-2/1'
                                            : 'aspect-square'),
                                      )}
                                      href={image.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      style={
                                        images.length === 1 && image.width && image.height
                                          ? { aspectRatio: `${image.width} / ${image.height}` }
                                          : undefined
                                      }
                                    >
                                      {/* eslint-disable-next-line @next/next/no-img-element -- registry components stay framework agnostic */}
                                      <img
                                        className="block size-full object-cover"
                                        src={image.url}
                                        alt={image.alt ?? image.name}
                                        loading="lazy"
                                      />
                                      {at === 3 && images.length > 4 && (
                                        <span className="absolute inset-0 grid place-items-center bg-[oklch(0%_0_0/.45)] text-(length:--text-lg) font-medium text-white">
                                          +{images.length - 4}
                                        </span>
                                      )}
                                    </a>
                                  ))}
                                </div>
                              )}
                              {files.map((file) => (
                                <a
                                  key={file.id}
                                  className="flex max-w-full items-center gap-2.5 rounded-[16px] border border-line bg-surface py-[9px] pr-3.5 pl-[11px] text-ink no-underline transition-[background-color] duration-fast ease-standard hover:bg-hover [&>svg]:flex-none [&>svg]:text-ink-2"
                                  href={file.url}
                                  download={file.name}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <FileText size={18} strokeWidth={1.75} aria-hidden="true" />
                                  <span className="grid min-w-0">
                                    <span className="truncate font-medium">{file.name}</span>
                                    {file.size !== undefined && (
                                      <span className="text-(length:--text-xs) text-ink-3 tabular-nums">
                                        {formatBytes(file.size)}
                                      </span>
                                    )}
                                  </span>
                                </a>
                              ))}
                              {message.text && (
                                <div
                                  className={cn(
                                    bubbleClass(mine, first, last),
                                    'pt-2 pr-[13px] pb-[9px] pl-[13px]',
                                    message.status === 'failed' && 'opacity-60',
                                    // A folded message's toggle takes the bubble's own text colour.
                                    collapseAfter &&
                                      '[&_button[aria-expanded]]:text-current [&_button[aria-expanded]]:hover:opacity-80',
                                  )}
                                  data-bubble=""
                                  title={
                                    hydrated
                                      ? date.toLocaleString(locale, {
                                          dateStyle: 'medium',
                                          timeStyle: 'short',
                                        })
                                      : undefined
                                  }
                                >
                                  {collapseAfter ? (
                                    <ExpandableText
                                      className="gap-1 text-current"
                                      lines={collapseAfter}
                                      moreLabel={t.showMore}
                                      lessLabel={t.showLess}
                                    >
                                      {message.text}
                                    </ExpandableText>
                                  ) : (
                                    message.text
                                  )}
                                </div>
                              )}
                            </div>
                            {composer && (
                              <button
                                type="button"
                                className={cn(
                                  'grid size-7 flex-none cursor-pointer place-items-center rounded-button border-0 bg-transparent p-0 text-ink-3 opacity-0 transition-[opacity,background-color,color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] group-focus-within/row:opacity-100 group-hover/row:opacity-100 hover:bg-hover hover:text-ink [@media(hover:none)]:[[data-chat-row]:not(:focus-within)_&]:opacity-70',
                                  replying === message.id && 'bg-hover text-ink opacity-100',
                                )}
                                aria-label={t.reply}
                                aria-pressed={replying === message.id}
                                onClick={() => {
                                  setReplying(message.id)
                                  composerRef.current?.focus()
                                }}
                              >
                                <Reply size={16} strokeWidth={1.75} aria-hidden="true" />
                              </button>
                            )}
                            <ReactionPicker
                              open={picker === message.id}
                              mine={mine}
                              reactions={reactions}
                              reduced={reduced}
                              labels={t}
                              id={`${uid}-picker-${message.id}`}
                              onToggle={() =>
                                setPicker((current) => (current === message.id ? null : message.id))
                              }
                              onClose={() => setPicker(null)}
                              onPick={(emoji) => react(message.id, emoji)}
                            />
                          </div>
                          <AnimatePresence initial={false}>
                            {!!message.reactions?.length && (
                              <motion.div
                                key="reactions"
                                className={cn(
                                  '-mx-1 -my-0.5 overflow-hidden py-0.5',
                                  mine ? 'pr-2 pl-1' : 'pr-1 pl-2',
                                )}
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={
                                  reduced
                                    ? { duration: 0 }
                                    : { height: GROW, opacity: { duration: duration.fast } }
                                }
                              >
                                <ul
                                  className={cn(
                                    'm-0 flex list-none flex-wrap gap-1 p-0',
                                    mine && 'justify-end',
                                  )}
                                  aria-label={t.reactions}
                                >
                                  <AnimatePresence initial={false} mode="popLayout">
                                    {message.reactions.map((reaction) => (
                                      <motion.li
                                        key={reaction.emoji}
                                        layout={!reduced}
                                        initial={
                                          reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }
                                        }
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
                                        transition={POP}
                                      >
                                        <button
                                          type="button"
                                          className={cn(
                                            'inline-flex h-[26px] cursor-pointer items-center gap-[5px] rounded-button border pr-[9px] pl-[7px] text-(length:--text-xs) leading-none font-medium tabular-nums [-webkit-tap-highlight-color:transparent] [transition:background-color_var(--duration-fast)_var(--ease-standard),border-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-instant)_var(--ease-standard)] hover:border-line-strong active:transform-[scale(.95)] [&>span:first-child]:text-[14px]',
                                            reaction.mine
                                              ? 'border-[color-mix(in_oklab,var(--accent)_28%,transparent)] bg-[color-mix(in_oklab,var(--accent)_8%,var(--surface))] text-ink'
                                              : 'border-line-soft bg-surface text-ink-2',
                                          )}
                                          aria-pressed={!!reaction.mine}
                                          aria-label={t.reactionCount(
                                            reaction.emoji,
                                            reaction.count,
                                            !!reaction.mine,
                                          )}
                                          onClick={() => react(message.id, reaction.emoji)}
                                        >
                                          <span aria-hidden="true">{reaction.emoji}</span>
                                          <Count value={reaction.count} reduced={reduced} />
                                        </button>
                                      </motion.li>
                                    ))}
                                  </AnimatePresence>
                                </ul>
                              </motion.div>
                            )}
                          </AnimatePresence>
                          {(showStatus || seenBy.length > 0) && (
                            <div className="flex min-h-4 items-center gap-1.5 px-1.5 pt-px pb-0 text-(length:--text-xs) text-ink-3">
                              {showStatus && (
                                <span
                                  className={cn(
                                    status === 'failed' &&
                                      'inline-flex items-center gap-2 text-red',
                                  )}
                                  data-status={status}
                                >
                                  {status === 'failed' ? (
                                    <>
                                      {t.failed}
                                      {onRetry && (
                                        <button
                                          type="button"
                                          className="inline-flex cursor-pointer items-center gap-1 rounded-button border border-line bg-surface px-2 py-0.5 leading-4 font-medium text-ink transition-[background-color,border-color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:border-line-strong hover:bg-hover [&>svg]:text-ink-2"
                                          onClick={() => onRetry(message.id)}
                                        >
                                          <RotateCw size={12} strokeWidth={2} aria-hidden="true" />
                                          {t.retry}
                                        </button>
                                      )}
                                    </>
                                  ) : (
                                    t[status]
                                  )}
                                </span>
                              )}
                              {seenBy.length > 0 && (
                                <span
                                  className="inline-flex"
                                  aria-label={t.readBy(seenBy.map((entry) => entry.name))}
                                >
                                  {seenBy.map((entry) => (
                                    <motion.span
                                      key={entry.id}
                                      layoutId={reduced ? undefined : `${uid}-receipt-${entry.id}`}
                                      className="inline-flex rounded-full shadow-[0_0_0_2px_var(--surface)] not-first:-ml-1"
                                      transition={SETTLE}
                                    >
                                      <Avatar person={entry} size={16} />
                                    </motion.span>
                                  ))}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </motion.li>
                    )
                  })}
                  {typers.length > 0 && (
                    <motion.li
                      key="typing"
                      className={cn(rowClass, 'mt-3.5')}
                      data-first
                      data-last
                      aria-hidden="true"
                      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={
                        reduced
                          ? { opacity: 0 }
                          : {
                              opacity: 0,
                              scale: 0.9,
                              transition: { duration: duration.exit, ease: standard },
                            }
                      }
                      transition={reduced ? { duration: duration.fast } : spring.snappy}
                      style={{ transformOrigin: '0 100%' }}
                    >
                      <div className="w-7 flex-none self-end" />
                      <div className={cn(stackClass, 'items-start')}>
                        <div className={lineClass}>
                          <span className={faceClass}>
                            <Avatar person={typers[0]!} size={28} />
                          </span>
                          <div
                            className={cn(
                              bubbleClass(false, true, true),
                              'box-border grid h-9 place-items-center px-3.5',
                            )}
                          >
                            <TypingDots />
                          </div>
                        </div>
                      </div>
                    </motion.li>
                  )}
                </AnimatePresence>
              </ol>
            </motion.div>
          </div>
        </div>
        <span className="sr-only" role="status">
          {typingLabel}
        </span>
        <AnimatePresence>
          {pill && (
            <motion.button
              key="pill"
              type="button"
              className="absolute bottom-3 left-1/2 z-6 inline-flex h-8 -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-button border border-line bg-surface pr-3.5 pl-[11px] text-(length:--text-xs) font-medium whitespace-nowrap text-ink shadow-floating [-webkit-tap-highlight-color:transparent] active:scale-97"
              onClick={() => scrollToBottom()}
              layout={!reduced}
              style={{ borderRadius: 16 }}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reduced
                  ? { opacity: 0 }
                  : {
                      opacity: 0,
                      y: 12,
                      scale: 0.94,
                      transition: { duration: duration.exit, ease: standard },
                    }
              }
              transition={
                reduced
                  ? { duration: duration.fast }
                  : { ...spring.morph, opacity: { duration: duration.fast } }
              }
            >
              {/* Icon and label hold their own size while the pill's width morphs, so the text never stretches. */}
              <motion.span
                className="inline-grid place-items-center"
                layout={reduced ? false : 'position'}
                transition={spring.morph}
              >
                <ArrowDown size={14} strokeWidth={2} aria-hidden="true" />
              </motion.span>
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  key={unread > 0 ? 'new' : 'latest'}
                  className="inline-flex gap-[.3em]"
                  layout={reduced ? false : 'position'}
                  initial={{ opacity: 0, filter: `blur(${blur.subtle}px)` }}
                  animate={{ opacity: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, filter: `blur(${blur.subtle}px)` }}
                  transition={{ duration: duration.fast }}
                >
                  {unread > 0
                    ? withCount(
                        t.newMessages(unread),
                        unread,
                        <Count value={unread} reduced={reduced} />,
                      )
                    : t.jumpToLatest}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      {composer && (
        <ChatComposer
          ref={composerRef}
          onSend={send}
          placeholder={placeholder}
          allowAttachments={allowAttachments}
          accept={accept}
          replyTo={replyingTo ? preview(replyingTo) : undefined}
          onCancelReply={() => setReplying(null)}
          labels={t}
        />
      )}
    </div>
  )
})

function ReactionPicker({
  open,
  mine,
  reactions,
  reduced,
  labels,
  id,
  onToggle,
  onClose,
  onPick,
}: {
  open: boolean
  mine: boolean
  reactions: string[]
  reduced: boolean
  labels: Pick<Required<ChatThreadLabels>, 'addReaction' | 'reactions' | 'reactWith'>
  id: string
  onToggle: () => void
  onClose: () => void
  onPick: (emoji: string) => void
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [active, setActive] = useState(0)
  const [below, setBelow] = useState(false)
  /** The picker opens above the bubble unless that would run past the top of the thread. */
  const toggle = () => {
    const wrap = wrapRef.current,
      scroller = wrap?.closest('[data-chat-scroller]')
    if (!open && wrap && scroller)
      setBelow(wrap.getBoundingClientRect().top - scroller.getBoundingClientRect().top < 56)
    onToggle()
  }

  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])
  useEffect(() => {
    if (!open) return
    const down = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) closeRef.current()
    }
    document.addEventListener('pointerdown', down)
    const frame = requestAnimationFrame(() =>
      wrapRef.current
        ?.querySelector<HTMLElement>("[data-emoji-index='0']")
        ?.focus({ preventScroll: true }),
    )
    return () => {
      document.removeEventListener('pointerdown', down)
      cancelAnimationFrame(frame)
    }
  }, [open])

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      onClose()
      triggerRef.current?.focus()
      return
    }
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = (active + step + reactions.length) % reactions.length
    setActive(next)
    wrapRef.current?.querySelector<HTMLElement>(`[data-emoji-index='${next}']`)?.focus()
  }

  // The picker positions against the whole line, so it opens over the bubble and stays inside the thread.
  return (
    <div
      ref={wrapRef}
      className="static flex-none"
      data-open={open || undefined}
      data-below={below || undefined}
    >
      {/* The reaction button waits beside the bubble and shows on hover or keyboard focus. */}
      <button
        ref={triggerRef}
        type="button"
        className={cn(
          'grid size-7 cursor-pointer place-items-center rounded-button border-0 p-0 transition-[opacity,background-color,color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:bg-hover hover:text-ink',
          open
            ? 'bg-hover text-ink opacity-100'
            : 'bg-transparent text-ink-3 opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 [@media(hover:none)]:[[data-chat-row]:not(:focus-within)_&]:opacity-70',
        )}
        aria-label={labels.addReaction}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={toggle}
      >
        <SmilePlus size={16} strokeWidth={1.75} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={id}
            role="group"
            aria-label={labels.reactions}
            className={cn(
              'absolute z-5 flex gap-0.5 rounded-full border border-line bg-surface p-1 shadow-floating',
              below ? 'top-[calc(100%+6px)]' : 'bottom-[calc(100%+6px)]',
              mine ? '-left-1' : '-right-1',
              below
                ? mine
                  ? 'origin-[18px_0]'
                  : 'origin-[calc(100%-18px)_0]'
                : mine
                  ? 'origin-[18px_100%]'
                  : 'origin-[calc(100%-18px)_100%]',
            )}
            data-mine={mine || undefined}
            onKeyDown={onKeyDown}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: below ? -6 : 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reduced
                ? { opacity: 0 }
                : {
                    opacity: 0,
                    scale: 0.9,
                    y: below ? -4 : 4,
                    transition: { duration: duration.exit, ease: standard },
                  }
            }
            transition={reduced ? { duration: duration.fast } : POP}
          >
            {reactions.map((emoji, index) => (
              <motion.button
                key={emoji}
                type="button"
                className="grid size-[34px] cursor-pointer place-items-center rounded-button border-0 bg-transparent p-0 text-[19px] leading-none [-webkit-tap-highlight-color:transparent] [transition:background-color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-instant)_var(--ease-standard)] hover:transform-[scale(1.12)] hover:bg-hover focus-visible:bg-hover active:transform-[scale(.9)]"
                aria-label={labels.reactWith(emoji)}
                data-emoji-index={index}
                tabIndex={index === active ? 0 : -1}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...POP, delay: reduced ? 0 : index * 0.025 }}
                onFocus={() => setActive(index)}
                onClick={() => onPick(emoji)}
              >
                {emoji}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default ChatThread
