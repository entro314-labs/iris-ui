'use client'

import { ChevronDown, CornerDownLeft } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Fragment, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { ProvidedLink } from '@/lib/provider'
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
  /**
   * Lights up the words a citation backs while its number is hovered or focused, and every claim a
   * source backs while that source is hovered in the list.
   */
  highlightClaims?: boolean
  /**
   * Folds the source list behind a toggle showing the outlets' initials and the count. Choosing a
   * citation opens it before jumping.
   */
  collapsibleSources?: boolean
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
 * Splits the text before a citation into what leads up to the claim and the claim itself: the claim
 * starts after the last sentence end, and loses the comma or space a previous citation left.
 */
function splitClaim(value: string): [lead: string, claim: string] {
  let start = 0
  for (const match of value.matchAll(/[.!?]\s+/g)) start = match.index + match[0].length
  const claim = value.slice(start)
  const trimmed = claim.replace(/^[\s,;:]+/, '')
  return [value.slice(0, start + claim.length - trimmed.length), trimmed]
}

/**
 * An answer with numbered citations. Hovering or focusing a number shows its source; choosing it
 * jumps to the source in the list below, and each source links back to every place it is cited.
 */
export function SourceCitations({
  text,
  sources,
  sourcesLabel = 'Sources',
  highlightClaims = false,
  collapsibleSources = false,
  className,
}: SourceCitationsProps) {
  const reduced = useReducedMotion()
  const uid = useId()
  // The claim whose citation is under the pointer or focus, and the source hovered in the list.
  const [activeClaim, setActiveClaim] = useState<string | null>(null)
  const [activeSource, setActiveSource] = useState<number | null>(null)
  const [listOpen, setListOpen] = useState(!collapsibleSources)
  const pendingJump = useRef<string | null>(null)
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
    if (!listOpen && id.startsWith(`${uid}-source-`)) {
      // The folded list opens first; the jump runs once it has its height.
      pendingJump.current = id
      setListOpen(true)
      return
    }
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

  const citeButton = (number: number, id: string, claim: string | null) => {
    const source = sources[number - 1]
    if (!source) return <Fragment key={id}>[{number}]</Fragment>
    const enter = claim && highlightClaims ? () => setActiveClaim(claim) : undefined
    const leave = claim && highlightClaims ? () => setActiveClaim(null) : undefined
    return (
      <HoverCard key={id} content={sourceCard(source, number)} openDelay={150}>
        <button
          id={id}
          type="button"
          aria-label={`Source ${number}: ${source.outlet}, ${source.title}`}
          onClick={() => jump(`${uid}-source-${number}`)}
          onPointerEnter={enter}
          onPointerLeave={leave}
          onFocus={enter}
          onBlur={leave}
          className="ml-1 inline-grid h-[1.15rem] min-w-[1.15rem] cursor-pointer place-items-center rounded-chip border-0 bg-hover px-1 align-[0.12em] text-caption leading-none font-medium text-ink-2 tabular-nums transition-[background-color,color] duration-fast ease-standard hover:bg-hover-2 hover:text-ink motion-reduce:transition-none"
        >
          {number}
        </button>
      </HoverCard>
    )
  }

  const claimSpan = (words: string, key: string, numbers: number[]) =>
    highlightClaims && words ? (
      <span
        className="rounded-mark box-decoration-clone transition-[background-color] duration-fast ease-standard data-active:bg-accent-tint motion-reduce:transition-none"
        data-active={
          activeClaim === key || (activeSource !== null && numbers.includes(activeSource))
            ? ''
            : undefined
        }
      >
        {words}
      </span>
    ) : (
      words
    )

  /**
   * Each run of citations belongs to the claim just before it. The claim's last word rides with the
   * numbers, so a number never starts a line on its own.
   */
  const renderParagraph = (pieces: Array<{ piece: Piece; id: string }>, p: number) => {
    const nodes: ReactNode[] = []
    let i = 0
    while (i < pieces.length) {
      const { piece } = pieces[i]!
      const cites: Array<{ number: number; id: string }> = []
      let next = piece.kind === 'text' ? i + 1 : i
      while (next < pieces.length && pieces[next]!.piece.kind === 'cite') {
        const entry = pieces[next]!
        if (entry.piece.kind === 'cite') cites.push({ number: entry.piece.number, id: entry.id })
        next++
      }
      if (piece.kind === 'text' && !cites.length) {
        nodes.push(<Fragment key={i}>{piece.value}</Fragment>)
        i = next
        continue
      }
      const key = `${p}-${i}`
      const numbers = cites.map((cite) => cite.number)
      const [lead, claim] = piece.kind === 'text' ? splitClaim(piece.value) : ['', '']
      const tail = /\S+$/.exec(claim)?.[0] ?? ''
      nodes.push(
        <Fragment key={key}>
          {lead}
          {claimSpan(claim.slice(0, claim.length - tail.length), key, numbers)}
          <span className="whitespace-nowrap">
            {claimSpan(tail, key, numbers)}
            {cites.map((cite) => citeButton(cite.number, cite.id, claim ? key : null))}
          </span>
        </Fragment>,
      )
      i = next
    }
    return nodes
  }

  const sourceList = (
    <ol id={`${uid}-list`} className="m-0 grid list-none gap-1 p-0">
      {sources.map((source, index) => {
        const number = index + 1
        const back = uses.get(number) ?? []
        return (
          // The row is a jump target; hovering it, or focusing a link in it, previews the claims it backs.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
          <li
            key={`${source.outlet}-${source.title}`}
            id={`${uid}-source-${number}`}
            tabIndex={-1}
            onPointerEnter={highlightClaims ? () => setActiveSource(number) : undefined}
            onPointerLeave={highlightClaims ? () => setActiveSource(null) : undefined}
            onFocus={highlightClaims ? () => setActiveSource(number) : undefined}
            onBlur={highlightClaims ? () => setActiveSource(null) : undefined}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2.5 rounded-control px-2 py-1.5 outline-none"
          >
            <CitationNumber value={number} />
            <span className="grid min-w-0 gap-0.5">
              {source.url ? (
                <ProvidedLink
                  href={source.url}
                  className="truncate text-sm font-medium text-ink no-underline hover:underline"
                >
                  {source.title}
                </ProvidedLink>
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
  )

  return (
    <div className={cn('grid min-w-0 gap-4 font-body text-ink', className)}>
      <div className="grid gap-3 text-sm leading-relaxed">
        {parsed.map((pieces, p) => (
          // Paragraphs only grow at the end while streaming, so their position is stable.
          // oxlint-disable-next-line react/no-array-index-key
          <p key={p} className="m-0">
            {renderParagraph(pieces, p)}
          </p>
        ))}
      </div>
      {sources.length ? (
        <section aria-labelledby={`${uid}-sources`} className="grid gap-2">
          {collapsibleSources ? (
            <>
              <button
                id={`${uid}-sources`}
                type="button"
                aria-expanded={listOpen}
                aria-controls={`${uid}-list`}
                onClick={() => setListOpen((open) => !open)}
                className="group/sources flex w-fit cursor-pointer items-center gap-2 rounded-button border-0 bg-transparent py-1 pr-2.5 pl-1 text-xs font-medium text-ink-2 transition-[background-color,color] duration-fast ease-standard hover:bg-hover hover:text-ink motion-reduce:transition-none"
              >
                <span className="flex -space-x-1" aria-hidden="true">
                  {sources.slice(0, 4).map((source) => (
                    <span
                      key={`${source.outlet}-${source.title}`}
                      className="inline-grid size-5 place-items-center rounded-full bg-hover-2 text-micro leading-none font-medium text-ink-2 shadow-[0_0_0_2px_var(--surface)]"
                    >
                      {source.outlet.charAt(0)}
                    </span>
                  ))}
                </span>
                {sourcesLabel}
                <span className="tabular-nums">{sources.length}</span>
                <ChevronDown
                  size={14}
                  strokeWidth={1.8}
                  aria-hidden="true"
                  className="text-ink-3 [transition:transform_var(--duration-spring)_var(--ease-spring)] group-aria-expanded/sources:rotate-180 motion-reduce:transition-none"
                />
              </button>
              <AnimatePresence initial={false}>
                {listOpen ? (
                  <motion.div
                    key="list"
                    // Room around the rows, so the ring a jump draws is not clipped while the list folds.
                    className="-m-1 overflow-hidden p-1"
                    initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={reduced ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                    exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={
                      reduced
                        ? { duration: motionTokens.duration.instant }
                        : motionTokens.spring.smooth
                    }
                    onAnimationComplete={() => {
                      const id = pendingJump.current
                      pendingJump.current = null
                      if (id) jump(id)
                    }}
                  >
                    {sourceList}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </>
          ) : (
            <>
              <h3 id={`${uid}-sources`} className="m-0 text-xs font-medium text-ink-2">
                {sourcesLabel}
              </h3>
              {sourceList}
            </>
          )}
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
