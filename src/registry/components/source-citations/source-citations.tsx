'use client'

import { CornerDownLeft } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { Fragment, useId } from 'react'
import type { ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { HoverCard } from '@/registry/components/hover-card/hover-card'

export interface CitationSource {
  title: string
  /** The publication or site, such as "Agora Business Review". */
  outlet: string
  url?: string
  /** When it was published, already formatted, such as "21 Oct 2026". */
  date?: string
  /** The passage the answer relies on. */
  excerpt?: string
}

export interface SourceCitationsProps {
  /**
   * The answer, with citations written as `[1]`, `[2]` pointing into `sources` (1-based). Blank
   * lines start new paragraphs. Pass the text as it streams in: a citation shows as soon as its
   * closing bracket arrives.
   */
  text: string
  sources: CitationSource[]
  /** The heading over the source list. */
  sourcesLabel?: string
  className?: string
}

type Piece = { kind: 'text'; value: string } | { kind: 'cite'; number: number }

/** Splits a paragraph into text and complete `[n]` markers; a half-streamed `[1` stays text. */
function parse(paragraph: string): Piece[] {
  const pieces: Piece[] = []
  let last = 0
  for (const match of paragraph.matchAll(/\[(\d{1,3})\]/g)) {
    const at = match.index
    // The space before a citation goes; the marker's own margin keeps it apart from the word.
    if (at > last) pieces.push({ kind: 'text', value: paragraph.slice(last, at).trimEnd() })
    pieces.push({ kind: 'cite', number: Number(match[1]) })
    last = at + match[0].length
  }
  if (last < paragraph.length) pieces.push({ kind: 'text', value: paragraph.slice(last) })
  return pieces
}

/**
 * An answer with numbered citations. Hovering or focusing a number shows its source; choosing it
 * jumps to the source in the list below, and each source links back to every place it is cited.
 */
export function SourceCitations({
  text,
  sources,
  sourcesLabel = 'Sources',
  className,
}: SourceCitationsProps) {
  const reduced = useReducedMotion()
  const uid = useId()
  const paragraphs = text.split(/\n\s*\n/)
  // Where each source is cited, in reading order, so a source can link back to each use.
  const uses = new Map<number, string[]>()
  const parsed = paragraphs.map((paragraph, p) =>
    parse(paragraph).map((piece, i) => {
      if (piece.kind !== 'cite') return { piece, id: '' }
      const id = `${uid}-cite-${p}-${i}`
      uses.set(piece.number, [...(uses.get(piece.number) ?? []), id])
      return { piece, id }
    }),
  )

  const jump = (id: string) => {
    const target = document.getElementById(id)
    if (!target) return
    target.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
    target.focus({ preventScroll: true })
    // A brief ring marks where the jump landed.
    target.animate(
      [{ boxShadow: '0 0 0 3px var(--accent-tint)' }, { boxShadow: '0 0 0 3px transparent' }],
      { duration: 1200, easing: `cubic-bezier(${motionTokens.ease.standard.join()})` },
    )
  }

  const sourceCard = (source: CitationSource, number: number): ReactNode => (
    <span className="grid max-w-72 gap-1 text-left">
      <span className="flex items-center gap-1.5 text-xs text-ink-2">
        <CitationNumber value={number} />
        <span className="truncate">{source.outlet}</span>
        {source.date ? <span className="flex-none">· {source.date}</span> : null}
      </span>
      <span className="text-sm leading-snug font-medium text-ink">{source.title}</span>
      {source.excerpt ? (
        <span className="line-clamp-3 text-label leading-snug text-ink-2">“{source.excerpt}”</span>
      ) : null}
    </span>
  )

  return (
    <div className={cn('grid min-w-0 gap-4 font-body text-ink', className)}>
      <div className="grid gap-3 text-sm leading-relaxed">
        {parsed.map((pieces, p) => (
          // Paragraphs only grow at the end while streaming, so their position is stable.
          // oxlint-disable-next-line react/no-array-index-key
          <p key={p} className="m-0">
            {pieces.map(({ piece, id }, i) => {
              if (piece.kind === 'text')
                // oxlint-disable-next-line react/no-array-index-key
                return <Fragment key={i}>{piece.value}</Fragment>
              const source = sources[piece.number - 1]
              if (!source)
                // oxlint-disable-next-line react/no-array-index-key
                return <Fragment key={i}>[{piece.number}]</Fragment>
              return (
                <HoverCard key={id} content={sourceCard(source, piece.number)} openDelay={150}>
                  <button
                    id={id}
                    type="button"
                    aria-label={`Source ${piece.number}: ${source.outlet}, ${source.title}`}
                    onClick={() => jump(`${uid}-source-${piece.number}`)}
                    className="ml-1 inline-grid h-[1.15rem] min-w-[1.15rem] cursor-pointer place-items-center rounded-chip border-0 bg-hover px-1 align-[0.12em] text-caption leading-none font-medium text-ink-2 tabular-nums transition-[background-color,color] duration-fast ease-standard hover:bg-hover-2 hover:text-ink motion-reduce:transition-none"
                  >
                    {piece.number}
                  </button>
                </HoverCard>
              )
            })}
          </p>
        ))}
      </div>
      {sources.length ? (
        <section aria-labelledby={`${uid}-sources`} className="grid gap-2">
          <h3 id={`${uid}-sources`} className="m-0 text-xs font-medium text-ink-2">
            {sourcesLabel}
          </h3>
          <ol className="m-0 grid list-none gap-1 p-0">
            {sources.map((source, index) => {
              const number = index + 1
              const back = uses.get(number) ?? []
              return (
                <li
                  key={`${source.outlet}-${source.title}`}
                  id={`${uid}-source-${number}`}
                  tabIndex={-1}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2.5 rounded-control px-2 py-1.5 outline-none"
                >
                  <CitationNumber value={number} />
                  <span className="grid min-w-0 gap-0.5">
                    {source.url ? (
                      <a
                        href={source.url}
                        className="truncate text-sm font-medium text-ink no-underline hover:underline"
                      >
                        {source.title}
                      </a>
                    ) : (
                      <span className="truncate text-sm font-medium">{source.title}</span>
                    )}
                    <span className="truncate text-xs text-ink-2">
                      {source.outlet}
                      {source.date ? ` · ${source.date}` : ''}
                    </span>
                  </span>
                  {back.length ? (
                    <span className="flex items-center gap-0.5">
                      {back.length > 1 ? (
                        <CornerDownLeft
                          size={14}
                          strokeWidth={1.8}
                          aria-hidden="true"
                          className="mr-0.5 text-ink-2"
                        />
                      ) : null}
                      {back.map((id, at) => (
                        <button
                          key={id}
                          type="button"
                          aria-label={`Back to citation ${number}${back.length > 1 ? `, use ${at + 1}` : ''}`}
                          onClick={() => jump(id)}
                          className="grid size-6 cursor-pointer place-items-center rounded-button border-0 bg-transparent text-ink-2 transition-[background-color,color] duration-fast ease-standard hover:bg-hover hover:text-ink motion-reduce:transition-none"
                        >
                          {back.length > 1 ? (
                            // One letter per use, as in a footnote: a, b, c.
                            <span className="text-xs font-medium">
                              {String.fromCodePoint(97 + (at % 26))}
                            </span>
                          ) : (
                            <CornerDownLeft size={14} strokeWidth={1.8} aria-hidden="true" />
                          )}
                        </button>
                      ))}
                    </span>
                  ) : (
                    <span />
                  )}
                </li>
              )
            })}
          </ol>
        </section>
      ) : null}
    </div>
  )
}

function CitationNumber({ value }: { value: number }) {
  return (
    <span className="mt-px inline-grid h-[1.15rem] min-w-[1.15rem] flex-none place-items-center rounded-chip bg-hover px-1 text-caption leading-none font-medium text-ink-2 tabular-nums">
      {value}
    </span>
  )
}

export default SourceCitations
