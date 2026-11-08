'use client'

import { useState } from 'react'

import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import type { ButtonVariant } from '@/registry/components/button/button'
import { EntityChip } from '@/registry/components/entity-chip/entity-chip'
import { ValuePill } from '@/registry/components/value-pill/value-pill'

/* ─────────────────────────────────────────────────────────
 * RECOMMENDATION CARD
 * The card holds its shape. Pressing "Alternatives" opens a
 * new drawer listing the other options; picking one promotes
 * it to the recommendation. The primary action confirms and
 * hands the chosen option to onAccept.
 * ───────────────────────────────────────────────────────── */

export interface RecommendationOption {
  key: string
  body: React.ReactNode
  short: string
  signal: number
  tone: string
  label: string
  cta: string
  ctaVariant: ButtonVariant
}

export interface RecommendationLabels {
  title: string
  alternatives: string
  otherOptions: string
  accepted: string
}

const DEFAULT_LABELS: RecommendationLabels = {
  title: 'Want me to move this project to Ship?',
  alternatives: 'Alternatives',
  otherOptions: 'Other options',
  accepted: 'Accepted',
}

/* a CapyDB project outgrowing its plan */
const OPTIONS: RecommendationOption[] = [
  {
    key: 'high',
    body: (
      <>
        Move <EntityChip name="shop" /> to Ship with{' '}
        <ValuePill tone="green">7-day restore</ValuePill>
      </>
    ),
    short: 'Move shop to Ship · 7-day restore',
    signal: 3,
    tone: 'var(--green)',
    label: 'High confidence',
    cta: 'Accept',
    ctaVariant: 'primary',
  },
  {
    key: 'review',
    body: (
      <>
        Test migration 0042 on a <ValuePill>preview database</ValuePill> first.
      </>
    ),
    short: 'Test on a preview database first',
    signal: 2,
    tone: 'var(--orange)',
    label: 'Needs review',
    cta: 'Configure',
    ctaVariant: 'secondary',
  },
  {
    key: 'none',
    body: (
      <>
        Stay on <span className="font-medium text-ink">Vibe</span> and revisit when storage passes 2
        GiB.
      </>
    ),
    short: 'Stay on Vibe until 2 GiB',
    signal: 0,
    tone: 'var(--ink-3)',
    label: 'No signal',
    cta: 'Stay on Vibe',
    ctaVariant: 'secondary',
  },
]

function Meter({ signal, tone }: { signal: number; tone: string }) {
  return (
    <span className="flex items-end gap-0.5">
      {[0, 1, 2].map((bar) => (
        <span
          key={bar}
          className="w-1 rounded-full transition-colors duration-300"
          style={{ height: 10, background: bar < signal ? tone : 'var(--line-strong)' }}
        />
      ))}
    </span>
  )
}

export default function RecommendationCard({
  options = OPTIONS,
  labels,
  onAccept,
  busy = false,
  className,
}: {
  options?: RecommendationOption[]
  labels?: Partial<RecommendationLabels>
  variant?: string
  /**
   * Called with the option whose action was pressed: the recommendation, or an alternative promoted
   * in its place.
   */
  onAccept?: (option: RecommendationOption) => void
  /**
   * The accepted option is being carried out: the actions are disabled and the primary one shows
   * its spinner.
   */
  busy?: boolean
  className?: string
} = {}) {
  const t = { ...DEFAULT_LABELS, ...labels }
  const [selected, setSelected] = useState(0)
  const [open, setOpen] = useState(false)
  const [accepted, setAccepted] = useState(false)

  const active = options[selected]!
  const others = options.map((o, i) => ({ o, i })).filter(({ i }) => i !== selected)

  return (
    <div
      className={cn(
        'w-full max-w-95 overflow-hidden rounded-card bg-surface shadow-card',
        className,
      )}
    >
      <div className="p-3">
        <span className="text-[14px] font-medium text-ink">{t.title}</span>
        <p
          key={active.key}
          className="mt-1.5 min-h-12 animate-recommendation-card-body-in text-[13px] leading-relaxed text-ink-2"
        >
          {active.body}
        </p>
      </div>

      {/* alternatives drawer — a distinctly new section of the card */}
      <div
        className="grid transition-[grid-template-rows,opacity] duration-300"
        style={{
          gridTemplateRows: open ? '1fr' : '0fr',
          opacity: open ? 1 : 0,
          transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <div className="overflow-hidden">
          <div className="border-t border-line bg-surface px-2 py-2">
            <p className="px-1.5 pb-1 text-[11px] font-medium text-ink-3">{t.otherOptions}</p>
            {others.map(({ o, i }) => (
              <button
                key={o.key}
                type="button"
                onClick={() => {
                  setSelected(i)
                  setAccepted(false)
                }}
                className="flex w-full items-center gap-2.5 rounded-control px-1.5 py-1.5 text-left transition-colors duration-100 hover:bg-hover"
              >
                <Meter signal={o.signal} tone={o.tone} />
                <span className="min-w-0 flex-1 truncate text-[12.5px] text-ink">{o.short}</span>
                <span className="shrink-0 text-[11px] text-ink-3">{o.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 bg-surface p-2.5">
        <span className="flex items-center gap-2">
          <Meter signal={active.signal} tone={active.tone} />
          <span className="text-[12.5px] font-medium text-ink-2">{active.label}</span>
        </span>

        <span className="-mr-0.5 flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            aria-expanded={open}
            disabled={busy}
            onClick={() => setOpen((current) => !current)}
            className="px-2.5 text-[12.5px]"
          >
            {t.alternatives}
          </Button>
          <Button
            variant={accepted && !busy ? 'success' : active.ctaVariant}
            size="sm"
            disabled={busy}
            loading={busy}
            onClick={() => {
              setAccepted(true)
              onAccept?.(active)
            }}
            className="text-[12.5px]"
          >
            {accepted ? t.accepted : active.cta}
          </Button>
        </span>
      </div>
    </div>
  )
}
