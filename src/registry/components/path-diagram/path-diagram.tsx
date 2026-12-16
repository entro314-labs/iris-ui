'use client'

import { Crosshair, Feather, Footprints, Mountain, Tent } from 'lucide-react'
import { motion, useInView, useReducedMotion } from 'motion/react'
import { useRef, useSyncExternalStore } from 'react'
import type { CSSProperties, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'

type PathTone = 'accent' | 'green' | 'orange' | 'red' | 'neutral'

/** The goal at the top or the start at the bottom. */
export interface PathDiagramNode {
  title: string
  /** A small line above the title, such as "Peak". */
  eyebrow?: string
  description?: string
  icon?: ReactNode
}
/** One of the parallel ways from the start to the goal. */
export interface PathDiagramPath {
  id: string
  title: string
  description?: string
  icon?: ReactNode
  tone?: PathTone
  /** A few short items on this path, shown as chips. */
  items?: string[]
}
export interface PathDiagramProps {
  goal?: PathDiagramNode
  paths?: PathDiagramPath[]
  start?: PathDiagramNode
  /** The accessible name of the diagram. */
  label?: string
  className?: string
}

const defaultGoal: PathDiagramNode = {
  eyebrow: 'Peak',
  title: 'Public launch',
  description: 'One goal, three ways up',
  icon: <Mountain size={20} strokeWidth={1.8} />,
}
const defaultPaths: PathDiagramPath[] = [
  {
    id: 'deep-focus',
    title: 'Deep focus',
    description: 'Best fit for long, quiet stretches',
    icon: <Crosshair size={16} strokeWidth={1.9} />,
    tone: 'accent',
    items: ['Draft pricing page copy', 'Launch notes'],
  },
  {
    id: 'steady',
    title: 'Steady',
    description: 'Best fit for a normal day',
    icon: <Footprints size={16} strokeWidth={1.9} />,
    tone: 'green',
    items: ['Publish legal information pages', 'Beta invites'],
  },
  {
    id: 'light-work',
    title: 'Light work',
    description: 'Best fit for a slower day',
    icon: <Feather size={16} strokeWidth={1.9} />,
    tone: 'neutral',
    items: ['Review cookie notice', 'Launch go/no-go agenda'],
  },
]
const defaultStart: PathDiagramNode = {
  eyebrow: 'Base Camp',
  title: 'North ridge team',
  description: 'Shared context, each climber on the path that fits',
  icon: <Tent size={18} strokeWidth={1.8} />,
}
/**
 * Each tone sets the branch colour, the icon disc and its glyph, and the colour of its light. A
 * neutral path gives no light, so a grey line never smudges.
 */
const tones: Record<PathTone, string> = {
  accent:
    '[--path-color:var(--accent)] [--path-glow:var(--accent)] [--path-tint:var(--accent-tint)] [--path-ink:var(--accent-ink)]',
  green:
    '[--path-color:var(--green)] [--path-glow:var(--green)] [--path-tint:var(--green-tint)] [--path-ink:var(--green)]',
  orange:
    '[--path-color:var(--orange)] [--path-glow:var(--orange)] [--path-tint:var(--orange-tint)] [--path-ink:var(--orange)]',
  red: '[--path-color:var(--red)] [--path-glow:var(--red)] [--path-tint:var(--red-tint)] [--path-ink:var(--red)]',
  neutral:
    '[--path-color:var(--line-strong)] [--path-glow:transparent] [--path-tint:var(--inset)] [--path-ink:var(--ink-2)]',
}
const enter = [...motionTokens.ease.inOut] as [number, number, number, number]
/**
 * Each connector segment draws in this long; the next one starts as it ends, so the line travels
 * from the start up to the goal.
 */
const STEP = 0.22
const subscribeHydration = () => () => {}
/**
 * Server rendered connectors start undrawn; if scripts are late, the stylesheet draws them after
 * 2.4s. Dropped on hydration.
 */
const PENDING = 'animate-path-diagram-settle motion-reduce:animate-none'

/** A rail from a column centre (in percent) to the middle, where the trunk meets it. */
const rail = (centre: number) => ({
  left: `${Math.min(centre, 50)}%`,
  width: `${Math.abs(centre - 50)}%`,
})

/** One straight connector segment that grows from `origin` when the diagram is first seen. */
function Segment({
  axis,
  origin,
  step,
  drawn,
  reduced,
  pending,
  className,
  style,
}: {
  axis: 'x' | 'y'
  origin: 'top' | 'bottom' | 'left' | 'right'
  step: number
  drawn: boolean
  reduced: boolean
  pending: boolean
  className?: string
  style?: CSSProperties
}) {
  const hidden = axis === 'x' ? { scaleX: 0 } : { scaleY: 0 }
  const shown = axis === 'x' ? { scaleX: 1 } : { scaleY: 1 }
  return (
    <motion.span
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute block motion-reduce:transform-none!',
        { top: 'origin-top', bottom: 'origin-bottom', left: 'origin-left', right: 'origin-right' }[
          origin
        ],
        axis === 'x' ? 'h-[1.5px]' : 'w-[1.5px]',
        // Aurora: a ribbon of light under the crisp line, in the path's colour.
        'shadow-[0_0_6px_0.5px_color-mix(in_oklab,var(--path-glow,transparent)_calc(var(--aurora-glow)*0.8),transparent)]',
        pending && PENDING,
        className,
      )}
      style={style}
      initial={hidden}
      animate={drawn || reduced ? shown : hidden}
      transition={reduced ? { duration: 0 } : { duration: STEP, delay: step * STEP, ease: enter }}
    />
  )
}

function Node({ node, kind }: { node: PathDiagramNode; kind: 'goal' | 'start' }) {
  return (
    <div
      className={cn(
        'relative z-1 flex min-w-0 items-start gap-3 text-left',
        '@[560px]/path:flex-col @[560px]/path:items-center @[560px]/path:gap-2 @[560px]/path:text-center',
      )}
    >
      <span
        className={cn(
          'grid size-11 flex-none place-items-center rounded-full',
          // Aurora: the goal shines with a soft halo; the start is lit from above.
          kind === 'goal'
            ? 'bg-ink bg-[radial-gradient(circle_at_35%_25%,color-mix(in_oklab,var(--page)_22%,transparent),transparent_60%)] text-page shadow-[0_0_0_5px_color-mix(in_oklab,var(--ink)_6%,transparent),0_0_22px_color-mix(in_oklab,var(--accent)_calc(var(--aurora-glow)*0.45),transparent)]'
            : 'border border-line-strong bg-surface bg-[radial-gradient(circle_at_35%_20%,color-mix(in_oklab,var(--ink)_7%,transparent),transparent_65%)] text-ink-2',
        )}
        aria-hidden="true"
      >
        {node.icon}
      </span>
      <div className="grid min-w-0 gap-0.5 pt-0.5">
        {node.eyebrow && (
          <span className="text-xs leading-body font-medium text-ink-3">{node.eyebrow}</span>
        )}
        <strong className="text-base leading-body font-medium text-ink">{node.title}</strong>
        {node.description && (
          <span className="text-xs leading-body text-ink-3">{node.description}</span>
        )}
      </div>
    </div>
  )
}

/**
 * A branching diagram: one goal at the top, several parallel paths beneath it, and a shared start
 * at the bottom, joined by connectors. Each path has an icon, a title, a tone and a few items. The
 * connectors draw from the start up to the goal the first time the diagram scrolls into view; with
 * reduced motion they are simply there. Below 560px of width the paths stack on a single spine.
 */
export function PathDiagram({
  goal = defaultGoal,
  paths = defaultPaths,
  start = defaultStart,
  label = 'Paths to the goal',
  className,
}: PathDiagramProps) {
  const ref = useRef<HTMLElement>(null)
  const drawn = useInView(ref, { once: true, amount: 0.3 })
  const reduced = !!useReducedMotion()
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  )
  const countVars: CSSProperties & Record<'--path-count', number> = {
    '--path-count': Math.max(1, paths.length),
  }
  const line = { drawn, reduced, pending: !hydrated }
  const count = Math.max(1, paths.length)
  /**
   * Column centres in percent of the width: the columns have no gap, so a centre is exact at any
   * width.
   */
  const centres = paths.map((_, index) => ((index + 0.5) / count) * 100)

  return (
    <figure
      ref={ref}
      aria-label={label}
      className={cn(
        // The glow is subtle on a light surface and stronger on a dark one.
        '@container/path m-0 grid min-w-0 text-ink [--aurora-glow:45%] dark:[--aurora-glow:100%]',
        className,
      )}
      style={countVars}
    >
      {/* Narrow: the spine runs from the goal's disc down through the paths to the start's disc. */}
      <div className="relative">
        <Node node={goal} kind="goal" />
        <Segment
          axis="y"
          origin="bottom"
          step={2}
          {...line}
          className={cn(
            'top-[22px] bottom-0 left-[21.25px] bg-line-strong',
            '@[560px]/path:hidden',
          )}
        />
      </div>

      {/* Wide: the branches meet in a trunk under the goal. */}
      <div className={cn('relative hidden h-10', '@[560px]/path:block')} aria-hidden="true">
        {centres.map((centre, index) => (
          <span key={paths[index]?.id} className={tones[paths[index]?.tone ?? 'accent']}>
            <Segment
              axis="y"
              origin="bottom"
              step={3}
              {...line}
              className="top-1/2 bottom-0 ml-[-0.75px] bg-(--path-color)"
              style={{ left: `${centre}%` }}
            />
            {centre !== 50 && (
              <Segment
                axis="x"
                origin={centre < 50 ? 'left' : 'right'}
                step={4}
                {...line}
                className="top-1/2 mt-[-0.75px] bg-(--path-color)"
                style={rail(centre)}
              />
            )}
          </span>
        ))}
        <Segment
          axis="y"
          origin="bottom"
          step={5}
          {...line}
          className="top-0 bottom-1/2 left-1/2 ml-[-0.75px] bg-line-strong"
        />
      </div>

      <ol
        className={cn(
          'relative m-0 grid min-w-0 list-none gap-3 py-4 pr-0 pl-12',
          '@[560px]/path:grid-cols-[repeat(var(--path-count),minmax(0,1fr))] @[560px]/path:gap-0 @[560px]/path:p-0',
        )}
        aria-label="Paths"
      >
        <Segment
          axis="y"
          origin="bottom"
          step={1}
          {...line}
          className={cn('top-0 bottom-0 left-[21.25px] bg-line-strong', '@[560px]/path:hidden')}
        />
        {paths.map((path) => (
          <li
            key={path.id}
            className={cn('relative min-w-0', '@[560px]/path:px-2', tones[path.tone ?? 'accent'])}
          >
            <Segment
              axis="x"
              origin="left"
              step={2}
              {...line}
              className={cn(
                'top-[31px] left-[-26.75px] w-[26.75px] bg-(--path-color)',
                '@[560px]/path:hidden',
              )}
            />
            <div className="grid h-full content-start gap-3 rounded-card border border-line bg-surface bg-[radial-gradient(120%_70%_at_50%_0%,color-mix(in_oklab,var(--path-glow)_7%,transparent),transparent_70%)] p-4 shadow-card">
              <div className="flex min-w-0 items-start gap-2.5">
                {path.icon && (
                  <span
                    className="grid size-8 flex-none place-items-center rounded-full bg-(--path-tint) bg-[radial-gradient(circle_at_35%_25%,color-mix(in_oklab,white_18%,transparent),transparent_65%)] text-(--path-ink) shadow-[0_0_12px_color-mix(in_oklab,var(--path-glow)_calc(var(--aurora-glow)*0.35),transparent)]"
                    aria-hidden="true"
                  >
                    {path.icon}
                  </span>
                )}
                <div className="grid min-w-0 gap-0.5">
                  <strong className="text-sm leading-body font-medium text-ink">
                    {path.title}
                  </strong>
                  {path.description && (
                    <span className="text-xs leading-body text-ink-3">{path.description}</span>
                  )}
                </div>
              </div>
              {path.items && path.items.length > 0 && (
                <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                  {path.items.map((item) => (
                    <li
                      key={item}
                      className="rounded-chip bg-inset px-2 py-0.5 text-xs leading-body text-ink-2"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>

      {/* Wide: the trunk rises from the start and forks to every path. */}
      <div className={cn('relative hidden h-10', '@[560px]/path:block')} aria-hidden="true">
        <Segment
          axis="y"
          origin="bottom"
          step={0}
          {...line}
          className="top-1/2 bottom-0 left-1/2 ml-[-0.75px] bg-line-strong"
        />
        {centres.map((centre, index) => (
          <span key={paths[index]?.id} className={tones[paths[index]?.tone ?? 'accent']}>
            {centre !== 50 && (
              <Segment
                axis="x"
                origin={centre < 50 ? 'right' : 'left'}
                step={1}
                {...line}
                className="top-1/2 mt-[-0.75px] bg-(--path-color)"
                style={rail(centre)}
              />
            )}
            <Segment
              axis="y"
              origin="bottom"
              step={2}
              {...line}
              className="top-0 bottom-1/2 ml-[-0.75px] bg-(--path-color)"
              style={{ left: `${centre}%` }}
            />
          </span>
        ))}
      </div>

      <div className="relative">
        <Segment
          axis="y"
          origin="bottom"
          step={0}
          {...line}
          className={cn('top-0 left-[21.25px] h-[22px] bg-line-strong', '@[560px]/path:hidden')}
        />
        <Node node={start} kind="start" />
      </div>
    </figure>
  )
}

export default PathDiagram
