'use client'

import { Liveline } from 'liveline'
import type { LivelinePoint, LivelineSeries } from 'liveline'
import { useEffect, useMemo, useState } from 'react'

/* ─────────────────────────────────────────────────────────
 * INSIGHT CARDS
 * Embedded mini-visualizations in an "Insights N ‹ ›"
 * carousel. Autoplay yields as soon as a person uses it.
 * ───────────────────────────────────────────────────────── */

const formatPercent = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(2)}%`
const formatCount = (v: number) => Math.round(v).toLocaleString('en-US')
/* anchor the snapshot to *call* time (inside each card's mount-time memo) —
 * a module-load constant goes stale, and once the points age past the chart
 * window the canvas renders empty */
function makePoints(values: number[], gap = 6): LivelinePoint[] {
  const end = Math.floor(Date.now() / 1000)
  return values.map((value, index) => ({
    time: end - (values.length - 1 - index) * gap,
    value,
  }))
}

/* Catmull-Rom resample — turn a sparse series into a dense, smoothly curved
 * one so both the line and the hover cursor glide instead of stepping between
 * a handful of points. */
function smooth(values: number[], perSegment = 9): number[] {
  if (values.length < 3) return values.slice()
  const out: number[] = []
  const n = values.length
  for (let i = 0; i < n - 1; i += 1) {
    const p0 = values[Math.max(0, i - 1)]!
    const p1 = values[i]!
    const p2 = values[i + 1]!
    const p3 = values[Math.min(n - 1, i + 2)]!
    for (let s = 0; s < perSegment; s += 1) {
      const t = s / perSegment
      const t2 = t * t
      const t3 = t2 * t
      out.push(
        0.5 *
          (2 * p1 +
            (-p0 + p2) * t +
            (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
            (-p0 + 3 * p1 - 3 * p2 + p3) * t3),
      )
    }
  }
  out.push(values[n - 1]!)
  return out
}

/* dense, smoothed points spanning exactly `spanSecs` — keeps the chart window
 * unchanged while multiplying the resolution. */
function smoothPoints(values: number[], spanSecs: number): LivelinePoint[] {
  const dense = smooth(values)
  return makePoints(dense, spanSecs / (dense.length - 1))
}

function useDarkMode() {
  const [dark, setDark] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    const update = () => setDark(root.classList.contains('dark') || root.dataset.theme === 'dark')
    update()
    const observer = new MutationObserver(update)
    observer.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] })
    return () => observer.disconnect()
  }, [])

  return dark
}

/* inline @entity mention */
function Entity({ name, tone }: { name: string; tone: string }) {
  return (
    <span className="inline-flex items-center gap-1 align-baseline font-medium text-ink">
      <span className={`inline-block size-2.5 rounded-full ${tone}`} />@{name}
    </span>
  )
}

function Mono({ children, tone }: { children: React.ReactNode; tone: 'red' | 'green' }) {
  return (
    <code className={`font-mono text-caption ${tone === 'red' ? 'text-red' : 'text-green'}`}>
      {children}
    </code>
  )
}

function chartIndexFromPointer(event: React.PointerEvent<HTMLDivElement>, pointCount: number) {
  const rect = event.currentTarget.getBoundingClientRect()
  const progress = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
  return Math.round(progress * (pointCount - 1))
}

function ChartTooltip({ rows }: { rows: Array<{ label: string; value: string; color: string }> }) {
  return (
    <div className="flex items-center gap-3 rounded-control border border-tooltip-border bg-tooltip-bg px-[9px] py-[5px] text-caption whitespace-nowrap text-tooltip-fg tabular-nums shadow-floating">
      {rows.map((row) => (
        <span key={row.label} className="inline-flex items-center gap-1.5">
          <span className="size-2 flex-[0_0_8px] rounded-full" style={{ background: row.color }} />
          {row.value}
        </span>
      ))}
    </div>
  )
}

/* content shape for the return-comparison card's two plotted series */
export interface CompareSeries {
  name: string
  values: number[]
  sub: string
  tone: 'red' | 'green'
  dot: string
  color: string
  tooltipColor: string
}

const COMPARE_SERIES: CompareSeries[] = [
  {
    name: 'capydb.dev',
    values: [-2.9, -3.4, -3.05, -3.86, -3.52, -4.1, -3.82, -4.41],
    sub: '-2,378 visitors',
    tone: 'red',
    dot: 'bg-orange',
    // tokens-allow: the canvas chart parses hex or rgb and cannot read CSS variables
    color: '#f68f3c',
    tooltipColor: 'var(--orange)',
  },
  {
    name: 'notdocs.dev',
    values: [0.22, 0.58, 0.42, 0.91, 0.76, 1.08, 0.96, 1.15],
    sub: '+617 visitors',
    tone: 'green',
    dot: 'bg-accent',
    // tokens-allow: the canvas chart parses hex or rgb and cannot read CSS variables
    color: '#3d9aff',
    tooltipColor: 'var(--accent)',
  },
]

/* 1 — return comparison: 2 series, legend + big deltas + line chart */
function CompareCard({ series = COMPARE_SERIES }: { series?: CompareSeries[] }) {
  const dark = useDarkMode()
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const points = useMemo(() => series.map((s) => smoothPoints(s.values, 42)), [series])
  const pointCount = points[0]?.length ?? 0

  const chartSeries: LivelineSeries[] = useMemo(
    () =>
      series.map((s, i) => ({
        id: s.name,
        label: '',
        data: points[i]!,
        value: points[i]!.at(-1)?.value ?? s.values.at(-1) ?? 0,
        color: s.color,
      })),
    [series, points],
  )

  return (
    <div className="min-h-[278px] rounded-card bg-surface p-3 shadow-hairline">
      <div className="flex items-center gap-4">
        {series.map((s, i) => (
          <div key={s.name} className="flex-1">
            <span className="flex items-center gap-1.5 text-caption text-ink-2">
              <span className={`size-2 rounded-full ${s.dot}`} />
              {s.name}
            </span>
            <span
              className={`block text-heading font-semibold tracking-body tabular-nums ${s.tone === 'red' ? 'text-red' : 'text-green'}`}
            >
              {formatPercent(points[i]!.at(-1)?.value ?? s.values.at(-1) ?? 0)}
            </span>
            <Mono tone={s.tone}>{s.sub}</Mono>
          </div>
        ))}
      </div>
      <div className="mt-2 overflow-hidden rounded-control bg-inset shadow-hairline">
        <div className="flex items-center justify-between border-b border-line px-2.5 py-1.5">
          <span className="text-caption text-ink-3 tabular-nums">Trend snapshot</span>
          <span className="rounded-full bg-field px-2 py-0.5 text-micro font-medium text-ink-2">
            Snapshot
          </span>
        </div>
        <div
          className="relative h-[166px] overflow-hidden [@media(hover:none)_and_(pointer:coarse)]:touch-pan-y"
          onPointerDown={(event) => setHoverIndex(chartIndexFromPointer(event, pointCount))}
          onPointerMove={(event) => setHoverIndex(chartIndexFromPointer(event, pointCount))}
          onPointerLeave={() => setHoverIndex(null)}
          onPointerCancel={() => setHoverIndex(null)}
          onPointerUp={() => setHoverIndex(null)}
        >
          <Liveline
            data={[]}
            value={0}
            series={chartSeries}
            theme={dark ? 'dark' : 'light'}
            grid={false}
            pulse={false}
            window={42}
            paused
            scrub={false}
            cursor="default"
            lineWidth={2.25}
            padding={{ top: 40, right: 0, bottom: 22, left: 0 }}
            formatValue={formatPercent}
          />
          {hoverIndex !== null && (
            <>
              <span
                className="pointer-events-none absolute inset-y-0 z-4 w-px bg-ink opacity-26"
                style={{ left: `${(hoverIndex / (pointCount - 1)) * 100}%` }}
              />
              <span
                className="pointer-events-none absolute top-2 z-5 -translate-x-1/2"
                style={{
                  left: `${Math.min(Math.max((hoverIndex / (pointCount - 1)) * 100, 28), 72)}%`,
                }}
              >
                <ChartTooltip
                  rows={series.map((s, i) => ({
                    label: s.name,
                    value: formatPercent(points[i]![hoverIndex]!.value),
                    color: s.tooltipColor,
                  }))}
                />
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

/* content shape for the anomaly card's two toggled metric series: `spend` is
 * plotted as pageviews and `usage` as events */
export interface AnomalyData {
  spend: number[]
  usage: number[]
}

const ANOMALY_DATA: AnomalyData = {
  spend: [274, 289, 264, 307, 331, 1210, 1718, 2112],
  usage: [18, 19, 17, 21, 22, 58, 81, 96],
}

/* 2 — anomaly: a pageview spike against its alert line + the week's total */
function AnomalyCard({ data: anomaly = ANOMALY_DATA }: { data?: AnomalyData }) {
  const dark = useDarkMode()
  const [metric, setMetric] = useState<'spend' | 'usage'>('spend')
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const spend = useMemo(() => makePoints(anomaly.spend, 7), [anomaly])
  const usage = useMemo(() => makePoints(anomaly.usage, 7), [anomaly])

  const data = metric === 'spend' ? spend : usage
  const value = data.at(-1)?.value ?? (metric === 'spend' ? 2112 : 96)
  const threshold = metric === 'spend' ? '2,000 pageviews' : '82 events'
  const format = (v: number) =>
    metric === 'spend' ? `${formatCount(v)} pageviews` : `${Math.round(v)} events`
  const totalLabel = formatCount(spend.at(-1)?.value ?? 2112)

  return (
    <div className="min-h-[278px] rounded-card bg-surface p-3 shadow-hairline">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs leading-normal font-medium text-ink">
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="var(--red)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 19V5M5 12l7-7 7 7" />
          </svg>
          Pageview spike
        </span>
        <span className="rounded-full bg-field px-2 py-0.5 text-micro font-medium text-ink-2">
          Snapshot
        </span>
      </div>
      <div className="mt-2 overflow-hidden rounded-control bg-inset shadow-hairline">
        <div className="flex items-center justify-between border-b border-line px-2.5 py-1.5">
          <span className="text-caption text-ink-3 tabular-nums">
            {hoverIndex !== null ? format(data[hoverIndex]!.value) : `Alert at ${threshold}`}
          </span>
          <span className="flex rounded-button bg-field p-0.5">
            {(['spend', 'usage'] as const).map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={metric === item}
                onClick={() => setMetric(item)}
                className={`rounded-button px-2 py-0.5 text-micro font-medium transition-[background-color,color,box-shadow,transform] duration-fast active:scale-[0.96] ${
                  metric === item ? 'bg-surface text-ink shadow-btn' : 'text-ink-3 hover:text-ink-2'
                }`}
              >
                {item === 'spend' ? 'Pageviews' : 'Events'}
              </button>
            ))}
          </span>
        </div>
        <div
          className="relative h-[166px] overflow-hidden [@media(hover:none)_and_(pointer:coarse)]:touch-pan-y"
          onPointerDown={(event) => setHoverIndex(chartIndexFromPointer(event, data.length))}
          onPointerMove={(event) => setHoverIndex(chartIndexFromPointer(event, data.length))}
          onPointerLeave={() => setHoverIndex(null)}
          onPointerCancel={() => setHoverIndex(null)}
          onPointerUp={() => setHoverIndex(null)}
        >
          <Liveline
            data={data}
            value={value}
            theme={dark ? 'dark' : 'light'}
            // tokens-allow: the canvas chart parses hex or rgb and cannot read CSS variables
            color="#ee5c61"
            grid
            scrub={false}
            fill={false}
            pulse={false}
            momentum={false}
            paused
            window={49}
            lineWidth={2.25}
            cursor="crosshair"
            padding={{ top: 34, right: 0, bottom: 22, left: 0 }}
            formatValue={format}
          />
          {hoverIndex !== null && (
            <>
              <span
                className="pointer-events-none absolute inset-y-0 z-4 w-px bg-ink opacity-26"
                style={{ left: `${(hoverIndex / (data.length - 1)) * 100}%` }}
              />
              <span
                className="pointer-events-none absolute top-2 z-5 -translate-x-1/2"
                style={{
                  left: `${Math.min(Math.max((hoverIndex / (data.length - 1)) * 100, 28), 72)}%`,
                }}
              >
                <ChartTooltip
                  rows={[
                    {
                      label: metric === 'spend' ? 'Pageviews' : 'Events',
                      value: format(data[hoverIndex]!.value),
                      color: 'var(--red)',
                    },
                  ]}
                />
              </span>
            </>
          )}
        </div>
      </div>
      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="text-heading font-semibold tracking-body text-ink tabular-nums">
          {totalLabel} pageviews
        </span>
        <Mono tone="red">+1,835</Mono>
        <span className="text-caption text-ink-3">vs 4-week average</span>
      </div>
    </div>
  )
}

/* content shape for one allocation segment */
export interface AllocationSegment {
  name: string
  label: string
  pct: number
  amount: string
  cls: string
  tone: string
}

const ALLOCATION_SEGMENTS: AllocationSegment[] = [
  {
    name: 'Desktop',
    label: 'Desktop',
    pct: 62,
    amount: '11,309 visitors',
    cls: 'bg-orange',
    tone: 'text-orange',
  },
  {
    name: 'Mobile',
    label: 'Mobile',
    pct: 33.3,
    amount: '6,074 visitors',
    cls: 'bg-line-strong',
    tone: 'text-ink-2',
  },
  {
    name: 'Tablet',
    label: 'Tablet',
    pct: 4.7,
    amount: '857 visitors',
    cls: 'bg-line',
    tone: 'text-ink-3',
  },
]

/* 3 — allocation: hero number + segmented bar + legend (visitors by device) */
function AllocationCard({ segments = ALLOCATION_SEGMENTS }: { segments?: AllocationSegment[] }) {
  const [selected, setSelected] = useState(segments[0]!.name)
  const active = segments.find((segment) => segment.name === selected) ?? segments[0]

  return (
    <div className="min-h-[278px] rounded-card bg-surface p-3 shadow-hairline">
      <span className="flex items-center gap-1.5 text-xs leading-normal font-medium text-ink">
        <span className="flex size-3.5 items-center justify-center rounded-full bg-orange text-[.67em] font-bold text-ink">
          D
        </span>
        Desktop share
      </span>
      <span className="mt-1 block text-title font-semibold tracking-body text-ink tabular-nums">
        {active!.amount}
      </span>
      <div
        className="mt-3 flex h-9 gap-0.5 overflow-hidden rounded-button bg-field p-0.5"
        role="group"
        aria-label="Allocation segments"
      >
        {segments.map((s) => (
          <button
            key={s.name}
            type="button"
            aria-pressed={selected === s.name}
            aria-label={`${s.label}: ${s.pct}%`}
            onClick={() => setSelected(s.name)}
            className={`relative h-full overflow-hidden rounded-button ${s.cls} transition-[opacity,transform,box-shadow] duration-standard ease-enter active:scale-[0.98]`}
            style={{
              width: `${s.pct}%`,
              opacity: selected === s.name ? 1 : 0.58,
              boxShadow:
                selected === s.name
                  ? 'inset 0 0 0 1px color-mix(in oklab, var(--on-status) 22%, transparent)'
                  : undefined,
            }}
          >
            <span
              className="absolute inset-y-1 left-1 rounded-button bg-[color-mix(in_oklab,var(--on-status)_20%,transparent)] transition-[width,opacity] duration-considered ease-enter"
              style={{
                width: selected === s.name ? 'calc(100% - 8px)' : '0%',
                opacity: selected === s.name ? 1 : 0,
              }}
            />
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        {segments.map((s) => (
          <button
            key={s.name}
            type="button"
            aria-pressed={selected === s.name}
            onClick={() => setSelected(s.name)}
            className={`flex items-center gap-1 rounded-button px-1.5 py-0.5 text-caption transition-[background-color,color,transform] duration-fast active:scale-[0.96] ${
              selected === s.name ? 'bg-field text-ink' : 'text-ink-2 hover:bg-hover hover:text-ink'
            }`}
          >
            <span className={`size-1.5 rounded-full ${s.cls}`} />
            {s.name} <span className="tabular-nums">{s.pct}%</span>
          </button>
        ))}
      </div>
      <div className="mt-3 min-h-16 rounded-control bg-inset px-2.5 py-2 shadow-hairline">
        <span className={`block text-caption font-medium ${active!.tone}`}>{active!.label}</span>
        <span className="mt-1 block text-caption leading-relaxed text-ink-3">
          Share of this week’s 18,240 visitors. Selecting a segment changes the inspected group
          without moving the card.
        </span>
      </div>
    </div>
  )
}

/* content shape for one insight page in the carousel */
export interface InsightPage {
  key: string
  prose: React.ReactNode
  Card: React.ComponentType
  pill: string
}

const PAGES: InsightPage[] = [
  {
    key: 'compare',
    prose: (
      <>
        The weakest website this week is <Entity name="capydb.dev" tone="bg-orange" /> — down{' '}
        <Mono tone="red">-4.41%</Mono> or <Mono tone="red">-2,378</Mono> visitors.
      </>
    ),
    Card: CompareCard,
    pill: 'Which pages lost visitors?',
  },
  {
    key: 'anomaly',
    prose: (
      <>
        Unusually high traffic on <span className="font-medium text-ink">13 Oct</span> —{' '}
        <Mono tone="red">+1,835</Mono> pageviews above your average.
      </>
    ),
    Card: AnomalyCard,
    pill: 'Show where the visits came from',
  },
  {
    key: 'allocation',
    prose: (
      <>
        Most visits come from <Entity name="Desktop" tone="bg-orange" /> — it’s{' '}
        <span className="font-medium text-ink">62%</span> of this week’s traffic.
      </>
    ),
    Card: AllocationCard,
    pill: 'If we look at mobile, what changes?',
  },
]

export interface InsightCardsLabels {
  /** Carousel heading shown before the page count */
  title: string
}

const DEFAULT_INSIGHT_LABELS: InsightCardsLabels = {
  title: 'Insights',
}

export default function InsightCards({
  pages = PAGES,
  labels,
}: {
  variant?: string
  pages?: InsightPage[]
  labels?: Partial<InsightCardsLabels>
} = {}) {
  const l = { ...DEFAULT_INSIGHT_LABELS, ...labels }
  const [page, setPage] = useState(0)

  const move = (direction: -1 | 1) => {
    setPage((current) => (current + direction + pages.length) % pages.length)
  }

  const { prose, Card, pill } = pages[page]!

  return (
    <div className="min-h-[408px] w-full max-w-86">
      {/* pager header */}
      <div className="flex items-center justify-between">
        <span className="flex items-baseline gap-1.5">
          <span className="text-label font-semibold text-ink">{l.title}</span>
          <span className="text-label text-ink-3 tabular-nums">{pages.length}</span>
        </span>
        <span className="flex items-center gap-0.5">
          {(['M15 18l-6-6 6-6', 'M9 6l6 6-6 6'] as const).map((d, i) => (
            <button
              type="button"
              key={i}
              aria-label={i === 0 ? 'Previous insight' : 'Next insight'}
              onClick={() => move(i === 0 ? -1 : 1)}
              className="flex size-6 items-center justify-center rounded-button text-ink-3 transition-[background-color,color,transform] duration-instant hover:bg-hover hover:text-ink active:scale-[0.96]"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={d} />
              </svg>
            </button>
          ))}
        </span>
      </div>

      {/* page content — blurred crossfade */}
      <div
        className="transition-[opacity,filter] duration-standard"
        style={{ opacity: 1, filter: 'blur(0)' }}
      >
        <p className="mt-1.5 text-label-sm leading-relaxed text-ink-2">{prose}</p>
        <div className="mt-2">
          <Card />
        </div>
        <button
          type="button"
          className="mt-2 rounded-button bg-surface px-3 py-1.5 text-left text-xs leading-normal text-ink shadow-btn transition-colors duration-instant hover:bg-hover"
        >
          {pill}
        </button>
      </div>
    </div>
  )
}
