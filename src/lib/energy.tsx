'use client'

import {
  ENERGY_LEVEL_VALUES,
  autonomyStrategy,
  choiceBudgetStrategy,
  formPacingStrategy,
  getEnergyLevel,
  getEnergyLevels,
  interactionForgivenessStrategy,
  isUnproducedState,
  notificationStrategy,
  resolveNotificationOutcome,
  sensoryStrategy,
  taskComplexityStrategy,
  uiVisibilityStrategy,
} from '@kumbatio/energy-system'
import type {
  AutonomyConfig,
  ChoiceBudgetConfig,
  EnergyChangeListener,
  EnergyEngine,
  EnergyLevel,
  EnergyPersistence,
  EnergySource,
  EnergyState,
  InteractionForgivenessConfig,
  NotificationConfig,
  NotificationPriority,
  SensoryConfig,
  StalenessPrompt,
} from '@kumbatio/energy-system'
import { createEnergyPrepaintScript } from '@kumbatio/energy-system/dom'
import {
  browserExtensionPersistence,
  localStoragePersistence,
} from '@kumbatio/energy-system/persistence'
import {
  EnergyAnnouncer,
  EnergyGate,
  EnergyProvider,
  useEnergyGate,
  useEnergyLevel,
  useEnergyLevelCycler,
  useEnergyPresence,
  useEnergyState,
  useIsEnergyHydrated,
  useStrategy,
} from '@kumbatio/energy-system/react'
import { MotionConfig } from 'motion/react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'

export {
  ENERGY_LEVEL_VALUES,
  EnergyAnnouncer,
  EnergyGate,
  autonomyStrategy,
  choiceBudgetStrategy,
  createEnergyPrepaintScript,
  formPacingStrategy,
  getEnergyLevel,
  getEnergyLevels,
  interactionForgivenessStrategy,
  notificationStrategy,
  sensoryStrategy,
  taskComplexityStrategy,
  uiVisibilityStrategy,
  useEnergyGate,
  useEnergyLevel,
  useEnergyLevelCycler,
  useEnergyPresence,
  useEnergyState,
  useIsEnergyHydrated,
  useStrategy,
}
export type {
  AutonomyConfig,
  ChoiceBudgetConfig,
  EnergyChangeListener,
  EnergyEngine,
  EnergyLevel,
  EnergyPersistence,
  EnergySource,
  EnergyState,
  InteractionForgivenessConfig,
  NotificationConfig,
  NotificationPriority,
  SensoryConfig,
  StalenessPrompt,
}

const DEFAULT_STALENESS_MS: Readonly<Record<EnergyLevel, number>> = {
  100: 2 * 60 * 60_000,
  75: 3 * 60 * 60_000,
  50: 4 * 60 * 60_000,
  25: 3 * 60 * 60_000,
  0: 0,
}

function formatAgeCopy(ageMs: number): string {
  const minutes = Math.round(ageMs / 60_000)
  if (minutes < 90) {
    return minutes <= 1 ? 'a minute ago' : `${minutes} minutes ago`
  }
  const hours = Math.round(minutes / 60)
  return hours === 1 ? 'about an hour ago' : `about ${hours} hours ago`
}

function isElementHidden(element: Element): boolean {
  let current: Element | null = element
  while (current) {
    if (current instanceof HTMLElement) {
      if (current.hidden || current.style.display === 'none') return true
      if (typeof getComputedStyle === 'function') {
        const computed = getComputedStyle(current)
        if (computed.display === 'none' || computed.visibility === 'hidden') return true
      }
    }
    current = current.parentElement
  }
  return false
}

export interface EnergyCheckInState {
  /** Active staleness prompt, or `null` when fresh, dismissed, or at Rest. */
  readonly prompt: StalenessPrompt | null
  /** Dismiss the check-in without changing the energy level. */
  readonly dismiss: () => void
  /** Confirm the current level still fits, refreshing its timestamp. */
  readonly confirmCurrent: () => void
}

interface IrisEnergyContextValue {
  readonly level: EnergyLevel
  readonly setLevel: (level: EnergyLevel, source?: EnergySource) => void
  readonly checkIn: EnergyCheckInState
}

const IrisEnergyContext = createContext<IrisEnergyContextValue | null>(null)

export interface IrisEnergyProviderProps {
  /** Pre-created engine. When omitted, `EnergyProvider` creates and manages one. */
  engine?: EnergyEngine
  /** Initial energy level before persistence loads. Defaults to `100` (Peak). */
  defaultLevel?: EnergyLevel
  /** Optional server-resolved state (for example from `parseEnergyCookie`) to prevent SSR flash. */
  initialState?: EnergyState | null
  /**
   * LocalStorage key for persisting the self-reported energy state. Pass `false` to keep state in
   * memory only (useful for isolated demos and previews). Defaults to `'iris-energy-state'`.
   */
  storageKey?: string | false
  /**
   * Connect to the Kumbatio Energy Browser Extension when present, falling back to localStorage.
   * Ignored when `storageKey` is `false` or a custom `persistence` adapter is passed. Defaults to
   * `true`.
   */
  syncExtension?: boolean
  /** Custom persistence adapter. Overrides `storageKey` and `syncExtension`. */
  persistence?: EnergyPersistence
  /** Stamp `data-energy-level` and CSS custom properties on the DOM target. Defaults to `true`. */
  applyToDOM?: boolean
  /** DOM element to project `data-energy-level` onto. Defaults to `document.documentElement`. */
  domTarget?: HTMLElement | (() => HTMLElement | null)
  /** Announce level changes to screen readers via a polite ARIA live region. Defaults to `true`. */
  announceTransitions?: boolean
  /**
   * Bridge `sensoryStrategy` into Motion's `<MotionConfig>`. At Low (`25`) and Rest (`0`),
   * `reducedMotion` switches to `'always'` so every Iris UI component calms its springs, blurs and
   * timers without modifying individual components. Defaults to `true`.
   */
  calmMotion?: boolean
  /** Optional fallback element for keyboard focus recovery if lowering energy hides focus. */
  focusFallback?: HTMLElement | (() => HTMLElement | null)
  /** Custom per-level staleness thresholds (ms) for Pattern 10 check-ins. */
  stalenessThresholdsMs?: Partial<Record<EnergyLevel, number>>
  /** Called whenever the energy level changes. */
  onLevelChange?: EnergyChangeListener
  children: ReactNode
}

function defaultDomTarget(): HTMLElement | null {
  return typeof document === 'undefined' ? null : document.documentElement
}

function IrisEnergyBridge({
  calmMotion,
  focusFallback,
  stalenessThresholdsMs,
  children,
}: {
  calmMotion: boolean
  focusFallback?: HTMLElement | (() => HTMLElement | null)
  stalenessThresholdsMs?: Partial<Record<EnergyLevel, number>>
  children: ReactNode
}) {
  const [level, setLevel] = useEnergyLevel()
  const state = useEnergyState()
  const sensory = useStrategy(sensoryStrategy)
  const prevLevelRef = useRef<EnergyLevel>(level)

  const [staleEvent, setStaleEvent] = useState<{
    readonly stateKey: string
    readonly prompt: StalenessPrompt
  } | null>(null)
  const [dismissedKey, setDismissedKey] = useState<string | null>(null)

  const stateKey = `${state.level}:${state.timestamp}:${state.revision}`
  const thresholdMs = isUnproducedState(state)
    ? 0
    : (stalenessThresholdsMs?.[state.level] ?? DEFAULT_STALENESS_MS[state.level])

  useEffect(() => {
    if (thresholdMs <= 0 || dismissedKey === stateKey) return
    const ageMs = Math.max(0, Date.now() - state.timestamp)
    const remaining = Math.max(0, thresholdMs - ageMs)
    const timer = window.setTimeout(() => {
      const currentAge = Math.max(0, Date.now() - state.timestamp)
      setStaleEvent({
        stateKey,
        prompt: {
          state,
          ageMs: currentAge,
          thresholdMs,
          message: `You set your energy ${formatAgeCopy(currentAge)}. Still feels right?`,
        },
      })
    }, remaining)
    return () => window.clearTimeout(timer)
  }, [dismissedKey, state, stateKey, thresholdMs])

  useEffect(() => {
    const previous = prevLevelRef.current
    prevLevelRef.current = level
    if (previous === level || !focusFallback || typeof document === 'undefined') return

    const recover = () => {
      const active = document.activeElement
      const lostFocus =
        !active ||
        active === document.body ||
        active === document.documentElement ||
        isElementHidden(active)
      if (!lostFocus) return

      const target = typeof focusFallback === 'function' ? focusFallback() : focusFallback
      if (!target || isElementHidden(target)) return
      if (!target.hasAttribute('tabindex') && target.tabIndex < 0) {
        target.setAttribute('tabindex', '-1')
      }
      target.focus()
    }

    queueMicrotask(recover)
  }, [focusFallback, level])

  const activePrompt =
    thresholdMs > 0 && dismissedKey !== stateKey && staleEvent?.stateKey === stateKey
      ? staleEvent.prompt
      : null

  const dismiss = useCallback(() => {
    setDismissedKey(stateKey)
  }, [stateKey])

  const confirmCurrent = useCallback(() => {
    setDismissedKey(stateKey)
    setLevel(level, 'manual')
  }, [level, setLevel, stateKey])

  const contextValue = useMemo<IrisEnergyContextValue>(
    () => ({
      level,
      setLevel,
      checkIn: { prompt: activePrompt, dismiss, confirmCurrent },
    }),
    [activePrompt, confirmCurrent, dismiss, level, setLevel],
  )

  const content = calmMotion ? (
    <MotionConfig reducedMotion={sensory.motionScale <= 0.25 ? 'always' : 'user'}>
      {children}
    </MotionConfig>
  ) : (
    children
  )

  return <IrisEnergyContext.Provider value={contextValue}>{content}</IrisEnergyContext.Provider>
}

/**
 * Opt-in cognitive capacity provider for Iris UI applications.
 *
 * Wraps `@kumbatio/energy-system` with persistence, browser-extension sync, polite screen-reader
 * announcements, staleness check-ins, and automatic Motion calming via `<MotionConfig>`.
 */
export function IrisEnergyProvider({
  engine,
  defaultLevel = 100,
  initialState,
  storageKey = 'iris-energy-state',
  syncExtension = true,
  persistence: customPersistence,
  applyToDOM = true,
  domTarget,
  announceTransitions = true,
  calmMotion = true,
  focusFallback,
  stalenessThresholdsMs,
  onLevelChange,
  children,
}: IrisEnergyProviderProps) {
  const persistence = useMemo<EnergyPersistence | null>(() => {
    if (customPersistence) return customPersistence
    if (storageKey === false) return null
    const local = localStoragePersistence(storageKey, { clearOnCorrupt: true })
    return syncExtension ? browserExtensionPersistence(local) : local
  }, [customPersistence, storageKey, syncExtension])

  const resolvedTarget = domTarget ?? defaultDomTarget

  return (
    <EnergyProvider
      engine={engine}
      defaultLevel={defaultLevel}
      initialState={initialState}
      persistence={persistence ?? undefined}
      applyToDOM={applyToDOM}
      domTarget={resolvedTarget}
      announceTransitions={announceTransitions}
      onLevelChange={onLevelChange}
    >
      <IrisEnergyBridge
        calmMotion={calmMotion}
        focusFallback={focusFallback}
        stalenessThresholdsMs={stalenessThresholdsMs}
      >
        {children}
      </IrisEnergyBridge>
    </EnergyProvider>
  )
}

/**
 * Reads `[level, setLevel]` when rendered inside `<IrisEnergyProvider>`, or returns `null` when
 * used standalone. Lets Iris UI components adapt automatically when a provider is present without
 * requiring one.
 */
export function useOptionalEnergyLevel():
  | readonly [EnergyLevel, (level: EnergyLevel, source?: EnergySource) => void]
  | null {
  const ctx = useContext(IrisEnergyContext)
  return ctx ? ([ctx.level, ctx.setLevel] as const) : null
}

/** Resolved sensory pacing for the current energy level, plus whether Motion should be calmed. */
export function useEnergySensory(): SensoryConfig & { readonly shouldCalmMotion: boolean } {
  const config = useStrategy(sensoryStrategy)
  return useMemo(() => ({ ...config, shouldCalmMotion: config.motionScale <= 0.25 }), [config])
}

/** Resolved interaction forgiveness config: undo window, destructive confirmation, autosave rate. */
export function useEnergyForgiveness(): InteractionForgivenessConfig {
  return useStrategy(interactionForgivenessStrategy)
}

export interface EnergyAiPolicy {
  readonly level: EnergyLevel
  readonly autonomy: AutonomyConfig
  readonly choices: ChoiceBudgetConfig
  readonly forgiveness: InteractionForgivenessConfig
  /** True at Peak/Active; false at Steady/Low/Rest so approval cards wait for explicit confirmation. */
  readonly autoAdvance: boolean
  /** True at Rest (`0`), when unsolicited decisions and agent improvisation pause. */
  readonly isResting: boolean
  /** Slice a list of options to the current choice budget while keeping at least `minVisible`. */
  sliceOptions: <T>(
    items: readonly T[],
    minVisible?: number,
  ) => { readonly visible: T[]; readonly hiddenCount: number }
}

/**
 * Combines `autonomyStrategy`, `choiceBudgetStrategy` and `interactionForgivenessStrategy` into
 * concrete props for Iris UI's AI-native components (`ApprovalCard`, `ChangeApproval`,
 * `AgentLanes`).
 */
export function useEnergyAiPolicy(): EnergyAiPolicy {
  const [level] = useEnergyLevel()
  const autonomy = useStrategy(autonomyStrategy)
  const choices = useStrategy(choiceBudgetStrategy)
  const forgiveness = useStrategy(interactionForgivenessStrategy)

  return useMemo(() => {
    const sliceOptions = <T,>(items: readonly T[], minVisible = 1) => {
      if (choices.maxChoices === null) {
        return { visible: [...items], hiddenCount: 0 }
      }
      const cap = Math.max(minVisible, choices.maxChoices)
      if (items.length <= cap) {
        return { visible: [...items], hiddenCount: 0 }
      }
      return {
        visible: items.slice(0, cap),
        hiddenCount: items.length - cap,
      }
    }

    return {
      level,
      autonomy,
      choices,
      forgiveness,
      autoAdvance: level >= 75,
      isResting: level === 0,
      sliceOptions,
    }
  }, [level, autonomy, choices, forgiveness])
}

const NOOP_CHECK_IN: EnergyCheckInState = {
  prompt: null,
  dismiss: () => {},
  confirmCurrent: () => {},
}

/**
 * Subscribes to the provider's Pattern 10 staleness monitor. Never emits a prompt at Rest (`0`) and
 * never changes the user's energy level automatically.
 */
export function useEnergyCheckIn(): EnergyCheckInState {
  const ctx = useContext(IrisEnergyContext)
  return ctx ? ctx.checkIn : NOOP_CHECK_IN
}

/** Structural subset of Iris UI's `ToastOptions` so `lib/energy` stays independent of `toast-stack`. */
export interface EnergyToastOptions {
  id?: string
  type?: 'success' | 'info' | 'warning' | 'error' | 'loading'
  title: string
  description?: string
  action?: { label: string; onClick: (id: string) => void }
  duration?: number
  /** Urgency checked against `notificationStrategy`. Defaults to `'normal'`. */
  priority?: NotificationPriority
  /** Marks reversible/undo toasts so their lifetime widens with `interactionForgivenessStrategy`. */
  undo?: boolean
}

export interface EnergyToastTarget {
  toast: (options: Omit<EnergyToastOptions, 'priority' | 'undo'>) => string
}

export interface DeferredEnergyNotification {
  readonly id: string
  readonly title: string
  readonly description?: string
  readonly type: NonNullable<EnergyToastOptions['type']>
  readonly priority: NotificationPriority
  readonly createdAt: number
  readonly reason: 'batched' | 'deferred'
}

export interface UseEnergyToastResult {
  /** Deliver immediately or hold quietly based on `notificationStrategy` and `priority`. */
  notify: (options: EnergyToastOptions) => {
    readonly delivered: boolean
    readonly outcome: 'delivered' | 'batched' | 'deferred'
    readonly id: string
  }
  /** Deliver held notifications as a calm summary toast and clear the queue. */
  flushDeferred: () => void
  /** Dismiss a single held notification by id. */
  dismissDeferred: (id: string) => void
  /** Clear all held notifications without showing a toast. */
  clearDeferred: () => void
  /** Notifications currently held quietly because energy was below their priority threshold. */
  readonly deferred: readonly DeferredEnergyNotification[]
  /** Active `NotificationConfig` for the current energy level. */
  readonly notificationConfig: NotificationConfig
  /** Active undo window (ms) from `interactionForgivenessStrategy`. */
  readonly undoWindowMs: number
}

/**
 * Wraps Iris UI's `useToastStack()` with `@kumbatio/energy-system`'s notification gating and
 * interaction forgiveness: non-urgent toasts are held quietly at Steady/Low/Rest (never dropped)
 * and Undo toasts widen from 5 s at Peak to 20 s at Rest.
 */
export function useEnergyToast(api: EnergyToastTarget): UseEnergyToastResult {
  const notificationConfig = useStrategy(notificationStrategy)
  const forgiveness = useStrategy(interactionForgivenessStrategy)
  const [deferred, setDeferred] = useState<DeferredEnergyNotification[]>([])
  const seqRef = useRef(0)
  // Drain synchronously, including notifications queued earlier in the same event.
  const queue = useRef(deferred)
  const replaceQueue = useCallback((next: DeferredEnergyNotification[]) => {
    queue.current = next
    setDeferred(next)
  }, [])

  const notify = useCallback(
    (options: EnergyToastOptions) => {
      const { priority = 'normal', undo, ...toastOptions } = options
      const isUndo = undo ?? Boolean(toastOptions.action)
      const outcome = isUndo
        ? 'delivered'
        : resolveNotificationOutcome(notificationConfig, priority, false)

      if (outcome === 'delivered') {
        const duration = isUndo
          ? Math.max(toastOptions.duration ?? 0, forgiveness.undoWindowMs)
          : toastOptions.duration
        const id = api.toast({ ...toastOptions, duration })
        return { delivered: true, outcome, id } as const
      }

      seqRef.current += 1
      const id = toastOptions.id ?? `deferred-${seqRef.current}`
      replaceQueue([
        {
          id,
          title: toastOptions.title,
          description: toastOptions.description,
          type: toastOptions.type ?? 'info',
          priority,
          createdAt: Date.now(),
          reason: outcome,
        },
        ...queue.current.filter((item) => item.id !== id),
      ])
      return { delivered: false, outcome, id } as const
    },
    [api, forgiveness.undoWindowMs, notificationConfig, replaceQueue],
  )

  const flushDeferred = useCallback(() => {
    const current = queue.current
    const first = current[0]
    if (!first) return
    replaceQueue([])
    api.toast({
      type: 'info',
      title: current.length === 1 ? first.title : `${current.length} held updates`,
      description: current.length === 1 ? first.description : `Latest: ${first.title}`,
      duration: forgiveness.undoWindowMs,
    })
  }, [api, forgiveness.undoWindowMs, replaceQueue])

  const dismissDeferred = useCallback(
    (id: string) => {
      replaceQueue(queue.current.filter((item) => item.id !== id))
    },
    [replaceQueue],
  )

  const clearDeferred = useCallback(() => replaceQueue([]), [replaceQueue])

  return {
    notify,
    flushDeferred,
    dismissDeferred,
    clearDeferred,
    deferred,
    notificationConfig,
    undoWindowMs: forgiveness.undoWindowMs,
  }
}
