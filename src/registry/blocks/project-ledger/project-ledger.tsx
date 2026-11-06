'use client'

import { ArrowUpRight } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useId, useState } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'
import { StatusPill } from '@/registry/components/status-pill/status-pill'
import type { StatusPillTone } from '@/registry/components/status-pill/status-pill'

import { ledgerGroups, ledgerProjects, ledgerStages } from './project-ledger-data'
import type { LedgerGroup, LedgerProject, LedgerStage } from './project-ledger-data'

export type { LedgerGroup, LedgerProject, LedgerStage } from './project-ledger-data'

export interface ProjectLedgerProps {
  title?: string
  description?: string
  /** Every project. Spotlit ones show as cards, the rest as ledger rows under their group. */
  projects?: LedgerProject[]
  /** The stages, in filter order. A stage with no projects gets no filter. */
  stages?: LedgerStage[]
  /** The ledger's group headings, in order. */
  groups?: LedgerGroup[]
  /** Label of the filter that shows every stage. */
  allLabel?: string
  /** Called with the stage `value`, or "all", when the filter changes. */
  onStageChange?: (stage: string) => void
  className?: string
}

const ALL = 'all'
const dotColor: Record<StatusPillTone, string> = {
  green: 'bg-green',
  orange: 'bg-orange',
  red: 'bg-red',
  accent: 'bg-accent',
  neutral: 'bg-ink-3',
}
/** The arrow nudges toward where the link goes while its card or row is hovered or focused. */
const nudge =
  'flex-none text-ink-3 transition-[translate,color] duration-fast ease-standard group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 group-hover/link:text-ink group-focus-visible/link:translate-x-0.5 group-focus-visible/link:-translate-y-0.5 group-focus-visible/link:text-ink motion-reduce:transition-none'

/**
 * An index of projects: stage filters with counts, spotlight cards (the first leads at display
 * scale, two columns wide), then a ledger of the rest as rows grouped under headings. Every card
 * and row is a link through the Iris provider, and every stage shows its own glyph next to its
 * name, so stages read apart without colour.
 */
export function ProjectLedger({
  title = 'Products',
  description = 'What we build and how far along each one is. Stages say what is ready to use today.',
  projects = ledgerProjects,
  stages = ledgerStages,
  groups = ledgerGroups,
  allLabel = 'All',
  onStageChange,
  className,
}: ProjectLedgerProps) {
  const uid = useId()
  const reduced = useReducedMotion()
  const [stage, setStage] = useState(ALL)
  const [filtered, setFiltered] = useState(false)
  const stageOf = new Map(stages.map((item) => [item.value, item]))
  const count = (value: string) => projects.filter((project) => project.stage === value).length
  const options = [
    { value: ALL, label: allLabel, total: projects.length },
    ...stages.map((item) => ({ value: item.value, label: item.label, total: count(item.value) })),
  ]
    .filter((option) => option.total > 0)
    .map(({ value, label, total }) => ({
      value,
      label,
      accessory: <span className="text-xs font-normal text-ink-3 tabular-nums">{total}</span>,
    }))
  const visible = stage === ALL ? projects : projects.filter((project) => project.stage === stage)
  const spotlit = visible.filter((project) => project.spotlight)
  const rows = visible.filter((project) => !project.spotlight)

  function choose(next: string) {
    setStage(next)
    setFiltered(true)
    onStageChange?.(next)
  }

  const pill = (project: LedgerProject) => {
    const item = stageOf.get(project.stage)
    return item ? (
      <StatusPill tone={item.tone} icon={item.icon} className="flex-none">
        {item.label}
      </StatusPill>
    ) : null
  }

  return (
    <section
      className={cn(
        '@container/ledger w-full min-w-0 bg-page font-body tracking-body text-ink',
        className,
      )}
      aria-labelledby={`${uid}-title`}
    >
      <div className="mx-auto grid max-w-[1180px] gap-10 px-6 py-16 @max-[680px]/ledger:px-4 @max-[680px]/ledger:py-12">
        <header className="grid gap-6">
          <div className="grid max-w-[600px] gap-3">
            <h2
              id={`${uid}-title`}
              className="m-0 font-display text-[length:clamp(1.75rem,1rem_+_3cqi,var(--text-4xl))] leading-display font-medium tracking-display text-balance"
            >
              {title}
            </h2>
            {description && (
              <p className="m-0 text-base leading-body text-pretty text-ink-2">{description}</p>
            )}
          </div>
          <SegmentedControl
            options={options}
            value={stage}
            onValueChange={choose}
            label="Filter by stage"
            className="justify-self-start"
          />
        </header>

        {/* A new filter fades the index in; the first render is at rest so server and client markup match. */}
        <motion.div
          key={stage}
          className="grid gap-14"
          initial={filtered && !reduced ? { opacity: 0, y: 6 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: motionTokens.duration.standard,
            ease: [...motionTokens.ease.enter],
          }}
        >
          {spotlit.length > 0 && (
            <ul className="m-0 grid list-none grid-cols-2 gap-4 p-0 @max-[680px]/ledger:grid-cols-1">
              {spotlit.map((project, index) => {
                const featured = index === 0
                return (
                  <li
                    key={project.id}
                    className={cn(
                      'min-w-0',
                      featured && 'col-span-2 @max-[680px]/ledger:col-span-1',
                    )}
                  >
                    <ProvidedLink
                      href={project.href}
                      className={cn(
                        'group/link relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-surface text-inherit no-underline shadow-card transition-[border-color] duration-fast ease-standard hover:border-line-strong motion-reduce:transition-none',
                        featured ? 'p-10 @max-[680px]/ledger:p-6' : 'p-6',
                      )}
                    >
                      {/* The accent edge draws across the top from the left while the card is hovered or focused. */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-accent transition-[scale] duration-considered ease-enter group-hover/link:scale-x-100 group-focus-visible/link:scale-x-100 motion-reduce:transition-none"
                      />
                      <span className="flex items-center justify-between gap-3">
                        {pill(project)}
                        <ArrowUpRight
                          aria-hidden="true"
                          size={featured ? 24 : 20}
                          strokeWidth={1.75}
                          className={nudge}
                        />
                      </span>
                      <h3
                        className={cn(
                          'm-0 font-display font-medium tracking-display text-balance',
                          featured
                            ? 'mt-8 text-[length:clamp(2rem,1rem_+_3.4cqi,var(--text-5xl))] leading-display @max-[680px]/ledger:mt-6'
                            : 'mt-6 text-2xl leading-display',
                        )}
                      >
                        {project.name}
                      </h3>
                      <p
                        className={cn(
                          'm-0 mt-2 max-w-[60ch] text-pretty text-ink-2',
                          featured ? 'text-lg/[1.55]' : 'text-sm/[1.55]',
                        )}
                      >
                        {project.tagline}
                      </p>
                      {project.meta && (
                        <p
                          className={cn(
                            'm-0 mt-auto font-code text-xs text-ink-3',
                            featured ? 'pt-8' : 'pt-6',
                          )}
                        >
                          {project.meta}
                        </p>
                      )}
                    </ProvidedLink>
                  </li>
                )
              })}
            </ul>
          )}

          {groups.map((group) => {
            const inGroup = rows.filter((project) => project.group === group.value)
            if (!inGroup.length) return null
            const headingId = `${uid}-${group.value}`
            return (
              <section
                key={group.value}
                aria-labelledby={headingId}
                className="grid grid-cols-[14rem_minmax(0,1fr)] gap-10 @max-[860px]/ledger:grid-cols-1 @max-[860px]/ledger:gap-4"
              >
                <div className="grid content-start gap-1.5">
                  <h3
                    id={headingId}
                    className="m-0 font-display text-lg leading-display font-medium tracking-display"
                  >
                    {group.label}
                  </h3>
                  {group.description && (
                    <p className="m-0 text-sm/[1.5] text-pretty text-ink-3">{group.description}</p>
                  )}
                </div>
                <ul className="m-0 list-none self-start overflow-hidden rounded-card border border-line bg-surface p-0 shadow-card">
                  {inGroup.map((project) => {
                    const item = stageOf.get(project.stage)
                    return (
                      <li key={project.id} className="border-line-soft not-last:border-b">
                        <ProvidedLink
                          href={project.href}
                          className="group/link flex min-h-12 items-center gap-4 px-4 py-2.5 text-inherit no-underline transition-[background-color] duration-fast ease-standard [--focus-outline-offset:-2px] hover:bg-hover motion-reduce:transition-none"
                        >
                          <span className="flex w-36 flex-none items-center gap-2.5 font-medium @max-[540px]/ledger:w-auto @max-[540px]/ledger:flex-1">
                            <span
                              aria-hidden="true"
                              className={cn(
                                'size-1.5 flex-none rounded-full',
                                item ? dotColor[item.tone] : 'bg-ink-3',
                              )}
                            />
                            {project.name}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm text-ink-2 @max-[540px]/ledger:hidden">
                            {project.tagline}
                          </span>
                          {project.meta && (
                            <span className="flex-none font-code text-xs text-ink-3 @max-[760px]/ledger:hidden">
                              {project.meta}
                            </span>
                          )}
                          {pill(project)}
                          <ArrowUpRight
                            aria-hidden="true"
                            size={16}
                            strokeWidth={1.75}
                            className={nudge}
                          />
                        </ProvidedLink>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}

/** Preview: the full index with the demo products. */
export function ProjectLedgerBlock() {
  return <ProjectLedger />
}

export default ProjectLedgerBlock
