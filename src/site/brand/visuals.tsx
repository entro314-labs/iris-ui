import {
  ArrowRight,
  Bell,
  Check,
  ChevronDown,
  Copy,
  Database,
  FileText,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'

import { Badge } from '@/registry/components/badge/badge'
import { Button } from '@/registry/components/button/button'

import {
  colorNamed,
  colors,
  contrast,
  controlHeights,
  motion,
  radii,
  resolve,
  shadows,
  spacing,
  typeGroups,
} from './tokens'
import type { Token } from './tokens'

/** Token descriptions use `backticks` for names; render those as code. */
function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`)/).map((part, i) =>
        part.startsWith('`') ? (
          <code key={i} className="rounded-chip bg-inset px-1 font-code text-[0.92em] text-ink">
            {part.slice(1, -1)}
          </code>
        ) : (
          part
        ),
      )}
    </>
  )
}

const label = 'font-code text-caption leading-body text-ink-2'
const caption = 'text-xs leading-body text-ink-3'
const panel = 'rounded-card bg-surface p-4 shadow-card'

/** A titled row of examples inside a section. */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-6">
      <h3 className="mb-2.5 text-label-sm leading-body font-medium text-ink-2">{title}</h3>
      {children}
    </div>
  )
}

/* ── colour ── */
const COLOUR_GROUPS: Array<{ title: string; names: string[]; on?: string }> = [
  { title: 'Ground', names: ['page', 'canvas', 'surface', 'inset', 'hover', 'hover-2', 'field'] },
  { title: 'Ink', names: ['ink', 'ink-2', 'ink-3'], on: 'surface' },
  { title: 'Lines', names: ['line', 'line-strong', 'line-soft'] },
  { title: 'Accent', names: ['accent', 'accent-ink', 'accent-tint', 'on-accent'], on: 'surface' },
  {
    title: 'Status',
    names: ['green', 'green-tint', 'orange', 'orange-tint', 'red', 'red-tint', 'on-status'],
    on: 'surface',
  },
  { title: 'Charts', names: ['series-1', 'series-2', 'series-3', 'series-4'], on: 'surface' },
  { title: 'Chart ramp', names: ['ramp-low', 'ramp-mid', 'ramp-high', 'on-ramp'], on: 'surface' },
  { title: 'Flood charts', names: ['flood-low', 'flood-mid', 'flood-high', 'on-flood'] },
  {
    title: 'Code',
    names: [
      'syntax-string',
      'syntax-number',
      'syntax-keyword',
      'syntax-type',
      'syntax-function',
      'syntax-property',
    ],
    on: 'surface',
  },
  { title: 'Tooltips', names: ['tooltip-bg', 'tooltip-fg', 'tooltip-muted', 'tooltip-border'] },
  { title: 'Scrims', names: ['scrim', 'scrim-soft'] },
  {
    title: 'Controls',
    names: [
      'control-on',
      'control-glyph',
      'control-track',
      'control-track-hover',
      'control-thumb',
      'control-thumb-on',
      'control-fill',
    ],
  },
  { title: 'Decoration', names: ['stripe', 'stripe-bg', 'gradient-from', 'gradient-to'] },
]
/**
 * Tints are grounds, not text: no contrast figure. `on-accent` is measured against the accent it
 * sits on, `on-status` against green, the weaker of its two fills, and text on the chart ramps
 * against their cool end, the weakest point for white.
 */
const contrastAgainst = (name: string, group?: string) =>
  name.endsWith('-tint')
    ? null
    : name === 'on-accent'
      ? 'accent'
      : name === 'on-status'
        ? 'green'
        : name === 'on-ramp' || name === 'on-flood'
          ? `${name.slice(3)}-low`
          : name === 'tooltip-fg' || name === 'tooltip-muted'
            ? 'tooltip-bg'
            : group

function Swatch({ token, against }: { token: Token; against: string | null | undefined }) {
  return (
    <div className="overflow-hidden rounded-card shadow-card">
      <div className="grid grid-cols-2">
        {(['light', 'dark'] as const).map((theme) => {
          const value = resolve(token, theme)
          const ground = resolve(colorNamed('surface'), theme)
          const ratio = against ? contrast(value, resolve(colorNamed(against), theme)) : null
          return (
            <div
              key={theme}
              className="flex h-20 flex-col justify-end p-2"
              style={{ background: ground }}
            >
              <div
                className="h-10 rounded-chip"
                style={{
                  background: value,
                  boxShadow: `inset 0 0 0 1px ${resolve(colorNamed('line'), theme)}`,
                }}
              />
              <span
                className="mt-1 font-code text-micro leading-snug"
                style={{ color: resolve(colorNamed('ink-2'), theme) }}
              >
                {theme}
                {ratio ? ` · ${(Math.floor(ratio * 10) / 10).toFixed(1)}:1` : ''}
              </span>
            </div>
          )
        })}
      </div>
      <div className="border-t border-line bg-surface px-3 py-2.5">
        <b className="block font-code text-xs leading-body font-medium text-ink">{token.name}</b>
        <span className="mt-0.5 line-clamp-4 block text-xs leading-body text-ink-2">
          <Inline text={token.usage} />
        </span>
      </div>
    </div>
  )
}

export function ColourVisual() {
  const byName = new Map(colors.map((t) => [t.name, t]))
  return (
    <>
      <p className={`${caption} mb-4`}>
        Each swatch shows its light and dark value on that theme&apos;s surface. Text colours carry
        their contrast on
        <code className="font-code">surface</code> (on its own ground for{' '}
        <code className="font-code">on-accent</code>, <code className="font-code">on-status</code>{' '}
        and tooltip text).
      </p>
      {COLOUR_GROUPS.map((group) => (
        <Group key={group.title} title={group.title}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
            {group.names.map((name) => {
              const token = byName.get(name)
              return token ? (
                <Swatch key={name} token={token} against={contrastAgainst(name, group.on)} />
              ) : null
            })}
          </div>
        </Group>
      ))}
    </>
  )
}

/* ── type ── */
export function TypeVisual() {
  return (
    <>
      {typeGroups.map((group) => (
        <Group key={group.name} title={group.name}>
          <div className={`${panel} grid gap-0 p-0`}>
            {group.styles.map((style) => {
              const family = style.family ?? group.family
              const css: CSSProperties = {
                fontFamily: `var(--font-${family})`,
                fontSize: style.fontSize,
                lineHeight: style.lineHeight,
                fontWeight: style.fontWeight,
                letterSpacing: style.letterSpacing,
              }
              return (
                <div
                  key={style.name}
                  className="grid grid-cols-[140px_minmax(0,1fr)] items-baseline gap-4 border-b border-line-soft px-4 py-3.5 last:border-b-0 max-sm:grid-cols-1 max-sm:gap-1"
                >
                  <div>
                    <b className="block font-code text-xs leading-body font-medium text-ink">
                      {style.name}
                    </b>
                    <span className={label}>
                      {style.fontSize} / {String(style.lineHeight)} · {style.fontWeight}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="text-balance wrap-anywhere text-ink" style={css}>
                      {style.sample}
                    </div>
                    {style.usage ? (
                      <p className={`${caption} mt-1`}>
                        <Inline text={style.usage} />
                      </p>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        </Group>
      ))}
    </>
  )
}

/* ── spacing ── */
export function SpacingVisual() {
  return (
    <>
      <Group title="Spacing scale">
        <div className={`${panel} grid gap-2.5`}>
          {spacing.map((token) => (
            <div
              key={token.name}
              className="grid grid-cols-[96px_minmax(0,1fr)] items-center gap-3"
            >
              <span className={label}>{token.name}</span>
              <div className="flex items-center gap-3">
                <span
                  className="h-3 rounded-mark bg-accent"
                  style={{ width: token.value as string }}
                />
                <span className={caption}>{Number.parseFloat(token.value as string) * 16}px</span>
              </div>
            </div>
          ))}
        </div>
      </Group>
      <Group title="Control heights">
        <div className={`${panel} flex flex-wrap items-end gap-4`}>
          {controlHeights.map((token) => (
            <div key={token.name} className="grid justify-items-start gap-1.5">
              <span
                className="inline-flex items-center rounded-button border border-line bg-field px-4 text-label text-ink"
                style={{ height: token.value as string }}
              >
                {Number.parseFloat(token.value as string) * 16}px
              </span>
              <span className={label}>{token.name}</span>
            </div>
          ))}
        </div>
      </Group>
    </>
  )
}

/* ── shape and elevation ── */
export function ShapeVisual() {
  return (
    <>
      <Group title="Radii">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
          {radii.map((token) => (
            <div key={token.name} className="grid gap-2">
              <div
                className="h-16 border border-line-strong bg-accent-tint"
                style={{ borderRadius: `var(--${token.name})` }}
              />
              <span className={label}>
                {token.name} · {token.value as string}
              </span>
              <span className={`${caption} line-clamp-3`}>
                <Inline text={token.usage} />
              </span>
            </div>
          ))}
        </div>
      </Group>
      <Group title="Pills in use — everything pressable">
        <div className={`${panel} flex flex-wrap items-center gap-2.5`}>
          <Button variant="primary">Create project</Button>
          <Button variant="secondary">Preview</Button>
          <Button>Draft with Polaris</Button>
          <Button variant="secondary" aria-label="Copy">
            <Copy size={16} aria-hidden="true" />
          </Button>
          <span className="inline-flex rounded-button bg-hover p-0.5">
            <span className="rounded-button bg-surface px-3 py-1 text-label font-medium text-ink shadow-hairline">
              Board
            </span>
            <span className="px-3 py-1 text-label text-ink-2">Timeline</span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-button border border-line px-2.5 py-1 text-label-sm text-ink">
            <Check size={13} aria-hidden="true" /> Verified
          </span>
        </div>
      </Group>
      <Group title="Shadows">
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          {(['light', 'dark'] as const).map((theme) => (
            <div
              key={theme}
              className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-4 rounded-card p-5"
              style={{ background: resolve(colorNamed('page'), theme) }}
            >
              {shadows
                .filter((t) => t.name.startsWith('shadow-'))
                .map((token) => (
                  <div key={token.name} className="grid gap-2">
                    <div
                      className="h-14 rounded-card"
                      style={{
                        background: resolve(colorNamed('surface'), theme),
                        boxShadow: resolve(token, theme, shadows),
                      }}
                    />
                    <span
                      className="font-code text-caption"
                      style={{ color: resolve(colorNamed('ink-2'), theme) }}
                    >
                      {token.name}
                    </span>
                  </div>
                ))}
            </div>
          ))}
        </div>
      </Group>
    </>
  )
}

/* ── backgrounds ── */
export function BackgroundsVisual() {
  return (
    <Group title="Page, canvas and the signature stripes">
      <div className="grid grid-cols-3 gap-3 max-sm:grid-cols-1">
        <div className="grid h-28 place-items-center rounded-card bg-page shadow-hairline">
          <span className={label}>page</span>
        </div>
        <div className="grid h-28 place-items-center rounded-card bg-canvas shadow-hairline">
          <span className={label}>canvas</span>
        </div>
        <div className="iris-stripes grid h-28 place-items-center rounded-card bg-scroll shadow-hairline">
          <span className="rounded-control bg-surface px-2.5 py-1 shadow-card">
            <span className={label}>.iris-stripes</span>
          </span>
        </div>
      </div>
    </Group>
  )
}

/* ── motion ── */
/**
 * An easing curve as an SVG path: cubic-bezier() through its control points, linear() through its
 * stops.
 */
function curvePath(value: string): string | null {
  const bezier = /cubic-bezier\(([^)]+)\)/.exec(value)
  if (bezier) {
    const [x1, y1, x2, y2] = bezier[1]!.split(',').map(Number) as [number, number, number, number]
    return `M0,100 C${x1 * 100},${100 - y1 * 100} ${x2 * 100},${100 - y2 * 100} 100,0`
  }
  const linear = /linear\(([^)]+)\)/.exec(value)
  if (linear) {
    const stops = linear[1]!.split(',').map((s) => Number.parseFloat(s))
    return stops
      .map((y, i) => `${i ? 'L' : 'M'}${(i / (stops.length - 1)) * 100},${100 - y * 100}`)
      .join(' ')
  }
  return null
}

export function MotionVisual() {
  const { easings, durations } = motion()
  return (
    <>
      <Group title="Easings — hover a card to run it">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3">
          {easings.map((ease) => {
            const d = curvePath(ease.value)
            return (
              <div key={ease.name} className={`${panel} group grid gap-3`}>
                {d ? (
                  <svg
                    viewBox="-6 -16 112 132"
                    className="h-24 w-full overflow-visible"
                    aria-hidden="true"
                  >
                    <path
                      d="M0,100 L100,0"
                      className="stroke-line"
                      strokeWidth="1"
                      strokeDasharray="3 3"
                      fill="none"
                    />
                    <path
                      d={d}
                      className="stroke-accent"
                      strokeWidth="2.5"
                      fill="none"
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                ) : null}
                <div className="relative h-2 rounded-full bg-hover">
                  <span
                    className="absolute top-1/2 left-0 size-3.5 -translate-y-1/2 rounded-full bg-accent transition-[left] group-hover:left-[calc(100%-0.875rem)] motion-reduce:transition-none"
                    style={{
                      transitionTimingFunction: `var(--${ease.name})`,
                      transitionDuration: 'var(--duration-considered)',
                    }}
                  />
                </div>
                <span className={label}>{ease.name}</span>
              </div>
            )
          })}
        </div>
      </Group>
      <Group title="Durations">
        <div className={`${panel} group grid gap-2.5`}>
          {durations.map((duration) => (
            <div
              key={duration.name}
              className="grid grid-cols-[150px_minmax(0,1fr)_56px] items-center gap-3"
            >
              <span className={label}>{duration.name}</span>
              <div className="relative h-2 rounded-full bg-hover">
                <span
                  className="absolute inset-y-0 left-0 w-0 rounded-full bg-accent transition-[width] ease-standard group-hover:w-full motion-reduce:transition-none"
                  style={{ transitionDuration: `${duration.ms}ms` }}
                />
              </div>
              <span className={caption}>{duration.ms} ms</span>
            </div>
          ))}
          <p className={`${caption} mt-1`}>
            Hover the panel to fill every bar at its own duration.
          </p>
        </div>
      </Group>
    </>
  )
}

/* ── focus ── */
export function FocusVisual() {
  const ring = 'outline-2 outline-offset-2 outline-accent outline-solid'
  return (
    <Group title="Keyboard focus — a 2px accent ring, offset 2px">
      <div className={`${panel} flex flex-wrap items-center gap-4`}>
        <span className={`inline-flex rounded-button ${ring}`}>
          <Button variant="secondary" tabIndex={-1}>
            Save settings
          </Button>
        </span>
        <span className={`inline-flex rounded-button ${ring}`}>
          <Button variant="secondary" tabIndex={-1} aria-label="Search">
            <Search size={16} aria-hidden="true" />
          </Button>
        </span>
        <span className="inline-flex h-control-md items-center rounded-control border border-accent bg-surface px-3 text-label text-ink-3">
          Fields show focus with their border
        </span>
        <span className="text-label text-ink">
          <Badge tone="success" size="md">
            Ready
          </Badge>{' '}
          status always comes with a word
        </span>
      </div>
    </Group>
  )
}

/* ── iconography ── */
const ICONS = [
  Search,
  Settings,
  Bell,
  Copy,
  Check,
  ChevronDown,
  ArrowRight,
  Upload,
  Trash2,
  FileText,
  Database,
  Sparkles,
]
export function IconsVisual() {
  return (
    <Group title="lucide, stroke 1.75–2, sized to the text beside it">
      <div className={`${panel} grid gap-4`}>
        {[14, 16, 18].map((size) => (
          <div key={size} className="flex flex-wrap items-center gap-4 text-ink">
            <span className={`${label} w-12`}>{size}px</span>
            {ICONS.map((Icon, i) => (
              <Icon key={i} size={size} strokeWidth={size < 16 ? 2 : 1.75} aria-hidden="true" />
            ))}
          </div>
        ))}
      </div>
    </Group>
  )
}
