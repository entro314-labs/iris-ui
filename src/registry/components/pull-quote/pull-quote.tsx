import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'

export interface PullQuoteProps {
  /** The quote, without quotation marks; the component sets hanging ones. */
  quote: string
  /** Who said it. */
  authorName: string
  /** Their role or what they are known for, set after the name. */
  authorTagline?: string
  /**
   * Where the quote comes from: the person's page, the post or the review. The whole quote becomes
   * the link.
   */
  url?: string
  className?: string
}

/**
 * One standout quote set large with hanging quotation marks, and its author on a hairline below.
 * With a `url`, the whole figure is one link to the source, so the quote reads as a citation rather
 * than a card of buttons.
 */
export function PullQuote({ quote, authorName, authorTagline, url, className }: PullQuoteProps) {
  const name = url ? (
    <ProvidedLink
      href={url}
      target="_blank"
      rel="noopener"
      className="text-ink no-underline after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
    >
      {authorName}
    </ProvidedLink>
  ) : (
    authorName
  )
  return (
    <figure
      className={cn(
        'relative m-0 flex max-w-[34rem] flex-col gap-6 pl-3 has-[a:focus-visible]:rounded-control has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-accent',
        className,
      )}
    >
      <blockquote className="relative m-0 font-display text-[length:clamp(1.25rem,1rem_+_1vw,1.625rem)] leading-[1.35] font-medium tracking-[-0.02em] text-ink">
        <span className="absolute -left-3 text-ink-3 select-none" aria-hidden="true">
          “
        </span>
        <p className="m-0 inline text-pretty">{quote}</p>
        <span className="absolute translate-x-0.5 text-ink-3 select-none" aria-hidden="true">
          ”
        </span>
      </blockquote>
      <figcaption className="ml-auto flex w-full items-center gap-3 sm:w-2/3">
        <span aria-hidden="true" className="hidden h-px grow bg-line sm:block" />
        {/* One line on wide screens (“Name, tagline”), name over tagline on narrow ones. */}
        <span className="flex flex-col text-sm leading-[1.4] sm:block sm:text-right">
          <span className="font-medium text-ink">{name}</span>
          {authorTagline && (
            <>
              <span className="hidden text-ink sm:inline">, </span>
              <span className="text-ink-2">{authorTagline}</span>
            </>
          )}
        </span>
      </figcaption>
    </figure>
  )
}

export default PullQuote
