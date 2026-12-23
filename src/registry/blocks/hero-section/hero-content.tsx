'use client'

import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { MotionConfig, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'

import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { CopyButton } from '@/registry/components/copy-button/copy-button'

import { heroGroup, heroRise } from './hero-motion'

/** The shell every hero shares: its own size container named `hero`, the page surface and body type. */
export const heroShell =
  'relative @container/hero overflow-clip bg-page font-body tracking-body text-ink'
/**
 * The designed variants are one full screen each; the small viewport unit keeps them clear of
 * mobile browser bars.
 */
export const heroScreen = 'min-h-svh w-full'
/**
 * Display headline. Each design passes its own size first, as `cn(size, heroTitle)`: a later font
 * size would drop the leading.
 */
export const heroTitle =
  'm-0 font-display font-medium leading-display tracking-display text-balance'
export const heroDescription =
  'm-0 text-lg leading-body text-pretty text-ink-2 @max-[560px]/hero:text-base'

export interface HeroAction {
  label: string
  href?: string
  onClick?: () => void
  /** Opens in a new tab and shows an outward arrow. */
  external?: boolean
  /** Shown in place of the label for a moment after a press, such as "Trial started". Buttons only. */
  doneLabel?: string
}

export interface HeroInstallCommand {
  /** Short label, such as npm or pnpm. The first command is shown. */
  label: string
  command: string
}

export interface HeroContentProps {
  layout: 'centered' | 'split' | 'minimal'
  announcement?: HeroAction | null
  title: string
  description?: string
  primaryAction?: HeroAction | null
  secondaryAction?: HeroAction | null
  install?: HeroInstallCommand[] | null
  media?: ReactNode
  meta?: string[]
  animateIn?: boolean
  className?: string
}

const arrow =
  'flex-none transition-transform duration-fast ease-standard motion-reduce:transition-none'
const linkKinds = {
  primary:
    'border-accent-ink bg-accent-ink text-on-accent hover:brightness-95 hover:shadow-resting dark:border-accent dark:bg-accent dark:hover:border-accent-ink dark:hover:bg-accent-ink dark:hover:brightness-100 active:opacity-90',
  secondary: 'border-line bg-surface text-ink hover:bg-hover',
}

/**
 * A link or button in the shape of a design-system button. Links keep native navigation; a button
 * with `doneLabel` confirms in place.
 */
export function ActionLink({
  action,
  kind,
  className,
}: {
  action: HeroAction
  kind: 'primary' | 'secondary'
  className?: string
}) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const timer = window.setTimeout(() => setDone(false), 2400)
    return () => window.clearTimeout(timer)
  }, [done])
  const icon = action.external ? (
    <ArrowUpRight size={16} strokeWidth={1.75} aria-hidden="true" />
  ) : kind === 'primary' ? (
    <ArrowRight
      className={cn(arrow, action.href && 'group-hover/action:translate-x-0.5')}
      size={16}
      strokeWidth={1.75}
      aria-hidden="true"
    />
  ) : null
  if (action.href) {
    return (
      <ProvidedLink
        className={cn(
          'group/action inline-flex h-control-md cursor-pointer items-center justify-center gap-2 rounded-button border border-transparent px-5 text-(length:--text-sm) font-medium whitespace-nowrap no-underline [-webkit-tap-highlight-color:transparent]',
          'transition-[scale,background-color,opacity] duration-fast ease-standard active:scale-97 motion-reduce:transition-none motion-reduce:active:scale-100 @max-[560px]/hero:flex-auto',
          linkKinds[kind],
          className,
        )}
        href={action.href}
        onClick={action.onClick}
        {...(action.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {action.label}
        {icon}
      </ProvidedLink>
    )
  }
  return (
    <Button
      variant={kind}
      size="lg"
      className={className}
      onClick={() => {
        action.onClick?.()
        if (action.doneLabel) setDone(true)
      }}
    >
      {done ? (
        <>
          <Check size={16} strokeWidth={1.75} aria-hidden="true" />
          {action.doneLabel}
        </>
      ) : (
        <>
          {action.label}
          {icon}
        </>
      )}
    </Button>
  )
}

const announcementClass =
  'group/action inline-flex min-h-8 max-w-full cursor-pointer items-center gap-1.5 rounded-button border border-line bg-surface px-3 py-1 text-left text-(length:--text-sm) text-ink-2 no-underline transition-[color,border-color] duration-fast ease-standard hover:border-line-strong hover:text-ink motion-reduce:transition-none'
const announcementArrow = cn(arrow, 'group-hover/action:translate-x-0.5')

/**
 * The hero with your own content: announcement, headline, description, actions, an optional install
 * line, and an optional visual beside the copy. Use it when none of the three designed variants
 * fits the product.
 */
export function HeroContent({
  layout,
  announcement,
  title,
  description,
  primaryAction,
  secondaryAction,
  install,
  media,
  meta,
  animateIn = true,
  className,
}: HeroContentProps) {
  const item = heroRise
  const command = install?.[0]
  const start = layout !== 'centered'
  // Reduced motion: Motion skips every transform (rise, zoom, tilt entrance); opacity still fades briefly.
  return (
    <MotionConfig reducedMotion="user">
      <section className={cn(heroShell, className)} data-layout={layout}>
        <div
          className={cn(
            'mx-auto grid max-w-[1200px] px-10 py-24 @max-[560px]/hero:px-4 @max-[560px]/hero:py-16',
            layout === 'split' &&
              'grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] items-center gap-12 @max-[800px]/hero:grid-cols-[minmax(0,1fr)] @max-[800px]/hero:gap-10',
          )}
        >
          <motion.div
            className={cn(
              'mx-auto grid max-w-[760px] grid-cols-[minmax(0,1fr)] justify-items-center gap-5 text-center',
              start && 'm-0 justify-items-start text-left',
              layout === 'minimal' && 'max-w-[860px]',
            )}
            variants={heroGroup}
            initial={animateIn ? 'hidden' : false}
            animate="shown"
          >
            {announcement && (
              <motion.div variants={item}>
                {announcement.href ? (
                  <ProvidedLink
                    className={announcementClass}
                    href={announcement.href}
                    onClick={announcement.onClick}
                  >
                    {announcement.label}
                    <ArrowRight
                      className={announcementArrow}
                      size={14}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </ProvidedLink>
                ) : (
                  <button
                    type="button"
                    className={announcementClass}
                    onClick={announcement.onClick}
                  >
                    {announcement.label}
                    <ArrowRight
                      className={announcementArrow}
                      size={14}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>
                )}
              </motion.div>
            )}
            <motion.h1
              variants={item}
              className={cn(
                'text-[clamp(2.25rem,1.3rem+4.4cqi,4.5rem)]',
                heroTitle,
                'max-w-[16ch]',
              )}
            >
              {title}
            </motion.h1>
            {description && (
              <motion.p variants={item} className={cn(heroDescription, 'max-w-[560px]')}>
                {description}
              </motion.p>
            )}
            {(primaryAction || secondaryAction) && (
              <motion.div
                variants={item}
                className={cn(
                  'mt-3 flex flex-wrap justify-center gap-3 @max-[560px]/hero:w-full',
                  start && 'justify-start',
                )}
              >
                {primaryAction && <ActionLink action={primaryAction} kind="primary" />}
                {secondaryAction && <ActionLink action={secondaryAction} kind="secondary" />}
              </motion.div>
            )}
            {command && (
              <motion.div
                variants={item}
                className="mt-2 flex h-control-md w-[min(100%,440px)] items-center gap-2 rounded-control border border-line bg-surface pr-1 pl-4 text-left font-code text-label"
              >
                <span className="text-ink-3" aria-hidden="true">
                  $
                </span>
                <code className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-ink [font:inherit]">
                  {command.command}
                </code>
                <CopyButton
                  value={command.command}
                  label="Copy install command"
                  iconOnly
                  variant="plain"
                />
              </motion.div>
            )}
            {meta && meta.length > 0 && (
              <motion.ul
                variants={item}
                className="mx-0 mt-4 mb-0 flex list-none flex-wrap gap-x-5 gap-y-2 border-t border-line-soft px-0 pt-5 pb-0 text-(length:--text-sm) text-ink-3"
              >
                {meta.map((entry) => (
                  <li key={entry}>{entry}</li>
                ))}
              </motion.ul>
            )}
          </motion.div>
          {media && (
            <motion.div
              className="min-w-0"
              variants={item}
              initial={animateIn ? 'hidden' : false}
              animate="shown"
            >
              {media}
            </motion.div>
          )}
        </div>
      </section>
    </MotionConfig>
  )
}

export default HeroContent
