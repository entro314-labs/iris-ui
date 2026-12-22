'use client'

import { Star } from 'lucide-react'
import { useId, useState } from 'react'
import type { CSSProperties } from 'react'

import { rampColor, rampDomain, rampShare } from '@/lib/tiles'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { Rating } from '@/registry/components/rating/rating'

export interface Review {
  id: string
  author: string
  /** 1 to 5. */
  rating: number
  /** Already formatted, such as "Sep 2026". */
  date?: string
  text: string
  /** Scores for named aspects, 1 to 5, such as `{ Location: 5, Value: 4 }`. */
  aspects?: Record<string, number>
}

export interface ReviewSummaryProps {
  reviews: Review[]
  /** What is being reviewed, such as "Pangrati house". */
  label: string
  /** Snippets shown before "Show all". */
  limit?: number
  locale?: string
  className?: string
}

const STARS = [5, 4, 3, 2, 1]

/**
 * A summary of reviews: the average with its stars, how many reviews gave each star, the average
 * score of each aspect, and the reviews themselves, which a star row narrows to that rating.
 */
export function ReviewSummary({
  reviews,
  label,
  limit = 3,
  locale = 'en-GB',
  className,
}: ReviewSummaryProps) {
  const uid = useId()
  const [stars, setStars] = useState<number | null>(null)
  const [all, setAll] = useState(false)
  const one = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  const average = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
    : 0
  const counts = STARS.map(
    (star) => reviews.filter((review) => Math.round(review.rating) === star).length,
  )
  const most = Math.max(1, ...counts)
  const aspectNames = [...new Set(reviews.flatMap((review) => Object.keys(review.aspects ?? {})))]
  const aspectScores = aspectNames.map((name) => {
    const scores = reviews.flatMap((review) => {
      const score = review.aspects?.[name]
      return score === undefined ? [] : [score]
    })
    return {
      name,
      score: scores.reduce((sum, score) => sum + score, 0) / Math.max(1, scores.length),
    }
  })
  const countRamp = rampDomain(counts)
  const aspectRamp = rampDomain(aspectScores.map((aspect) => aspect.score))
  const filtered =
    stars === null ? reviews : reviews.filter((review) => Math.round(review.rating) === stars)
  const shown = all ? filtered : filtered.slice(0, limit)

  return (
    <section
      aria-labelledby={`${uid}-label`}
      className={cn('grid min-w-0 gap-5 font-body text-ink', className)}
    >
      <h3 id={`${uid}-label`} className="sr-only">
        Reviews of {label}
      </h3>
      <div className="grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-1">
          <span className="font-display text-4xl leading-none font-semibold tracking-display tabular-nums">
            {one.format(average)}
          </span>
          <Rating
            label={`Average for ${label}`}
            value={Math.round(average * 2) / 2}
            readOnly
            allowHalf
            showValue={false}
            size="sm"
            className="[&>span:first-child]:sr-only"
          />
          <span className="text-xs text-ink-2 tabular-nums">
            {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
          </span>
        </div>
        <div role="group" aria-label="Filter by stars" className="grid content-start gap-1">
          {STARS.map((star, index) => {
            const count = counts[index] ?? 0
            const on = stars === star
            return (
              <button
                key={star}
                type="button"
                aria-pressed={on}
                disabled={!count}
                aria-label={`${star} ${star === 1 ? 'star' : 'stars'}: ${count} ${count === 1 ? 'review' : 'reviews'}`}
                onClick={() => {
                  setStars(on ? null : star)
                  setAll(false)
                }}
                className={cn(
                  'group grid h-6 cursor-pointer grid-cols-[2rem_minmax(0,1fr)_2rem] items-center gap-2 rounded-chip border-0 bg-transparent px-1 text-xs text-ink-2 tabular-nums transition-[background-color] duration-fast ease-standard enabled:hover:bg-hover disabled:cursor-default motion-reduce:transition-none',
                  on && 'bg-[color-mix(in_oklab,var(--control-on)_12%,transparent)] text-ink',
                )}
              >
                <span className="inline-flex items-center gap-1">
                  {star}
                  <Star size={11} strokeWidth={2} aria-hidden="true" />
                </span>
                <span className="h-3 overflow-hidden rounded-full bg-line" aria-hidden="true">
                  {/* The row being pointed at, and the one that filters, turn to ink. */}
                  <span
                    className="block h-full rounded-full bg-(--bar) transition-colors duration-fast ease-standard group-hover:bg-ink group-aria-pressed:bg-ink motion-reduce:transition-none"
                    style={
                      {
                        '--bar': rampColor(rampShare(count, countRamp)),
                        width: `${(count / most) * 100}%`,
                      } as CSSProperties
                    }
                  />
                </span>
                <span className="text-right">{count}</span>
              </button>
            )
          })}
        </div>
        {aspectScores.length ? (
          <dl className="m-0 grid content-start gap-1.5">
            {aspectScores.map((aspect) => (
              <div
                key={aspect.name}
                className="grid grid-cols-[minmax(0,1fr)_2rem] items-center gap-x-2 gap-y-1"
              >
                <dt className="truncate text-xs text-ink-2">{aspect.name}</dt>
                <dd className="m-0 text-right text-xs font-medium tabular-nums">
                  {one.format(aspect.score)}
                </dd>
                <span
                  className="col-span-2 h-2.5 overflow-hidden rounded-full bg-line"
                  aria-hidden="true"
                >
                  <span
                    className="block h-full rounded-full"
                    style={{
                      backgroundColor: rampColor(rampShare(aspect.score, aspectRamp)),
                      width: `${(aspect.score / 5) * 100}%`,
                    }}
                  />
                </span>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      <div className="grid gap-3">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-2" role="status">
          <span>
            {stars === null
              ? `${reviews.length} reviews`
              : `${filtered.length} ${filtered.length === 1 ? 'review' : 'reviews'} with ${stars} ${stars === 1 ? 'star' : 'stars'}`}
          </span>
          {stars !== null ? (
            <button
              type="button"
              onClick={() => setStars(null)}
              className="cursor-pointer rounded-chip border-0 bg-transparent px-1 text-xs font-medium text-ink hover:bg-hover"
            >
              Show all ratings
            </button>
          ) : null}
        </div>
        <ul className="m-0 grid list-none gap-3 p-0">
          {shown.map((review) => (
            <li key={review.id} className="grid gap-1 border-t border-line-soft pt-3">
              <span className="flex flex-wrap items-center gap-x-2 text-xs text-ink-2">
                <span className="font-medium text-ink">{review.author}</span>
                <span className="inline-flex items-center gap-0.5 tabular-nums">
                  <span className="sr-only">Rated </span>
                  {review.rating}
                  <Star size={11} strokeWidth={2} aria-hidden="true" />
                  <span className="sr-only"> out of 5</span>
                </span>
                {review.date ? <span>· {review.date}</span> : null}
              </span>
              <p className="m-0 text-sm leading-body">{review.text}</p>
            </li>
          ))}
        </ul>
        {filtered.length > limit ? (
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={() => setAll(!all)}
            className="justify-self-start"
          >
            {all ? 'Show fewer' : `Show all ${filtered.length}`}
          </Button>
        ) : null}
      </div>
    </section>
  )
}

export default ReviewSummary
