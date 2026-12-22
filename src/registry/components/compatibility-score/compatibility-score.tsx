'use client'

import { Check, Info } from 'lucide-react'
import { motion, useInView, useReducedMotion } from 'motion/react'
import { useRef, useSyncExternalStore } from 'react'
import type { CSSProperties } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { FLOOD_CARD, floodStyle, rampColor, rampDomain, rampShare } from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'
import { Avatar } from '@/registry/components/avatar/avatar'
import { Button } from '@/registry/components/button/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/registry/components/popover/popover'

type CompatibilityTone = 'green' | 'accent' | 'orange' | 'red'

/** One part of the score: how well two people agree on it, and how much it counts. */
export interface CompatibilityFactor {
  id: string
  label: string
  /** Share of the overall score, in percent. Weights are normalised, so they need not add up to 100. */
  weight: number
  /** How well the two agree on this factor, from 0 to 100. */
  score: number
  /** A short reason, shown in the explain panel, such as "INFJ and ENFP". */
  detail?: string
}
/**
 * A band that starts at `from`: the highest band the score reaches names it and sets its colour, so
 * the score never rests on colour alone.
 */
export interface CompatibilityBand {
  from: number
  label: string
  tone: CompatibilityTone
}
/** One of the two people being compared. */
export interface CompatibilityProfile {
  name: string
  /** A line under the name, such as "Student, Patras". */
  detail?: string
  /** A few traits. Traits both people share are ticked. */
  traits: string[]
}
export interface CompatibilityScoreProps {
  /** The factors that make up the score. The overall score is their weighted average. */
  factors?: CompatibilityFactor[]
  /** Score bands, matched from the highest `from` the score reaches. */
  bands?: CompatibilityBand[]
  /** Two people side by side above the score, with their shared traits ticked. */
  profiles?: [CompatibilityProfile, CompatibilityProfile]
  /** The heading, and the accessible name of the score. */
  label?: string
  /** The label on the button that opens the weighting. */
  explainLabel?: string
  /** `flood` makes the card a coloured one that takes the colour of the score. */
  surface?: ChartSurface
  className?: string
}

/** MyRoomie's match weights. */
const defaultFactors: CompatibilityFactor[] = [
  { id: 'lifestyle', label: 'Lifestyle', weight: 25, score: 88 },
  { id: 'personality', label: 'Personality', weight: 25, score: 76 },
  { id: 'budget', label: 'Budget', weight: 20, score: 90 },
  { id: 'location', label: 'Location', weight: 15, score: 80 },
  { id: 'preferences', label: 'Preferences', weight: 15, score: 87 },
]
const defaultBands: CompatibilityBand[] = [
  { from: 0, label: 'Low', tone: 'orange' },
  { from: 60, label: 'Good', tone: 'accent' },
  { from: 80, label: 'High', tone: 'green' },
]
/** Each tone sets the ring colour and the band label colour. */
const tones: Record<CompatibilityTone, string> = {
  green: '[--compat-color:var(--green)] [--compat-text:var(--green)]',
  accent: '[--compat-color:var(--accent)] [--compat-text:var(--accent-ink)]',
  orange: '[--compat-color:var(--orange)] [--compat-text:var(--orange)]',
  red: '[--compat-color:var(--red)] [--compat-text:var(--red)]',
}
const RADIUS = 42
const STROKE = 14
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
/** The turn that puts the arc's round cap, rather than its centre, at twelve o'clock. */
const CAP_TURN = (STROKE / 2 / CIRCUMFERENCE) * 360
const clamp = (value: number) => Math.min(100, Math.max(0, value))
const enter = [...motionTokens.ease.enter] as [number, number, number, number]
/** The ring closes slowly and never overshoots, like Gauge's first fill. */
const reveal = {
  ...motionTokens.spring.smooth,
  visualDuration: motionTokens.duration.considered * 1.6,
}
const subscribeHydration = () => () => {}
/**
 * Server rendered marks start empty; if scripts are late, the stylesheet fills them after 2.4s.
 * Dropped on hydration.
 */
const PENDING = 'animate-compatibility-score-settle motion-reduce:animate-none'

const normalise = (text: string) => text.trim().toLowerCase()

function Profile({ profile, shared }: { profile: CompatibilityProfile; shared: Set<string> }) {
  return (
    <div className="grid min-w-0 content-start gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={profile.name} />
        <div className="grid min-w-0">
          <strong className="truncate text-sm leading-body font-medium text-ink">
            {profile.name}
          </strong>
          {profile.detail && (
            <span className="truncate text-xs leading-body text-ink-3">{profile.detail}</span>
          )}
        </div>
      </div>
      <ul
        className="m-0 flex list-none flex-wrap gap-1.5 p-0"
        aria-label={`${profile.name}'s traits`}
      >
        {profile.traits.map((trait) => {
          const both = shared.has(normalise(trait))
          return (
            <li
              key={trait}
              className={cn(
                'inline-flex min-h-6 items-center gap-1 rounded-chip px-2 text-xs leading-body',
                both ? 'bg-accent-tint text-accent-ink' : 'bg-inset text-ink-2',
              )}
            >
              {both && (
                <Check
                  size={12}
                  strokeWidth={2.2}
                  aria-hidden="true"
                  className="-ml-0.5 flex-none"
                />
              )}
              {trait}
              {both && <span className="sr-only">, shared</span>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/**
 * A match score between two people: a ring with the overall percentage and its band named in words,
 * the factors it is made of as bars, and an explain panel that lists how each factor is weighted.
 * Pass `profiles` to show the two people side by side with their shared traits ticked. The ring
 * closes and the bars fill the first time the score scrolls into view; with reduced motion they are
 * simply there.
 */
export function CompatibilityScore({
  factors = defaultFactors,
  bands = defaultBands,
  profiles,
  label = 'Compatibility score',
  explainLabel = 'Explain',
  surface = 'plain',
  className,
}: CompatibilityScoreProps) {
  const ref = useRef<HTMLElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.35 })
  const reduceMotion = !!useReducedMotion()
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  )
  const totalWeight = factors.reduce((sum, factor) => sum + Math.max(0, factor.weight), 0)
  const score = Math.round(
    totalWeight > 0
      ? factors.reduce((sum, factor) => sum + clamp(factor.score) * Math.max(0, factor.weight), 0) /
          totalWeight
      : 0,
  )
  const band = bands
    .toSorted((a, b) => a.from - b.from)
    .findLast((candidate) => score >= candidate.from)
  const shared = new Set(
    profiles
      ? profiles[0].traits
          .map(normalise)
          .filter((trait) => profiles[1].traits.some((other) => normalise(other) === trait))
      : [],
  )
  // The round caps add a stroke's width to the arc, so it is drawn that much shorter and its ends sit on the value.
  const arc = score >= 100 ? CIRCUMFERENCE : Math.max(0.01, (CIRCUMFERENCE * score) / 100 - STROKE)
  const offset = score > 0 ? CIRCUMFERENCE - arc : CIRCUMFERENCE
  const flood = surface === 'flood'
  const factorRamp = rampDomain(factors.map((factor) => clamp(factor.score)))
  /** The settle fallback and the reduced-motion rule read the final offset from here. */
  const arcVars: CSSProperties & Record<'--compatibility-score-offset', number> = {
    '--compatibility-score-offset': offset,
  }
  const instant = { duration: 0 }
  const pending = !hydrated && PENDING
  const share = (weight: number) =>
    totalWeight > 0 ? Math.round((Math.max(0, weight) / totalWeight) * 100) : 0

  return (
    <section
      ref={ref}
      aria-label={label}
      className={cn(
        flood
          ? cn(FLOOD_CARD, 'border-transparent')
          : 'rounded-card border-line bg-surface text-ink shadow-card',
        '@container/compat grid min-w-0 gap-5 border p-5',
        tones[band?.tone ?? 'accent'],
        className,
      )}
      style={flood ? floodStyle(score / 100) : undefined}
    >
      {profiles && (
        <div className="grid gap-5 border-b border-line-soft pb-5 @[480px]/compat:grid-cols-2">
          <Profile profile={profiles[0]} shared={shared} />
          <Profile profile={profiles[1]} shared={shared} />
          {shared.size > 0 && (
            <p className="m-0 flex items-center gap-1.5 text-xs leading-body text-ink-3 @[480px]/compat:col-span-2">
              <Check
                size={12}
                strokeWidth={2.2}
                aria-hidden="true"
                className="flex-none text-accent-ink"
              />
              {shared.size === 1 ? 'One shared trait' : `${shared.size} shared traits`}
            </p>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <h3 className="m-0 text-sm leading-body font-medium text-ink">{label}</h3>
        <Popover>
          <PopoverTrigger render={<Button variant="secondary" size="xs" />}>
            <Info size={14} strokeWidth={1.9} aria-hidden="true" />
            {explainLabel}
          </PopoverTrigger>
          <PopoverContent align="end" className="w-[min(20rem,calc(100vw-20px))] p-0">
            <div className="grid gap-1 px-4 pt-3.5 pb-3">
              <strong className="text-sm leading-body font-medium">
                How the score is weighted
              </strong>
              <p className="m-0 text-xs leading-body text-ink-2">
                Each factor is scored from 0 to 100 and counts for its share. The score is the
                weighted average.
              </p>
            </div>
            <ul className="m-0 grid list-none gap-0 border-t border-line-soft px-4 py-1.5">
              {factors.map((factor) => {
                const weight = share(factor.weight)
                return (
                  <li
                    key={factor.id}
                    className="grid grid-cols-[1fr_auto] gap-x-3 py-1.5 text-sm leading-body"
                  >
                    <span className="min-w-0 text-ink">{factor.label}</span>
                    <span className="text-right text-ink-2 tabular-nums">
                      {Math.round((clamp(factor.score) * weight) / 100)} of {weight}
                    </span>
                    {factor.detail && (
                      <span className="col-span-2 text-xs leading-body text-ink-3">
                        {factor.detail}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
            <p className="m-0 flex justify-between gap-3 border-t border-line-soft px-4 py-2.5 text-sm leading-body font-medium">
              <span>Score</span>
              <span className="tabular-nums">{score} %</span>
            </p>
          </PopoverContent>
        </Popover>
      </div>

      <div className="grid items-center gap-6 @[420px]/compat:grid-cols-[auto_minmax(0,1fr)]">
        <div
          className="relative mx-auto size-[136px] flex-none"
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={score}
          aria-valuetext={`${score} %${band ? `, ${band.label}` : ''}`}
        >
          <svg
            className="block size-full -rotate-90"
            viewBox="0 0 100 100"
            aria-hidden="true"
            focusable="false"
          >
            <circle
              className="fill-none stroke-line"
              strokeWidth={STROKE}
              cx="50"
              cy="50"
              r={RADIUS}
            />
            <motion.circle
              className={cn(
                'fill-none stroke-(--compat-color) [stroke-linecap:round] motion-reduce:opacity-100! motion-reduce:[stroke-dashoffset:var(--compatibility-score-offset)]!',
                pending,
              )}
              style={arcVars}
              strokeWidth={STROKE}
              transform={`rotate(${score >= 100 ? 0 : CAP_TURN} 50 50)`}
              cx="50"
              cy="50"
              r={RADIUS}
              strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE + 1}`}
              initial={{ strokeDashoffset: CIRCUMFERENCE, opacity: 0 }}
              animate={
                inView || reduceMotion
                  ? { strokeDashoffset: offset, opacity: 1 }
                  : { strokeDashoffset: CIRCUMFERENCE, opacity: 0 }
              }
              transition={
                reduceMotion
                  ? instant
                  : { strokeDashoffset: reveal, opacity: { duration: motionTokens.duration.fast } }
              }
            />
          </svg>
          <div
            className="absolute inset-0 grid place-content-center justify-items-center gap-1"
            aria-hidden="true"
          >
            <span className="inline-flex items-baseline font-display text-(length:--text-3xl) leading-none font-semibold tracking-display tabular-nums">
              {score}
              <span className="ml-px font-body text-[.5em] tracking-normal text-ink-2">%</span>
            </span>
            {band && (
              <span className="text-(length:--text-xs) leading-body font-medium text-(--compat-text)">
                {band.label}
              </span>
            )}
          </div>
        </div>

        <ul className="m-0 grid min-w-0 list-none gap-3 p-0">
          {factors.map((factor, index) => {
            const value = Math.round(clamp(factor.score))
            const weight = share(factor.weight)
            return (
              <li key={factor.id} className="grid min-w-0 gap-1.5">
                <div className="flex min-w-0 items-baseline gap-2 text-sm leading-body">
                  <span className="truncate text-ink">{factor.label}</span>
                  <span className="flex-none text-xs text-ink-2 tabular-nums">{weight} %</span>
                  <span className="ml-auto flex-none text-ink-2 tabular-nums">{value}</span>
                </div>
                <span
                  className="block h-2.5 overflow-hidden rounded-full bg-line"
                  role="meter"
                  aria-label={factor.label}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={value}
                  aria-valuetext={`${value} of 100, counts for ${weight} %`}
                >
                  <motion.span
                    aria-hidden="true"
                    className={cn(
                      'block h-full origin-left rounded-full motion-reduce:transform-none! motion-reduce:opacity-100!',
                      pending,
                    )}
                    // On the flood surface the ramp is a faint white, so the bars fill in ink.
                    style={{
                      width: `${value}%`,
                      backgroundColor: flood
                        ? 'var(--ink)'
                        : rampColor(rampShare(value, factorRamp)),
                    }}
                    initial={{ scaleX: 0, opacity: 0 }}
                    animate={
                      inView || reduceMotion ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }
                    }
                    transition={
                      reduceMotion
                        ? instant
                        : {
                            scaleX: {
                              duration: 0.6,
                              delay: 0.12 + index * motionTokens.stagger.line,
                              ease: enter,
                            },
                            opacity: {
                              duration: motionTokens.duration.fast,
                              delay: 0.12 + index * motionTokens.stagger.line,
                            },
                          }
                    }
                  />
                </span>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

export default CompatibilityScore
