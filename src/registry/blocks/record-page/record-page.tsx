'use client'

import { ArrowLeft, ChevronLeft, ChevronRight, Lock } from 'lucide-react'
import type { ReactNode } from 'react'

import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'
import { Badge } from '@/registry/components/badge/badge'
import { Button } from '@/registry/components/button/button'
import { CopyButton } from '@/registry/components/copy-button/copy-button'
import { Monogram } from '@/registry/components/entity-chip/entity-chip'
import { Skeleton } from '@/registry/components/skeleton/skeleton'
import { StatusPill } from '@/registry/components/status-pill/status-pill'
import { Surface } from '@/registry/components/surface/surface'
import { TextRow } from '@/registry/components/text-row/text-row'

/* The page of one entity, as parts a caller composes: a top bar, a header card, a lead, a facts grid
 * and a body of titled sections with an aside. Each part stands alone, so a page leaves out what it
 * does not have. Widths follow the page's own container, not the viewport. */

/**
 * Quiet controls of the top bar: ink-2 at rest, a hover fill, the pill shape of everything
 * pressable.
 */
const quiet =
  'text-ink-2 transition-[background-color,color] duration-fast ease-standard hover:bg-hover hover:text-ink motion-reduce:transition-none'

/** The top bar's own words, for an interface that is not in English. */
export interface RecordTopBarLabels {
  /** Names the bar. */
  navigation: string
  previous: string
  next: string
  /** The place in the list: "2 / 50". */
  position: (index: number, total: number) => string
}

const defaultTopBarLabels: RecordTopBarLabels = {
  navigation: 'Record navigation',
  previous: 'Previous record',
  next: 'Next record',
  position: (index, total) => `${index} / ${total}`,
}

export interface RecordTopBarProps {
  /** The way back, usually to the list the record was opened from. */
  back?: { href: string; label: string }
  /**
   * The record's place in that list. The stepper shows when `total` is above one; a missing
   * `previous` or `next` keeps its button in place, without a destination.
   */
  position?: { index: number; total: number; previous?: string; next?: string }
  /** Anything else for the end of the bar, such as a share menu. */
  children?: ReactNode
  labels?: Partial<RecordTopBarLabels>
  className?: string
}

function Step({ href, label, children }: { href?: string; label: string; children: ReactNode }) {
  const shape = 'grid size-control-sm place-items-center rounded-button'
  if (href === undefined)
    return (
      <span aria-hidden="true" className={cn(shape, 'text-ink-3')}>
        {children}
      </span>
    )
  return (
    <ProvidedLink href={href} aria-label={label} className={cn(shape, quiet)}>
      {children}
    </ProvidedLink>
  )
}

/** Above the record: a link back and a stepper through the list it came from. */
export function RecordTopBar({
  back,
  position,
  children,
  labels: givenLabels,
  className,
}: RecordTopBarProps) {
  const labels = { ...defaultTopBarLabels, ...givenLabels }
  return (
    <nav
      aria-label={labels.navigation}
      className={cn('flex min-h-control-sm flex-wrap items-center gap-x-4 gap-y-2', className)}
    >
      {back ? (
        <ProvidedLink
          href={back.href}
          className={cn(
            '-ml-2.5 inline-flex min-h-control-sm items-center gap-1.5 rounded-button px-2.5 text-label leading-none',
            quiet,
          )}
        >
          <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
          {back.label}
        </ProvidedLink>
      ) : null}
      {children || (position && position.total > 1) ? (
        <div className="ml-auto flex items-center gap-1">
          {children}
          {position && position.total > 1 ? (
            <>
              <Step href={position.previous} label={labels.previous}>
                <ChevronLeft size={16} strokeWidth={1.75} aria-hidden="true" />
              </Step>
              <span className="px-1.5 text-label leading-none text-ink-2 tabular-nums">
                {labels.position(position.index, position.total)}
              </span>
              <Step href={position.next} label={labels.next}>
                <ChevronRight size={16} strokeWidth={1.75} aria-hidden="true" />
              </Step>
            </>
          ) : null}
        </div>
      ) : null}
    </nav>
  )
}

/** The first letter or digit of a name, for the default monogram. */
function initialOf(name: string) {
  return /[\p{L}\p{N}]/u.exec(name)?.[0]?.toUpperCase() ?? '·'
}

export interface RecordHeaderProps {
  name: ReactNode
  /** A neutral disc with the name's first letter is drawn by default; pass an avatar or `null`. */
  media?: ReactNode
  /** The record's state, usually a `StatusPill`. */
  status?: ReactNode
  /** Kind, plan, ownership: usually `Badge`s. */
  badges?: ReactNode
  /** One line under the name; parts are set apart by the caller. */
  subtitle?: ReactNode
  /** Up to three actions; at most one primary. */
  actions?: ReactNode
  className?: string
}

/** What the record is, what it is called and what can be done with it. */
export function RecordHeader({
  name,
  media,
  status,
  badges,
  subtitle,
  actions,
  className,
}: RecordHeaderProps) {
  const disc =
    media === undefined && typeof name === 'string' ? (
      <Monogram
        color="var(--inset)"
        className="size-12 text-heading text-ink-2 shadow-hairline @max-[480px]/record:hidden"
      >
        <span aria-hidden="true">{initialOf(name)}</span>
      </Monogram>
    ) : (
      media
    )
  return (
    <Surface
      as="header"
      className={cn(
        'flex flex-wrap items-start gap-x-6 gap-y-5 p-8 @max-[640px]/record:p-5',
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 basis-[28rem] items-start gap-4">
        {disc}
        <div className="grid min-w-0 gap-2">
          {status || badges ? (
            <div className="flex flex-wrap items-center gap-2">
              {badges}
              {status}
            </div>
          ) : null}
          <h1 className="m-0 text-title leading-display font-semibold tracking-display text-balance wrap-anywhere text-ink">
            {name}
          </h1>
          {subtitle ? (
            <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-body text-ink-2">
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap items-start gap-2">{actions}</div> : null}
    </Surface>
  )
}

/** A sentence or two that says what the record is, between the header and the facts. */
export function RecordLead({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn('m-0 max-w-[72ch] px-1 text-base leading-body text-pretty text-ink', className)}
    >
      {children}
    </p>
  )
}

/** The values people open the record for, in a hairline grid: two columns, four from 768px. */
export function RecordFacts({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <dl
      className={cn(
        'm-0 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line @min-[768px]/record:grid-cols-4',
        className,
      )}
    >
      {children}
    </dl>
  )
}

export interface RecordFactProps {
  label: string
  children: ReactNode
  /** A quiet line under the value, such as how long ago a date was. */
  detail?: ReactNode
  /** The text to copy: adds a copy button after the value. */
  copy?: string
  /** Names the copy button; "Copy {label}" by default. */
  copyLabel?: string
  /** What the copy button says once the text is on the clipboard; "Copied" by default. */
  copiedLabel?: string
  /** What the copy button says when the clipboard refuses; "Failed" by default. */
  failedLabel?: string
  /** Sets the value in the code face, for identifiers. */
  code?: boolean
  /** Shows the copy button's name in a tooltip on hover and keyboard focus. */
  tooltip?: boolean
}

/** One label and value of `RecordFacts`. Values wrap; none is cut. */
export function RecordFact({
  label,
  children,
  detail,
  copy,
  copyLabel,
  copiedLabel,
  failedLabel,
  code,
  tooltip = false,
}: RecordFactProps) {
  return (
    <div className="grid content-start gap-1 bg-surface px-5 py-3.5 @max-[640px]/record:px-4">
      <dt className="text-xs leading-body text-ink-2">{label}</dt>
      <dd className="m-0 grid gap-0.5 text-sm leading-body font-medium wrap-anywhere text-ink">
        <span className="flex min-h-control-sm flex-wrap items-center gap-x-1">
          {code ? <span className="font-code text-xs font-normal">{children}</span> : children}
          {copy !== undefined ? (
            <CopyButton
              value={copy}
              label={copyLabel ?? `Copy ${label}`}
              copiedLabel={copiedLabel}
              failedLabel={failedLabel}
              iconOnly
              variant="plain"
              tooltip={tooltip}
            />
          ) : null}
        </span>
        {detail ? (
          <span className="text-xs leading-body font-normal text-ink-2">{detail}</span>
        ) : null}
      </dd>
    </div>
  )
}

export interface RecordLockedProps {
  /** What is withheld and what opens it, in words. Never a blurred or made-up value. */
  children: ReactNode
  /** The way to unlock it, when this is the place to take it. */
  action?: ReactNode
  /** A single quiet line, for a value inside a fact or a row, instead of a panel. */
  inline?: boolean
  className?: string
}

/** A value the viewer may not see yet: a lock, a sentence saying why, and an optional action. */
export function RecordLocked({ children, action, inline = false, className }: RecordLockedProps) {
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 text-sm leading-body font-normal text-ink-2',
        !inline && 'rounded-control bg-inset p-3',
        className,
      )}
    >
      <Lock size={14} strokeWidth={1.75} aria-hidden="true" className="mt-1 flex-none" />
      <div className="grid min-w-0 justify-items-start gap-3">
        <p className="m-0 text-pretty">{children}</p>
        {action}
      </div>
    </div>
  )
}

export interface RecordBodyProps {
  /** The main column: two thirds from 896px, the full width below. */
  children: ReactNode
  /** The side column; it drops under the main one on narrow widths. */
  aside?: ReactNode
  /** Names the aside for assistive technology. */
  asideLabel?: string
  className?: string
}

/** The record's body: titled sections in a main column, with an aside beside it when there is room. */
export function RecordBody({ children, aside, asideLabel, className }: RecordBodyProps) {
  return (
    <div className={cn('grid gap-4 @min-[896px]/record:grid-cols-3', className)}>
      <div className="grid min-w-0 content-start gap-4 @min-[896px]/record:col-span-2">
        {children}
      </div>
      {aside ? (
        <aside aria-label={asideLabel} className="grid min-w-0 content-start gap-4">
          {aside}
        </aside>
      ) : null}
    </div>
  )
}

export interface RecordSectionProps {
  title: string
  /** The section's size beside its title, such as "3 backups". */
  count?: ReactNode
  /** One quiet control at the end of the title line. */
  action?: ReactNode
  children: ReactNode
  className?: string
}

/** A titled block of the record. */
export function RecordSection({ title, count, action, children, className }: RecordSectionProps) {
  return (
    <Surface as="section" className={cn('grid gap-4 p-6 @max-[640px]/record:p-5', className)}>
      <div className="flex min-h-control-sm flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="m-0 flex flex-wrap items-baseline gap-x-2 text-heading leading-body font-semibold text-ink">
          {title}
          {count !== undefined ? (
            <span className="text-sm font-normal text-ink-2 tabular-nums">{count}</span>
          ) : null}
        </h2>
        {action}
      </div>
      {children}
    </Surface>
  )
}

/**
 * The record while it loads, in the shape it will take: bar, header card, lead, four facts, two
 * columns. The header's placeholder is announced; the rest are the same wait.
 */
export function RecordSkeleton({ label = 'Loading record' }: { label?: string }) {
  return (
    <>
      <div className="min-h-control-sm" />
      <Surface className="p-8 @max-[640px]/record:p-5">
        <Skeleton avatar lines={3} label={label} />
      </Surface>
      <div aria-hidden="true" className="grid gap-4">
        <Skeleton lines={2} className="max-w-[72ch] px-1" />
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line @min-[768px]/record:grid-cols-4">
          {[0, 1, 2, 3].map((cell) => (
            <div key={cell} className="bg-surface px-5 py-3.5 @max-[640px]/record:px-4">
              <Skeleton lines={2} />
            </div>
          ))}
        </div>
        <RecordBody
          aside={
            <>
              <Surface className="p-6 @max-[640px]/record:p-5">
                <Skeleton lines={5} />
              </Surface>
              <Surface className="p-6 @max-[640px]/record:p-5">
                <Skeleton lines={3} />
              </Surface>
            </>
          }
        >
          <Surface className="p-6 @max-[640px]/record:p-5">
            <Skeleton lines={4} />
          </Surface>
          <Surface className="p-6 @max-[640px]/record:p-5">
            <Skeleton lines={6} />
          </Surface>
        </RecordBody>
      </div>
    </>
  )
}

/** Rows in a section are divided by hairlines, the first one excepted. */
const rows = '[&>*+*]:border-t [&>*+*]:border-line-soft'

/** A CapyDB project, from the demo world: the second of nine in the projects list. */
function RecordDemo() {
  return (
    <>
      <RecordTopBar
        back={{ href: '#projects', label: 'Projects' }}
        position={{ index: 2, total: 9, previous: '#shop', next: '#blog' }}
      />
      <RecordHeader
        name="api"
        badges={
          <>
            <Badge>Production</Badge>
            <Badge>Postgres 17</Badge>
          </>
        }
        status={<StatusPill tone="green">Ready</StatusPill>}
        subtitle={
          <>
            <span>Ship plan</span>
            <span aria-hidden="true">·</span>
            <span>Owned by Stelios Antoniou</span>
          </>
        }
        actions={
          <>
            <Button variant="primary">Create preview</Button>
            <Button variant="secondary">Pause</Button>
          </>
        }
      />
      <RecordLead>
        A production database in its own cell, serving the shop’s API. It has used a quarter of its
        storage and backs up every night at 02:00.
      </RecordLead>
      <RecordFacts>
        <RecordFact label="Project ID" copy="prj_4c9e21a7" copyLabel="Copy project ID" code tooltip>
          prj_4c9e21a7
        </RecordFact>
        <RecordFact label="Created" detail="7 weeks ago">
          3 Sep 2026
        </RecordFact>
        <RecordFact label="Plan" detail="2 vCPU · 1.5 GB">
          Ship · $15.99/mo
        </RecordFact>
        <RecordFact label="Point-in-time restore">
          <RecordLocked inline>Not on this plan</RecordLocked>
        </RecordFact>
      </RecordFacts>
      <RecordBody
        asideLabel="Connection and previews"
        aside={
          <>
            <RecordSection title="Connection">
              <RecordLocked action={<Button size="sm">Reveal</Button>}>
                The direct connection string carries the database password. Reveal it to copy it
                into your app.
              </RecordLocked>
              <div className={cn('grid', rows)}>
                <TextRow label="Pooled" value="Enabled" />
                <TextRow label="TLS" value="Verified" />
              </div>
            </RecordSection>
            <RecordSection title="Previews" count="1">
              <div className={cn('grid', rows)}>
                <TextRow
                  label={<span className="font-code text-xs text-ink">pr-142</span>}
                  value="Ready"
                  meta="expires in 18 h"
                />
              </div>
            </RecordSection>
          </>
        }
      >
        <RecordSection title="Usage">
          <div className={cn('grid', rows)}>
            <TextRow label="Storage" value="2.6 GiB" meta="of 10 GiB" />
            <TextRow label="Connections" value="11" meta="of 30" />
            <TextRow label="Wake time, p50" value="308 ms" />
          </div>
        </RecordSection>
        <RecordSection title="Backups" count="2">
          <div className={cn('grid', rows)}>
            <TextRow
              label="Nightly · 02:00"
              value={<StatusPill tone="green">Verified</StatusPill>}
              meta="3.1 GiB"
            />
            <TextRow
              label="Restore point before migration 0042"
              value={
                <StatusPill tone="orange" className="whitespace-nowrap">
                  Verification pending
                </StatusPill>
              }
            />
          </div>
        </RecordSection>
      </RecordBody>
    </>
  )
}

export interface RecordPageProps {
  /** The record's parts. Leave it out to render a complete demo. */
  children?: ReactNode
  /** Shows skeletons in the shape of the page instead of the parts. */
  loading?: boolean
  /** Announced while loading. */
  loadingLabel?: string
  className?: string
}

/**
 * The page of one entity: a company, a customer, an order. Compose it from `RecordTopBar`,
 * `RecordHeader`, `RecordLead`, `RecordFacts` with `RecordFact`, and `RecordBody` with
 * `RecordSection`s; `RecordLocked` stands in for a value the viewer may not see yet. With no
 * children it renders a CapyDB project.
 */
export function RecordPage({
  children,
  loading = false,
  loadingLabel,
  className,
}: RecordPageProps) {
  return (
    <article
      className={cn(
        '@container/record mx-auto grid w-full max-w-[1120px] min-w-0 gap-4 font-body tracking-body text-ink',
        className,
      )}
      aria-busy={loading || undefined}
    >
      {loading ? <RecordSkeleton label={loadingLabel} /> : (children ?? <RecordDemo />)}
    </article>
  )
}

export default RecordPage
