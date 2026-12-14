'use client'

import Link from 'next/link'
import { useState } from 'react'

import { CapacityWorkspace } from '@/registry/blocks/capacity-workspace/capacity-workspace'
import { CtaSection } from '@/registry/blocks/cta-section/cta-section'
import { FaqSection } from '@/registry/blocks/faq-section/faq-section'
import { HeroSection } from '@/registry/blocks/hero-section/hero-section'
import { AnimatedCounter } from '@/registry/components/animated-counter/animated-counter'
import { AnnouncementBar } from '@/registry/components/announcement-bar/announcement-bar'
import ApprovalCard from '@/registry/components/approval-card/approval-card'
import { CompatibilityScore } from '@/registry/components/compatibility-score/compatibility-score'
import { ConfirmMorph } from '@/registry/components/confirm-morph/confirm-morph'
import { DiffViewer } from '@/registry/components/diff-viewer/diff-viewer'
import { DonutChart } from '@/registry/components/donut-chart/donut-chart'
import { InViewTitle } from '@/registry/components/in-view-title/in-view-title'
import { LevelDial } from '@/registry/components/level-dial/level-dial'
import { LineChart } from '@/registry/components/line-chart/line-chart'
import { NumberField } from '@/registry/components/number-field/number-field'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'
import { Sparkline } from '@/registry/components/sparkline/sparkline'
import TaskRows from '@/registry/components/task-rows/task-rows'
import { Terminal } from '@/registry/components/terminal/terminal'
import ThinkingState from '@/registry/components/thinking-state/thinking-state'

import { Footer, Header } from './chrome'
import { StatusBadge } from './status-badge'

/** Layout classes for the landing page. */
const C = {
  page: 'bg-page',
  wrap: 'mx-auto box-border max-w-[1120px] px-8 max-sm:px-4',
  sec: 'pt-16 last:pb-16',
  sechead:
    'mb-8 grid grid-cols-[minmax(0,1fr)_minmax(0,420px)] items-end gap-8 max-[900px]:grid-cols-1 max-[900px]:gap-4 [&>h2]:m-0 [&>h2]:font-display [&>h2]:text-3xl [&>h2]:leading-display [&>h2]:font-medium [&>h2]:tracking-display [&>h2]:text-balance [&>h2]:text-ink max-sm:[&>h2]:text-2xl [&>p]:m-0 [&>p]:text-base [&>p]:leading-normal [&>p]:tracking-body [&>p]:text-ink-2',
  more: 'mt-5 inline-flex items-center gap-1.5 text-label leading-none font-medium text-accent-ink no-underline',
  grid: 'grid grid-cols-3 gap-4 max-[900px]:grid-cols-2 max-sm:grid-cols-1',
  card: 'flex min-w-0 flex-col overflow-hidden rounded-window bg-surface shadow-card',
  wide: 'col-span-2 max-sm:col-span-1',
  stage:
    'box-border flex min-h-[168px] flex-1 items-center justify-center border-b border-line bg-canvas p-5 *:w-full',
  cap: 'px-4 pt-3.5 pb-4 [&_b]:block [&_b]:text-label [&_b]:leading-body [&_b]:font-semibold [&_b]:tracking-body [&_b]:text-ink [&>span]:mt-0.5 [&>span]:block [&>span]:text-label-sm [&>span]:leading-body [&>span]:text-ink-2',
  center: 'flex justify-center',
  row: 'flex flex-wrap justify-center gap-2.5',
  panel: 'box-border rounded-card bg-surface p-4 shadow-card',
  kicker: 'text-xs leading-body font-medium text-ink-2',
  fig: 'mt-0.5 mb-2 block font-display text-2xl leading-display font-medium tracking-display text-ink tabular-nums',
  counters: 'grid grid-cols-3 gap-3 max-sm:grid-cols-1',
  capRow: 'flex items-center gap-2',
  chips: 'mt-5 flex flex-wrap items-center gap-1.5',
  chip: 'inline-flex h-7 items-center rounded-button bg-surface px-3 text-label-sm font-medium text-ink-2 no-underline shadow-hairline transition-colors duration-fast ease-standard hover:bg-hover hover:text-ink motion-reduce:transition-none',
  text: 'grid grid-cols-[300px_minmax(0,1fr)] items-center gap-10 rounded-window bg-surface p-7 shadow-card max-[900px]:grid-cols-1 max-[900px]:gap-4 max-sm:p-5 [&_h3]:mb-2 [&_h3]:text-heading [&_h3]:leading-body [&_h3]:font-semibold [&_h3]:tracking-body [&_h3]:text-ink [&_p]:mb-5 [&_p]:text-sm [&_p]:leading-normal [&_p]:text-ink-2',
  titlebox: 'flex min-h-[150px] items-center rounded-card bg-canvas px-8 py-6 max-sm:p-5',
  title:
    'm-0 font-display text-4xl leading-display font-medium tracking-display text-ink max-sm:text-3xl',
}

/* ── demo data (fixed, so server and client render the same numbers) ── */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d_2b_79_f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }
}
const rand = rng(5)
const END = Date.UTC(2026, 9, 21)
const chart = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(END - (29 - i) * 864e5)
  const weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6
  const v = Math.round(180 * (1 + (i / 30) * 0.4) * (weekend ? 0.64 : 1) * (0.92 + rand() * 0.16))
  const label = `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`
  return {
    key: d.toISOString().slice(0, 10),
    label,
    axisLabel: i % 7 === 1 || i === 29 ? label : undefined,
    values: { signups: v, previous: Math.round(v * (0.8 + rand() * 0.1)) },
  }
})
type ChartPoint = (typeof chart)[number]
const labels = chart.map((p) => p.label)
const mrr = [
  41.2, 41.5, 41.4, 41.9, 42.3, 42.2, 42.8, 43.1, 43.0, 43.6, 43.9, 44.1, 44.0, 44.6, 45.2, 45.1,
  45.5, 45.9, 46.4, 46.2, 46.7, 47.0, 47.3, 47.1, 47.6, 48.0, 48.2, 48.4, 48.7, 48.9,
]
const models = [
  { key: 'fast', label: 'Fast model', value: 18_420 },
  { key: 'reasoning', label: 'Reasoning model', value: 8150 },
  { key: 'embed', label: 'Embeddings', value: 3610 },
]
const questions = [
  {
    q: 'Which spec should I draft first?',
    type: 'radio' as const,
    options: ['Search (12 tasks)', 'Seat-based pricing (4 tasks)', 'Agent connections (7 tasks)'],
  },
]
const tasks = [
  {
    key: 'verify',
    label: 'Verified the notdocs backup',
    amount: '3.1 GiB',
    status: 'done' as const,
    details: [{ label: 'Checksums matched', meta: '2/2' }],
  },
  {
    key: 'index',
    label: 'Index the notdocs workspace',
    amount: '412 pages',
    status: 'running' as const,
    step: 2,
    details: [{ label: 'Embedding chunks', meta: '68%' }],
  },
  {
    key: 'draft',
    label: 'Draft release notes',
    amount: '2 entries',
    status: 'running' as const,
    step: 3,
    details: [{ label: 'Postgres 18, first class', meta: 'draft' }],
  },
]
const wait = async (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function Arrow() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

function Card({
  title,
  caption,
  wide,
  fresh,
  children,
}: {
  title: string
  caption: string
  wide?: boolean
  /** Marks a component that is new in this release. */
  fresh?: boolean
  children: React.ReactNode
}) {
  return (
    <div className={wide ? `${C.card} ${C.wide}` : C.card}>
      <div className={C.stage}>{children}</div>
      <div className={C.cap}>
        {fresh ? (
          <div className={C.capRow}>
            <b>{title}</b>
            <StatusBadge status="new" />
          </div>
        ) : (
          <b>{title}</b>
        )}
        <span>{caption}</span>
      </div>
    </div>
  )
}

function SecHead({ title, text }: { title: string; text: string }) {
  return (
    <div className={C.sechead}>
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  )
}

function Seats() {
  const [n, setN] = useState(12)
  return (
    <div className={C.center}>
      <NumberField
        label="Seats"
        value={n}
        onValueChange={setN}
        min={1}
        max={50}
        suffix={(x) => (x === 1 ? ' seat' : ' seats')}
      />
    </div>
  )
}

function Live() {
  const [active, setActive] = useState<ChartPoint | null>(null)
  const total = chart.reduce((sum, p) => sum + p.values.signups, 0)
  return (
    <div className={C.grid}>
      <Card title="Line chart" caption="Hover to scrub; the headline follows the crosshair." wide>
        <div className={C.panel}>
          <span className={C.kicker}>
            {active ? active.label : 'Visitors to capydb.dev, last 30 days'}
          </span>
          <span className={C.fig}>
            {(active ? active.values.signups : total).toLocaleString('en-US')}
          </span>
          <LineChart
            label="Daily visitors to capydb.dev"
            data={chart}
            series={[
              { key: 'signups', label: 'Visitors' },
              { key: 'previous', label: 'Previous period', dashed: true },
            ]}
            unit="visitors"
            height={150}
            legend={false}
            onActiveChange={(_, point) => setActive(point as ChartPoint | null)}
          />
        </div>
      </Card>
      <Card title="Approval card" caption="The agent asks before it acts.">
        <div className={C.center}>
          <ApprovalCard questions={questions} />
        </div>
      </Card>
      <Card title="Donut chart" caption="Spend by model, small parts grouped.">
        <div className={C.center}>
          <DonutChart
            label="Spend by model"
            data={models}
            size={168}
            thickness={20}
            legend={false}
            defaultActiveKey="reasoning"
            totalLabel="Spend"
            formatValue={(x) => `$${x.toLocaleString('en-US')}`}
          />
        </div>
      </Card>
      <Card title="Number field" caption="Bounded steppers that say so at the limit.">
        <Seats />
      </Card>
      <Card title="Confirm morph" caption="Ask, act and undo in place.">
        <div className={C.row}>
          <ConfirmMorph
            label="Delete preview"
            prompt="Delete preview pr-142?"
            onConfirm={async () => wait(1100)}
            onUndo={async () => wait(700)}
          />
        </div>
      </Card>
      <Card title="Task rows" caption="Long-running work as a live checklist.">
        <TaskRows variant="List" rows={tasks} />
      </Card>
      <Card title="Thinking" caption="Reasoning traces that stay out of the way.">
        <div className={C.center}>
          <ThinkingState
            variant="Reasoning"
            rows={[
              {
                primary: 'Weekly visitors for capydb.dev start on Monday, so the chart should too.',
              },
              {
                primary:
                  'notdocs.dev and capydb.dev share one Entrolytics board; I will compare them side by side.',
              },
            ]}
          />
        </div>
      </Card>
      <Card title="Sparkline" caption="A trend and its delta in one row.">
        <div className={C.panel}>
          <Sparkline
            label="Pageviews, notdocs.dev"
            value="48.9K"
            change="+18.7%"
            data={mrr}
            labels={labels}
            formatValue={(x) => `${x.toFixed(1)}K`}
          />
        </div>
      </Card>
    </div>
  )
}

/** Nami's levels for the dial, each with how much of a plan it shows. */
const dialLevels = [
  { value: 'rest', label: 'Rest', description: 'One of 8 steps. The rest wait for a fuller day.' },
  { value: 'low', label: 'Low', description: '3 of 8 steps. The rest wait for a fuller day.' },
  {
    value: 'steady',
    label: 'Steady',
    description: '4 of 8 steps. The rest wait for a fuller day.',
  },
  {
    value: 'active',
    label: 'Active',
    description: '6 of 8 steps. The rest wait for a fuller day.',
  },
  { value: 'peak', label: 'Peak', description: 'All 8 steps, about 22 min.' },
]

/** What is new in this release, as the catalogue counts it. */
export interface LandingNews {
  added: Array<{ name: string; label: string }>
  updated: number
}

/** A few of the newest components, live, then every new one as a link. */
function JustAdded({ news }: { news: LandingNews }) {
  const added = new Set(news.added.map((item) => item.name))
  return (
    <>
      <div className={C.grid}>
        {added.has('terminal') && (
          <Card
            title="Terminal"
            caption="A transcript that plays once, or a shell for your own commands."
            wide
            fresh
          >
            <Terminal />
          </Card>
        )}
        {added.has('level-dial') && (
          <Card title="Level dial" caption="Pick a level; the needle and the plan follow." fresh>
            <div className={C.center}>
              <LevelDial label="Your level today" levels={dialLevels} defaultValue="low" />
            </div>
          </Card>
        )}
        {added.has('diff-viewer') && (
          <Card
            title="Diff viewer"
            caption="Word-level changes, folded context, and changes you can leave out."
            wide
            fresh
          >
            <DiffViewer title="docs/specs/search.md" selectable maxHeight={260} />
          </Card>
        )}
        {added.has('compatibility-score') && (
          <Card
            title="Compatibility score"
            caption="A match score with the weighted factors behind it."
            fresh
          >
            <CompatibilityScore />
          </Card>
        )}
      </div>
      <nav aria-label="New in this release" className={C.chips}>
        {news.added.map((item) => (
          <Link key={item.name} className={C.chip} href={`/components/${item.name}`}>
            {item.label}
          </Link>
        ))}
      </nav>
      <Link className={C.more} href="/components#new">
        See everything new and updated <Arrow />
      </Link>
    </>
  )
}

const TITLE_VARIANTS = ['blur', 'word', 'line', 'wipe'] as const
type TitleVariant = (typeof TITLE_VARIANTS)[number]

function TextDemo() {
  const [variant, setVariant] = useState<TitleVariant>('blur')
  return (
    <div className={C.text}>
      <div>
        <h3>Titles that arrive as you scroll</h3>
        <p>Four reveal styles, each with a reduced-motion path. Pick one per page and keep it.</p>
        <SegmentedControl
          label="Reveal style"
          options={TITLE_VARIANTS.map((v) => ({ value: v, label: v }))}
          value={variant}
          onValueChange={(v) => setVariant(v as TitleVariant)}
        />
      </div>
      <div className={C.titlebox}>
        <InViewTitle
          key={variant}
          className={C.title}
          variant={variant}
          text="Make every word count"
        />
      </div>
    </div>
  )
}

/**
 * The Iris UI landing page: the design system's own blocks, wired to the component catalogue and
 * the registry.
 */
export function Landing({
  count,
  foundationInstall,
  news,
}: {
  count: number
  foundationInstall: string
  news: LandingNews
}) {
  const fresh = `${news.added.length} new components and blocks, ${news.updated} updated`
  const faq = [
    {
      question: 'How do I add a component?',
      answer:
        "Run the shadcn CLI with the component's registry URL, for example npx shadcn@latest add followed by the URL on its page. The foundation (tokens, fonts, focus rules) comes along the first time.",
      category: 'Getting started',
    },
    {
      question: 'Do I need Tailwind?',
      answer:
        'Yes, Tailwind v4. Every component is styled with utilities from the Iris UI theme, which the foundation brings along, so your own code can use the same names: bg-surface, text-ink-2, rounded-control.',
      category: 'Getting started',
    },
    {
      question: 'What is the difference between components and blocks?',
      answer:
        'A component does one job. A block combines several into a complete section, such as a header, a pricing table or a sign-in flow.',
      category: 'Getting started',
    },
    {
      question: 'Does motion respect reduced-motion settings?',
      answer:
        'Every animation has a reduced-motion path. Transforms are skipped and fades shorten when the system asks for less motion.',
      category: 'Accessibility',
    },
    {
      question: 'How does energy-adapted UI work?',
      answer:
        'Install the opt-in energy layer (energy, energy-dial, energy-check-in) to connect Iris UI to @kumbatio/energy-system. Motion calms through MotionConfig at Low and Rest, Undo toasts widen from 5 s to 20 s, non-urgent alerts hold in NotificationCenter, and AI approvals narrow their options with an explicit override. Components you do not wire stay untouched.',
      category: 'Accessibility',
    },
  ]
  return (
    <div className={C.page}>
      {(news.added.length > 0 || news.updated > 0) && (
        <AnnouncementBar
          messages={[
            {
              id: 'registry',
              message: `Iris UI: ${fresh}. ${count} pieces on one token set, installable with shadcn.`,
              action: { label: "See what's new", href: '/components#new' },
            },
          ]}
        />
      )}
      <Header />
      <HeroSection
        variant="centered"
        title="The interface kit your AI product can grow into"
        description={`Agent states, data and forms, overlays and full page blocks: ${count} pieces on one calm token set, in light and dark.`}
        announcement={
          news.added.length
            ? {
                label: `New: ${news.added.length} components and blocks`,
                href: '/components#new',
              }
            : null
        }
        primaryAction={{ label: 'Explore components', href: '/components' }}
        secondaryAction={{ label: 'Read the brand book', href: '/brand' }}
        install={[{ label: 'shadcn', command: foundationInstall }]}
        meta={['React 19', 'Light and dark', 'Reduced motion', 'Energy-adapted']}
      />
      <div className={C.wrap}>
        <section className={C.sec}>
          <SecHead
            title="Every example is live"
            text="Open the menus, scrub the chart, confirm a delete. Nothing here is a recording."
          />
          <Live />
          <Link className={C.more} href="/components">
            Browse all components <Arrow />
          </Link>
        </section>
        <section id="energy" className={C.sec}>
          <SecHead
            title="Interfaces that adapt to changing capacity"
            text="Opt-in, neuroinclusive patterns powered by @kumbatio/energy-system. Move the dial and watch motion calm down, routine alerts hold quietly in the inbox, Undo windows widen, and AI approvals narrow to what fits."
          />
          <CapacityWorkspace defaultLevel={50} />
          <nav aria-label="Energy-adapted pieces" className={C.chips}>
            <Link className={C.chip} href="/components/energy">
              Energy provider &amp; hooks
            </Link>
            <Link className={C.chip} href="/components/energy-dial">
              EnergyDial
            </Link>
            <Link className={C.chip} href="/components/energy-check-in">
              EnergyCheckIn
            </Link>
            <Link className={C.chip} href="/components/capacity-workspace">
              CapacityWorkspace
            </Link>
          </nav>
          <Link className={C.more} href="/components/capacity-workspace">
            Inspect the energy workspace block <Arrow />
          </Link>
        </section>
        {news.added.length > 0 && (
          <section className={C.sec}>
            <SecHead title="Just added" text={fresh} />
            <JustAdded news={news} />
          </section>
        )}
        <section className={C.sec}>
          <SecHead
            title="Components, then complete blocks"
            text="Components each do one job. Blocks put them together into sections you can ship: numbers that move, sign-in flows, pricing and FAQ."
          />
          <div className={C.counters}>
            <div className={C.panel}>
              <AnimatedCounter value={48_210} label="Entrolytics events today" animateOnView />
            </div>
            <div className={C.panel}>
              <AnimatedCounter value={308} suffix=" ms" label="CapyDB wake time, p50" />
            </div>
            <div className={C.panel}>
              <AnimatedCounter value={91} suffix="%" label="OpsisID approval rate" />
            </div>
          </div>
        </section>
        <section className={C.sec}>
          <TextDemo />
        </section>
      </div>
      <FaqSection
        variant="accordion"
        title="Good questions"
        description="What teams ask before they build their first screen."
        items={faq}
        contact={{
          label: 'Still have a question?',
          description: 'Open an issue on the repository.',
        }}
      />
      <CtaSection
        variant="centered"
        title="Start with one component"
        description="Try it on its page, read its guidelines, then install it into your product."
        primaryAction={{ label: 'Explore components', href: '/components' }}
        secondaryAction={null}
        note="Free and MIT licensed"
        faces={[]}
      />
      <Footer />
    </div>
  )
}
