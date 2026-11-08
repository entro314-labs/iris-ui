'use client'

import { useEffect, useState } from 'react'

/* ─────────────────────────────────────────────────────────
 * CONTEXT CARDS
 * Retrieved chunks enter once, then remain available.
 * ───────────────────────────────────────────────────────── */

export interface ContextChunk {
  title: string
  chars: string
  body: string
  source: string
  badge: string
  tone: string
}

export interface ContextCardsLabels {
  header: string
  count: string
}

const DEFAULT_LABELS: ContextCardsLabels = {
  header: 'All chunks',
  count: '32',
}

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
  className,
}: {
  /** Accepted for gallery/registry parity; ContextCards has no visual variants. */
  variant?: string
  chunks?: ContextChunk[]
  labels?: Partial<ContextCardsLabels>
  className?: string
} = {}) {
  const [chipsShown, setChipsShown] = useState(false)
  const copy = { ...DEFAULT_LABELS, ...labels }

  useEffect(() => {
    const chips = setTimeout(() => setChipsShown(true), 700)
    return () => clearTimeout(chips)
  }, [])

  return (
    <div className={`flex w-full max-w-95 flex-col gap-2${className ? ` ${className}` : ''}`}>
      <div
        className="flex items-center gap-2 px-0.5"
        style={{ animation: 'fade-in var(--duration-considered) var(--ease-standard) both' }}
      >
        <span className="text-label font-semibold text-ink">{copy.header}</span>
        <span className="inline-flex h-5 items-center rounded-chip bg-inset px-1.5 text-caption font-medium text-ink-2 tabular-nums shadow-hairline">
          {copy.count}
        </span>
      </div>

      {chunks.map((chunk, i) => (
        <div
          key={chunk.title}
          className="overflow-hidden rounded-card bg-surface shadow-card"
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
            <span className="ml-auto shrink-0 text-xs text-ink-3 tabular-nums">{chunk.chars}</span>
          </div>
          <p className="px-3 pt-2 pb-1 text-label-sm leading-relaxed text-ink-2">{chunk.body}</p>
          <div className="px-3 pb-3">
            <span
              className="inline-flex h-6 items-center gap-1.5 rounded-full bg-inset px-2 text-xs font-medium text-ink-2 shadow-btn transition-[opacity,transform,background-color] duration-standard hover:bg-hover"
              style={{
                opacity: chipsShown ? 1 : 0,
                transform: chipsShown ? 'scale(1)' : 'scale(0.95)',
                transitionTimingFunction: 'var(--ease-out-strong)',
                transitionDelay: `${i * 80}ms`,
              }}
            >
              <span
                className={`flex size-3.5 items-center justify-center rounded-chip ${chunk.tone} text-[.58em] font-bold text-on-status`}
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
              >
                <path d="M7 17L17 7M7 7h10v10" />
              </svg>
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}
