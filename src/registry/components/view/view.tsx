import { Children, Fragment, createElement, isValidElement } from 'react'
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { Divider } from '@/registry/components/divider/divider'

/** Steps of the theme's spacing scale (`--space-N`). */
export type ViewSpace = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 8 | 10 | 12 | 16 | 20 | 24

export interface ViewProps extends HTMLAttributes<HTMLElement> {
  /** The element rendered; a list (`ul`, `ol`) keeps its semantics and loses its bullets. */
  as?:
    | 'div'
    | 'section'
    | 'article'
    | 'aside'
    | 'header'
    | 'footer'
    | 'nav'
    | 'main'
    | 'ul'
    | 'ol'
    | 'li'
    | 'span'
  direction?: 'column' | 'row'
  /** Space between children, as a step of the spacing scale. */
  gap?: ViewSpace
  /** Cross-axis alignment of the children. */
  align?: 'start' | 'center' | 'end' | 'stretch' | 'baseline'
  /** Main-axis distribution of the children. */
  justify?: 'start' | 'center' | 'end' | 'between'
  /** Lets a row wrap onto more lines when it runs out of room. */
  wrap?: boolean
  padding?: ViewSpace
  paddingX?: ViewSpace
  paddingY?: ViewSpace
  /** Draws a `Divider` between each pair of children: horizontal in a column, vertical in a row. */
  divided?: boolean
  /** Takes the free space of a parent stack. */
  grow?: boolean
  children?: ReactNode
}

const aligns = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
  baseline: 'items-baseline',
} as const
const justifies = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
} as const

const space = (step: ViewSpace | undefined) =>
  step === undefined ? undefined : step === 0 ? '0px' : `var(--space-${step})`

/**
 * Children as a flat list: fragments open up, so dividers fall between what renders rather than
 * around a fragment.
 */
const flatten = (children: ReactNode): ReactNode[] =>
  Children.toArray(children).flatMap((child) =>
    isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment
      ? flatten(child.props.children)
      : [child],
  )

/**
 * A flex stack on the theme's spacing scale: direction, gap, alignment, padding, and dividers
 * between children. Layout only; put it inside a `Surface` for a background, border and radius.
 */
export function View({
  as = 'div',
  direction = 'column',
  gap,
  align,
  justify,
  wrap = false,
  padding,
  paddingX,
  paddingY,
  divided = false,
  grow = false,
  className,
  style,
  children,
  ...props
}: ViewProps): React.ReactElement {
  const row = direction === 'row'
  const items = divided ? flatten(children) : null
  const list = as === 'ul' || as === 'ol'
  return createElement(
    as,
    {
      ...props,
      className: cn(
        'flex min-w-0',
        row ? 'flex-row' : 'flex-col',
        align && aligns[align],
        justify && justifies[justify],
        wrap && 'flex-wrap',
        grow && 'min-h-0 flex-1',
        list && 'm-0 list-none p-0',
        className,
      ),
      style: {
        gap: space(gap),
        paddingBlock: space(paddingY ?? padding),
        paddingInline: space(paddingX ?? padding),
        ...style,
      } satisfies CSSProperties,
    },
    items
      ? items.map((child, index) => (
          <Fragment key={isValidElement(child) && child.key != null ? child.key : index}>
            {index === 0 ? null : list ? (
              // A list may only hold items, so its dividers ride in a hidden one.
              <li aria-hidden="true" className="flex self-stretch">
                <Divider vertical={row} decorative />
              </li>
            ) : (
              <Divider vertical={row} decorative />
            )}
            {child}
          </Fragment>
        ))
      : children,
  )
}

export default View
