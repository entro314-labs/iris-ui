'use client'

import { ChevronLeft, ChevronRight, Heart } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { useId, useRef, useState } from 'react'
import type { MouseEvent } from 'react'

import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'
import { Badge } from '@/registry/components/badge/badge'
import type { BadgeTone } from '@/registry/components/badge/badge'

export interface ListingPhoto {
  src: string
  alt: string
}

export interface ListingCardProps {
  title: string
  /** Neighbourhood and city, such as "Pangrati, Athens". */
  location: string
  /** Rent per `period`, in `currency`. */
  price: number
  currency?: string
  period?: 'month' | 'week' | 'night'
  /** Floor area in square metres. */
  area?: number
  /** Bedrooms in the flat. */
  rooms?: number
  /** The day it can be moved into, as `YYYY-MM-DD`. */
  availableFrom?: string
  photos: ListingPhoto[]
  /** Compatibility with the viewer, 0 to 100. 80 and above reads as a good match. */
  match?: number
  /** A state word shown beside the title, such as "verified" or "pending". */
  status?: { label: string; tone?: BadgeTone }
  /** Where the listing opens. The title is a link that covers the card. */
  href?: string
  onOpen?: (event: MouseEvent<HTMLAnchorElement>) => void
  saved?: boolean
  onSavedChange?: (saved: boolean) => void
  /** Shows a Compare toggle when given. */
  compared?: boolean
  onComparedChange?: (compared: boolean) => void
  locale?: string
  className?: string
}

const periods = { month: 'month', week: 'week', night: 'night' } as const

const titleLinkClass =
  "text-ink no-underline after:absolute after:inset-0 after:content-[''] hover:underline focus-visible:[--focus-outline-offset:-2px]"

/**
 * A rental listing: a photo strip you can swipe or step through, the rent per month, area, rooms
 * and move-in date, an optional compatibility match, and save and compare toggles. The title links
 * to the listing and its hit area covers the card, so the whole card opens it.
 */
export function ListingCard({
  title,
  location,
  price,
  currency = 'EUR',
  period = 'month',
  area,
  rooms,
  availableFrom,
  photos,
  match,
  status,
  href,
  onOpen,
  saved,
  onSavedChange,
  compared,
  onComparedChange,
  locale = 'en-GB',
  className,
}: ListingCardProps) {
  const reduced = useReducedMotion()
  const titleId = useId()
  const strip = useRef<HTMLUListElement>(null)
  const [index, setIndex] = useState(0)
  const count = photos.length

  const go = (next: number) => {
    const node = strip.current
    if (!node) return
    const target = Math.min(Math.max(0, next), count - 1)
    node.scrollTo({ left: target * node.clientWidth, behavior: reduced ? 'auto' : 'smooth' })
  }

  const money = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(price)
  const moveIn = availableFrom
    ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
        new Date(`${availableFrom}T00:00:00Z`),
      )
    : null
  const facts = [
    area !== undefined ? `${area} m²` : null,
    rooms !== undefined ? `${rooms} ${rooms === 1 ? 'room' : 'rooms'}` : null,
    moveIn ? `From ${moveIn}` : null,
  ].filter((fact): fact is string => fact !== null)

  const toggleClass =
    'relative z-1 grid size-8 cursor-pointer place-items-center rounded-button border-0 bg-surface/90 text-ink shadow-resting backdrop-blur-sm transition-[background-color,color,scale] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] hover:bg-surface active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100'

  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        'group/listing relative flex min-w-0 flex-col overflow-hidden rounded-card bg-surface text-ink shadow-card',
        className,
      )}
    >
      <div className="relative aspect-4/3 bg-hover">
        <ul
          ref={strip}
          aria-label={`Photos of ${title}`}
          className="m-0 flex size-full snap-x snap-mandatory scrollbar-none list-none overflow-x-auto overscroll-x-contain p-0 [&::-webkit-scrollbar]:hidden"
          onScroll={(event) => {
            const node = event.currentTarget
            setIndex(Math.round(node.scrollLeft / Math.max(1, node.clientWidth)))
          }}
        >
          {photos.map((photo, at) => (
            <li
              key={photo.src + String(at)}
              className="size-full flex-none snap-start"
              aria-label={`${at + 1} of ${count}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- registry components stay framework agnostic */}
              <img
                src={photo.src}
                alt={photo.alt}
                loading={at === 0 ? 'eager' : 'lazy'}
                className="block size-full object-cover"
              />
            </li>
          ))}
        </ul>
        {count > 1 ? (
          <>
            {/* The arrows wait at the edges and show on hover or keyboard focus. */}
            {(['back', 'next'] as const).map((side) => {
              const back = side === 'back'
              const disabled = back ? index === 0 : index === count - 1
              return (
                <button
                  key={side}
                  type="button"
                  aria-label={back ? 'Previous photo' : 'Next photo'}
                  disabled={disabled}
                  onClick={() => go(index + (back ? -1 : 1))}
                  className={cn(
                    toggleClass,
                    'absolute top-1/2 -translate-y-1/2 opacity-0 group-focus-within/listing:opacity-100 group-hover/listing:opacity-100 disabled:pointer-events-none disabled:opacity-0! [@media(hover:none)]:hidden',
                    back ? 'left-2' : 'right-2',
                  )}
                >
                  {back ? (
                    <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
              )
            })}
            <span
              className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1"
              aria-hidden="true"
            >
              {photos.map((photo, at) => (
                <span
                  key={photo.src + String(at)}
                  className={cn(
                    // tokens-allow: photo position dots sit on the photo, white in both themes
                    'size-1.5 rounded-full bg-white shadow-resting transition-opacity duration-fast ease-standard motion-reduce:transition-none',
                    at === index ? 'opacity-100' : 'opacity-55',
                  )}
                />
              ))}
            </span>
          </>
        ) : null}
        {match !== undefined ? (
          <Badge
            tone={match >= 80 ? 'success' : 'neutral'}
            className="absolute top-2 left-2 z-1 bg-surface shadow-resting"
          >
            {Math.round(match)} % match
          </Badge>
        ) : null}
        {onSavedChange ? (
          <button
            type="button"
            aria-pressed={!!saved}
            aria-label={`Save ${title}`}
            onClick={() => onSavedChange(!saved)}
            className={cn(toggleClass, 'absolute top-2 right-2', saved && 'text-red')}
          >
            <Heart
              size={16}
              strokeWidth={2}
              aria-hidden="true"
              className={cn(saved && 'fill-current')}
            />
          </button>
        ) : null}
      </div>
      <div className="grid gap-1 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <h3 id={titleId} className="m-0 min-w-0 text-sm leading-snug font-medium">
            {href ? (
              <ProvidedLink href={href} onClick={onOpen} className={titleLinkClass}>
                {title}
              </ProvidedLink>
            ) : onOpen ? (
              <a href={href} onClick={onOpen} className={titleLinkClass}>
                {title}
              </a>
            ) : (
              title
            )}
          </h3>
          {status ? (
            <Badge size="sm" tone={status.tone ?? 'neutral'} className="relative z-1 flex-none">
              {status.label}
            </Badge>
          ) : null}
        </div>
        <p className="m-0 text-label text-ink-2">{location}</p>
        <p className="m-0 mt-1 text-sm">
          <span className="font-medium tabular-nums">{money}</span>
          <span className="text-ink-2"> / {periods[period]}</span>
        </p>
        {facts.length ? (
          <p className="m-0 text-label text-ink-2 tabular-nums">{facts.join(' · ')}</p>
        ) : null}
        {onComparedChange ? (
          <button
            type="button"
            aria-pressed={!!compared}
            onClick={() => onComparedChange(!compared)}
            className={cn(
              'relative z-1 mt-2 inline-flex h-8 cursor-pointer items-center justify-self-start rounded-button border border-line bg-transparent px-3 text-label font-medium text-ink-2 transition-[background-color,color,border-color] duration-fast ease-standard hover:bg-hover hover:text-ink motion-reduce:transition-none',
              compared &&
                'border-transparent bg-[color-mix(in_oklab,var(--control-on)_12%,transparent)] text-ink hover:bg-[color-mix(in_oklab,var(--control-on)_12%,transparent)]',
            )}
          >
            {compared ? 'Comparing' : 'Compare'}
          </button>
        ) : null}
      </div>
    </article>
  )
}

export default ListingCard
