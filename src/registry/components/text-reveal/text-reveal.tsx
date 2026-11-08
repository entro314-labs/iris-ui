'use client'
import { Fragment } from 'react'
import type { CSSProperties } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

/**
 * Reveals a short headline or sentence once, as it mounts: each word rises out of its own clip
 * while it sharpens from a soft blur. The entrance runs in CSS, so it starts on first paint, never
 * waits for hydration, and never leaves text hidden when scripts are slow. Use `\n` in `text` for a
 * deliberate line break and change the element's `key` to replay it.
 */
export interface TextRevealProps {
  text: string
  as?: 'h1' | 'h2' | 'h3' | 'p'
  className?: string
  id?: string
  /** Seconds to wait before the first word rises. Defaults to 0. */ delay?: number
}
/** Total stagger stays under this many seconds, however long the text is. */
const MAX_STAGGER = motionTokens.duration.considered
// Balance is important: the base stylesheet sets `p { text-wrap: pretty }` outside any layer, which would otherwise beat the utility.
/**
 * The clip hides the rise below the line through a feathered bottom edge, so a blurred word
 * surfaces softly instead of being cut by a hard line. Padding with matching negative margins
 * leaves room for descenders and the blur without changing layout; the feather sits below the
 * descenders, so resting words are never dimmed.
 */
// tokens-allow: mask alpha gradient, only the alpha channel is read
const clip =
  'inline-block align-top mx-[-0.16em] mt-[-0.1em] mb-[-0.24em] px-[.16em] pt-[.1em] pb-[.24em] mask-[linear-gradient(#000_calc(100%-.18em),transparent)] motion-reduce:mask-none'

export function TextReveal({ text, as = 'h2', className, id, delay = 0 }: TextRevealProps) {
  const Tag = as
  const lines = text.split('\n').map((line) => line.split(' ').filter(Boolean))
  const count = lines.reduce((total, words) => total + words.length, 0)
  const step = Math.min(motionTokens.stagger.word, MAX_STAGGER / Math.max(count, 1))
  const blur = as === 'p' ? motionTokens.blur.soft : motionTokens.blur.text
  let index = 0
  const spoken = text.replace(/\n/g, ' ')
  // Headings take their accessible name from aria-label, so the sentence appears once in the DOM. A paragraph cannot be named, so it keeps a visually hidden copy.
  const named = as !== 'p'
  return (
    <Tag
      id={id}
      aria-label={named ? spoken : undefined}
      className={cn('m-0 max-w-[24ch] overflow-visible text-balance! text-ink', className)}
      style={{ '--reveal-blur': `${blur}px` } as CSSProperties}
    >
      {named ? null : <span className="sr-only select-none">{spoken}</span>}
      {lines.map((words, lineIndex) => (
        <Fragment key={lineIndex}>
          <span className="block" aria-hidden="true">
            {words.map((word, wordIndex) => {
              const position = index++
              return (
                <Fragment key={`${word}-${position}`}>
                  <span className={clip}>
                    <span
                      className="inline-block animate-text-reveal-word motion-reduce:animate-text-reveal-still"
                      style={
                        {
                          '--reveal-delay': `${delay + position * step + lineIndex * step}s`,
                        } as CSSProperties
                      }
                    >
                      {word}
                    </span>
                  </span>
                  {wordIndex < words.length - 1 ? ' ' : null}
                </Fragment>
              )
            })}
          </span>
          {lineIndex < lines.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </Tag>
  )
}

export default TextReveal
