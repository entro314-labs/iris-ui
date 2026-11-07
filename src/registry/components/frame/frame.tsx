import type { HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface FrameProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** A heading for the frame, set on the tray above its panels. */
  title?: ReactNode
  description?: ReactNode
  /** Buttons or a menu at the end of the header row. */
  actions?: ReactNode
  /** A row on the tray under the panels, such as a summary or a link. */
  footer?: ReactNode
  /** The heading's element, so it fits the page outline. */
  headingLevel?: 'h2' | 'h3' | 'h4'
  as?: 'section' | 'div' | 'article'
  children: ReactNode
}

/**
 * A recessed tray that holds one or more panels, with an optional header and footer on the tray:
 * settings sections, a plan summary over its line items, a group of related records. The tray's
 * radius minus its padding is the panel radius, so the corners nest.
 */
export function Frame({
  title,
  description,
  actions,
  footer,
  headingLevel: Heading = 'h3',
  as: Tag = 'section',
  className,
  children,
  ...props
}: FrameProps) {
  const header = title !== undefined || description !== undefined || actions !== undefined
  return (
    <Tag
      {...props}
      className={cn(
        'grid min-w-0 gap-1 rounded-window bg-canvas p-1 text-ink shadow-hairline',
        className,
      )}
    >
      {header ? (
        <div className="flex items-start justify-between gap-4 px-3 pt-2 pb-1.5">
          <div className="grid min-w-0 gap-0.5">
            {title !== undefined ? (
              <Heading className="m-0 text-sm leading-body font-medium text-ink">{title}</Heading>
            ) : null}
            {description !== undefined ? (
              <p className="m-0 text-[13px] leading-body text-ink-2">{description}</p>
            ) : null}
          </div>
          {actions !== undefined ? (
            <div className="flex flex-none items-center gap-2">{actions}</div>
          ) : null}
        </div>
      ) : null}
      {children}
      {footer !== undefined ? (
        <div className="px-3 pt-1.5 pb-2 text-[13px] leading-body text-ink-2">{footer}</div>
      ) : null}
    </Tag>
  )
}

export interface FramePanelProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Space inside the panel; `none` for content that brings its own, such as a table or a list of
   * rows.
   */
  padding?: 'none' | 'sm' | 'md'
}

/** A raised panel inside a Frame, on the card surface and radius. */
export function FramePanel({ padding = 'md', className, ...props }: FramePanelProps) {
  return (
    <div
      {...props}
      className={cn(
        'min-w-0 overflow-hidden rounded-card bg-surface shadow-card',
        padding === 'md' && 'p-4',
        padding === 'sm' && 'p-3',
        className,
      )}
    />
  )
}

export default Frame
