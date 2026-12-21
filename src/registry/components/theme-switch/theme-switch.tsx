'use client'

import { Moon, Sun } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import type { Ref } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import type { ButtonProps } from '@/registry/components/button/button'
import { Tooltip } from '@/registry/components/tooltip/tooltip'

export type ThemeSwitchVariant = 'reveal' | 'eclipse' | 'split' | 'rise'
export type Theme = 'light' | 'dark'

/**
 * Other button attributes and handlers go to the button, so `Tooltip` and other Base UI triggers
 * can wrap it.
 */
export interface ThemeSwitchProps extends Omit<
  ButtonProps,
  'variant' | 'size' | 'loading' | 'href' | 'children'
> {
  theme: Theme
  variant?: ThemeSwitchVariant
  onThemeChange: (next: Theme, variant: ThemeSwitchVariant, trigger: HTMLElement) => void
  label?: string
  iconOnly?: boolean
  /** Shows the switch's name ("Switch to dark mode") in a tooltip on hover and keyboard focus. */
  tooltip?: boolean
  ref?: Ref<HTMLButtonElement>
}

/**
 * Each variant nudges the icon the way its page transition travels, and eases back when the theme
 * returns.
 */
const darkNudge: Record<ThemeSwitchVariant, string> = {
  reveal: 'transform-[scale(1.08)]',
  eclipse: 'transform-[translateX(-2px)]',
  split: 'transform-[translateX(1px)]',
  rise: 'transform-[translateY(-2px)]',
}

/**
 * Rotation and scale ride the spring; opacity and blur tween so the blur never overshoots below
 * zero.
 */
const iconSpring = {
  ...motionTokens.spring.snappy,
  opacity: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] },
  filter: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.enter] },
} as const
const iconExit = {
  duration: motionTokens.duration.fast,
  ease: [...motionTokens.ease.standard],
} as const
const blur = `blur(${motionTokens.blur.subtle}px)`

/**
 * A stored preference usually reaches the theme prop just after hydration. That correction swaps
 * the icon in place; only changes after the first painted frames animate, so a page that loads in
 * dark mode never spins its switches.
 */
function useSettled() {
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setSettled(true))
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
    }
  }, [])
  return settled
}

/**
 * Both icons turn the same way (clockwise into dark, back out of it), so the swap reads as one
 * rotation rather than two fades.
 */
function ThemeIcon({
  theme,
  reduced,
  settled,
}: {
  theme: Theme
  reduced: boolean
  settled: boolean
}) {
  const Icon = theme === 'light' ? Sun : Moon
  const angle = theme === 'light' ? 30 : -30
  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={theme}
        className="absolute grid size-[18px] place-items-center"
        initial={
          !settled
            ? false
            : reduced
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.7, rotate: angle, filter: blur }
        }
        animate={{ opacity: 1, scale: 1, rotate: 0, filter: 'blur(0px)' }}
        exit={
          !settled
            ? { opacity: 0, transition: { duration: 0 } }
            : reduced
              ? { opacity: 0, transition: { duration: motionTokens.duration.instant } }
              : { opacity: 0, scale: 0.7, rotate: angle, filter: blur, transition: iconExit }
        }
        transition={reduced ? { duration: motionTokens.duration.instant } : iconSpring}
        aria-hidden="true"
      >
        <Icon size={16} strokeWidth={1.75} />
      </motion.span>
    </AnimatePresence>
  )
}

export function ThemeSwitch({
  theme,
  variant = 'reveal',
  onThemeChange,
  label,
  iconOnly = false,
  tooltip = false,
  ref,
  className,
  onClick,
  ...props
}: ThemeSwitchProps) {
  const reduced = useReducedMotion() ?? false
  const settled = useSettled()
  const next = theme === 'light' ? 'dark' : 'light'
  // The library Button owns the press scale; these classes only reshape it and add the hover edge.
  const classes = cn(
    'relative w-auto px-3 not-disabled:hover:border-line-strong',
    iconOnly &&
      'size-[38px] min-h-[38px] min-w-[38px] p-0 not-disabled:hover:bg-hover not-disabled:hover:shadow-none',
    className,
  )
  const name = label ?? `Switch to ${next} mode`

  const button = (
    <Button
      {...props}
      ref={ref}
      type="button"
      size="sm"
      variant="secondary"
      className={classes}
      data-theme={theme}
      aria-label={name}
      aria-pressed={theme === 'dark'}
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) onThemeChange(next, variant, event.currentTarget)
      }}
    >
      {/* The nudge only eases once the switch has settled, so a theme that arrives during hydration lands without motion. */}
      <span
        className={cn(
          'relative inline-grid size-5 flex-[0_0_20px] place-items-center',
          settled &&
            '[transition:transform_var(--duration-spring)_var(--ease-spring)] motion-reduce:transition-none',
          theme === 'dark' && darkNudge[variant],
        )}
      >
        <ThemeIcon theme={theme} reduced={reduced} settled={settled} />
      </span>
      {!iconOnly && <span className="whitespace-nowrap">Switch theme</span>}
    </Button>
  )
  return tooltip ? <Tooltip content={name}>{button}</Tooltip> : button
}

export default ThemeSwitch
