import type { LineChartDatum } from '@/registry/components/line-chart/line-chart'

/**
 * Sample data for the HeroLumen dashboard: Entrolytics, privacy-first web analytics, across three
 * websites. Every number is composed for the demo. Replace it with your own product's numbers.
 */

export type LumenRange = '30d' | '90d' | '12m'

export const lumenRanges: Array<{ value: LumenRange; label: string }> = [
  { value: '30d', label: '30D' },
  { value: '90d', label: '90D' },
  { value: '12m', label: '12M' },
]

/**
 * A smooth, deterministic walk: a trend, one slow wave, and a little noise that repeats for the
 * same seed.
 */
function walk(count: number, start: number, end: number, wave: number, seed: number) {
  let s = seed
  const rand = () => {
    s = (s * 16_807) % 2_147_483_647
    return s / 2_147_483_647 - 0.5
  }
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    return Math.round(
      start +
        (end - start) * (t * t * 0.35 + t * 0.65) +
        Math.sin(t * Math.PI * 2.3) * wave +
        rand() * wave * 0.6,
    )
  })
}

const months = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep']

/** Visitors per day (30D), per week (90D) or per month (12M), against the period before. */
function series(range: LumenRange): LineChartDatum[] {
  if (range === '12m') {
    const now = walk(12, 38_000, 78_000, 2600, 7),
      before = walk(12, 24_000, 51_500, 2200, 19)
    return months.map((month, i) => ({
      key: `m${i}`,
      label: `${month} ${i < 3 ? 2025 : 2026}`,
      axisLabel: i % 2 === 0 ? month : undefined,
      values: { visitors: now[i], last: before[i] },
    }))
  }
  const days = range === '30d' ? 30 : 13
  const step = range === '30d' ? 1 : 7
  const now = walk(
    days,
    range === '30d' ? 1900 : 14_200,
    range === '30d' ? 3100 : 18_240,
    range === '30d' ? 260 : 900,
    range === '30d' ? 3 : 11,
  )
  const before = walk(
    days,
    range === '30d' ? 1700 : 12_600,
    range === '30d' ? 2500 : 15_100,
    range === '30d' ? 220 : 700,
    29,
  )
  const end = new Date(Date.UTC(2026, 9, 22))
  return now.map((value, i) => {
    const date = new Date(end.getTime() - (days - 1 - i) * step * 86_400_000)
    const label = date.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    })
    const every = range === '30d' ? 7 : 3
    return {
      key: date.toISOString().slice(0, 10),
      label,
      axisLabel: (days - 1 - i) % every === 0 ? label : undefined,
      values: { visitors: value, last: before[i] },
    }
  })
}

export const lumenSeries: Record<LumenRange, LineChartDatum[]> = {
  '30d': series('30d'),
  '90d': series('90d'),
  '12m': series('12m'),
}

export interface LumenKpi {
  id: string
  label: string
  tone: 'accent' | 'success' | 'warning' | 'danger'
  byRange: Record<LumenRange, { value: string; change: string; data: number[] }>
}

export const lumenKpis: LumenKpi[] = [
  {
    id: 'visitors',
    label: 'Visitors',
    tone: 'accent',
    byRange: {
      '30d': { value: '74.3K', change: '+8.2%', data: walk(12, 66, 74, 4, 5) },
      '90d': { value: '208K', change: '+19.9%', data: walk(12, 52, 74, 6, 9) },
      '12m': { value: '694K', change: '+51.7%', data: walk(12, 38, 78, 8, 13) },
    },
  },
  {
    id: 'pageviews',
    label: 'Pageviews',
    tone: 'success',
    byRange: {
      '30d': { value: '212K', change: '+6.4%', data: walk(12, 196, 212, 6, 17) },
      '90d': { value: '598K', change: '+14%', data: walk(12, 168, 212, 8, 21) },
      '12m': { value: '2.0M', change: '+38%', data: walk(12, 110, 212, 12, 23) },
    },
  },
  {
    id: 'bounce',
    label: 'Bounce rate',
    tone: 'success',
    byRange: {
      '30d': { value: '41%', change: '−3 pts', data: walk(12, 44, 41, 1.2, 31) },
      '90d': { value: '43%', change: '−2 pts', data: walk(12, 45, 43, 1.4, 37) },
      '12m': { value: '44%', change: '−6 pts', data: walk(12, 50, 44, 1.6, 41) },
    },
  },
  {
    id: 'visit',
    label: 'Median visit',
    tone: 'success',
    byRange: {
      '30d': { value: '1 min 48 s', change: '+9 s', data: walk(12, 99, 108, 3, 43) },
      '90d': { value: '1 min 41 s', change: '+12 s', data: walk(12, 89, 101, 3, 47) },
      '12m': { value: '1 min 36 s', change: '+21 s', data: walk(12, 75, 96, 4, 53) },
    },
  },
]

/**
 * A row in the top pages list: the page, its visitors this period, and the change against the
 * period before.
 */
export interface LumenMover {
  name: string
  change: string
  amount: number
}

export const lumenMovers: LumenMover[] = [
  { name: 'capydb.dev/pricing', change: '4,210 visitors', amount: 620 },
  { name: 'capydb.dev/docs/getting-started', change: '2,980 visitors', amount: 410 },
  { name: 'notdocs.dev', change: '2,140 visitors', amount: 380 },
  { name: 'entrolytics.dev/blog', change: '1,140 visitors', amount: -90 },
  { name: 'notdocs.dev/docs/documents', change: '860 visitors', amount: 120 },
  { name: 'capydb.dev/changelog', change: '640 visitors', amount: -60 },
]

export const lumenInsight: Record<LumenRange, { lead: string; rest: string }> = {
  '30d': {
    lead: 'Visitors rose 8.2% this month.',
    rest: 'Most of the rise landed on capydb.dev/pricing, which drew 4,210 visitors.',
  },
  '90d': {
    lead: 'Visitors rose 19.9% this quarter.',
    rest: 'The getting started guide is now the second most visited page.',
  },
  '12m': {
    lead: 'Visitors rose 51.7% in twelve months.',
    rest: 'Desktop still brings 62% of visits; mobile grew faster.',
  },
}
