'use client'

import { useId } from 'react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface AccountSectionProps {
  title: string
  /** A sentence or two under the title that says what the section is for. */
  intro?: ReactNode
  /** The one action that belongs to the whole section, beside the title. */
  action?: ReactNode
  /** The message of the action that failed, at the foot of the section. */
  error?: string
  /**
   * The level of the title: 3 by default, for sections under a page's own second-level heading; 2
   * when the page title is the only heading above them.
   */
  headingLevel?: 2 | 3
  /** `danger` rules the card in red, for the section that deletes or cannot be undone. */
  tone?: 'neutral' | 'danger'
  /** An anchor for links that open the page at this section. */
  id?: string
  className?: string
  children?: ReactNode
}

/**
 * A titled card of an account or settings page, with the action that belongs to it and its error.
 * It measures itself, so it tightens its padding in a narrow column without help from the page.
 */
export function AccountSection({
  title,
  intro,
  action,
  error,
  headingLevel = 3,
  tone = 'neutral',
  id,
  className,
  children,
}: AccountSectionProps) {
  const titleId = useId()
  const Heading = headingLevel === 2 ? 'h2' : 'h3'
  return (
    <section
      id={id}
      className={cn(
        '@container/account-section min-w-0 scroll-mt-24 rounded-surface border bg-surface font-body tracking-body text-ink',
        tone === 'danger' ? 'border-red/30' : 'border-line',
        className,
      )}
      aria-labelledby={titleId}
    >
      <div className="grid min-w-0 gap-4 p-6 @max-[420px]/account-section:p-5">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="grid min-w-0 flex-[1_1_14rem] gap-1">
            <Heading id={titleId} className="m-0 text-base leading-body font-medium text-ink">
              {title}
            </Heading>
            {intro ? (
              <p className="m-0 text-sm leading-body text-pretty text-ink-2">{intro}</p>
            ) : null}
          </div>
          {action}
        </div>
        {children}
        {error && (
          <p role="alert" className="m-0 text-xs leading-body text-red">
            {error}
          </p>
        )}
      </div>
    </section>
  )
}

export default AccountSection
