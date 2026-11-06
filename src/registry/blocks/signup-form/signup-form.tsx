'use client'

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import type { Transition, Variants } from 'motion/react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { Checkbox } from '@/registry/components/checkbox/checkbox'
import { Input } from '@/registry/components/input/input'
import { PasswordField } from '@/registry/components/password-field/password-field'

export interface SignupDetails {
  name: string
  email: string
  password: string
  productUpdates: boolean
}

type Provider = 'Google' | 'Apple' | 'GitHub'

export interface SignupFormProps {
  /** Receives the details once every field is valid. Throw to show a submit error. */
  onSubmit?: (details: SignupDetails) => void | Promise<void>
  /** An error from your API, shown above the submit button. */
  serverError?: string | null
  /** Called when someone picks a single sign-on provider. The preview simulates the redirect. */
  onProvider?: (provider: Provider) => void
}

type Field = 'name' | 'email' | 'password'
type Step = 'form' | 'done'
interface StepCustom {
  direction: number
  reduce: boolean
}

/* Shared class strings. Container steps follow the `signup` container at 380 px. */
const stepClass = 'grid min-w-0 p-8 @max-[380px]/signup:px-5 @max-[380px]/signup:py-6'
const headingClass =
  'mb-6 grid gap-2 [&_h2]:m-0 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:leading-display [&_h2]:font-normal [&_h2]:tracking-display [&_h2]:text-balance [&_h2]:[outline:none] @max-[380px]/signup:[&_h2]:text-2xl [&_p]:m-0 [&_p]:text-sm [&_p]:leading-body [&_p]:text-pretty [&_p]:text-ink-2'
const textButtonClass =
  'cursor-pointer p-0 text-ink-2 underline decoration-line-strong underline-offset-3 transition-[color,text-decoration-color] duration-fast ease-standard hover:text-ink hover:decoration-current motion-reduce:transition-none'
/** Lit meter bars take the tone of the score: weak red, fair orange, good accent, strong green. */
const meterTone: Partial<Record<number, string>> = { 1: 'bg-red', 2: 'bg-orange', 4: 'bg-green' }

const providers: Provider[] = ['Google', 'Apple', 'GitHub']
/**
 * The official four-colour Google "G"; Apple and GitHub ship monochrome marks, drawn in
 * currentColor.
 */
function GoogleLogo() {
  return (
    <svg className="flex-none" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  )
}
const monoMarks: Record<Exclude<Provider, 'Google'>, string> = {
  Apple:
    'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701',
  GitHub:
    'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
}

function getErrors(name: string, email: string, password: string) {
  return {
    name: name.trim().length < 2 ? 'Enter your full name.' : '',
    email: !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())
      ? 'Enter a full address, like name@example.com.'
      : '',
    password: password.length < 8 ? 'Use at least 8 characters.' : '',
  }
}

function passwordScore(password: string) {
  if (!password) return 0
  return [
    password.length >= 8,
    password.length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d|[^\w\s]/.test(password),
  ].filter(Boolean).length
}
const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong']

/** Steps cross over sideways out of a small blur; going back, they return from the other side. */
const stepMotion: Variants = {
  enter: ({ direction, reduce }: StepCustom) =>
    reduce
      ? { opacity: 0 }
      : { opacity: 0, x: direction * 24, filter: `blur(${motionTokens.blur.soft}px)` },
  center: ({ reduce }: StepCustom) => ({
    opacity: 1,
    x: 0,
    filter: 'blur(0px)',
    transition: reduce
      ? { duration: motionTokens.duration.instant }
      : {
          x: motionTokens.spring.smooth,
          opacity: {
            duration: motionTokens.duration.standard,
            ease: motionTokens.ease.enter,
            delay: 0.05,
          },
          filter: { duration: motionTokens.duration.standard, ease: motionTokens.ease.enter },
        },
  }),
  exit: ({ direction, reduce }: StepCustom) =>
    reduce
      ? { opacity: 0, transition: { duration: 0 } }
      : {
          opacity: 0,
          x: direction * -16,
          filter: `blur(${motionTokens.blur.soft}px)`,
          transition: {
            x: motionTokens.spring.smooth,
            opacity: { duration: motionTokens.duration.exit, ease: motionTokens.ease.standard },
            filter: { duration: motionTokens.duration.exit },
          },
        },
}
const swap = (reduce: boolean) => ({
  initial: reduce
    ? { opacity: 0 }
    : { opacity: 0, y: 6, filter: `blur(${motionTokens.blur.soft}px)` },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: reduce
    ? { opacity: 0, transition: { duration: 0 } }
    : {
        opacity: 0,
        y: -4,
        filter: `blur(${motionTokens.blur.subtle}px)`,
        transition: { duration: motionTokens.duration.fast },
      },
  transition: (reduce
    ? { duration: motionTokens.duration.instant }
    : { duration: motionTokens.duration.standard, ease: motionTokens.ease.enter }) as Transition,
})

/**
 * The card follows its content on a spring only while the step changes; otherwise it stays auto, so
 * field messages open without lag.
 */
function useStepHeight(step: Step, reduce: boolean) {
  const track = useRef<HTMLDivElement>(null)
  const height = useMotionValue<number | 'auto'>('auto')
  const measured = useRef(0)
  const gliding = useRef(false)
  const lastStep = useRef(step)
  const glide = useCallback(
    (to: number) => {
      gliding.current = true
      animate(height, to, {
        ...motionTokens.spring.smooth,
        onComplete: () => {
          gliding.current = false
          height.jump('auto')
        },
      })
    },
    [height],
  )
  useEffect(() => {
    const node = track.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      measured.current = entry.borderBoxSize?.[0]?.blockSize ?? node.offsetHeight
      if (gliding.current) glide(measured.current)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [glide])
  useLayoutEffect(() => {
    if (lastStep.current === step) return
    lastStep.current = step
    const current = height.get()
    const from = typeof current === 'number' ? current : measured.current
    const to = track.current?.offsetHeight ?? 0
    if (reduce || !from || !to) {
      gliding.current = false
      height.jump('auto')
      return
    }
    if (current === 'auto') height.jump(from)
    glide(to)
  }, [step, reduce, height, glide])
  return { track, height }
}

export function SignupForm({ onSubmit, serverError, onProvider }: SignupFormProps) {
  const reduce = !!useReducedMotion()
  const feedbackId = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const doneRef = useRef<HTMLHeadingElement>(null)
  const timers = useRef<number[]>([])
  const [step, setStep] = useState<Step>('form')
  const [direction, setDirection] = useState(1)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [productUpdates, setProductUpdates] = useState(false)
  const [touched, setTouched] = useState<Record<Field, boolean>>({
    name: false,
    email: false,
    password: false,
  })
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState<null | 'form' | Provider>(null)
  const [method, setMethod] = useState<'Email' | Provider>('Email')
  const [submitError, setSubmitError] = useState('')
  const [status, setStatus] = useState('')
  const { track, height } = useStepHeight(step, reduce)
  const errors = getErrors(name, email, password)
  const score = passwordScore(password)
  const visibleError = (field: Field) => (touched[field] || submitted ? errors[field] : '')
  const passwordError = visibleError('password')
  const custom: StepCustom = { direction, reduce }
  const shownError = submitError || serverError || ''
  const feedback = passwordError
    ? { key: 'error', text: passwordError }
    : password
      ? { key: `s${score}`, text: `${strengthLabel[Math.max(score, 1)]} password` }
      : { key: 'hint', text: 'Use 8 or more characters.' }

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(window.clearTimeout)
  }, [])
  useEffect(() => {
    if (step === 'done') doneRef.current?.focus()
  }, [step])

  function markTouched(field: Field) {
    setTouched((current) => ({ ...current, [field]: true }))
  }

  function finish(how: 'Email' | Provider) {
    setBusy(null)
    setMethod(how)
    setDirection(1)
    setStep('done')
    setStatus(`Account created with ${how === 'Email' ? 'your email' : how}`)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setSubmitted(true)
    setSubmitError('')
    const nextErrors = getErrors(name, email, password)
    const firstInvalid = (Object.keys(nextErrors) as Field[]).find((field) => nextErrors[field])
    if (firstInvalid) {
      ;({ name: nameRef, email: emailRef, password: passwordRef })[firstInvalid].current?.focus()
      return
    }
    setBusy('form')
    setStatus('Creating your account')
    try {
      await Promise.all([
        onSubmit?.({ name: name.trim(), email: email.trim(), password, productUpdates }),
        new Promise((resolve) => window.setTimeout(resolve, 700)),
      ])
      finish('Email')
    } catch (err) {
      setBusy(null)
      setSubmitError(
        err instanceof Error && err.message
          ? err.message
          : "We couldn't create your account. Try again.",
      )
      setStatus('Account not created')
    }
  }

  function continueWith(provider: Provider) {
    if (busy) return
    setBusy(provider)
    setStatus(`Opening ${provider}`)
    onProvider?.(provider)
    timers.current.push(
      window.setTimeout(() => {
        if (!name.trim()) setName('Dafni Rokka')
        if (!email.trim()) setEmail('dafni@mail.example')
        finish(provider)
      }, 900),
    )
  }

  function reset() {
    setName('')
    setEmail('')
    setPassword('')
    setProductUpdates(false)
    setTouched({ name: false, email: false, password: false })
    setSubmitted(false)
    setSubmitError('')
    setDirection(-1)
    setStep('form')
    setStatus('Start again with new details')
    timers.current.push(window.setTimeout(() => nameRef.current?.focus(), 60))
  }

  const firstName = name.trim().split(/\s+/)[0] || 'there'

  return (
    <section
      className="@container/signup w-[min(100%,432px)] min-w-0 overflow-hidden rounded-surface border border-line bg-surface font-body tracking-body text-ink [@media(max-width:480px)]:rounded-panel"
      aria-label="Create a MyRoomie account"
    >
      <motion.div className="overflow-hidden" style={{ height }}>
        <div ref={track} className="relative">
          <AnimatePresence mode="popLayout" initial={false} custom={custom}>
            {step === 'form' ? (
              <motion.div
                key="form"
                className={stepClass}
                custom={custom}
                variants={stepMotion}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <div className={headingClass}>
                  <h2>Create your account</h2>
                  <p>Find a room or a flatmate. You can set up your profile after.</p>
                </div>
                <fieldset className="grid min-w-0 grid-cols-3 gap-2" aria-label="Sign up with">
                  {providers.map((provider) => (
                    <Button
                      key={provider}
                      type="button"
                      variant="secondary"
                      className="min-w-0 px-2 @max-[380px]/signup:gap-1.5 @max-[380px]/signup:text-xs"
                      aria-label={`Sign up with ${provider}`}
                      loading={busy === provider}
                      aria-disabled={(!!busy && busy !== provider) || undefined}
                      onClick={() => continueWith(provider)}
                    >
                      {provider === 'Google' ? (
                        <GoogleLogo />
                      ) : (
                        <svg
                          className="flex-none"
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d={monoMarks[provider]} />
                        </svg>
                      )}
                      {provider}
                    </Button>
                  ))}
                </fieldset>
                <div className="mx-0 my-5 flex items-center gap-3 text-xs/none text-ink-3 before:h-px before:flex-1 before:bg-line before:content-[''] after:h-px after:flex-1 after:bg-line after:content-['']">
                  or
                </div>
                <form
                  onSubmit={(event) => {
                    void submit(event)
                  }}
                  noValidate
                  className="grid gap-4"
                >
                  <Input
                    ref={nameRef}
                    label="Full name"
                    name="name"
                    autoComplete="name"
                    placeholder="Dafni Rokka"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    onBlur={() => {
                      if (name) markTouched('name')
                    }}
                    error={visibleError('name')}
                    readOnly={!!busy}
                  />
                  <Input
                    ref={emailRef}
                    label="Email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="name@example.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    onBlur={() => {
                      if (email) markTouched('email')
                    }}
                    error={visibleError('email')}
                    readOnly={!!busy}
                  />
                  <div className="grid min-w-0">
                    <PasswordField
                      ref={passwordRef}
                      label="Password"
                      name="password"
                      autoComplete="new-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      onBlur={() => {
                        if (password) markTouched('password')
                      }}
                      aria-invalid={passwordError ? true : undefined}
                      aria-describedby={feedbackId}
                      readOnly={!!busy}
                    />
                    <div className="mt-2 flex min-h-[18px] items-center justify-between gap-3 text-xs leading-body">
                      <span
                        id={feedbackId}
                        className={cn(
                          'relative min-w-0 flex-1 *:block',
                          passwordError ? 'text-red' : 'text-ink-3',
                        )}
                        data-error={passwordError ? true : undefined}
                        role={passwordError ? 'alert' : undefined}
                      >
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.span key={feedback.key} {...swap(reduce)}>
                            {feedback.text}
                          </motion.span>
                        </AnimatePresence>
                      </span>
                      <span
                        className="flex flex-none gap-[3px]"
                        data-level={score}
                        aria-hidden="true"
                      >
                        {[1, 2, 3, 4].map((bar) => (
                          <span
                            key={bar}
                            className={cn(
                              'h-[3px] w-5 rounded-full transition-[background-color] duration-fast ease-standard motion-reduce:transition-none @max-[380px]/signup:w-3.5',
                              bar <= score ? (meterTone[score] ?? 'bg-accent') : 'bg-line',
                            )}
                            data-on={bar <= score || undefined}
                          />
                        ))}
                      </span>
                    </div>
                  </div>
                  <div className="-my-2 mr-0 ml-[calc((var(--control-height-md)_-_18px)/-2)]">
                    <Checkbox
                      label="Email me product updates"
                      checked={productUpdates}
                      onCheckedChange={(checked) => setProductUpdates(checked === true)}
                      disabled={!!busy}
                    />
                  </div>
                  <AnimatePresence initial={false}>
                    {shownError && (
                      <motion.div
                        key="error"
                        className="overflow-hidden"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={
                          reduce
                            ? { duration: 0 }
                            : {
                                height: motionTokens.spring.smooth,
                                opacity: { duration: motionTokens.duration.fast },
                              }
                        }
                      >
                        <p className="m-0 text-xs leading-body text-red" role="alert">
                          {shownError}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <Button className="w-full" type="submit" loading={busy === 'form'}>
                    Create account
                  </Button>
                </form>
                <p className="mx-0 mt-4 mb-0 text-xs leading-body text-pretty text-ink-3">
                  By creating an account you agree to the{' '}
                  <button
                    type="button"
                    className={textButtonClass}
                    onClick={() => setStatus('Terms open in your app')}
                  >
                    Terms
                  </button>{' '}
                  and{' '}
                  <button
                    type="button"
                    className={textButtonClass}
                    onClick={() => setStatus('Privacy policy opens in your app')}
                  >
                    Privacy policy
                  </button>
                  .
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="done"
                className={stepClass}
                custom={custom}
                variants={stepMotion}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <svg
                  className="mb-6 block size-12 overflow-visible text-green"
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                >
                  <g transform="rotate(-90 24 24)">
                    <motion.circle
                      cx="24"
                      cy="24"
                      r="22.25"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{
                        pathLength: {
                          duration: motionTokens.duration.considered,
                          ease: motionTokens.ease.inOut,
                          delay: 0.16,
                        },
                        opacity: { duration: motionTokens.duration.instant, delay: 0.16 },
                      }}
                    />
                  </g>
                  <motion.path
                    d="M15.5 24.5l5.5 5.5 11.5-12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{
                      pathLength: {
                        duration: motionTokens.duration.standard + 0.08,
                        ease: motionTokens.ease.enter,
                        delay: 0.5,
                      },
                      opacity: { duration: motionTokens.duration.instant, delay: 0.5 },
                    }}
                  />
                </svg>
                <div className={headingClass}>
                  <h2 ref={doneRef} tabIndex={-1}>
                    Welcome, {firstName}
                  </h2>
                  <p>
                    Your account is ready. We sent a confirmation to{' '}
                    <span className="[overflow-wrap:anywhere] text-ink">{email.trim()}</span>.
                  </p>
                </div>
                <dl className="mx-0 mt-0 mb-6 grid border-t border-line p-0 [&_dd]:m-0 [&_dd]:text-right [&_div]:flex [&_div]:justify-between [&_div]:gap-4 [&_div]:border-b [&_div]:border-line [&_div]:py-3 [&_div]:text-sm [&_div]:leading-body [&_dt]:text-ink-2">
                  <div>
                    <dt>Signed up with</dt>
                    <dd>{method}</dd>
                  </div>
                  <div>
                    <dt>Product updates</dt>
                    <dd>{productUpdates ? 'On' : 'Off'}</dd>
                  </div>
                </dl>
                <Button type="button" variant="secondary" className="w-full" onClick={reset}>
                  Start over
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>

      <footer className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-8 py-3 text-xs leading-body text-ink-3 @max-[380px]/signup:px-5">
        <output className="sr-only" aria-live="polite">
          {status}
        </output>
        <span
          className="relative block min-w-0 flex-[1_1_12rem] *:block *:overflow-hidden *:text-ellipsis *:whitespace-nowrap"
          aria-hidden="true"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={status} {...swap(reduce)}>
              {status}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className="whitespace-nowrap text-ink-2">
          Have an account?{' '}
          <button
            type="button"
            className={cn(textButtonClass, 'font-medium text-ink decoration-transparent')}
            onClick={() => setStatus('Sign in opens in your app')}
          >
            Sign in
          </button>
        </span>
      </footer>
    </section>
  )
}

export default SignupForm
