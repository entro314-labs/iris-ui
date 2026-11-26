'use client'

import { Bell, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  IrisEnergyProvider,
  getEnergyLevel,
  useEnergyAiPolicy,
  useEnergyLevel,
  useEnergySensory,
  useEnergyToast,
} from '@/lib/energy'
import type { EnergyLevel } from '@/lib/energy'
import { cn } from '@/lib/utils'
import ApprovalCard from '@/registry/components/approval-card/approval-card'
import type { ApprovalQuestion } from '@/registry/components/approval-card/approval-card'
import { Button } from '@/registry/components/button/button'
import { EnergyCheckIn } from '@/registry/components/energy-check-in/energy-check-in'
import { EnergyDial } from '@/registry/components/energy-dial/energy-dial'
import { LevelBars } from '@/registry/components/level-bars/level-bars'
import { NotificationCenter } from '@/registry/components/notification-center/notification-center'
import type { NotificationItem } from '@/registry/components/notification-center/notification-center'
import {
  ToastStack,
  ToastStackProvider,
  useToastStack,
} from '@/registry/components/toast-stack/toast-stack'

export interface CapacityWorkspaceProps {
  /** Initial energy level for the workspace. Defaults to `75` (Active). */
  defaultLevel?: EnergyLevel
  /**
   * Persist the energy level in localStorage and stamp `data-energy-level` on `<html>`. Defaults to
   * `false` so drop-in demos stay isolated; set to `true` in a full application.
   */
  persist?: boolean
  /** Heading shown in the workspace header. */
  title?: string
  className?: string
}

const BASE_QUESTIONS: ApprovalQuestion[] = [
  {
    q: 'Which update should the desk draft first?',
    type: 'radio',
    options: [
      'Greek bond yields brief',
      'ECB rate signals note',
      'Ferry strike timetable',
      'Afternoon digest summary',
      'Weekly archive review',
    ],
  },
  {
    q: 'How should the draft be delivered?',
    type: 'radio',
    options: ['Hold in inbox for review', 'Queue for afternoon window', 'Send to desk editor'],
  },
]

const INITIAL_INBOX: NotificationItem[] = [
  {
    id: 'inbox-1',
    title: 'Reply-all thread (41 messages)',
    description: 'Needs a decision · 40 min',
    time: '08:41',
    read: false,
    tone: 'info',
  },
  {
    id: 'inbox-2',
    title: 'Approval request',
    description: 'Needs a signature · 10 min',
    time: '14:55',
    read: false,
    tone: 'warning',
  },
]

function formatTime(ms: number) {
  const date = new Date(ms)
  const hh = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

function WorkspaceInner({ title, className }: { title: string; className?: string }) {
  const [level, setLevel] = useEnergyLevel()
  const def = getEnergyLevel(level)
  const sensory = useEnergySensory()
  const policy = useEnergyAiPolicy()
  const toastApi = useToastStack()
  const energyToast = useEnergyToast(toastApi)

  const [showAllChoices, setShowAllChoices] = useState(false)
  const [previewCheckIn, setPreviewCheckIn] = useState(false)
  const [inbox, setInbox] = useState<NotificationItem[]>(INITIAL_INBOX)
  const [alertIndex, setAlertIndex] = useState(0)

  const deferredAsNotifications = useMemo<NotificationItem[]>(
    () =>
      energyToast.deferred.map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description
          ? `${item.description} · held at ${def.label}`
          : `Held at ${def.label}`,
        time: formatTime(item.createdAt),
        read: false,
        tone: item.priority === 'critical' ? 'warning' : 'info',
      })),
    [def.label, energyToast.deferred],
  )

  const allNotifications = useMemo(
    () => [...deferredAsNotifications, ...inbox],
    [deferredAsNotifications, inbox],
  )

  const firstQuestion = BASE_QUESTIONS[0]!
  const sliced = policy.sliceOptions(firstQuestion.options, 1)
  const effectiveQuestions = useMemo<ApprovalQuestion[]>(() => {
    if (showAllChoices || sliced.hiddenCount === 0) return BASE_QUESTIONS
    return [{ ...firstQuestion, options: sliced.visible }, ...BASE_QUESTIONS.slice(1)]
  }, [firstQuestion, showAllChoices, sliced.hiddenCount, sliced.visible])

  const sampleUpdates = [
    { title: 'Newsletter #4,092 arrived', description: 'Reading queue · 3 min' },
    { title: 'Calendar invite for tomorrow 14:00', description: '60 min hold requested' },
    { title: 'Group chat forwarded a thread', description: 'Waiting on a reaction · 5 min' },
  ] as const

  function sendRoutineUpdate() {
    const sample = sampleUpdates[alertIndex % sampleUpdates.length]!
    setAlertIndex((n) => n + 1)
    energyToast.notify({
      type: 'info',
      priority: 'normal',
      title: sample.title,
      description: sample.description,
    })
  }

  function sendUrgentUpdate() {
    energyToast.notify({
      type: 'warning',
      priority: 'critical',
      title: 'Invoice overdue',
      description: 'Urgent billing notice · 30 min',
    })
  }

  function archiveWithUndo() {
    const seconds = Math.round(energyToast.undoWindowMs / 1000)
    energyToast.notify({
      type: 'success',
      undo: true,
      title: 'Archived 4 threads',
      description: `Undo stays open for ${seconds} s at ${def.label}.`,
      action: {
        label: 'Undo',
        onClick(id) {
          toastApi.update(id, {
            type: 'info',
            title: 'Restored 4 threads',
            description: 'Back in your inbox.',
            action: undefined,
            duration: 3200,
          })
        },
      },
    })
  }

  const autonomySummary = policy.autonomy.allowGeneratedContent
    ? `${Math.round(policy.autonomy.confidenceThreshold * 100)}% confidence · up to ${policy.autonomy.maxUnattendedSteps} chained steps`
    : policy.autonomy.confidenceThreshold === 1
      ? 'Standing templates only · 1 certain step'
      : `${Math.round(policy.autonomy.confidenceThreshold * 100)}% confidence · fixed templates · 1 step`

  return (
    <section
      aria-label={title}
      className={cn(
        'relative overflow-hidden rounded-window border border-line bg-canvas p-5 text-ink shadow-card',
        className,
      )}
    >
      {/* Header bar — EnergyDial and NotificationCenter stay exempt from dimming (Pattern P7). */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="m-0 text-heading leading-tight font-semibold tracking-tight text-ink">
              {title}
            </h2>
            <span className="rounded-chip bg-surface px-2 py-0.5 text-caption font-medium text-ink-2 tabular-nums shadow-hairline">
              {def.label} · {def.value}
            </span>
          </div>
          <p className="mt-1 mb-0 text-xs leading-body text-ink-2">{def.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <NotificationCenter
            notifications={allNotifications}
            label="Workspace inbox"
            onReadChange={(item, read) => {
              setInbox((current) =>
                current.map((entry) => (entry.id === item.id ? { ...entry, read } : entry)),
              )
            }}
            onDismiss={(item) => {
              energyToast.dismissDeferred(item.id)
              setInbox((current) => current.filter((entry) => entry.id !== item.id))
            }}
          />
          <EnergyDial align="end" />
        </div>
      </header>

      {/* Optional Pattern 10 check-in preview */}
      {previewCheckIn ? (
        <div className="mt-4">
          <EnergyCheckIn
            open
            message="You set your energy about 3 hours ago. Still feels right?"
            onConfirm={() => setPreviewCheckIn(false)}
            onChangeLevel={(next) => {
              setLevel(next, 'manual')
              setPreviewCheckIn(false)
            }}
            onDismiss={() => setPreviewCheckIn(false)}
          />
        </div>
      ) : null}

      {/* Live strategy readout strip */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-card border border-line bg-surface p-3.5">
          <div className="flex items-center justify-between text-caption text-ink-2">
            <span>Motion &amp; sensory</span>
            <SlidersHorizontal size={13} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <p className="mt-1.5 mb-0 text-label font-medium text-ink tabular-nums">
            {sensory.shouldCalmMotion
              ? 'Reduced motion active'
              : `Motion at ${Math.round(sensory.motionScale * 100)}%`}
          </p>
          <p className="mt-0.5 mb-0 text-xs leading-snug text-ink-2">
            {sensory.shouldCalmMotion
              ? 'Springs, blurs and toast countdowns pause via MotionConfig.'
              : sensory.allowDecorativeMotion
                ? 'Full Iris springs and transitions.'
                : 'Essential state transitions only.'}
          </p>
        </div>

        <div className="rounded-card border border-line bg-surface p-3.5">
          <div className="flex items-center justify-between text-caption text-ink-2">
            <span>Alerts &amp; undo</span>
            <Bell size={13} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <p className="mt-1.5 mb-0 text-label font-medium text-ink tabular-nums">
            Undo {Math.round(energyToast.undoWindowMs / 1000)} s · {energyToast.deferred.length}{' '}
            held
          </p>
          <p className="mt-0.5 mb-0 text-xs leading-snug text-ink-2">
            {energyToast.notificationConfig.priorityThreshold === 'none'
              ? 'All incoming alerts wait in the inbox.'
              : energyToast.notificationConfig.priorityThreshold === 'critical'
                ? 'Only urgent notices interrupt; normal alerts queue quietly.'
                : energyToast.notificationConfig.priorityThreshold === 'high'
                  ? 'Normal alerts defer to inbox; important ones batch.'
                  : 'All alerts arrive immediately.'}
          </p>
        </div>

        <div className="rounded-card border border-line bg-surface p-3.5">
          <div className="flex items-center justify-between text-caption text-ink-2">
            <span>Agent autonomy</span>
            <Sparkles size={13} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <p className="mt-1.5 mb-0 text-label font-medium text-ink tabular-nums">
            {policy.choices.maxChoices === null
              ? 'Full options'
              : policy.choices.maxChoices === 0
                ? 'Paused at Rest'
                : `Up to ${policy.choices.maxChoices} ${policy.choices.maxChoices === 1 ? 'choice' : 'choices'}`}
          </p>
          <p className="mt-0.5 mb-0 text-xs leading-snug text-ink-2">{autonomySummary}</p>
        </div>
      </div>

      {/* Main two-column workspace: interruption sandbox + energy-paced AI approval */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex flex-col justify-between gap-4 rounded-card border border-line bg-surface p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="m-0 text-label font-semibold text-ink">
                Interruption &amp; recovery sandbox
              </h3>
              <LevelBars
                value={Math.round(level / 25)}
                max={4}
                size="sm"
                tone={level === 0 ? 'neutral' : 'accent'}
                label="Workspace capacity"
                valueText={`${def.label} (${def.value})`}
              />
            </div>
            <p className="mt-1 mb-0 text-xs leading-body text-ink-2">
              Lower the dial and trigger an alert or reversible action. Normal updates hold in the
              inbox instead of interrupting, while Undo widens from 5 s to 20 s.
            </p>

            <div className="mt-3.5 flex flex-wrap gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={sendRoutineUpdate}>
                Send routine update
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={sendUrgentUpdate}>
                Send urgent alert
              </Button>
              <Button type="button" variant="primary" size="sm" onClick={archiveWithUndo}>
                Archive with Undo
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <span className="text-xs text-ink-2 tabular-nums">
              {energyToast.deferred.length === 0
                ? 'No updates held right now.'
                : `${energyToast.deferred.length} held ${energyToast.deferred.length === 1 ? 'update' : 'updates'} waiting in the inbox.`}
            </span>
            <div className="flex items-center gap-1.5">
              {energyToast.deferred.length > 0 ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => energyToast.flushDeferred()}
                >
                  Release held ({energyToast.deferred.length})
                </Button>
              ) : null}
              {level !== 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => setPreviewCheckIn((open) => !open)}
                >
                  {previewCheckIn ? 'Hide check-in' : 'Preview check-in'}
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {/* AI approval card paced by choiceBudgetStrategy & autonomyStrategy */}
        <div className="flex flex-col gap-2">
          {policy.isResting ? (
            <div className="flex h-full flex-col justify-between gap-4 rounded-card border border-line bg-surface p-4">
              <div>
                <p className="m-0 text-label font-semibold text-ink">Rest sanctuary active</p>
                <p className="mt-1.5 mb-0 text-xs leading-body text-ink-2">
                  No decisions are asked at Rest. Agent automation is limited to standing templates,
                  and incoming requests wait quietly in your inbox until you return.
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-line pt-3">
                <span className="text-caption text-ink-3">Override anytime</span>
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => setLevel(50, 'manual')}
                >
                  <RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" />
                  Return to Steady
                </Button>
              </div>
            </div>
          ) : (
            <>
              <ApprovalCard
                key={`${level}-${showAllChoices}`}
                questions={effectiveQuestions}
                autoAdvance={policy.autoAdvance}
                dismissible={false}
                className="w-full max-w-none"
              />
              {sliced.hiddenCount > 0 ? (
                <div className="flex items-center justify-between px-1 text-caption text-ink-2">
                  <span>
                    {showAllChoices
                      ? 'Showing all 5 options (override active).'
                      : `Showing ${sliced.visible.length} of ${firstQuestion.options.length} options for ${def.label}.`}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAllChoices((shown) => !shown)}
                    className="cursor-pointer rounded-chip font-medium text-accent-ink hover:underline"
                  >
                    {showAllChoices ? 'Use paced list' : `Show all ${firstQuestion.options.length}`}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>

      {/* Contained toast stack with visual timer bar (pauses automatically when MotionConfig reduces motion) */}
      <ToastStack contained position="bottom-left" timerBar hotkey={false} />
    </section>
  )
}

/**
 * Interactive capacity-aware workspace block demonstrating `IrisEnergyProvider`, `EnergyDial`,
 * `EnergyCheckIn`, `ToastStack` Undo scaling & alert deferral, `NotificationCenter` queuing, and
 * `ApprovalCard` choice-budget pacing working together.
 */
export function CapacityWorkspace({
  defaultLevel = 75,
  persist = false,
  title = 'Capacity-aware workspace',
  className,
}: CapacityWorkspaceProps) {
  return (
    <IrisEnergyProvider
      defaultLevel={defaultLevel}
      storageKey={persist ? 'iris-energy-state' : false}
      applyToDOM={persist}
      announceTransitions
      calmMotion
    >
      <ToastStackProvider duration={4500}>
        <WorkspaceInner title={title} className={className} />
      </ToastStackProvider>
    </IrisEnergyProvider>
  )
}

export default CapacityWorkspace
