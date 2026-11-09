import { Archive, Cable, Database, HardDrive, Timer, TrendingUp } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { Meter } from '@/registry/components/meter/meter'
import { Sparkline } from '@/registry/components/sparkline/sparkline'
import { StatusPill } from '@/registry/components/status-pill/status-pill'

/** The layout a widget shows: small at two columns, medium up to four, large up to six. */
export type WidgetSize = 's' | 'm' | 'l'

export interface WidgetGridItem {
  id: string
  title: string
  /** A 14px icon before the title. */
  icon?: ReactNode
  /** Renders the widget body for the size its width maps to. */
  render: (size: WidgetSize) => ReactNode
  /** Width in columns of six when no layout is given, 2 to 6. Defaults to 2. */
  defaultSpan?: number
}

const value = 'm-0 text-2xl leading-none font-medium tracking-display text-ink tabular-nums'
const note = 'm-0 text-xs leading-body text-ink-2'
const icon = { size: 14, strokeWidth: 1.75, 'aria-hidden': true } as const

/** Sample widgets for one CapyDB project, shop, in EU North. */
const storageWeek = [3.89, 3.95, 3.99, 4.04, 4.09, 4.15, 4.21]
const backups = [
  { name: 'Nightly · 02:00', detail: '3.1 GiB', state: 'Verified', tone: 'green' },
  { name: 'Before migration 0042', detail: 'Restore point', state: 'Pending', tone: 'orange' },
  { name: 'Nightly · yesterday', detail: '3.0 GiB', state: 'Verified', tone: 'green' },
] as const
const projects = [
  { name: 'shop', state: 'Ready', tone: 'green' },
  { name: 'api', state: 'Ready', tone: 'green' },
  { name: 'myroomie', state: 'Backing up', tone: 'accent' },
  { name: 'blog', state: 'Paused', tone: 'neutral' },
] as const

function Rows({ rows, columns }: { rows: ReactNode[]; columns?: boolean }) {
  return (
    <ul
      className={cn(
        'm-0 grid h-full list-none content-end gap-x-6 gap-y-2 p-0',
        columns && 'grid-cols-2',
      )}
    >
      {rows}
    </ul>
  )
}

export const widgetGridItems: WidgetGridItem[] = [
  {
    id: 'storage',
    title: 'Storage',
    icon: <HardDrive {...icon} />,
    defaultSpan: 2,
    render: (size) => (
      <div className="flex h-full flex-col justify-end gap-3">
        <div className="grid gap-1.5">
          <p className={value}>4.2 GiB</p>
          <p className={note}>of 10 GiB on Ship</p>
        </div>
        {size !== 's' && (
          <Meter
            label="Used"
            value={42}
            size="sm"
            showValue
            low={60}
            high={90}
            optimum={0}
            statusLabels={{ good: 'Healthy', fair: 'Filling up', poor: 'Almost full' }}
          />
        )}
      </div>
    ),
  },
  {
    id: 'trend',
    title: 'Storage this week',
    icon: <TrendingUp {...icon} />,
    defaultSpan: 4,
    render: (size) =>
      size === 's' ? (
        <div className="flex h-full flex-col justify-end gap-1.5">
          <p className={value}>+0.32 GiB</p>
          <p className={note}>since 15 Oct</p>
        </div>
      ) : (
        <div className="flex h-full items-end">
          <div className="w-full max-w-80">
            <Sparkline
              label="Storage used"
              value="4.21 GiB"
              change="+0.32 GiB"
              data={storageWeek}
              width={320}
              height={48}
              interactive={false}
            />
          </div>
        </div>
      ),
  },
  {
    id: 'backups',
    title: 'Backups',
    icon: <Archive {...icon} />,
    defaultSpan: 3,
    render: (size) => (
      <Rows
        rows={backups.slice(0, size === 's' ? 1 : size === 'm' ? 2 : 3).map((backup) => (
          <li key={backup.name} className="flex min-w-0 items-center gap-3">
            <span className="grid min-w-0 flex-1">
              <span className="truncate text-label-sm leading-body font-medium text-ink">
                {backup.name}
              </span>
              <span className="truncate text-xs leading-body text-ink-2">{backup.detail}</span>
            </span>
            <StatusPill tone={backup.tone}>{backup.state}</StatusPill>
          </li>
        ))}
      />
    ),
  },
  {
    id: 'projects',
    title: 'Projects',
    icon: <Database {...icon} />,
    defaultSpan: 3,
    render: (size) =>
      size === 's' ? (
        <div className="flex h-full flex-col justify-end gap-1.5">
          <p className={value}>4 projects</p>
          <p className={note}>2 ready, 1 backing up, 1 paused</p>
        </div>
      ) : (
        <Rows
          columns={size === 'l'}
          rows={projects.slice(0, size === 'm' ? 3 : 4).map((project) => (
            <li key={project.name} className="flex min-w-0 items-center justify-between gap-3">
              <span className="truncate font-code text-xs leading-body text-ink">
                {project.name}
              </span>
              <StatusPill tone={project.tone}>{project.state}</StatusPill>
            </li>
          ))}
        />
      ),
  },
  {
    id: 'wake',
    title: 'Wake time',
    icon: <Timer {...icon} />,
    defaultSpan: 2,
    render: (size) => (
      <div className="flex h-full flex-col justify-end gap-1.5">
        <p className={value}>308 ms</p>
        <p className={note}>
          median from paused{size !== 's' && ', 358 ms at worst. Pauses after 5 min idle.'}
        </p>
      </div>
    ),
  },
  {
    id: 'connections',
    title: 'Connections',
    icon: <Cable {...icon} />,
    defaultSpan: 4,
    render: (size) => (
      <div className="flex h-full flex-col justify-end gap-3">
        <div className="flex items-baseline gap-2">
          <p className={value}>18</p>
          <p className={note}>of 30 open</p>
        </div>
        {size !== 's' && (
          <Meter
            label="In use"
            value={18}
            max={30}
            size="sm"
            showValue
            low={20}
            high={27}
            optimum={0}
            statusLabels={{ good: 'Healthy', fair: 'Busy', poor: 'Saturated' }}
          />
        )}
      </div>
    ),
  },
]
