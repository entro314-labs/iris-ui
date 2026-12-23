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
 * hands the chosen option to onAccept. With `accepted` the
 * app says when the button reads "Accepted".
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
          className="w-1 rounded-full transition-colors duration-standard"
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
  accepted: acceptedProp,
  busy = false,
  footnote,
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
   * Whether the choice has been accepted. Set it when accepting can fail or asks for something more
   * first; left out, the card turns to "Accepted" on the press.
   */
  accepted?: boolean
  /** A quiet line under the recommendation, such as where it came from. */
  footnote?: React.ReactNode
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
  const [pressed, setPressed] = useState(false)
  const accepted = acceptedProp ?? pressed

  const active = options[selected] ?? options[0]!
  const others = options.map((o, i) => ({ o, i })).filter(({ i }) => i !== selected)

  return (
    <div
      className={cn(
        'w-full max-w-95 overflow-hidden rounded-card bg-surface shadow-card',
        className,
      )}
    >
      <div className="p-3">
        <span className="text-sm leading-normal font-medium text-ink">{t.title}</span>
        <p
          key={active.key}
          className="mt-1.5 min-h-12 animate-recommendation-card-body-in text-label leading-relaxed text-ink-2"
        >
          {active.body}
        </p>
        {footnote && <p className="mt-1 text-xs text-ink-2">{footnote}</p>}
      </div>

      {/* alternatives drawer — a distinctly new section of the card */}
      <div
        className="grid transition-[grid-template-rows,opacity] duration-standard ease-enter"
        style={{
          gridTemplateRows: open ? '1fr' : '0fr',
          opacity: open ? 1 : 0,
        }}
      >
        <div className="overflow-hidden" inert={!open}>
          <div className="border-t border-line bg-surface px-2 py-2">
            <p className="px-1.5 pb-1 text-caption font-medium text-ink-3">{t.otherOptions}</p>
            {others.map(({ o, i }) => (
              <button
                key={o.key}
                type="button"
                onClick={() => {
                  setSelected(i)
                  setPressed(false)
                }}
                className="flex w-full items-center gap-2.5 rounded-control px-1.5 py-1.5 text-left transition-colors duration-instant hover:bg-hover"
              >
                <Meter signal={o.signal} tone={o.tone} />
                <span className="min-w-0 flex-1 truncate text-label-sm text-ink">{o.short}</span>
                <span className="shrink-0 text-caption text-ink-3">{o.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 bg-surface p-2.5">
        <span className="flex items-center gap-2">
          <Meter signal={active.signal} tone={active.tone} />
          <span className="text-label-sm font-medium text-ink-2">{active.label}</span>
        </span>

        <span className="-mr-0.5 flex items-center gap-2">
          {others.length > 0 && (
            <Button
              variant="secondary"
              size="sm"
              aria-expanded={open}
              disabled={busy}
              onClick={() => setOpen((current) => !current)}
              className="px-2.5 text-label-sm"
            >
              {t.alternatives}
            </Button>
          )}
          <Button
            variant={accepted && !busy ? 'success' : active.ctaVariant}
            size="sm"
            disabled={busy}
            loading={busy}
            onClick={() => {
              setPressed(true)
              onAccept?.(active)
            }}
            className="text-label-sm"
          >
            {accepted ? t.accepted : active.cta}
          </Button>
        </span>
      </div>
    </div>
  )
}
