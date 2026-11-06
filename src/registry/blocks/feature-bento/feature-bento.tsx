'use client'

import { forwardRef, useId } from 'react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { SectionHeader } from '@/registry/components/section-header/section-header'

import { featureBentoHeader, featureBentoItems } from './feature-bento-data'
import type { FeatureBentoItem, FeatureBentoSize } from './feature-bento-data'

export type { FeatureBentoItem, FeatureBentoSize } from './feature-bento-data'

export interface FeatureBentoProps {
  /**
   * The cells, in reading order. Six cells as large, tall, small, small, wide, wide fill four
   * columns without gaps.
   */
  items?: FeatureBentoItem[]
  /** The section title above the grid. Pass null to leave the header out. */
  title?: string | null
  eyebrow?: string
  /** A plain position marker before the eyebrow, such as "02". */
  index?: string
  description?: ReactNode
  className?: string
}

/**
 * Spans on four columns; two columns keep large and wide cells full width; one column stacks
 * everything.
 */
const spans: Record<FeatureBentoSize, string> = {
  large: 'col-span-2 row-span-2 @max-[600px]/bento:col-span-1 @max-[600px]/bento:row-span-1',
  wide: 'col-span-2 @max-[600px]/bento:col-span-1',
  tall: 'row-span-2 @max-[600px]/bento:row-span-1',
  small: '',
}

/**
 * One cell: a card with a visual on top and its copy at the foot. Wide cells set the copy beside
 * the visual when there is room.
 */
function Cell({ item }: { item: FeatureBentoItem }) {
  const size = item.size ?? 'small'
  const wide = size === 'wide'
  return (
    <li
      className={cn(
        'flex min-w-0 flex-col gap-5 rounded-surface border border-line bg-surface p-6 shadow-card @max-[600px]/bento:p-5',
        '[transition:transform_var(--duration-standard)_var(--ease-standard),border-color_var(--duration-fast)_var(--ease-standard),box-shadow_var(--duration-standard)_var(--ease-standard)]',
        'hover:-translate-y-0.5 hover:border-line-strong hover:shadow-raised motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        wide &&
          '@min-[600px]/bento:flex-row-reverse @min-[600px]/bento:items-center @min-[600px]/bento:gap-8',
        spans[size],
      )}
    >
      {item.visual && (
        <div
          className={cn(
            'flex min-w-0 items-center',
            size === 'large' || size === 'tall' ? 'flex-1 justify-center' : 'justify-start',
            wide && '@min-[600px]/bento:flex-1 @min-[600px]/bento:justify-center',
          )}
        >
          {item.visual}
        </div>
      )}
      <div
        className={cn(
          'grid min-w-0 gap-1.5',
          !wide && 'mt-auto',
          wide && '@min-[600px]/bento:max-w-[46%]',
        )}
      >
        {item.eyebrow && (
          <p className="m-0 text-xs leading-body font-medium text-ink-3">{item.eyebrow}</p>
        )}
        <h3
          className={cn(
            'm-0 font-display leading-display font-medium tracking-display text-balance text-ink',
            size === 'large' ? 'text-2xl' : 'text-xl',
          )}
        >
          {item.title}
        </h3>
        <p className="m-0 text-sm leading-body text-pretty text-ink-2">{item.text}</p>
      </div>
    </li>
  )
}

/**
 * A feature grid of cards in four sizes (large, wide, tall, small), each with an eyebrow, a title,
 * a line of copy and a visual composed from components. Four columns on wide containers, two on
 * medium ones, one on phones. Cards lift a little on hover. An optional SectionHeader sits above
 * the grid.
 */
export const FeatureBento = forwardRef<HTMLElement, FeatureBentoProps>(function FeatureBento(
  {
    items = featureBentoItems,
    title = featureBentoHeader.title,
    eyebrow = featureBentoHeader.eyebrow,
    index = featureBentoHeader.index,
    description = featureBentoHeader.description,
    className,
  },
  ref,
) {
  const id = useId()
  return (
    <section
      ref={ref}
      className={cn('@container/bento bg-page font-body tracking-body text-ink', className)}
      aria-labelledby={title ? `${id}-title` : undefined}
    >
      <div className="mx-auto grid max-w-[1120px] gap-12 px-8 py-20 @max-[600px]/bento:gap-8 @max-[600px]/bento:px-4 @max-[600px]/bento:py-12">
        {title && (
          <SectionHeader
            id={`${id}-title`}
            title={title}
            eyebrow={eyebrow}
            index={index}
            description={description}
          />
        )}
        <ul className="m-0 grid list-none auto-rows-[minmax(176px,auto)] grid-cols-4 gap-4 p-0 @max-[900px]/bento:grid-cols-2 @max-[600px]/bento:grid-cols-1">
          {items.map((item) => (
            <Cell key={item.title} item={item} />
          ))}
        </ul>
      </div>
    </section>
  )
})

FeatureBento.displayName = 'FeatureBento'

export default FeatureBento
