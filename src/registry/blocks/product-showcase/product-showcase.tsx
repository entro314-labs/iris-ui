'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useId, useState } from 'react'
import type { ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'

export interface ShowcaseTab {
  value: string
  label: string
  /** One line under the tabs while this tab is shown. */
  description?: string
  /** A live demo: real components with sample data. */
  content: ReactNode
}

export interface ProductShowcaseProps {
  /** The small line over the title, such as the product name. */
  eyebrow?: string
  title: string
  description?: string
  /** Buttons under the description. */
  actions?: ReactNode
  tabs: ShowcaseTab[]
  defaultValue?: string
  className?: string
}

const { duration, ease, blur } = motionTokens

/**
 * A landing-page hero that shows the product working: a title and actions over a set of tabs, each
 * switching the stage below to a live demo built from real components. The stage cross-fades
 * between demos and keeps its frame steady.
 */
export function ProductShowcase({
  eyebrow,
  title,
  description,
  actions,
  tabs,
  defaultValue,
  className,
}: ProductShowcaseProps) {
  const uid = useId()
  const reduced = useReducedMotion()
  const [value, setValue] = useState(defaultValue ?? tabs[0]?.value ?? '')
  const current = tabs.find((tab) => tab.value === value) ?? tabs[0]

  return (
    <section
      aria-labelledby={`${uid}-title`}
      className={cn(
        'grid min-w-0 justify-items-center gap-8 px-6 py-16 font-body text-ink',
        className,
      )}
    >
      <div className="grid max-w-2xl justify-items-center gap-4 text-center">
        {eyebrow ? <span className="text-sm font-medium text-ink-2">{eyebrow}</span> : null}
        <h2
          id={`${uid}-title`}
          className="m-0 font-display text-4xl leading-display font-medium tracking-display text-balance max-sm:text-3xl"
        >
          {title}
        </h2>
        {description ? (
          <p className="m-0 text-base leading-body text-pretty text-ink-2">{description}</p>
        ) : null}
        {actions ? <div className="mt-2 flex flex-wrap justify-center gap-2">{actions}</div> : null}
      </div>
      <div className="grid w-full max-w-5xl justify-items-center gap-3">
        <SegmentedControl
          label="Demo"
          options={tabs.map((tab) => ({ value: tab.value, label: tab.label }))}
          value={current?.value ?? ''}
          onValueChange={setValue}
        />
        <p className="m-0 min-h-5 text-center text-sm text-ink-2" aria-live="polite">
          {current?.description ?? ''}
        </p>
        {/* The stage: a recessed tray, as in Frame; the demos bring their own raised surfaces. */}
        <div className="w-full rounded-window bg-canvas p-4 shadow-hairline max-sm:p-2">
          <div
            role="region"
            aria-label={current ? `${current.label} demo` : undefined}
            className="relative grid min-h-[22rem]"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={current?.value}
                className="min-w-0 [grid-area:1/1]"
                initial={
                  reduced ? { opacity: 0 } : { opacity: 0, y: 8, filter: `blur(${blur.soft}px)` }
                }
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={
                  reduced
                    ? { opacity: 0, transition: { duration: 0 } }
                    : {
                        opacity: 0,
                        filter: `blur(${blur.subtle}px)`,
                        transition: { duration: duration.fast },
                      }
                }
                transition={{
                  duration: reduced ? duration.fast : duration.standard,
                  ease: [...ease.enter],
                }}
              >
                {current?.content}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}

export default ProductShowcase
