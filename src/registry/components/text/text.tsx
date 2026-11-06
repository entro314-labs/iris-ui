import { createElement } from 'react'
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/utils'

/** The type roles from the brand book, each one class in the foundation's tokens.css. */
export type TextVariant =
  | 'display-hero'
  | 'display-1'
  | 'display-2'
  | 'display-3'
  | 'display-4'
  | 'title'
  | 'heading'
  | 'body-lg'
  | 'body'
  | 'label'
  | 'label-sm'
  | 'small'
  | 'caption'
  | 'micro'
  | 'code'
  | 'code-sm'
export type TextTone =
  | 'default'
  | 'muted'
  | 'subtle'
  | 'accent'
  | 'success'
  | 'warning'
  | 'danger'
  | 'inherit'
export type TextElement =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'h5'
  | 'h6'
  | 'p'
  | 'span'
  | 'div'
  | 'label'
  | 'strong'
  | 'em'
  | 'small'
  | 'code'
  | 'figcaption'
  | 'legend'
  | 'dt'
  | 'dd'

export interface TextProps extends HTMLAttributes<HTMLElement> {
  variant?: TextVariant
  /**
   * The element rendered. Defaults follow the role: displays and titles are headings, body is a
   * paragraph.
   */
  as?: TextElement
  tone?: TextTone
  align?: 'start' | 'center' | 'end'
  /** Clamps to this many lines with an ellipsis; `1` keeps it on one line. */
  maxLines?: number
  /**
   * `balance` evens out the lines of a short heading; `pretty` avoids a lone last word in a
   * paragraph.
   */
  wrap?: 'balance' | 'pretty'
  /** Tabular figures, so digits line up in columns and do not shift as they change. */
  numeric?: boolean
  /** For `label` with `as="label"`. */
  htmlFor?: string
  children?: ReactNode
}

const elements: Record<TextVariant, TextElement> = {
  'display-hero': 'h1',
  'display-1': 'h1',
  'display-2': 'h2',
  'display-3': 'h3',
  'display-4': 'h3',
  title: 'h2',
  heading: 'h3',
  'body-lg': 'p',
  body: 'p',
  label: 'span',
  'label-sm': 'span',
  small: 'span',
  caption: 'span',
  micro: 'span',
  code: 'code',
  'code-sm': 'code',
}
const tones: Record<TextTone, string> = {
  default: 'text-ink',
  muted: 'text-ink-2',
  subtle: 'text-ink-3',
  accent: 'text-accent-ink',
  success: 'text-green',
  warning: 'text-orange',
  danger: 'text-red',
  inherit: '',
}
const aligns = { start: 'text-start', center: 'text-center', end: 'text-end' } as const

/**
 * Text set in one of the system's type roles, with a colour, alignment, line clamp and wrapping.
 * The role is a class from the foundation, so the same names work in plain markup.
 */
export function Text({
  variant = 'body',
  as,
  tone = 'default',
  align,
  maxLines,
  wrap,
  numeric = false,
  className,
  style,
  ...props
}: TextProps) {
  const clamp = maxLines !== undefined && maxLines > 0 ? Math.floor(maxLines) : undefined
  return createElement(as ?? elements[variant], {
    ...props,
    className: cn(
      variant,
      'm-0',
      tones[tone],
      align && aligns[align],
      wrap === 'balance' && 'text-balance',
      wrap === 'pretty' && 'text-pretty',
      numeric && 'tabular-nums',
      // Clamping needs a block box; an inline span ignores overflow.
      clamp === 1 && 'block truncate',
      clamp !== undefined && clamp > 1 && 'line-clamp-(--text-lines)',
      className,
    ),
    style:
      clamp !== undefined && clamp > 1
        ? ({ '--text-lines': clamp, ...style } as CSSProperties)
        : style,
  })
}

export default Text
