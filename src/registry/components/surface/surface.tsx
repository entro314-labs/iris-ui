import { createElement } from 'react'
import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/utils'
import type { ViewSpace } from '@/registry/components/view/view'

export type SurfaceVariant =
  | 'card'
  | 'flat'
  | 'raised'
  | 'overlay'
  | 'canvas'
  | 'inset'
  | 'transparent'
export type SurfaceRadius = 'none' | 'control' | 'card' | 'panel' | 'window'

export interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  as?:
    | 'div'
    | 'section'
    | 'article'
    | 'aside'
    | 'header'
    | 'footer'
    | 'nav'
    | 'main'
    | 'li'
    | 'figure'
  /** Which ground and edge it sits on; see the table in the guidelines. */
  variant?: SurfaceVariant
  radius?: SurfaceRadius
  /** Inner space, as a step of the spacing scale. */
  padding?: ViewSpace
  children?: ReactNode
}

/**
 * Each variant is one rule from the brand book: cards carry their ring in the shadow, so none of
 * them adds a border; canvas and inset are recessed grounds with no edge at all.
 */
const variants: Record<SurfaceVariant, string> = {
  card: 'bg-surface shadow-card',
  flat: 'bg-surface shadow-hairline',
  raised: 'bg-surface shadow-raised',
  overlay: 'bg-surface shadow-overlay',
  canvas: 'bg-canvas',
  inset: 'bg-inset',
  transparent: 'bg-transparent',
}
const radii: Record<SurfaceRadius, string> = {
  none: 'rounded-none',
  control: 'rounded-control',
  card: 'rounded-card',
  panel: 'rounded-panel',
  window: 'rounded-window',
}

/**
 * A plain container on one of the theme's grounds, with its matching edge, radius and padding.
 * Holds anything.
 */
export function Surface({
  as = 'div',
  variant = 'card',
  radius = 'card',
  padding,
  className,
  style,
  children,
  ...props
}: SurfaceProps) {
  return createElement(
    as,
    {
      ...props,
      className: cn('relative text-ink', variants[variant], radii[radius], className),
      style:
        padding === undefined
          ? style
          : { padding: padding === 0 ? 0 : `var(--space-${padding})`, ...style },
    },
    children,
  )
}

export default Surface
