'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'

import { authErrorMessage } from '@/lib/auth-flow'
import { motionTokens } from '@/lib/motion-tokens'
import { Button } from '@/registry/components/button/button'
import { PasswordStrength } from '@/registry/components/password-strength/password-strength'
import type {
  PasswordRule,
  PasswordStrengthMessagesInput,
  PasswordStrengthResult,
} from '@/registry/components/password-strength/password-strength'

/** Every word the block draws or announces. */
export interface ResetPasswordLabels {
  /** The accessible name of the card. */
  region: string
  title: string
  intro: string
  password: string
  passwordMissing: string
  passwordShort: (minLength: number) => string
  submit: string
  /** `onSubmit` failed without a message of its own. */
  failed: string
  doneTitle: string
  doneIntro: string
  signIn: string
  expiredTitle: string
  expiredIntro: string
  backToSignIn: string
  saving: string
  signInHint: string
}

export const defaultResetPasswordLabels: ResetPasswordLabels = {
  region: 'Choose a new password',
  title: 'Choose a new password',
  intro: 'It replaces your old one everywhere you are signed in.',
  password: 'New password',
  passwordMissing: 'Enter a new password.',
  passwordShort: (minLength) => `Use at least ${minLength} characters.`,
  submit: 'Change password',
  failed: "We couldn't change your password. Try again.",
  doneTitle: 'Password changed',
  doneIntro: 'Sign in with your new password.',
  signIn: 'Sign in',
  expiredTitle: 'This link has expired',
  expiredIntro: 'Reset links work once, and only for a short time. Ask for a new one from sign in.',
  backToSignIn: 'Back to sign in',
  saving: 'Changing your password',
  signInHint: 'Sign in opens in your app',
}

export interface ResetPasswordProps {
  /**
   * Store the new password. Throw an `Error` to show its message, as `@/lib/auth-flow` handlers do.
   * Without it the block simulates the change.
   */
  onSubmit?: (password: string) => Promise<void>
  /** The link that opened the page no longer works: say so, with the way to a new one. */
  expired?: boolean
  /**
   * Open your sign in, once the password is changed or to ask for a new link. Without it the
   * buttons only announce themselves.
   */
  onSignIn?: () => void
  /** The shortest password the form accepts. */
  minLength?: number
  /**
   * The strength meter's rules: other requirements, or the built-in ones with translated labels
   * (`createPasswordRules`).
   */
  strengthRules?: PasswordRule[]
  /** The strength meter's words, translated or reworded. */
  strengthMessages?: PasswordStrengthMessagesInput
  /** Replace any of the block's words. */
  labels?: Partial<ResetPasswordLabels>
}

type View = 'form' | 'done' | 'expired'

const headingClass =
  'mb-6 grid gap-2 [&_h2]:m-0 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:leading-display [&_h2]:font-normal [&_h2]:tracking-display [&_h2]:text-balance [&_h2]:[outline:none] @max-[380px]/reset:[&_h2]:text-2xl [&_p]:m-0 [&_p]:text-sm [&_p]:leading-body [&_p]:text-pretty [&_p]:text-ink-2'

export function ResetPassword({
  onSubmit,
  expired = false,
  onSignIn,
  minLength = 8,
  strengthRules,
  strengthMessages,
  labels: labelOverrides,
}: ResetPasswordProps) {
  const labels = { ...defaultResetPasswordLabels, ...labelOverrides }
  const reduce = !!useReducedMotion()
  const inputRef = useRef<HTMLInputElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const timer = useRef(0)
  const [done, setDone] = useState(false)
  const [password, setPassword] = useState('')
  const [strength, setStrength] = useState<PasswordStrengthResult | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const view: View = expired ? 'expired' : done ? 'done' : 'form'

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (done) headingRef.current?.focus()
  }, [done])

  function refuse(message: string) {
    setBusy(false)
    setError(message)
    setStatus(message)
    inputRef.current?.focus()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (!password) {
      refuse(labels.passwordMissing)
      return
    }
    if (strength?.short) {
      refuse(labels.passwordShort(minLength))
      return
    }
    setBusy(true)
    setError('')
    setStatus(labels.saving)
    const changed = () => {
      setBusy(false)
      setDone(true)
      setStatus(labels.doneTitle)
    }
    if (!onSubmit) {
      timer.current = window.setTimeout(changed, 700)
      return
    }
    onSubmit(password).then(changed, (err: unknown) => refuse(authErrorMessage(err, labels.failed)))
  }

  const openSignIn = () => (onSignIn ? onSignIn() : setStatus(labels.signInHint))
  const swap = {
    initial: reduce
      ? { opacity: 0 }
      : { opacity: 0, y: 8, filter: `blur(${motionTokens.blur.soft}px)` },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: reduce
      ? { duration: motionTokens.duration.instant }
      : { duration: motionTokens.duration.standard, ease: motionTokens.ease.enter },
  }

  return (
    <section
      className="@container/reset w-[min(100%,432px)] min-w-0 overflow-hidden rounded-surface border border-line bg-surface font-body tracking-body text-ink [@media(max-width:480px)]:rounded-panel"
      aria-label={labels.region}
    >
      {/* The padding sits inside the container, so the 380 px steps measure the whole card. */}
      <div className="p-8 @max-[380px]/reset:px-5 @max-[380px]/reset:py-6">
        <AnimatePresence mode="popLayout" initial={false}>
          {view === 'form' ? (
            <motion.div key="form" {...swap}>
              <div className={headingClass}>
                <h2>{labels.title}</h2>
                <p>{labels.intro}</p>
              </div>
              <form className="grid gap-4" onSubmit={submit} noValidate>
                <PasswordStrength
                  ref={inputRef}
                  label={labels.password}
                  name="password"
                  autoComplete="new-password"
                  value={password}
                  shortLength={minLength}
                  rules={strengthRules}
                  messages={strengthMessages}
                  error={error}
                  readOnly={busy}
                  onValueChange={(value, next) => {
                    setPassword(value)
                    setStrength(next)
                    if (error) setError('')
                  }}
                />
                <Button type="submit" className="w-full" loading={busy}>
                  {labels.submit}
                </Button>
              </form>
            </motion.div>
          ) : (
            <motion.div key={view} {...swap}>
              <div className={headingClass}>
                <h2 ref={headingRef} tabIndex={-1}>
                  {view === 'done' ? labels.doneTitle : labels.expiredTitle}
                </h2>
                <p>{view === 'done' ? labels.doneIntro : labels.expiredIntro}</p>
              </div>
              <Button
                type="button"
                variant={view === 'done' ? 'primary' : 'secondary'}
                className="w-full"
                onClick={openSignIn}
              >
                {view === 'done' ? labels.signIn : labels.backToSignIn}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <output className="sr-only" aria-live="polite">
        {status}
      </output>
    </section>
  )
}

export default ResetPassword
