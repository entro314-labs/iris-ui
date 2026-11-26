'use client'

import { X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'

import {
  getEnergyLevel,
  getEnergyLevels,
  useEnergyCheckIn,
  useOptionalEnergyLevel,
} from '@/lib/energy'
import type { EnergyLevel } from '@/lib/energy'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { LevelBars } from '@/registry/components/level-bars/level-bars'

export interface EnergyCheckInProps {
  /**
   * Controlled visibility. When omitted inside `<IrisEnergyProvider>`, follows the provider's
   * Pattern 10 staleness monitor automatically.
   */
  open?: boolean
  /** Custom check-in copy. Defaults to the staleness monitor message or a neutral prompt. */
  message?: string
  /** Current level when used standalone. Defaults to the provider's level or `75`. */
  level?: EnergyLevel
  /** Called when the person confirms their current level still fits. */
  onConfirm?: () => void
  /** Called when the person switches to a different level from the check-in. */
  onChangeLevel?: (next: EnergyLevel) => void
  /** Called when the person dismisses the check-in without changing their level. */
  onDismiss?: () => void
  /**
   * Rest (`0`) is a sanctuary state, so check-ins stay silent at Rest by default. Set to `true`
   * only when previewing the component explicitly.
   */
  allowAtRest?: boolean
  className?: string
}

const barsFor = (level: EnergyLevel) => Math.round(level / 25)
const enterEase = [...motionTokens.ease.enter] as [number, number, number, number]

/**
 * Gentle, dismissible staleness check-in (Kumbatio Pattern 10). Asks once after a reading has aged
 * past its level threshold whether it still feels right — never changes the level automatically,
 * never interrupts Rest, and carries `data-energy-exempt="true"`.
 */
export function EnergyCheckIn({
  open: controlledOpen,
  message: customMessage,
  level: controlledLevel,
  onConfirm,
  onChangeLevel,
  onDismiss,
  allowAtRest = false,
  className,
}: EnergyCheckInProps) {
  const provider = useOptionalEnergyLevel()
  const checkIn = useEnergyCheckIn()
  const reduce = !!useReducedMotion()

  const currentLevel: EnergyLevel = controlledLevel ?? provider?.[0] ?? 75
  const def = getEnergyLevel(currentLevel)
  const levels = getEnergyLevels()

  const isVisible =
    (controlledOpen !== undefined ? controlledOpen : checkIn.prompt !== null) &&
    (allowAtRest || currentLevel !== 0)

  const copy =
    customMessage ??
    checkIn.prompt?.message ??
    `Still at ${def.label} (${def.value})? Change it anytime, or keep going.`

  function handleConfirm() {
    if (onConfirm) onConfirm()
    else checkIn.confirmCurrent()
  }

  function handleChange(next: EnergyLevel) {
    if (onChangeLevel) onChangeLevel(next)
    else provider?.[1](next, 'manual')
    if (!onDismiss) checkIn.dismiss()
  }

  function handleDismiss() {
    if (onDismiss) onDismiss()
    else checkIn.dismiss()
  }

  return (
    <AnimatePresence initial={false}>
      {isVisible ? (
        <motion.aside
          role="region"
          aria-label="Energy check-in"
          data-energy-exempt="true"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={{ duration: motionTokens.duration.fast, ease: enterEase }}
          className={cn(
            'energy-exempt flex flex-col gap-3 rounded-card border border-line bg-surface p-4 text-ink shadow-card',
            className,
          )}
        >
          <div className="flex items-start gap-3">
            <span className="mt-1 shrink-0">
              <LevelBars
                value={barsFor(currentLevel)}
                max={4}
                size="sm"
                tone={currentLevel === 0 ? 'neutral' : 'accent'}
                label="Current energy"
                valueText={`${def.label} (${def.value})`}
              />
            </span>
            <div className="min-w-0 flex-1">
              <p className="m-0 text-sm leading-body font-medium text-ink">{copy}</p>
              <p className="mt-0.5 mb-0 text-xs leading-body text-ink-2">
                Currently {def.label} ({def.value}). Nothing changes unless you pick a new level.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              aria-label="Dismiss check-in"
              onClick={handleDismiss}
              className="-mt-1 -mr-1 shrink-0 text-ink-3"
            >
              <X size={15} strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" variant="primary" size="xs" onClick={handleConfirm}>
              Still feels right
            </Button>
            <div
              role="group"
              aria-label="Switch energy level"
              className="flex flex-wrap items-center gap-1"
            >
              {levels
                .filter((item) => item.value !== currentLevel)
                .map((item) => (
                  <Button
                    key={item.value}
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={() => handleChange(item.value)}
                    className="tabular-nums"
                  >
                    {item.label}
                  </Button>
                ))}
            </div>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  )
}

export default EnergyCheckIn
