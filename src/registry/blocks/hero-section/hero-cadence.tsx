'use client'

import { MotionConfig, motion } from 'motion/react'

import { cn } from '@/lib/utils'

import { ActionLink, heroDescription, heroScreen, heroShell, heroTitle } from './hero-content'
import type { HeroAction } from './hero-content'
import { HeroMesh } from './hero-mesh'
import type { HeroMeshPoint } from './hero-mesh'
import { heroGroup, heroRise } from './hero-motion'

export interface HeroCadenceProps {
  primaryAction?: HeroAction
  secondaryAction?: HeroAction
  animateIn?: boolean
  className?: string
}

/**
 * Six points, authored the way the Gradient mesh editor saves them. Colors live in the class list,
 * one palette per theme.
 */
const MESH: HeroMeshPoint[] = [
  { x: 0.1, y: 0.88, spread: 0.72 },
  { x: 0.86, y: 0.12, spread: 0.66 },
  { x: 0.16, y: 0.14, spread: 0.56 },
  { x: 0.62, y: 0.62, spread: 0.5 },
  { x: 0.94, y: 0.92, spread: 0.48 },
  { x: 0.44, y: 0.3, spread: 0.34 },
]
/**
 * The mesh is the whole screen, so its palette is authored per theme rather than derived from
 * tokens.
 */
const MESH_COLORS =
  '-z-1 [--mesh-1:#bdd3ec] [--mesh-2:#c3c6ff] [--mesh-3:#ffd0b0] [--mesh-4:#f6bfd6] [--mesh-5:#cfe8dc] [--mesh-6:#fff3dc] [--mesh-base:#f2ede7] dark:[--mesh-1:#0d3a47] dark:[--mesh-2:#2a2f86] dark:[--mesh-3:#5a2a3c] dark:[--mesh-4:#3a1f5a] dark:[--mesh-5:#7a3a22] dark:[--mesh-6:#12142c] dark:[--mesh-base:#09090f]'

/** Sibling products, set as text wordmarks. */
const PRODUCTS = ['CapyDB', 'notdocs', 'MyRoomie', 'Meltemi', 'Entrolytics', 'Nami', 'mpath']

const DEFAULT_SECONDARY_ACTION: NonNullable<HeroCadenceProps['secondaryAction']> = {
  label: 'Windows and Linux',
  doneLabel: 'Opening downloads',
}
const DEFAULT_PRIMARY_ACTION: NonNullable<HeroCadenceProps['primaryAction']> = {
  label: 'Download for Mac',
  doneLabel: 'Download started',
}

/**
 * Minimal hero, one full screen: large type over a slowly drifting mesh gradient with grain, and
 * sibling products along the bottom edge. Sample product: Anasa, a local-first notes app.
 */
export function HeroCadence({
  primaryAction = DEFAULT_PRIMARY_ACTION,
  secondaryAction = DEFAULT_SECONDARY_ACTION,
  animateIn = true,
  className,
}: HeroCadenceProps) {
  const item = heroRise
  const soft = 'text-[color-mix(in_oklab,var(--ink)_62%,transparent)]'
  // Reduced motion: Motion skips every transform (rise, zoom, tilt entrance); opacity still fades briefly.
  // The scrim under the copy keeps body text above 4.5:1 wherever the mesh drifts.
  return (
    <MotionConfig reducedMotion="user">
      <section
        className={cn(
          heroShell,
          heroScreen,
          "isolate grid after:pointer-events-none after:absolute after:inset-0 after:-z-1 after:bg-[linear-gradient(to_bottom,transparent_40%,color-mix(in_oklab,var(--page)_22%,transparent))] after:content-['']",
          className,
        )}
      >
        <HeroMesh className={MESH_COLORS} points={MESH} grain={0.55} speed={0.45} />
        <motion.div
          className="mx-auto box-border grid w-full max-w-[1320px] grid-rows-[1fr_auto_auto_1fr_auto] gap-10 px-10 pt-[clamp(88px,12svh,128px)] pb-10 @max-[560px]/hero:gap-6 @max-[560px]/hero:px-4 @max-[560px]/hero:pt-20 @max-[560px]/hero:pb-6"
          variants={heroGroup}
          initial={animateIn ? 'hidden' : false}
          animate="shown"
        >
          <motion.h1
            variants={item}
            className={cn(
              'text-[length:clamp(2.75rem,1rem+7cqi,7rem)]',
              heroTitle,
              'row-[2] max-w-[14ch]',
            )}
          >
            Your notes, in plain Markdown
          </motion.h1>
          <div className="row-[3] grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-16 gap-y-8 @max-[800px]/hero:grid-cols-[minmax(0,1fr)] @max-[800px]/hero:items-start">
            <motion.p
              variants={item}
              className={cn(
                heroDescription,
                'max-w-[520px] text-[color-mix(in_oklab,var(--ink)_76%,transparent)]',
              )}
            >
              Anasa keeps every note as a Markdown file in a folder you choose, with links,
              backlinks, a knowledge graph and tasks inside notes. On quieter days the Energy System
              shows less interface.
            </motion.p>
            <motion.div
              variants={item}
              className="grid justify-items-end gap-3 @max-[800px]/hero:justify-items-start @max-[560px]/hero:w-full"
            >
              <div className="flex flex-wrap gap-3 @max-[560px]/hero:w-full @max-[560px]/hero:*:flex-auto">
                <ActionLink action={primaryAction} kind="primary" />
                <ActionLink action={secondaryAction} kind="secondary" />
              </div>
              <p className={cn('m-0 text-(length:--text-sm)', soft)}>
                The local app is free. Hosted services are optional.
              </p>
            </motion.div>
          </div>
          <motion.div
            variants={item}
            className="row-[5] grid gap-5 border-t border-[color-mix(in_oklab,var(--ink)_14%,transparent)] pt-6"
          >
            <p className={cn('m-0 text-(length:--text-sm)', soft)}>More from the same studio</p>
            <ul
              className="m-0 flex list-none flex-wrap justify-between gap-x-8 gap-y-5 p-0 @max-[800px]/hero:grid @max-[800px]/hero:grid-cols-4 @max-[560px]/hero:grid-cols-3 @max-[560px]/hero:gap-x-3 @max-[560px]/hero:gap-y-4"
              aria-label="Products from the same studio"
            >
              {PRODUCTS.map((name) => (
                <li
                  key={name}
                  className="inline-flex items-center gap-[9px] text-(length:--text-lg) font-medium tracking-body text-[color-mix(in_oklab,var(--ink)_78%,transparent)] @max-[560px]/hero:text-(length:--text-base) @max-[560px]/hero:nth-[n+7]:hidden"
                >
                  {name}
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      </section>
    </MotionConfig>
  )
}

export default HeroCadence
