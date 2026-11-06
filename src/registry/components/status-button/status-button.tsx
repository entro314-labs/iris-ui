'use client'

import { Check } from 'lucide-react'
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'

import { Button } from '@/registry/components/button/button'
import type { ButtonProps } from '@/registry/components/button/button'

export type ButtonStatus = 'idle' | 'loading' | 'success'

export interface StatusButtonProps extends Omit<ButtonProps, 'onClick' | 'children' | 'loading'> {
  children: ReactNode
  /**
   * Uncontrolled: the button loads while the returned promise is pending, then shows success. Leave
   * it out when a form owns the submission and sets `status`.
   */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void | Promise<void>
  /** Controlled status, for example derived from `useActionState`. */
  status?: ButtonStatus
  /** Called on every change, including the return to idle after `successDuration`. */
  onStatusChange?: (status: ButtonStatus) => void
  /**
   * Shown beside the check, such as "Sent" for a "Send" button. Without it the check stands alone
   * and reads "Done".
   */
  successLabel?: ReactNode
  /** Milliseconds the success state shows before the button returns to idle. */
  successDuration?: number
  /** Called when `onClick` rejects; the button returns to idle. Without it the error is rethrown. */
  onActionError?: (error: unknown) => void
}

/**
 * A `Button` that shows its own progress: a spinner while the work runs, then a check (with an
 * optional label) that returns to idle after a moment. Busy states keep focus and ignore presses.
 * The spinner and the label swap are Button's own.
 */
export function StatusButton({
  children,
  onClick,
  status: statusProp,
  onStatusChange,
  successLabel,
  successDuration = 1500,
  onActionError,
  ...props
}: StatusButtonProps) {
  const [own, setOwn] = useState<ButtonStatus>('idle')
  const status = statusProp ?? own
  const setStatus = (next: ButtonStatus) => {
    if (statusProp === undefined) setOwn(next)
    onStatusChange?.(next)
  }
  const settle = useEffectEvent(() => setStatus('idle'))
  const button = useRef<HTMLButtonElement>(null)
  /**
   * The width at the last press, held while busy so a shorter spinner or check never pulls the
   * layout around it.
   */
  const restWidth = useRef(0)
  const busy = status !== 'idle'

  useLayoutEffect(() => {
    const node = button.current
    if (node) node.style.minWidth = busy && restWidth.current ? `${restWidth.current}px` : ''
  }, [busy])

  useEffect(() => {
    if (status !== 'success') return
    const timer = window.setTimeout(settle, successDuration)
    return () => window.clearTimeout(timer)
  }, [status, successDuration])

  const handleClick = async (event: MouseEvent<HTMLButtonElement>) => {
    if (busy) {
      event.preventDefault()
      return
    }
    if (!onClick) return
    setStatus('loading')
    try {
      await onClick(event)
      setStatus('success')
    } catch (err) {
      setStatus('idle')
      if (onActionError) onActionError(err)
      else throw err
    }
  }

  return (
    <>
      <Button
        {...props}
        ref={button}
        data-status={status}
        loading={status === 'loading'}
        // Not disabled: a busy button keeps focus and its look, and presses are ignored until it is idle again.
        aria-disabled={busy || props['aria-disabled'] || undefined}
        onClick={(event) => {
          // Pressed while idle, including a form's implicit submission, which clicks its submit button.
          if (!busy) restWidth.current = event.currentTarget.offsetWidth
          void handleClick(event)
        }}
      >
        {status === 'success' ? (
          <>
            <Check size={16} strokeWidth={2} aria-hidden="true" />
            {successLabel ?? <span className="sr-only">Done</span>}
          </>
        ) : (
          children
        )}
      </Button>
      <output className="sr-only" aria-live="polite">
        {status === 'loading' ? 'Working' : status === 'success' ? (successLabel ?? 'Done') : ''}
      </output>
    </>
  )
}

export default StatusButton
