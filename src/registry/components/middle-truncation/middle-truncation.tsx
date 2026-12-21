'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import type { ComponentPropsWithoutRef } from 'react'

import { cn } from '@/lib/utils'

let context: CanvasRenderingContext2D | null = null

/**
 * Text width in px, measured on one shared canvas in the element's own font and letter spacing (the
 * theme tightens body text, which a canvas ignores unless told).
 */
function measure(text: string, font: string, letterSpacing = '0px') {
  if (!context) {
    const created = document.createElement('canvas').getContext('2d')
    if (!created)
      throw new Error('MiddleTruncation: the browser gave no 2d canvas context to measure text')
    context = created
  }
  context.font = font
  if ('letterSpacing' in context) context.letterSpacing = letterSpacing
  return context.measureText(text).width
}

/**
 * The content box's width, unrounded: clientWidth rounds down and would cut text that fits to the
 * pixel.
 */
const contentWidth = (element: HTMLElement) => {
  const style = getComputedStyle(element)
  const edges = ['paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth'] as const
  return edges.reduce(
    (width, edge) => width - (Number.parseFloat(style[edge]) || 0),
    element.getBoundingClientRect().width,
  )
}

const typeOf = (element: HTMLElement) => {
  const style = getComputedStyle(element)
  return {
    font: `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
    letterSpacing: style.letterSpacing === 'normal' ? '0px' : style.letterSpacing,
  }
}

/**
 * The longest `start…end` form of `text` that fits `width` px, found by binary search on measured
 * widths. With `end`, exactly that many trailing characters stay; with `minEnd`, the cut splits
 * evenly but keeps at least that many; otherwise it splits evenly. Returns `text` unchanged when it
 * already fits. Pass the element's `letterSpacing` (a CSS length) when it has one.
 */
export function truncateMiddle(
  text: string,
  width: number,
  font: string,
  {
    end,
    minEnd,
    ellipsis = '…',
    letterSpacing,
  }: { end?: number; minEnd?: number; ellipsis?: string; letterSpacing?: string } = {},
): string {
  const widthOf = (value: string) => measure(value, font, letterSpacing)
  if (widthOf(text) <= width) return text

  if (end !== undefined) {
    const tail = text.slice(-end)
    const room = width - widthOf(ellipsis + tail)
    let lo = 0
    let hi = Math.max(0, text.length - end)
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2)
      if (widthOf(text.slice(0, mid)) <= room) lo = mid
      else hi = mid - 1
    }
    return text.slice(0, lo) + ellipsis + tail
  }

  const split = (kept: number) => {
    const tailLength =
      minEnd === undefined ? Math.ceil(kept / 2) : Math.max(Math.ceil(kept / 2), minEnd)
    return { head: Math.max(0, kept - tailLength), tail: tailLength }
  }
  const room = width - widthOf(ellipsis)
  let lo = 0
  let hi = text.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    const { head, tail } = split(mid)
    if (widthOf(text.slice(0, head) + text.slice(text.length - tail)) <= room) lo = mid
    else hi = mid - 1
  }
  const { head, tail } = split(lo)
  return text.slice(0, head) + ellipsis + (tail ? text.slice(-tail) : '')
}

type Keep =
  /** Always keep exactly this many characters at the end, such as a file extension. */
  | { end: number; minEnd?: never }
  /** Split evenly, keeping at least this many characters at the end. */
  | { minEnd: number; end?: never }
  | { end?: never; minEnd?: never }

export type MiddleTruncationProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> &
  Keep & {
    /** The text to fit. */
    children: string
    /** What stands for the cut. */
    ellipsis?: string
  }

/**
 * Characters kept on each side of the cut in the narrowest form, unless `end` or `minEnd` asks for
 * more.
 */
const LEAST = 3

/**
 * Text that fits its container by cutting from the middle, so both the start and the end stay
 * readable: file names keep their extension, IDs and hashes keep both ends. Measured in the
 * element's own font and fitted again as it resizes; the full text is the element's title and
 * accessible name.
 *
 * It sizes like the text it stands for: as wide as the full text where its container sizes to its
 * content (inline-flex, an auto table cell, a grid `auto` track) and has room, and no narrower than
 * its shortest form, a few characters either side of the ellipsis, when space runs out.
 */
export function MiddleTruncation({
  children,
  end,
  minEnd,
  ellipsis = '…',
  className,
  ...props
}: MiddleTruncationProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState(children)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    let frame = 0
    const fit = (width: number) => {
      const { font, letterSpacing } = typeOf(element)
      setShown(truncateMiddle(children, width, font, { end, minEnd, ellipsis, letterSpacing }))
    }
    fit(contentWidth(element))
    // One fit per frame while resizing, and again once web fonts change the widths.
    const observer = new ResizeObserver(([entry]) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => fit(entry?.contentRect.width ?? contentWidth(element)))
    })
    observer.observe(element)
    const refit = () => fit(contentWidth(element))
    document.fonts.addEventListener('loadingdone', refit)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', refit)
    }
  }, [children, end, minEnd, ellipsis])

  const keep = end ?? Math.max(minEnd ?? 0, LEAST)
  const least =
    children.length > LEAST + keep
      ? children.slice(0, LEAST) + ellipsis + children.slice(-keep)
      : children

  // The shown text sizes nothing (zero width, stretched to the box), so fitting it never shrinks the box it is fitted to.
  // Two invisible copies set the box's own widths instead: the full text, free to break anywhere, for the widest it asks
  // for, and the shortest form, unbroken, for the narrowest.
  return (
    <span
      ref={ref}
      title={children}
      aria-label={children}
      className={cn('grid whitespace-nowrap', className)}
      {...props}
    >
      <span
        className="invisible h-0 overflow-clip break-all whitespace-normal [grid-area:1/1]"
        aria-hidden="true"
      >
        {children}
      </span>
      <span className="invisible h-0 overflow-clip [grid-area:1/1]" aria-hidden="true">
        {least}
      </span>
      <span className="w-0 min-w-full overflow-hidden [grid-area:1/1]" aria-hidden="true">
        {shown}
      </span>
    </span>
  )
}

export default MiddleTruncation
