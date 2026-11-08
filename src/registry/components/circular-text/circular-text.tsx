import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface CircularTextProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The text set around the circle; end it with a separator such as " · " so the loop reads on. */
  text: string
  /** Space between characters, in character widths. */
  charSpacing?: number
  /** Font size of the characters; the ring's diameter follows from it and the text length. */
  fontSize?: string
  /** Turns the ring slowly; reduced motion holds it still. */
  spin?: boolean
  /** Seconds for one full turn. */
  duration?: number
  /** Something set in the middle of the ring, such as a mark or an arrow. */
  center?: ReactNode
}

/**
 * Text set around a circle, turning slowly, for a badge or a stamp beside a call to action. The
 * radius comes from the character count and spacing in CSS, so the ring always closes.
 */
export function CircularText({
  text,
  charSpacing = 1,
  fontSize = 'var(--text-label)',
  spin = true,
  duration = 16,
  center,
  className,
  style,
  ...props
}: CircularTextProps) {
  const chars = Array.from(text)
  return (
    <div
      {...props}
      className={cn(
        'relative grid size-(--ct-diameter) place-items-center font-code font-medium tracking-normal text-ink uppercase select-none',
        className,
      )}
      style={
        {
          '--ct-size': fontSize,
          '--ct-count': chars.length,
          '--ct-spacing': charSpacing,
          '--ct-angle': 'calc(360deg / var(--ct-count))',
          '--ct-factor': 'calc(var(--ct-spacing) / sin(var(--ct-angle)))',
          '--ct-radius': 'calc(var(--ct-factor) * -1ch)',
          '--ct-diameter': 'calc(var(--ct-factor) * var(--ct-size) * 2)',
          '--ct-duration': `${duration}s`,
          ...style,
        } as CSSProperties
      }
    >
      <div
        className={cn(
          'relative text-(length:--ct-size) leading-none',
          spin && 'animate-circular-text-spin motion-reduce:animate-none',
          '*:absolute *:top-1/2 *:left-1/2 *:inline-block',
          '*:transform-[translate(-50%,-50%)_rotate(calc(var(--ct-angle)*var(--ct-index)))_translateY(var(--ct-radius))]',
        )}
        aria-hidden="true"
      >
        {chars.map((char, index) => (
          <span key={index} style={{ '--ct-index': index } as CSSProperties}>
            {char}
          </span>
        ))}
      </div>
      {center ? <div className="absolute inset-0 grid place-items-center">{center}</div> : null}
      <span className="sr-only">{text}</span>
    </div>
  )
}

export default CircularText
