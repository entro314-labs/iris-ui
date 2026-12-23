'use client'

import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'

/* ─────────────────────────────────────────────────────────
 * CONTEXT CARDS
 * Retrieved chunks enter once, then remain available.
 * ───────────────────────────────────────────────────────── */

export interface ContextChunk {
  /** Identifies the card when two chunks share a title; the title otherwise. */
  key?: string
  title: string
  /** Quiet text at the end of the title bar, such as the length or the rank. */
  chars: string
  /** The excerpt, as text or with marks around the words that matched. */
  body: ReactNode
  source: string
  /** Opens the source in a new tab; without it the source chip is plain text. */
  href?: string
  badge: string
  tone: string
}

export interface ContextCardsLabels {
  header: string
  count: string
}

/* the demo shows two of the 32 chunks it says it found */
const DEMO_COUNT = '32'

const chipClass =
  'inline-flex h-6 items-center gap-1.5 rounded-full bg-inset px-2 text-xs font-medium text-ink-2 no-underline shadow-btn transition-[opacity,transform,background-color] duration-standard hover:bg-hover'

const CHUNKS: ContextChunk[] = [
  {
    title: 'FairRent scoring rule',
    chars: '290 characters',
    body: 'Score = 50 − 50·log2(price ratio), so a rent at the market price scores 50. Grade A starts at 85.',
    source: 'FairRent API guide.pdf',
    badge: 'PDF',
    tone: 'bg-red',
  },
  {
    title: 'Dataset catalog row',
    chars: '1,250 characters',
    body: 'Mortgage lending volume: ECB, million EUR, monthly, grade A, 27 countries. Building permits: Eurostat, quarterly.',
    source: 'Dataset catalog.csv',
    badge: 'CSV',
    tone: 'bg-green',
  },
]

export default function ContextCards({
  chunks = CHUNKS,
  labels,
  columns = 1,
  className,
}: {
  /** Accepted for gallery/registry parity; ContextCards has no visual variants. */
  variant?: string
  chunks?: ContextChunk[]
  /** `header` defaults to "All chunks" and `count` to the number of chunks. */
  labels?: Partial<ContextCardsLabels>
  /** Two columns fill the parent's width and fall back to one where it is narrow. */
  columns?: 1 | 2
  className?: string
} = {}) {
  const [chipsShown, setChipsShown] = useState(false)
  const copy: ContextCardsLabels = {
    header: 'All chunks',
    count: chunks === CHUNKS ? DEMO_COUNT : String(chunks.length),
    ...labels,
  }

  useEffect(() => {
    const chips = setTimeout(() => setChipsShown(true), 700)
    return () => clearTimeout(chips)
  }, [])

  return (
    <div
      className={cn(
        '@container/context-cards flex w-full flex-col gap-2',
        columns === 1 && 'max-w-95',
        className,
      )}
    >
      <div
        className="flex items-center gap-2 px-0.5"
        style={{ animation: 'fade-in var(--duration-considered) var(--ease-standard) both' }}
      >
        <span className="text-label font-semibold text-ink">{copy.header}</span>
        <span className="inline-flex h-5 items-center rounded-chip bg-inset px-1.5 text-caption font-medium text-ink-2 tabular-nums shadow-hairline">
          {copy.count}
        </span>
      </div>

      <div className={cn('grid gap-2', columns === 2 && '@[640px]/context-cards:grid-cols-2')}>
        {chunks.map((chunk, i) => {
          const chipStyle = {
            opacity: chipsShown ? 1 : 0,
            transform: chipsShown ? 'scale(1)' : 'scale(0.95)',
            transitionTimingFunction: 'var(--ease-out-strong)',
            transitionDelay: `${i * 80}ms`,
          }
          const chip = (
            <>
              <span
                className={`flex h-3.5 min-w-3.5 items-center justify-center rounded-chip px-0.5 ${chunk.tone} text-[.58em] font-bold text-on-status`}
              >
                {chunk.badge}
              </span>
              {chunk.source}
              <svg
                width="9"
                height="9"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M7 17L17 7M7 7h10v10" />
              </svg>
            </>
          )
          return (
            <div
              key={chunk.key ?? chunk.title}
              className="flex min-w-0 flex-col overflow-hidden rounded-card bg-surface shadow-card"
              style={{
                animation: `fade-up var(--duration-considered) var(--ease-out-strong) ${i * 100}ms both`,
              }}
            >
              <div className="flex items-center gap-2.5 border-b border-line px-3 py-2.5">
                <span className="flex min-w-0 items-center gap-1.5 text-label font-medium text-ink">
                  <svg
                    width="11"
                    height="11"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  >
                    <path d="M4 6h16M4 12h16M4 18h10" />
                  </svg>
                  <span className="truncate">{chunk.title}</span>
                </span>
                <span className="ml-auto shrink-0 text-xs text-ink-2 tabular-nums">
                  {chunk.chars}
                </span>
              </div>
              <div className="flex-1 px-3 pt-2 pb-2 text-label-sm leading-relaxed text-ink-2">
                {chunk.body}
              </div>
              <div className="px-3 pb-3">
                {chunk.href ? (
                  <ProvidedLink
                    href={chunk.href}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(chipClass, 'hover:text-ink')}
                    style={chipStyle}
                  >
                    {chip}
                  </ProvidedLink>
                ) : (
                  <span className={chipClass} style={chipStyle}>
                    {chip}
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
