'use client'

import { useState } from 'react'

import GlideMenu from '@/registry/components/glide-menu/glide-menu'

/* ─────────────────────────────────────────────────────────
 * SEARCH — command search with live filtering.
 * The field, clear action, and results are directly usable.
 * ───────────────────────────────────────────────────────── */

export type SearchItem = string

export interface SearchListLabels {
  placeholder: string
  ariaLabel: string
  emptyTitle: string
  emptyHint: string
}

/* notdocs: documents and actions in one workspace */
const ITEMS: SearchItem[] = [
  'Open the roadmap',
  'Write the first spec',
  'Connect an agent',
  'Show tasks in doing',
  'List accepted decisions',
  'View page history',
  'Create a project token',
]

const LABELS: SearchListLabels = {
  placeholder: 'Search documents…',
  ariaLabel: 'Search documents',
  emptyTitle: 'No results found',
  emptyHint: 'Adjust your search to try again',
}

export default function SearchList({
  items = ITEMS,
  labels = LABELS,
}: {
  items?: SearchItem[]
  labels?: SearchListLabels
  variant?: string
} = {}) {
  const [query, setQuery] = useState('')
  const results = query
    ? items.filter((i) => i.toLowerCase().includes(query.toLowerCase()))
    : items.slice(0, 5)
  const empty = query.length > 2 && results.length === 0

  return (
    <div className="flex min-h-[248px] w-full max-w-72 flex-col items-stretch">
      <div className="w-full self-start overflow-hidden rounded-card bg-surface shadow-raised">
        {/* input row */}
        <div className="flex h-10 items-center gap-2 border-b border-line px-3 transition-colors duration-instant hover:bg-hover">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--ink-3)"
            strokeWidth="2"
            strokeLinecap="round"
            className="shrink-0"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M21 21l-4.3-4.3" />
          </svg>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={labels.placeholder}
            aria-label={labels.ariaLabel}
            className="min-w-0 flex-1 bg-transparent text-label text-ink outline-none placeholder:text-ink-3"
          />
          {query && (
            <button
              aria-label="Clear search"
              type="button"
              onClick={() => setQuery('')}
              className="flex size-6 animate-search-list-clear-in items-center justify-center rounded-button text-ink-3 transition-colors duration-instant hover:bg-line/70 hover:text-ink"
            >
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* results / empty state */}
        {empty ? (
          <div className="flex animate-search-list-empty-in flex-col items-center justify-center gap-1 px-4 py-8">
            <span className="mb-1.5 flex size-8 items-center justify-center rounded-control bg-inset text-ink-3 shadow-hairline">
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.3-4.3" />
              </svg>
            </span>
            <span className="text-label font-medium text-ink">{labels.emptyTitle}</span>
            <span className="text-xs leading-normal text-ink-3">{labels.emptyHint}</span>
          </div>
        ) : (
          <div className="p-1">
            <GlideMenu
              className="flex flex-col gap-px"
              highlightClassName="inset-x-0 rounded-chip bg-hover"
            >
              {results.map((item) => (
                <button
                  key={item}
                  data-menu-row
                  type="button"
                  onClick={() => setQuery(item)}
                  className="relative z-10 flex h-8 w-full animate-search-list-row-in items-center rounded-chip px-2 text-left text-label text-ink"
                >
                  {item}
                </button>
              ))}
            </GlideMenu>
          </div>
        )}
      </div>
    </div>
  )
}
