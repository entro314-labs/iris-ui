'use client'

import {
  BarChart3,
  BookOpen,
  ChevronsUpDown,
  Gauge,
  LayoutDashboard,
  LineChart as LineIcon,
  Search,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react'
import { MotionConfig, motion, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef, useState } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Avatar } from '@/registry/components/avatar/avatar'
import { LineChart } from '@/registry/components/line-chart/line-chart'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'
import { Sparkline } from '@/registry/components/sparkline/sparkline'

import { ActionLink, heroDescription, heroScreen, heroShell, heroTitle } from './hero-content'
import type { HeroAction } from './hero-content'
import { lumenInsight, lumenKpis, lumenMovers, lumenRanges, lumenSeries } from './hero-lumen-data'
import type { LumenRange } from './hero-lumen-data'
import { HeroMesh } from './hero-mesh'
import type { HeroMeshPoint } from './hero-mesh'
import { heroGroup, heroRise } from './hero-motion'

/**
 * A soft mesh across the whole screen: cool tints at the top, a warm one low behind the window, all
 * a few steps off the page.
 */
const MESH: HeroMeshPoint[] = [
  { x: 0.1, y: 0.92, spread: 0.7 },
  { x: 0.92, y: 0.86, spread: 0.66 },
  { x: 0.14, y: 0.08, spread: 0.64 },
  { x: 0.86, y: 0.04, spread: 0.6 },
  { x: 0.5, y: 0.38, spread: 0.46 },
]

/**
 * The mesh is authored per theme: tints a few steps off the page, so it reads as light rather than
 * color.
 */
const MESH_COLORS =
  // tokens-allow: illustrative mesh gradient art, authored per theme
  '-z-1 [--mesh-1:#ffe6d8] [--mesh-2:#e3dcff] [--mesh-3:#dbe4ff] [--mesh-4:#f0e0ff] [--mesh-5:#e0eefc] [--mesh-base:var(--page)] dark:[--mesh-1:#2a1822] dark:[--mesh-2:#1c1a44] dark:[--mesh-3:#141c40] dark:[--mesh-4:#231842] dark:[--mesh-5:#0e2133]'

const NAV = [
  { label: 'Overview', icon: Gauge, active: true },
  { label: 'Pageviews', icon: LineIcon },
  { label: 'Visitors', icon: Users },
  { label: 'Funnels', icon: BarChart3 },
  { label: 'Boards', icon: LayoutDashboard },
  { label: 'Reports', icon: BookOpen },
]
const SEGMENTS = [
  { label: 'Pricing page visitors', tone: 'accent' },
  { label: 'Bounced sessions', tone: 'danger' },
  { label: 'Visitors from GR', tone: 'neutral' },
]

const count = new Intl.NumberFormat('en-US')
const compact = (value: number) => (value >= 1000 ? `${+(value / 1000).toFixed(1)}K` : `${value}`)

/**
 * Width the dashboard is designed at, wide and narrow. It is drawn at that size and scaled to fit,
 * like a screenshot.
 */
const WIDE = 1200,
  NARROW = 600

export interface HeroLumenProps {
  primaryAction?: HeroAction
  secondaryAction?: HeroAction
  animateIn?: boolean
  className?: string
}

const DEFAULT_SECONDARY_ACTION: NonNullable<HeroLumenProps['secondaryAction']> = {
  label: 'See the plans',
  doneLabel: 'Opening plans',
}
const DEFAULT_PRIMARY_ACTION: NonNullable<HeroLumenProps['primaryAction']> = {
  label: 'Add your website',
  doneLabel: 'Website added',
}

/**
 * Centered hero, one full screen: a headline over a drifting mesh, and a live analytics dashboard
 * rising from the bottom edge. The window settles from a tilt as it enters and runs off the bottom
 * of the screen into a fade. It is real markup built from the system's own charts; its range
 * control works.
 */
export function HeroLumen({
  primaryAction = DEFAULT_PRIMARY_ACTION,
  secondaryAction = DEFAULT_SECONDARY_ACTION,
  animateIn = true,
  className,
}: HeroLumenProps) {
  const calm = !!useReducedMotion()
  const item = heroRise
  const stage = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ width: WIDE, scale: 1 })

  useLayoutEffect(() => {
    const node = stage.current
    if (!node) return
    const measure = () => {
      const css = getComputedStyle(node)
      const width =
        node.clientWidth - Number.parseFloat(css.paddingLeft) - Number.parseFloat(css.paddingRight)
      const design = width < 720 ? NARROW : WIDE
      // On a phone the window keeps a legible size and crops evenly at both edges instead of shrinking to fit.
      setBox({
        width: design,
        scale:
          design === NARROW
            ? Math.max(0.6, Math.min(1, width / design))
            : Math.min(1, width / design),
      })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const narrow = box.width === NARROW
  const height = narrow ? 700 : 760

  // Reduced motion: Motion skips every transform (rise, zoom, tilt entrance); opacity still fades briefly.
  // The hero is exactly one screen tall (never shorter than 600px); the window takes whatever height the copy leaves.
  return (
    <MotionConfig reducedMotion="user">
      <section
        className={cn(
          heroShell,
          heroScreen,
          'isolate flex h-svh min-h-[600px] flex-col pt-[clamp(88px,14svh,144px)] text-center',
          className,
        )}
      >
        <HeroMesh className={MESH_COLORS} points={MESH} grain={0.18} speed={0.55} />
        <motion.div
          className="relative mx-auto grid max-w-[900px] justify-items-center gap-5 px-10 @max-[560px]/hero:gap-4 @max-[560px]/hero:px-4"
          variants={heroGroup}
          initial={animateIn ? 'hidden' : false}
          animate="shown"
        >
          <motion.h1
            variants={item}
            className={cn(
              'text-[clamp(2.5rem,1.2rem+5cqi,var(--text-5xl))]',
              heroTitle,
              'max-w-[14ch]',
            )}
          >
            Web analytics without cookies
          </motion.h1>
          <motion.p variants={item} className={cn(heroDescription, 'max-w-[590px]')}>
            Entrolytics counts visitors, events and funnels with a script of about 1&nbsp;KB. No
            cookies, no consent banner, and a dashboard the whole team can read.
          </motion.p>
          <motion.div
            variants={item}
            className="mt-3 flex flex-wrap justify-center gap-3 @max-[560px]/hero:mt-2 @max-[560px]/hero:w-full @max-[560px]/hero:*:flex-auto"
          >
            <ActionLink action={primaryAction} kind="primary" />
            <ActionLink action={secondaryAction} kind="secondary" />
          </motion.div>
          <motion.p variants={item} className="m-0 text-(length:--text-sm) text-ink-3">
            Free for 25,000 pageviews a month. The script loads in under 50 ms.
          </motion.p>
        </motion.div>

        <motion.div
          ref={stage}
          className="relative mx-auto mt-[calc(var(--space-12)-var(--halo))] box-border min-h-0 w-full max-w-[calc(1200px+2*var(--space-10))] flex-[1_1_0] overflow-hidden mask-[linear-gradient(to_bottom,#000_62%,transparent_100%)] px-10 pt-(--halo) [--halo:96px] @max-[560px]/hero:mt-[calc(var(--space-10)-var(--halo))] @max-[560px]/hero:px-0 @max-[560px]/hero:[--halo:56px]"
          initial={animateIn ? { opacity: 0, y: 56 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={
            calm
              ? { duration: motionTokens.duration.standard }
              : { duration: 1.1, ease: [...motionTokens.ease.enter], delay: 0.32 }
          }
        >
          <div
            // tokens-allow: illustrative glow behind the screenshot, tinted off the accent
            className="absolute top-[calc(var(--halo)-110px)] right-[10%] left-[10%] -z-1 h-[240px] bg-[radial-gradient(50%_50%_at_50%_50%,var(--hero-glow),transparent_72%)] blur-[36px] [--hero-glow:color-mix(in_oklab,color-mix(in_oklab,var(--accent)_35%,#7d8cff)_36%,transparent)] dark:[--hero-glow:color-mix(in_oklab,color-mix(in_oklab,var(--accent)_30%,#6e7cff)_58%,transparent)]"
            aria-hidden="true"
          />
          <div className="flex justify-center perspective-[2200px] perspective-origin-top">
            <motion.div
              className="relative flex-none origin-top will-change-transform motion-reduce:will-change-auto"
              style={{ width: box.width * box.scale, height: height * box.scale }}
              initial={animateIn ? { rotateX: 22, scale: 0.94 } : false}
              animate={{ rotateX: 0, scale: 1 }}
              transition={{ duration: 1.5, ease: [...motionTokens.ease.enter], delay: 0.36 }}
            >
              {/* The scale is a Motion value rather than a CSS transform, so layout animations inside (the date range highlight)
              are projected through it and slide exactly between options at any screen width. */}
              <motion.div
                className="absolute top-0 left-0 origin-top-left"
                style={{ width: box.width, height, scale: box.scale, originX: 0, originY: 0 }}
              >
                <LumenDashboard narrow={narrow} />
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </section>
    </MotionConfig>
  )
}

/**
 * The Entrolytics app window. Everything is content except the range control, which changes the
 * data the whole screen shows.
 */
function LumenDashboard({ narrow }: { narrow: boolean }) {
  const [range, setRange] = useState<LumenRange>('30d')
  const insight = lumenInsight[range]
  const panel =
    'grid min-w-0 content-start gap-3.5 rounded-control border border-line-soft bg-surface px-[18px] py-4'
  const hint = 'text-(length:--text-xs) text-ink-3'
  return (
    <figure
      className={cn(
        // tokens-allow: the screenshot's deep perspective shadow and tinted glow are hero art
        'relative m-0 grid h-full grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-card border border-line bg-surface text-left text-(length:--text-sm) text-ink shadow-[0_1px_1px_rgb(20_24_40/.04),0_24px_48px_-16px_rgb(20_24_40/.16),0_60px_120px_-40px_rgb(40_48_110/.22)]',
        // In the dark a thin light catches the top edge, the way a real display does in a dark room.
        // tokens-allow: the screenshot's deep perspective shadow and tinted glow are hero art
        'dark:border-[color-mix(in_oklab,var(--ink)_14%,transparent)] dark:shadow-[inset_0_1px_0_color-mix(in_oklab,var(--ink)_9%,transparent),0_24px_48px_-16px_rgb(0_0_0/.6),0_60px_140px_-40px_rgb(40_50_140/.35)]',
        // tokens-allow: tinted edge light on the screenshot is hero art
        "dark:after:pointer-events-none dark:after:absolute dark:after:top-0 dark:after:right-[12%] dark:after:left-[12%] dark:after:h-px dark:after:bg-[linear-gradient(to_right,transparent,color-mix(in_oklab,#b9c2ff_70%,transparent),transparent)] dark:after:content-['']",
      )}
      data-narrow={narrow || undefined}
      aria-label="Entrolytics traffic dashboard, sample data"
    >
      <div
        className="relative flex h-10 items-center justify-center border-b border-line-soft bg-[color-mix(in_oklab,var(--hover)_55%,var(--surface))]"
        aria-hidden="true"
      >
        <span className="absolute left-4 flex gap-[7px] *:size-[11px] *:rounded-full *:bg-[color-mix(in_oklab,var(--ink)_14%,transparent)]">
          <i />
          <i />
          <i />
        </span>
        <span className="rounded-control bg-surface px-3.5 py-[3px] text-(length:--text-xs) text-ink-3 shadow-[inset_0_0_0_1px_var(--line-soft)]">
          entrolytics.dev/overview
        </span>
      </div>
      <div
        className={cn(
          'grid min-h-0 grid-cols-[224px_minmax(0,1fr)]',
          narrow && 'grid-cols-[minmax(0,1fr)]',
        )}
      >
        {!narrow && (
          <aside className="flex flex-col gap-0.5 border-r border-line-soft bg-[color-mix(in_oklab,var(--hover)_40%,var(--surface))] px-3 py-3.5">
            <div className="flex items-center gap-2.5 px-2 pt-1.5 pb-2.5">
              <span className="grid size-[22px] place-items-center rounded-chip bg-ink text-(length:--text-xs) font-medium text-page">
                A
              </span>
              <span className="flex-1 font-medium">All websites</span>
              <ChevronsUpDown size={14} strokeWidth={1.75} className="text-ink-3" />
            </div>
            <div className="mb-2.5 flex items-center gap-2 rounded-control border border-line-soft bg-surface px-2 py-1.5 text-ink-3">
              <Search size={14} strokeWidth={1.75} />
              Search<kbd className="ml-auto font-[inherit] text-(length:--text-xs)">⌘K</kbd>
            </div>
            <div className="grid gap-px">
              {NAV.map(({ label, icon: Icon, active }) => (
                <div
                  key={label}
                  className={cn(
                    'flex items-center gap-2.5 rounded-control px-2 py-1.5 text-ink-2 [&_svg]:text-ink-3',
                    active && 'bg-accent-tint font-medium text-ink [&_svg]:text-accent',
                  )}
                  data-active={active || undefined}
                >
                  <Icon size={15} strokeWidth={1.75} />
                  {label}
                </div>
              ))}
            </div>
            <div className={cn('mx-2 mt-[18px] mb-1.5', hint)}>Segments</div>
            <div className="grid gap-px">
              {SEGMENTS.map((view) => (
                <div
                  key={view.label}
                  className="flex items-center gap-2.5 rounded-control px-2 py-1.5 text-ink-2"
                >
                  <i
                    className={cn(
                      'mx-[3px] size-2 rounded-full bg-ink-3',
                      view.tone === 'accent' && 'bg-accent',
                      view.tone === 'danger' && 'bg-red',
                    )}
                  />
                  {view.label}
                </div>
              ))}
            </div>
            <div className="mt-auto flex items-center gap-2.5 border-t border-line-soft px-1.5 pt-3 pb-0.5">
              <Avatar name="Clara Weiss" size="sm" />
              <span className="grid flex-1 leading-snug">
                <strong className="font-medium">Clara Weiss</strong>
                <small className={hint}>Data analyst</small>
              </span>
              <Settings size={15} strokeWidth={1.75} className="text-ink-3" />
            </div>
          </aside>
        )}
        <div className="grid min-w-0 content-start gap-4 px-6 py-[22px]">
          <header className="flex items-center justify-between gap-4">
            <div>
              <h2 className="m-0 text-(length:--text-lg) font-medium tracking-body">
                Traffic overview
              </h2>
              <p className={cn('mt-0.5 mb-0', hint)}>Live · 847 visitors right now</p>
            </div>
            <SegmentedControl
              label="Date range"
              options={lumenRanges}
              value={range}
              onValueChange={(value) => setRange(value as LumenRange)}
              className="flex-none"
            />
          </header>

          {/* KPI tiles reuse Sparkline; its caption wraps so the label sits above a larger value. */}
          <div className={cn('grid grid-cols-4 gap-3', narrow && 'grid-cols-2')}>
            {lumenKpis.map((kpi) => {
              const now = kpi.byRange[range]
              return (
                <div
                  key={kpi.id}
                  className="min-w-0 rounded-control border border-line-soft bg-surface px-4 pt-3.5 pb-3 [&_figcaption]:flex-wrap [&_figcaption]:gap-y-1 [&_figcaption_small]:self-center [&_figcaption_strong]:ml-0 [&_figcaption_strong]:text-(length:--text-2xl) [&_figcaption_strong]:tracking-body [&_figcaption>:first-child]:basis-full [&_figcaption>:first-child]:text-(length:--text-xs) [&_figcaption>:first-child]:text-ink-3"
                >
                  <Sparkline
                    label={kpi.label}
                    value={now.value}
                    change={now.change}
                    data={now.data}
                    tone={kpi.tone}
                    width={220}
                    height={34}
                    interactive={false}
                  />
                </div>
              )
            })}
          </div>

          <div
            className={cn(
              'grid grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] gap-3',
              narrow && 'grid-cols-[minmax(0,1fr)]',
            )}
          >
            <div className={panel}>
              <div className="flex items-start justify-between gap-4">
                <p className="m-0 flex max-w-[46ch] gap-2 leading-body text-ink-2">
                  <Sparkles size={15} strokeWidth={1.75} className="mt-0.5 flex-none text-accent" />
                  <span>
                    <strong className="font-medium text-ink">{insight.lead}</strong> {insight.rest}
                  </span>
                </p>
                <div
                  className={cn(
                    'flex flex-none gap-3.5 *:inline-flex *:items-center *:gap-1.5',
                    hint,
                    narrow && 'hidden',
                  )}
                  aria-hidden="true"
                >
                  <span>
                    <i className="h-0.5 w-3.5 rounded-mark bg-accent" />
                    This period
                  </span>
                  <span>
                    <i className="h-0.5 w-3.5 rounded-mark bg-[repeating-linear-gradient(to_right,color-mix(in_oklab,var(--ink)_46%,var(--surface))_0_4px,transparent_4px_7px)]" />
                    Last period
                  </span>
                </div>
              </div>
              <LineChart
                label="Visitors"
                data={lumenSeries[range]}
                series={[
                  { key: 'visitors', label: 'This period', area: true },
                  { key: 'last', label: 'Last period', dashed: true },
                ]}
                height={narrow ? 210 : 232}
                legend={false}
                formatValue={(value) => count.format(value)}
                formatTick={compact}
              />
            </div>
            {!narrow && (
              <div className={panel}>
                <div className="flex justify-between font-medium">
                  Top pages<span className={cn('font-normal', hint)}>Change in visitors</span>
                </div>
                <ul className="m-0 grid list-none p-0">
                  {lumenMovers.map((mover) => (
                    <li
                      key={mover.name}
                      className="flex items-center gap-3 border-t border-line-soft py-2.5 first:border-t-0 first:pt-0.5"
                    >
                      <span
                        className="grid size-5 flex-none place-items-center rounded-chip bg-hover text-caption/none font-semibold text-ink-2"
                        aria-hidden="true"
                      >
                        {mover.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="grid min-w-0 flex-1 leading-snug">
                        <strong className="truncate font-medium">{mover.name}</strong>
                        <small className={cn('truncate', hint)}>{mover.change}</small>
                      </span>
                      <span
                        className={cn(
                          'font-medium text-green tabular-nums',
                          mover.amount < 0 && 'text-red',
                        )}
                        data-down={mover.amount < 0 || undefined}
                      >
                        {mover.amount < 0 ? '−' : '+'}
                        {count.format(Math.abs(mover.amount))}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </figure>
  )
}

export default HeroLumen
