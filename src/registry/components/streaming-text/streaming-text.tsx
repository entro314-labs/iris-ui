'use client'

import { useEffect, useState } from 'react'

import { ProvidedImage, ProvidedLink } from '@/lib/provider'
import { useCopyFeedback } from '@/lib/use-copy-feedback'
import { cn } from '@/lib/utils'

/* a 1px ring that keeps a favicon's edge visible on either theme */
const avatarRing = 'shadow-hairline'

/* ─────────────────────────────────────────────────────────
 * STREAMING TEXT
 * Words resolve out of blur, inline citations appear in
 * context, then actions and follow-up prompts become usable.
 * ───────────────────────────────────────────────────────── */

const WORD_MS = 55
const HOLD_MS = 3400

/* one streamed word, a `cite` placeholder that renders an inline source chip, or a paragraph break */
export interface StreamingToken {
  text: string
  /** Renders a chip for a source: `true` for the first, or its index in `sources`. */
  cite?: boolean | number
  /** Starts a new paragraph. */
  break?: boolean
}

/* an Entrolytics answer about the week's traffic */
const TOKENS: StreamingToken[] = [
  ...'The /pricing page on capydb.dev drew 4,210 visitors this week — more than any other page, and 62% of them on desktop.'
    .split(' ')
    .map((text) => ({ text })),
  { text: '', cite: true },
  ...'The getting-started docs follow with 2,980 visitors.'.split(' ').map((text) => ({ text })),
]

const FOLLOW_UPS = ['Which pages lead on mobile', 'Compare capydb.dev and notdocs.dev visitors']

/* flat, neutral report marks drawn inline, so nothing loads from the network */
const SOURCE_IMAGES = {
  pages:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%236f7f97'/%3E%3Crect x='16' y='20' width='32' height='6' rx='3' fill='%23fff'/%3E%3Crect x='16' y='31' width='24' height='6' rx='3' fill='%23fff'/%3E%3Crect x='16' y='42' width='28' height='6' rx='3' fill='%23fff'/%3E%3C/svg%3E",
  trend:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%238796ab'/%3E%3Cpath d='M16 44 28 32l8 7 12-15' fill='none' stroke='%23fff' stroke-width='6' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E",
  funnel:
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%235c6b82'/%3E%3Cpath d='M17 45V25h8v20h-8Zm11 0V16h8v29h-8Zm11 0V30h8v15h-8Z' fill='%23fff'/%3E%3C/svg%3E",
}

/* one cited source rendered as an inline chip and in the sources list */
export interface StreamingSource {
  name: string
  /** The short text on the chip: a domain, or a citation such as "GDPR Art. 17". */
  domain: string
  href: string
  /** A small square icon; without it the source shows a dot in its `tone`. */
  image?: string
  /** Background utility of the dot when there is no image, such as `bg-green`. */
  tone?: string
}

const SOURCES: StreamingSource[] = [
  { name: 'Top pages', domain: 'pages.example', href: '#', image: SOURCE_IMAGES.pages },
  { name: 'Weekly visitors', domain: 'visitors.example', href: '#', image: SOURCE_IMAGES.trend },
  { name: 'Signup funnel', domain: 'funnels.example', href: '#', image: SOURCE_IMAGES.funnel },
]

function SourceMark({
  source,
  size,
  className,
}: {
  source: StreamingSource
  size: number
  className: string
}) {
  if (!source.image)
    return (
      <span
        aria-hidden="true"
        className={cn('shrink-0 rounded-full', source.tone ?? 'bg-ink-3', className)}
      />
    )
  return (
    <ProvidedImage
      src={source.image}
      alt=""
      width={size}
      height={size}
      className={cn('shrink-0 rounded-mark', avatarRing, className)}
    />
  )
}

/* the chip takes no space after it when punctuation follows */
const startsWithPunctuation = (token?: StreamingToken) => /^[.,;:!?)]/.test(token?.text ?? '')

const citedSource = (token: StreamingToken, sources: StreamingSource[]) =>
  sources[typeof token.cite === 'number' ? token.cite : 0]

/* the answer as plain text, its citations as [1], for the clipboard */
function plainText(content: StreamingToken[]) {
  let text = ''
  for (const token of content) {
    if (token.break) text = `${text.trimEnd()}\n\n`
    else if (token.cite !== undefined && token.cite !== false)
      text += `[${(typeof token.cite === 'number' ? token.cite : 0) + 1}] `
    else text = `${startsWithPunctuation(token) ? text.trimEnd() : text}${token.text} `
  }
  return text.trim()
}

function SourceChip({ source, tight }: { source?: StreamingSource; tight: boolean }) {
  if (!source) return null
  return (
    <ProvidedLink
      href={source.href}
      target="_blank"
      rel="noreferrer"
      title={source.name}
      className={cn(
        !tight && 'mr-1',
        'inline-flex h-4.5 -translate-y-px animate-streaming-text-cite-in items-center gap-1 rounded-button bg-inset pr-[5px] pl-[5px] align-middle font-code text-micro text-ink-2 shadow-hairline transition-colors duration-fast hover:bg-hover hover:text-ink',
      )}
    >
      <SourceMark source={source} size={12} className={source.image ? 'size-3' : 'size-2'} />
      <span>{source.domain}</span>
    </ProvidedLink>
  )
}

const ACTION_GLYPHS = {
  copy: (
    <g>
      <rect x="9" y="9" width="12" height="12" rx="2.5" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </g>
  ),
  copied: <path d="M20 6L9 17l-5-5" />,
  retry: <path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6" />,
  up: (
    <path d="M7 10v12M15 5.88L14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88z" />
  ),
  down: (
    <path d="M17 14V2M9 18.12L10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88z" />
  ),
}

function ActionButton({
  label,
  glyph,
  onClick,
}: {
  label: string
  glyph: keyof typeof ACTION_GLYPHS
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex size-6 items-center justify-center rounded-button text-ink-3 transition-colors duration-instant hover:bg-hover-2 hover:text-ink-2"
    >
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {ACTION_GLYPHS[glyph]}
      </svg>
    </button>
  )
}

export interface StreamingLabels {
  /** Label on the collapsed sources toggle */
  sources: string
  /** Heading above the follow-up prompts */
  followUps: string
  copy: string
  copied: string
  copyFailed: string
  retry: string
  helpful: string
  unhelpful: string
}

const DEFAULT_LABELS: Omit<StreamingLabels, 'sources'> = {
  followUps: 'Follow-ups',
  copy: 'Copy the answer',
  copied: 'Copied',
  copyFailed: 'Could not copy',
  retry: 'Try again',
  helpful: 'Helpful',
  unhelpful: 'Not helpful',
}

export default function StreamingText({
  content = TOKENS,
  sources = SOURCES,
  followUps = FOLLOW_UPS,
  labels,
  loop = true,
  fill = false,
  wordMs = WORD_MS,
  onDone,
  onFollowUp,
  onRetry,
  onFeedback,
}: {
  variant?: string
  /** The streamed tokens; `cite` tokens render an inline source chip */
  content?: StreamingToken[]
  /** Cited sources shown in the chip, avatar stack, and expanded list */
  sources?: StreamingSource[]
  /** Follow-up prompt suggestions shown once the stream completes */
  followUps?: string[]
  /** Prominent copy strings */
  labels?: Partial<StreamingLabels>
  /** Restart the stream after a hold; turn off when embedding in a real thread */
  loop?: boolean
  /** Fill the parent width instead of the gallery's fixed measure */
  fill?: boolean
  /** Milliseconds per word; lower it for long answers. */
  wordMs?: number
  onDone?: () => void
  /** Fired when a follow-up prompt is chosen */
  onFollowUp?: (text: string, index: number) => void
  /** Adds a button that asks for the answer again. */
  onRetry?: () => void
  /** Adds the two rating buttons. */
  onFeedback?: (rating: 'up' | 'down') => void
} = {}) {
  const l: StreamingLabels = {
    ...DEFAULT_LABELS,
    sources: sources.length === 1 ? '1 source' : `${sources.length} sources`,
    ...labels,
  }
  const { state: copyState, copy } = useCopyFeedback()
  const [count, setCount] = useState(0)
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const done = count >= content.length

  useEffect(() => {
    if (done && !loop) {
      onDone?.()
      return
    }
    // with reduced motion the whole answer is there at once
    if (!loop && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // oxlint-disable-next-line react/set-state-in-effect -- the preference is known only in the browser
      setCount(content.length)
      return
    }
    const t = setTimeout(
      () => setCount((c) => (c >= content.length ? 0 : c + 1)),
      done ? HOLD_MS : wordMs,
    )
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, done, loop, wordMs])

  return (
    <div className={fill ? 'w-full' : 'min-h-62 w-full max-w-95'}>
      <p className="text-label leading-relaxed text-ink">
        {content.slice(0, count).map((token, i) => {
          if (token.break) return <span key={i} className="block h-2.5" />
          if (token.cite !== undefined && token.cite !== false)
            return (
              <SourceChip
                key={i}
                source={citedSource(token, sources)}
                tight={startsWithPunctuation(content[i + 1])}
              />
            )
          return (
            <span key={i} className="inline">
              {token.text}{' '}
            </span>
          )
        })}
        {!done && (
          <span className="ml-0.5 inline-block h-3 w-0.5 translate-y-0.5 animate-streaming-text-caret-in rounded-full bg-ink" />
        )}
      </p>

      {/* action icons row */}
      <div
        className="mt-2 flex items-center gap-0.5 transition-opacity duration-considered"
        style={{ opacity: done ? 1 : 0, pointerEvents: done ? 'auto' : 'none' }}
      >
        <ActionButton
          label={copyState === 'copied' ? l.copied : copyState === 'error' ? l.copyFailed : l.copy}
          glyph={copyState === 'copied' ? 'copied' : 'copy'}
          onClick={async () => copy(plainText(content))}
        />
        <span role="status" className="sr-only">
          {copyState === 'copied' ? l.copied : copyState === 'error' ? l.copyFailed : ''}
        </span>
        {onRetry && <ActionButton label={l.retry} glyph="retry" onClick={onRetry} />}
        {onFeedback && (
          <>
            <ActionButton label={l.helpful} glyph="up" onClick={() => onFeedback('up')} />
            <ActionButton label={l.unhelpful} glyph="down" onClick={() => onFeedback('down')} />
          </>
        )}
        {sources.length > 0 && (
          <button
            type="button"
            aria-expanded={sourcesOpen}
            onClick={() => setSourcesOpen((current) => !current)}
            className="ml-1.5 flex items-center gap-1.5 rounded-button px-1 py-0.5 text-left transition-colors duration-fast hover:bg-hover"
          >
            <span className="flex -space-x-1">
              {sources.slice(0, 4).map((source) => (
                <SourceMark
                  key={`${source.domain}/${source.name}`}
                  source={source}
                  size={14}
                  className={cn(
                    'size-3.5 rounded-full ring-1 ring-page',
                    source.image && 'bg-surface',
                  )}
                />
              ))}
            </span>
            <span className="text-xs/[inherit] text-ink-2">{l.sources}</span>
          </button>
        )}
      </div>

      <div
        className="grid transition-[grid-template-rows,opacity] duration-standard ease-standard"
        style={{
          gridTemplateRows: done && sourcesOpen ? '1fr' : '0fr',
          opacity: done && sourcesOpen ? 1 : 0,
        }}
      >
        <div className="overflow-hidden" inert={!(done && sourcesOpen)}>
          <div className="mt-1.5 flex flex-col rounded-control bg-inset p-1 shadow-hairline">
            {sources.map((source) => (
              <ProvidedLink
                key={`${source.domain}/${source.name}`}
                href={source.href}
                target="_blank"
                rel="noreferrer"
                className="group/source flex items-center gap-2 rounded-chip px-1.5 py-1 text-xs/[inherit] text-ink-2 transition-colors duration-fast hover:bg-hover hover:text-ink"
              >
                <SourceMark
                  source={source}
                  size={16}
                  className={source.image ? 'size-4 rounded-chip' : 'size-2.5'}
                />
                <span className="relative inline-block after:absolute after:inset-x-0 after:-bottom-px after:h-px after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-standard after:ease-link after:content-[''] group-hover/source:after:scale-x-100 group-focus-visible/source:after:scale-x-100">
                  {source.name}
                </span>
                <span className="ml-auto shrink-0 font-code text-micro text-ink-2">
                  {source.domain}
                </span>
              </ProvidedLink>
            ))}
          </div>
        </div>
      </div>

      {/* follow-ups */}
      {followUps.length > 0 && (
        <div
          className="mt-2.5 transition-opacity duration-considered"
          style={{ opacity: done ? 1 : 0, pointerEvents: done ? 'auto' : 'none' }}
        >
          <p className="text-xs/[inherit] font-medium text-ink-2">{l.followUps}</p>
          <div className="mt-0.5 flex flex-col">
            {followUps.map((text, i) => (
              <button
                type="button"
                key={text}
                onClick={() => onFollowUp?.(text, i)}
                className={cn(
                  '-mx-1.5 flex items-center gap-2 rounded-chip border-b border-line px-1.5 py-1.5 text-left text-label-sm text-ink transition-colors duration-instant hover:bg-hover-2',
                  done ? 'animate-streaming-text-follow-up-in' : 'opacity-0',
                )}
                style={done ? { animationDelay: `${i * 90}ms` } : undefined}
              >
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="var(--ink-3)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0"
                >
                  <path d="M9 10l-5 5 5 5" />
                  <path d="M20 4v7a4 4 0 0 1-4 4H4" />
                </svg>
                {text}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
