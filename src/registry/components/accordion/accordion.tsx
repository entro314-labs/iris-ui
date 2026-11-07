'use client'

import * as AccordionPrimitive from '@radix-ui/react-accordion'
import { ChevronDown } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { TargetAndTransition, Variants } from 'motion/react'
import { useState } from 'react'
import type { ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

export interface AccordionItem {
  title: string
  content: ReactNode
  /** Keeps the item shut and out of the tab order. */
  disabled?: boolean
}
export interface AccordionProps {
  items: AccordionItem[]
  /** The item (or, with `multiple`, items) open at first; -1 or [] opens none. */
  defaultOpen?: number | number[]
  /** Lets several items stay open at once; by default opening one closes the other. */
  multiple?: boolean
  /** The open items (controlled), by index. */
  open?: number[]
  onOpenChange?: (open: number[]) => void
  /** "lg" suits page-level FAQs: questions at the large text size, answers at body size. */
  size?: 'md' | 'lg'
}

/**
 * Height follows the content on a spring that never overshoots; closed panels leave the
 * accessibility tree once they finish collapsing.
 */
const panelOpen: TargetAndTransition = { height: 'auto', opacity: 1, visibility: 'visible' }
const panelClosed: TargetAndTransition = {
  height: 0,
  opacity: 0,
  transitionEnd: { visibility: 'hidden' },
}
/** The answer settles down into place with a brief focus pull as the panel opens. */
const contentOpen: TargetAndTransition = {
  y: 0,
  filter: 'blur(0px)',
  transitionEnd: { filter: 'none' },
}
const contentClosed: TargetAndTransition = { y: -6, filter: `blur(${motionTokens.blur.subtle}px)` }
const panelMotion: Variants = {
  open: {
    ...panelOpen,
    transition: {
      height: motionTokens.spring.smooth,
      opacity: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] },
    },
  },
  closed: {
    ...panelClosed,
    transition: {
      height: motionTokens.spring.smooth,
      opacity: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] },
    },
  },
}
const contentMotion: Variants = {
  open: {
    ...contentOpen,
    transition: {
      y: motionTokens.spring.smooth,
      filter: { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] },
    },
  },
  closed: {
    ...contentClosed,
    transition: { duration: motionTokens.duration.fast, ease: [...motionTokens.ease.standard] },
  },
}
/** Reduced motion: same end states in one step, so server and client render identical styles. */
const panelStill: Variants = {
  open: { ...panelOpen, transition: { duration: 0 } },
  closed: { ...panelClosed, transition: { duration: 0 } },
}
const contentStill: Variants = {
  open: { ...contentOpen, transition: { duration: 0 } },
  closed: { ...contentClosed, transition: { duration: 0 } },
}

/** Colour changes on the trigger and its chevron share one quick ease. */
const fade = 'transition-[color] duration-fast ease-standard motion-reduce:transition-none'
/**
 * "md" sits in forms and side panels; "lg" sets page-level FAQs, shrinking a step on narrow
 * screens.
 */
const sizes = {
  md: {
    trigger: 'min-h-control-lg gap-5 py-2 text-sm leading-body',
    panel: 'text-sm leading-body',
    inner: 'pr-8 pb-5',
  },
  lg: {
    trigger:
      'min-h-[76px] gap-8 py-5 text-lg leading-body tracking-body max-[520px]:min-h-[68px] max-[520px]:text-base',
    panel: 'text-base leading-[1.65] max-[520px]:text-sm',
    inner: 'max-w-[62ch] pr-12 pb-6 max-[520px]:pr-6',
  },
} as const

export function Accordion({
  items,
  defaultOpen = 0,
  multiple = false,
  open: openProp,
  onOpenChange,
  size = 'md',
}: AccordionProps) {
  const [inner, setInner] = useState(() =>
    (Array.isArray(defaultOpen) ? defaultOpen : [defaultOpen])
      .filter((index) => index >= 0 && index < items.length)
      .slice(0, multiple ? undefined : 1),
  )
  const openList = openProp ?? inner
  const values = openList.map(String)
  const change = (next: string[]) => {
    const indices = next.map(Number)
    if (openProp === undefined) setInner(indices)
    onOpenChange?.(indices)
  }
  const reduced = useReducedMotion()
  const sized = sizes[size]
  const rootClass = 'w-full border-t border-line'
  const list = items.map((item, index) => {
    const open = values.includes(String(index))
    return (
      <AccordionPrimitive.Item
        className="border-b border-line"
        value={String(index)}
        disabled={item.disabled}
        key={`${item.title}-${index}`}
      >
        <AccordionPrimitive.Header className="m-0">
          <AccordionPrimitive.Trigger
            className={cn(
              'group/trigger flex w-full cursor-pointer items-center justify-between border-0 bg-transparent px-0 text-left font-medium text-ink [-webkit-tap-highlight-color:transparent] hover:text-ink-2 disabled:cursor-not-allowed disabled:text-ink-3 disabled:hover:text-ink-3',
              fade,
              sized.trigger,
            )}
          >
            <span>{item.title}</span>
            <motion.span
              className={cn(
                'inline-flex flex-none text-ink-3 group-hover/trigger:text-ink group-data-[state=open]/trigger:text-ink',
                fade,
              )}
              initial={false}
              animate={{ rotate: open ? 180 : 0 }}
              transition={reduced ? { duration: 0 } : motionTokens.spring.snappy}
            >
              <ChevronDown width={17} height={17} aria-hidden="true" />
            </motion.span>
          </AccordionPrimitive.Trigger>
        </AccordionPrimitive.Header>
        {/* Radix keeps semantics and ids; motion owns the height so a toggle mid-flight retargets instead of restarting. */}
        <AccordionPrimitive.Content forceMount asChild>
          <motion.div
            className={cn('overflow-hidden text-ink-2', sized.panel)}
            initial={false}
            animate={open ? 'open' : 'closed'}
            variants={reduced ? panelStill : panelMotion}
          >
            <motion.div
              className={cn('wrap-anywhere', sized.inner)}
              variants={reduced ? contentStill : contentMotion}
            >
              {item.content}
            </motion.div>
          </motion.div>
        </AccordionPrimitive.Content>
      </AccordionPrimitive.Item>
    )
  })

  // Radix types single and multiple roots apart; both are driven from the same list of open indices.
  return multiple ? (
    <AccordionPrimitive.Root
      className={rootClass}
      type="multiple"
      value={values}
      onValueChange={change}
    >
      {list}
    </AccordionPrimitive.Root>
  ) : (
    <AccordionPrimitive.Root
      className={rootClass}
      type="single"
      collapsible
      value={values[0] ?? ''}
      onValueChange={(next) => change(next ? [next] : [])}
    >
      {list}
    </AccordionPrimitive.Root>
  )
}

export default Accordion
