'use client'

import { ArrowUpRight } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useId, useState } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'

export interface CaseStudy {
  id: string
  /** The number that leads the card, such as "1,851". */
  metric: string
  /** What the number counts, such as "listings in Greece". */
  metricLabel: string
  title: string
  summary: string
  /** Products or topics, shown as chips and used by the filter. */
  tags: string[]
  href?: string
}

export interface CaseStudyGridProps {
  title?: string
  description?: string
  stories: CaseStudy[]
  /** Label of the option that shows every story. */
  allLabel?: string
  className?: string
}

const { spring, duration } = motionTokens

/**
 * Story cards that lead with a number, tagged by product, with a filter by tag across the top.
 * Cards that leave the filter fade out and the rest close the gap.
 */
export function CaseStudyGrid({
  title = 'Stories',
  description,
  stories,
  allLabel = 'All',
  className,
}: CaseStudyGridProps) {
  const uid = useId()
  const reduced = useReducedMotion()
  const tags = [...new Set(stories.flatMap((story) => story.tags))]
  const [tag, setTag] = useState('all')
  const shown = tag === 'all' ? stories : stories.filter((story) => story.tags.includes(tag))

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className={cn('grid min-w-0 gap-8 px-6 py-14 font-body text-ink', className)}
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid max-w-xl gap-2">
          <h2
            id={`${uid}-title`}
            className="m-0 font-display text-3xl leading-display font-medium tracking-display"
          >
            {title}
          </h2>
          {description ? (
            <p className="m-0 text-base leading-body text-ink-2">{description}</p>
          ) : null}
        </div>
        <SegmentedControl
          label="Filter stories"
          options={[
            { value: 'all', label: allLabel },
            ...tags.map((value) => ({ value, label: value })),
          ]}
          value={tag}
          onValueChange={setTag}
        />
      </div>
      <p className="sr-only" role="status">
        {shown.length} {shown.length === 1 ? 'story' : 'stories'}
      </p>
      <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((story) => (
            <motion.li
              key={story.id}
              layout={reduced ? false : 'position'}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={
                reduced
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0, scale: 0.98, transition: { duration: duration.fast } }
              }
              transition={spring.smooth}
              className="group/story relative grid content-start gap-3 rounded-card bg-surface p-5 shadow-card"
            >
              <span className="grid gap-0.5">
                <span className="font-display text-3xl leading-none font-medium tracking-display tabular-nums">
                  {story.metric}
                </span>
                <span className="text-sm text-ink-2">{story.metricLabel}</span>
              </span>
              <h3 className="m-0 text-base leading-snug font-medium">
                {story.href ? (
                  <ProvidedLink
                    href={story.href}
                    className="text-ink no-underline group-hover/story:underline after:absolute after:inset-0 after:content-['']"
                  >
                    {story.title}
                    <ArrowUpRight
                      size={15}
                      strokeWidth={1.8}
                      className="ml-1 inline align-[-2px] text-ink-2"
                      aria-hidden="true"
                    />
                  </ProvidedLink>
                ) : (
                  story.title
                )}
              </h3>
              <p className="m-0 text-sm leading-body text-ink-2">{story.summary}</p>
              <ul aria-label="Tags" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {story.tags.map((value) => (
                  <li
                    key={value}
                    className="rounded-chip border border-line px-1.5 py-px text-xs text-ink-2"
                  >
                    {value}
                  </li>
                ))}
              </ul>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  )
}

export default CaseStudyGrid
