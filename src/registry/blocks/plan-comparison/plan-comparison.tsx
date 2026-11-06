'use client'

import { Check } from 'lucide-react'
import { animate, AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'
import { Switch } from '@/registry/components/switch/switch'

type Plan = 'cloud' | 'plus'
type Billing = 'monthly' | 'yearly'
interface Feature {
  label: string
  cloud: string
  plus: string
  shared?: boolean
}

/**
 * Anasa's two smaller cloud plans. Prices and credits are the published ones; credit costs are per
 * use.
 */
const plans: Record<Plan, { name: string; note: string }> = {
  cloud: { name: 'Cloud', note: 'For notes and daily summaries' },
  plus: { name: 'Cloud Plus', note: 'For heavy AI use' },
}

const features: Feature[] = [
  { label: 'Local app and Markdown files', cloud: 'Included', plus: 'Included', shared: true },
  { label: 'AI credits each month', cloud: '400', plus: '1,000' },
  { label: 'Yearly price', cloud: '€39.99', plus: '€69.99' },
  { label: 'Smart Connections', cloud: '3 credits', plus: '3 credits', shared: true },
  { label: 'Chat', cloud: '3 credits', plus: '3 credits', shared: true },
  { label: 'Note summary', cloud: '5 credits', plus: '5 credits', shared: true },
  { label: 'Daily summary', cloud: '10 credits', plus: '10 credits', shared: true },
  { label: 'Tag suggestions', cloud: '1 credit', plus: '1 credit', shared: true },
]

const pricing: Record<Plan, Record<Billing, number>> = {
  cloud: { monthly: 4.99, yearly: 39.99 },
  plus: { monthly: 6.99, yearly: 69.99 },
}

function Value({ text }: { text: string }) {
  if (text === 'Included')
    return (
      <span className="inline-flex items-center gap-1.5 text-ink [&_svg]:text-green">
        <Check size={16} strokeWidth={1.75} aria-hidden="true" />
        Included
      </span>
    )
  return <span className={text === 'Not included' ? 'text-ink-3' : undefined}>{text}</span>
}

/** Visually hidden but read by screen readers. */
const srOnly = 'absolute h-px w-px overflow-hidden whitespace-nowrap [clip-path:inset(50%)]'

/**
 * Counts to a new value instead of jumping, keeping `decimals` digits after the point while it
 * moves.
 */
function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const reduce = useReducedMotion()
  const [displayValue, setDisplayValue] = useState(value)
  const previousValue = useRef(value)

  useEffect(() => {
    if (reduce) {
      previousValue.current = value
      return
    }

    const controls = animate(previousValue.current, value, {
      duration: motionTokens.duration.standard,
      ease: [...motionTokens.ease.enter],
      onUpdate: (latest) => setDisplayValue(latest),
    })

    previousValue.current = value
    return () => controls.stop()
  }, [reduce, value])

  return <>{(reduce ? value : displayValue).toFixed(decimals)}</>
}

export function PlanComparison() {
  const id = useId()
  const reduce = useReducedMotion()
  const [billing, setBilling] = useState<Billing>('monthly')
  const [differencesOnly, setDifferencesOnly] = useState(false)
  const [selected, setSelected] = useState<Plan | null>(null)
  const rootRef = useRef<HTMLElement>(null)
  const [size, setSize] = useState<'lg' | 'md' | 'sm' | 'xs'>('lg')
  useLayoutEffect(() => {
    const node = rootRef.current
    if (!node) return
    const measure = (width: number) =>
      setSize(width <= 340 ? 'xs' : width <= 540 ? 'sm' : width <= 720 ? 'md' : 'lg')
    measure(node.getBoundingClientRect().width)
    const observer = new ResizeObserver(([entry]) => {
      if (entry) measure(entry.contentRect.width)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  const visibleFeatures = differencesOnly ? features.filter((feature) => !feature.shared) : features
  /* Layout follows the block width (data-size, measured above), not the viewport. Below lg the gutters tighten; at sm
   * and xs the feature name sits above its two values, which stay aligned under the plan columns. */
  const compact = size !== 'lg'
  const narrow = size === 'sm' || size === 'xs'
  const xs = size === 'xs'
  const columns = narrow
    ? 'grid-cols-[repeat(2,minmax(0,1fr))]'
    : 'grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)]'

  return (
    <section
      ref={rootRef}
      className="mx-auto w-[min(100%,1060px)] min-w-0 overflow-hidden rounded-panel border border-line bg-surface font-body text-sm leading-body tracking-body text-ink"
      data-size={size}
      aria-labelledby={`${id}-title`}
    >
      <div
        className={cn(
          'flex items-end justify-between gap-x-8 gap-y-4 px-8 pt-8 pb-6',
          compact && 'flex-col items-start px-5 pt-6 pb-5',
          xs && 'px-4',
        )}
      >
        <div className="max-w-[560px] min-w-0">
          <h2
            id={`${id}-title`}
            className={cn(
              'm-0 font-display text-3xl leading-display font-normal tracking-display text-balance',
              narrow && 'text-2xl leading-display',
            )}
          >
            Add Anasa Cloud to your vault
          </h2>
          <p className="mt-2 mb-0 max-w-[46ch] text-pretty text-ink-2">
            Only the details that change between plans. Switch billing to see what you would pay.
          </p>
        </div>
        <div
          className={cn(
            'grid flex-none justify-items-end gap-1.5',
            compact && 'justify-items-start',
          )}
        >
          <SegmentedControl
            label="Billing period"
            value={billing}
            onValueChange={(value) => setBilling(value as Billing)}
            options={[
              { value: 'monthly', label: 'Monthly' },
              { value: 'yearly', label: 'Yearly' },
            ]}
          />
          <small className="min-h-4 text-xs/[inherit] text-ink-3 tabular-nums">
            {billing === 'yearly' ? 'Billed yearly, save up to 33 %' : 'Billed month to month'}
          </small>
        </div>
      </div>

      <div
        className={cn(
          'flex min-h-[52px] items-center justify-between gap-x-4 gap-y-2 border-t border-line px-8 py-2 [&>button]:flex-none',
          compact && 'px-5',
          narrow && 'flex-wrap',
          xs && 'px-4',
        )}
      >
        <div className="flex items-baseline gap-2.5">
          <h3 className="m-0 text-sm/[inherit] font-medium">Compare plans</h3>
          <span className="min-w-[11ch] text-xs/[inherit] text-ink-3 tabular-nums">
            <AnimatedNumber value={visibleFeatures.length} /> of {features.length} features
          </span>
        </div>
        <Switch
          checked={differencesOnly}
          onCheckedChange={setDifferencesOnly}
          label="Show differences only"
        />
      </div>

      <div
        className="border-t border-line"
        role="table"
        aria-label="Cloud and Cloud Plus plan comparison"
      >
        {/* Plan cells share three row tracks (name, price, button), so a description that wraps in one column keeps prices and buttons level. */}
        <div className={cn('grid grid-rows-[auto_auto_auto]', columns)} role="row">
          <div
            className={cn(
              'row-[1/span_3] flex items-end pt-0 pr-4 pb-5 pl-8 text-xs/[inherit] text-ink-3',
              compact && 'pl-5',
              narrow && 'hidden',
            )}
            role="columnheader"
          >
            What changes
          </div>
          {(['cloud', 'plus'] as const).map((plan, index) => (
            <div
              key={plan}
              className={cn(
                'relative row-span-3 grid min-w-0 grid-rows-subgrid content-start border-l border-line p-5 transition-[background-color] duration-standard ease-standard motion-reduce:transition-none',
                compact && 'px-3.5 py-4',
                narrow && index === 0 && 'border-l-0 pl-5',
                xs && (index === 0 ? 'pr-3 pl-4' : 'px-3'),
                selected === plan && 'bg-hover',
              )}
              role="columnheader"
              aria-label={`${plans[plan].name} plan`}
            >
              <div>
                <h3 className="m-0 text-base/[inherit] font-medium tracking-[-.01em]">
                  {plans[plan].name}
                </h3>
                <span className="mt-0.5 block text-xs/[inherit] text-ink-3">
                  {plans[plan].note}
                </span>
              </div>
              <div className="mt-4 mb-3.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <span
                  className={cn(
                    'inline-flex min-w-[3ch] font-display text-3xl/none font-normal tracking-display tabular-nums',
                    narrow && 'text-2xl/none',
                  )}
                  aria-live="polite"
                  aria-atomic="true"
                >
                  €<AnimatedNumber value={pricing[plan][billing]} decimals={2} />
                </span>
                <span className="text-xs/[inherit] whitespace-nowrap text-ink-3">
                  {billing === 'yearly' ? 'per year' : 'per month'}
                </span>
              </div>
              <Button
                type="button"
                variant={selected === plan ? 'primary' : 'secondary'}
                className="w-full"
                aria-pressed={selected === plan}
                onClick={() => setSelected((current) => (current === plan ? null : plan))}
              >
                {selected === plan ? 'Selected' : `Select ${plans[plan].name}`}
              </Button>
              {selected === plan && (
                <motion.span
                  className="absolute right-0 -bottom-px left-0 h-0.5 bg-accent"
                  layoutId={`${id}-selected-rail`}
                  transition={reduce ? { duration: 0 } : motionTokens.spring.responsive}
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
        </div>

        <div className="border-t border-line" role="rowgroup">
          <AnimatePresence initial={false}>
            {visibleFeatures.map((feature) => (
              <motion.div
                key={feature.label}
                className={cn(
                  'grid overflow-hidden border-b border-line-soft last:border-b-0',
                  columns,
                )}
                role="row"
                initial={reduce ? false : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={
                  reduce
                    ? undefined
                    : {
                        height: 0,
                        opacity: 0,
                        transition: {
                          height: motionTokens.spring.smooth,
                          opacity: { duration: motionTokens.duration.fast },
                        },
                      }
                }
                transition={
                  reduce
                    ? { duration: 0 }
                    : {
                        height: motionTokens.spring.smooth,
                        opacity: {
                          duration: motionTokens.duration.standard,
                          ease: [...motionTokens.ease.enter],
                          delay: 0.04,
                        },
                      }
                }
              >
                <div
                  className={cn(
                    'flex min-h-11 min-w-0 items-center py-2.5 pr-5 pl-8 text-ink',
                    compact && 'pl-5',
                    narrow && 'col-span-full min-h-0 px-5 pt-2.5 pb-0 text-xs/[inherit] text-ink-2',
                    xs && 'px-4',
                  )}
                  role="rowheader"
                >
                  {feature.label}
                </div>
                {(['cloud', 'plus'] as const).map((plan, index) => (
                  <div
                    key={plan}
                    className={cn(
                      'flex min-h-11 min-w-0 items-center border-l border-line px-5 py-2.5 text-ink-2 transition-[background-color,color] duration-standard ease-standard motion-reduce:transition-none',
                      compact && 'px-3.5',
                      narrow && 'min-h-0 border-l-0 pt-1 pb-2.5',
                      narrow && (index === 0 ? 'pl-5' : 'border-l border-line-soft'),
                      xs && (index === 0 ? 'pr-3 pl-4' : 'px-3'),
                      selected === plan && 'bg-hover text-ink',
                    )}
                    role="cell"
                  >
                    <span className={srOnly}>{plans[plan].name}</span>
                    <Value text={feature[plan]} />
                  </div>
                ))}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <div
        className={cn(
          'flex min-h-12 items-center justify-between gap-x-6 gap-y-2 border-t border-line px-8 py-3 text-xs/[inherit] text-ink-3',
          compact && 'flex-col items-start px-5',
          xs && 'px-4',
        )}
      >
        <span>Prices in EUR. The local app is free; hosted services are optional.</span>
        <p
          className={cn('m-0 min-h-[1.4em] text-right text-ink-2', compact && 'text-left', srOnly)}
          role="status"
          aria-live="polite"
        >
          {selected ? `${plans[selected].name} selected` : ''}
        </p>
      </div>
    </section>
  )
}

export default PlanComparison
