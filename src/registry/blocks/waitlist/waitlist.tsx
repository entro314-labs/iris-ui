'use client'

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'

import { authErrorMessage } from '@/lib/auth-flow'
import { motionTokens } from '@/lib/motion-tokens'
import { Button } from '@/registry/components/button/button'
import { Input } from '@/registry/components/input/input'

/** Every word the block draws or announces. */
export interface WaitlistLabels {
  /** The accessible name of the card. */
  region: string
  title: string
  intro: string
  email: string
  emailPlaceholder: string
  emailMissing: string
  emailInvalid: string
  submit: string
  /** `onJoin` failed without a message of its own. */
  failed: string
  doneTitle: string
  /** The line under the confirmation, with the address that joined. */
  doneIntro: (email: string) => string
  /** The words before the sign-in link. */
  signInPrompt: string
  signIn: string
  joining: string
}

export const defaultWaitlistLabels: WaitlistLabels = {
  region: 'Join the waitlist',
  title: 'Join the waitlist',
  intro: 'Leave your email and we will send an invitation when a place opens.',
  email: 'Email',
  emailPlaceholder: 'you@example.com',
  emailMissing: 'Enter your email.',
  emailInvalid: 'Enter a full email address.',
  submit: 'Join the waitlist',
  failed: "We couldn't add you to the list. Try again.",
  doneTitle: 'You are on the list',
  doneIntro: (email) => `We will write to ${email} when your invitation is ready.`,
  signInPrompt: 'Already have an account?',
  signIn: 'Sign in',
  joining: 'Adding you to the list',
}

export interface WaitlistProps {
  /**
   * Add the address to your list. Throw an `Error` to show its message, as `@/lib/auth-flow`
   * handlers do. Without it the block simulates the request.
   */
  onJoin?: (email: string) => Promise<void>
  /** Open your sign in. Adds the line that offers it, for people who already have an account. */
  onSignIn?: () => void
  /** Replace any of the block's words. */
  labels?: Partial<WaitlistLabels>
}

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())

const headingClass =
  'mb-6 grid gap-2 [&_h2]:m-0 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:leading-display [&_h2]:font-normal [&_h2]:tracking-display [&_h2]:text-balance [&_h2]:[outline:none] @max-[380px]/waitlist:[&_h2]:text-2xl [&_p]:m-0 [&_p]:text-sm [&_p]:leading-body [&_p]:text-pretty [&_p]:text-ink-2'
const textButtonClass =
  'cursor-pointer rounded-chip p-0 font-medium text-ink underline decoration-line-strong underline-offset-3 transition-[text-decoration-color] duration-fast ease-standard hover:decoration-current motion-reduce:transition-none'

export function Waitlist({ onJoin, onSignIn, labels: labelOverrides }: WaitlistProps) {
  const labels = { ...defaultWaitlistLabels, ...labelOverrides }
  const reduce = !!useReducedMotion()
  const inputRef = useRef<HTMLInputElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const timer = useRef(0)
  const [email, setEmail] = useState('')
  const [joined, setJoined] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')

  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    if (joined) headingRef.current?.focus()
  }, [joined])

  function refuse(message: string) {
    setBusy(false)
    setError(message)
    setStatus(message)
    inputRef.current?.focus()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const address = email.trim()
    if (!address) {
      refuse(labels.emailMissing)
      return
    }
    if (!isEmail(address)) {
      refuse(labels.emailInvalid)
      return
    }
    setBusy(true)
    setError('')
    setStatus(labels.joining)
    const added = () => {
      setBusy(false)
      setJoined(address)
      setStatus(labels.doneTitle)
    }
    if (!onJoin) {
      timer.current = window.setTimeout(added, 700)
      return
    }
    onJoin(address).then(added, (err: unknown) => refuse(authErrorMessage(err, labels.failed)))
  }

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
      className="@container/waitlist w-[min(100%,432px)] min-w-0 overflow-hidden rounded-surface border border-line bg-surface font-body tracking-body text-ink [@media(max-width:480px)]:rounded-panel"
      aria-label={labels.region}
    >
      {/* The padding sits inside the container, so the 380 px steps measure the whole card. */}
      <div className="p-8 @max-[380px]/waitlist:px-5 @max-[380px]/waitlist:py-6">
        <AnimatePresence mode="popLayout" initial={false}>
          {joined ? (
            <motion.div key="done" {...swap}>
              <div className={`${headingClass} mb-0`}>
                <h2 ref={headingRef} tabIndex={-1}>
                  {labels.doneTitle}
                </h2>
                <p>{labels.doneIntro(joined)}</p>
              </div>
            </motion.div>
          ) : (
            <motion.div key="form" {...swap}>
              <div className={headingClass}>
                <h2>{labels.title}</h2>
                <p>{labels.intro}</p>
              </div>
              <form className="grid gap-4" onSubmit={submit} noValidate>
                <Input
                  ref={inputRef}
                  label={labels.email}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder={labels.emailPlaceholder}
                  value={email}
                  readOnly={busy}
                  error={error}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (error) setError('')
                  }}
                />
                <Button type="submit" className="w-full" loading={busy}>
                  {labels.submit}
                </Button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
        {onSignIn && (
          <p className="m-0 mt-6 text-sm leading-body text-ink-2">
            {labels.signInPrompt}{' '}
            <button type="button" className={textButtonClass} onClick={onSignIn}>
              {labels.signIn}
            </button>
          </p>
        )}
      </div>
      <output className="sr-only" aria-live="polite">
        {status}
      </output>
    </section>
  )
}

export default Waitlist
