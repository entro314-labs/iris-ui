'use client'

import { KeyRound } from 'lucide-react'
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from 'motion/react'
import type { Transition, Variants } from 'motion/react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'

import { isEmail, ProviderMark, authErrorMessage } from '@/lib/auth-flow'
import type { AuthProvider, SignUpResult } from '@/lib/auth-flow'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { Checkbox } from '@/registry/components/checkbox/checkbox'
import { Input } from '@/registry/components/input/input'
import { OtpInput } from '@/registry/components/otp-input/otp-input'
import { PasswordField } from '@/registry/components/password-field/password-field'

export interface SignupDetails {
  name: string
  email: string
  /** Empty with `credential: 'passkey'`, where the form asks for none. */
  password: string
  productUpdates: boolean
}

/** Every word the block draws or announces. */
export interface SignupFormLabels {
  /** The accessible name of the card. */
  region: string
  title: string
  intro: string
  signUpWith: string
  signUpWithProvider: (provider: string) => string
  or: string
  name: string
  namePlaceholder: string
  nameMissing: string
  email: string
  emailPlaceholder: string
  emailInvalid: string
  password: string
  passwordHint: string
  passwordShort: string
  /** Weak, fair, good, strong: the words beside the meter. */
  strength: [string, string, string, string]
  productUpdates: string
  submit: string
  /** `onSubmit` failed without a message of its own. */
  failed: string
  /**
   * The words around the two links: "By creating an account you agree to the Terms and Privacy
   * policy."
   */
  agreeBefore: string
  terms: string
  agreeAnd: string
  privacy: string
  agreeAfter: string
  confirmTitle: string
  confirmLink: (address: string) => string
  confirmCode: (address: string) => string
  code: string
  codeIncomplete: string
  codeMismatch: string
  verify: string
  resend: string
  differentEmail: string
  welcome: (firstName: string) => string
  /** The name in the welcome when the form holds none. */
  there: string
  /** The words around the address on the last step. */
  readyBefore: string
  readyAfter: string
  signedUpWith: string
  methodEmail: string
  productUpdatesRow: string
  on: string
  off: string
  startOver: string
  haveAccount: string
  signIn: string
  creating: string
  notCreated: string
  opening: (provider: string) => string
  created: (how: string) => string
  /** How the email form reads inside `created`. */
  yourEmail: string
  confirmUnavailable: string
  confirmNeeded: string
  checkingCode: string
  sentAgain: string
  startAgain: string
  termsHint: string
  privacyHint: string
  signInHint: string
  /** The names of the button that shows and hides the password. */
  showPassword: string
  hidePassword: string
  /** The step that offers a passkey, with `credential: 'passkey'`. */
  passkeyTitle: string
  passkeyIntro: string
  createPasskey: string
  passkeyLater: string
  /** `onCreatePasskey` failed without a message of its own. */
  passkeyFailed: string
  creatingPasskey: string
  /** The row of the last step, and its two answers. */
  passkeyRow: string
  passkeyAdded: string
  passkeySkipped: string
}

export const defaultSignupFormLabels: SignupFormLabels = {
  region: 'Create an account',
  title: 'Create your account',
  intro: 'Enter your details to get started.',
  signUpWith: 'Sign up with',
  signUpWithProvider: (provider) => `Sign up with ${provider}`,
  or: 'or',
  name: 'Full name',
  namePlaceholder: 'Dafni Rokka',
  nameMissing: 'Enter your full name.',
  email: 'Email',
  emailPlaceholder: 'name@example.com',
  emailInvalid: 'Enter a full address, like name@example.com.',
  password: 'Password',
  passwordHint: 'Use 8 or more characters.',
  passwordShort: 'Use at least 8 characters.',
  strength: ['Weak password', 'Fair password', 'Good password', 'Strong password'],
  productUpdates: 'Email me product updates',
  submit: 'Create account',
  failed: "We couldn't create your account. Try again.",
  agreeBefore: 'By creating an account you agree to the',
  terms: 'Terms',
  agreeAnd: 'and',
  privacy: 'Privacy policy',
  agreeAfter: '.',
  confirmTitle: 'Confirm your email',
  confirmLink: (address) =>
    `We sent a link to ${address}. Open it to finish creating your account.`,
  confirmCode: (address) => `Enter the 6 digit code we sent to ${address}.`,
  code: 'Verification code',
  codeIncomplete: 'Enter all 6 digits.',
  codeMismatch: "That code didn't match. Check the latest email and try again.",
  verify: 'Verify',
  resend: 'Send it again',
  differentEmail: 'Use a different email',
  welcome: (firstName) => `Welcome, ${firstName}`,
  there: 'there',
  readyBefore: 'Your account is ready. We sent a confirmation to',
  readyAfter: '.',
  signedUpWith: 'Signed up with',
  methodEmail: 'Email',
  productUpdatesRow: 'Product updates',
  on: 'On',
  off: 'Off',
  startOver: 'Start over',
  haveAccount: 'Have an account?',
  signIn: 'Sign in',
  creating: 'Creating your account',
  notCreated: 'Account not created',
  opening: (provider) => `Opening ${provider}`,
  created: (how) => `Account created with ${how}`,
  yourEmail: 'your email',
  confirmUnavailable:
    'Email verification is unavailable here. Contact support to finish signing up.',
  confirmNeeded: 'Confirm your email',
  checkingCode: 'Checking code',
  sentAgain: 'Sent again',
  startAgain: 'Start again with new details',
  termsHint: 'Terms open in your app',
  privacyHint: 'Privacy policy opens in your app',
  signInHint: 'Sign in opens in your app',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  passkeyTitle: 'Add a passkey',
  passkeyIntro:
    'Sign in with your fingerprint, your face or your screen lock. Without a passkey you sign in with a code we email you.',
  createPasskey: 'Create a passkey',
  passkeyLater: 'Not now',
  passkeyFailed: "We couldn't create a passkey. Try again, or leave it for now.",
  creatingPasskey: 'Waiting for your passkey',
  passkeyRow: 'Passkey',
  passkeyAdded: 'Added',
  passkeySkipped: 'Not added',
}

/**
 * Sample copy for the simulation, laid over the defaults until a handler is passed. The defaults
 * stay neutral, so a block that runs real auth names no sample product.
 */
const sampleSignupFormLabels: Partial<SignupFormLabels> = {
  region: 'Create a MyRoomie account',
  intro: 'Find a room or a flatmate. You can set up your profile after.',
}

/**
 * Without `onSubmit` or `onProvider` the block is a simulation. With one it runs your auth, and
 * offers single sign-on only when `onProvider` is there. Handlers follow `@/lib/auth-flow`: throw
 * an `Error` to show its message.
 */
export interface SignupFormProps {
  /**
   * Create the account with the details, once every field is valid. Answer `{ confirmEmail }` when
   * the address has to be confirmed before the account is ready.
   */
  onSubmit?: (details: SignupDetails) => void | Promise<SignUpResult>
  /** An error from your API, shown above the submit button. */
  serverError?: string | null
  /**
   * The address the form starts with: the one an invitation was sent to, for the page its link
   * opens. The person can still change it.
   */
  email?: string
  /** The single sign-on buttons, in order. An empty list leaves the row out. */
  providers?: AuthProvider[]
  /**
   * Start single sign-on. A handler that redirects resolves with nothing, and the button stays busy
   * while the browser leaves.
   */
  onProvider?: (provider: AuthProvider) => Promise<SignUpResult>
  /** Check the code of a `{ confirmEmail: 'code' }` answer. */
  onConfirmCode?: (email: string, code: string) => Promise<void>
  /**
   * What the account signs in with. With `'passkey'` the form asks for no password: after the
   * details, and the emailed code when your handlers ask for one, a last step offers to create a
   * passkey. That step can be skipped, so your sign in has to offer another way in, such as an
   * emailed code. Single sign-on goes past it.
   */
  credential?: 'password' | 'passkey'
  /**
   * Create the passkey, for `credential: 'passkey'`. It is called from the button's own press,
   * which is what lets a browser open its passkey sheet. Throw to show a message and offer the
   * button again.
   */
  onCreatePasskey?: () => Promise<void>
  /**
   * Called once the account is ready: created, confirmed when that was asked for, and past the
   * passkey step when there is one. Go on to your app from here.
   */
  onSignUp?: (account: { name: string; email: string }, method: 'Email' | AuthProvider) => void
  /** Send the confirmation again. Adds the button that asks for it. */
  onResendConfirmation?: (email: string) => Promise<void>
  /** Open your sign in, terms and privacy policy. Without them the links only announce themselves. */
  onSignIn?: () => void
  onTerms?: () => void
  onPrivacy?: () => void
  /**
   * Ask whether to email product updates. Pass `false` when you do not store the answer: the
   * checkbox and its row on the last step are left out, and `onSubmit` gets `productUpdates:
   * false`.
   */
  productUpdatesChoice?: boolean
  /** Show the sentence with the terms and privacy links. Pass `false` when you have no such pages. */
  terms?: boolean
  /** Replace any of the block's words. */
  labels?: Partial<SignupFormLabels>
}

type Field = 'name' | 'email' | 'password'
type Step = 'form' | 'confirm' | 'passkey' | 'done'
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

const defaultProviders: AuthProvider[] = ['Google', 'Apple', 'GitHub']
/** Three across, or two by two once there are four. */
const providerColumns: Partial<Record<number, string>> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
}

/** `password` is left out for a form that asks for none. */
function getErrors(name: string, email: string, password: string | null, labels: SignupFormLabels) {
  return {
    name: name.trim().length < 2 ? labels.nameMissing : '',
    email: !isEmail(email) ? labels.emailInvalid : '',
    password: password !== null && password.length < 8 ? labels.passwordShort : '',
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

export function SignupForm({
  onSubmit,
  serverError,
  email: startingEmail = '',
  providers = defaultProviders,
  onProvider,
  onConfirmCode,
  credential = 'password',
  onCreatePasskey,
  onResendConfirmation,
  onSignUp,
  onSignIn,
  onTerms,
  onPrivacy,
  productUpdatesChoice = true,
  terms = true,
  labels: labelOverrides,
}: SignupFormProps) {
  /** One handler makes the block real: from then on single sign-on is not simulated. */
  const live = !!(
    onSubmit ??
    onProvider ??
    onConfirmCode ??
    onResendConfirmation ??
    onCreatePasskey
  )
  const labels = {
    ...defaultSignupFormLabels,
    ...(live ? {} : sampleSignupFormLabels),
    ...labelOverrides,
  }
  const reduce = !!useReducedMotion()
  const feedbackId = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLHeadingElement>(null)
  const passkeyRef = useRef<HTMLHeadingElement>(null)
  const doneRef = useRef<HTMLHeadingElement>(null)
  const timers = useRef<number[]>([])
  const [step, setStep] = useState<Step>('form')
  const [direction, setDirection] = useState(1)
  const [name, setName] = useState('')
  const [email, setEmail] = useState(startingEmail)
  const [password, setPassword] = useState('')
  const [productUpdates, setProductUpdates] = useState(false)
  const [touched, setTouched] = useState<Record<Field, boolean>>({
    name: false,
    email: false,
    password: false,
  })
  const [submitted, setSubmitted] = useState(false)
  const [busy, setBusy] = useState<null | 'form' | 'code' | 'resend' | 'passkey' | AuthProvider>(
    null,
  )
  const [method, setMethod] = useState<'Email' | AuthProvider>('Email')
  const [submitError, setSubmitError] = useState('')
  const [confirm, setConfirm] = useState<'link' | 'code'>('link')
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState('')
  const [passkeyError, setPasskeyError] = useState('')
  const [passkeyAdded, setPasskeyAdded] = useState(false)
  const [status, setStatus] = useState('')
  const { track, height } = useStepHeight(step, reduce)
  const offersEmail = !live || !!onSubmit
  const offered = !live || onProvider ? providers : []
  const withPassword = credential === 'password'
  /** A live block offers the passkey step only when it was given the handler that makes one. */
  const offersPasskey = !withPassword && (!live || !!onCreatePasskey)
  const errors = getErrors(name, email, withPassword ? password : null, labels)
  const score = passwordScore(password)
  const visibleError = (field: Field) => (touched[field] || submitted ? errors[field] : '')
  const passwordError = visibleError('password')
  const custom: StepCustom = { direction, reduce }
  const shownError = submitError || serverError || ''
  const feedback = passwordError
    ? { key: 'error', text: passwordError }
    : password
      ? { key: `s${score}`, text: labels.strength[Math.max(score, 1) - 1]! }
      : { key: 'hint', text: labels.passwordHint }

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(window.clearTimeout)
  }, [])
  useEffect(() => {
    if (step === 'confirm') confirmRef.current?.focus()
    if (step === 'passkey') passkeyRef.current?.focus()
    if (step === 'done') doneRef.current?.focus()
  }, [step])

  function markTouched(field: Field) {
    setTouched((current) => ({ ...current, [field]: true }))
  }

  function finish(how: 'Email' | AuthProvider) {
    setBusy(null)
    setMethod(how)
    setDirection(1)
    setStep('done')
    setStatus(labels.created(how === 'Email' ? labels.yourEmail : how))
  }

  /** The account is ready: show it, and tell the app. */
  function complete(how: 'Email' | AuthProvider, given?: { name: string; email: string }) {
    finish(how)
    onSignUp?.(given ?? { name: name.trim(), email: email.trim() }, how)
  }

  /**
   * The account exists. A form that asks for no password offers a passkey first, and the app is
   * told after that step.
   */
  function ready(how: 'Email' | AuthProvider, given?: { name: string; email: string }) {
    if (!offersPasskey || how !== 'Email') {
      complete(how, given)
      return
    }
    setBusy(null)
    setMethod(how)
    setPasskeyError('')
    setDirection(1)
    setStep('passkey')
    setStatus(labels.passkeyTitle)
  }

  /** Takes a handler's answer: the address still has to be confirmed, or the account is ready. */
  function settle(result: SignUpResult, how: 'Email' | AuthProvider) {
    if (!result || !('confirmEmail' in result)) {
      if (result?.account) {
        setName(result.account.name)
        setEmail(result.account.email)
      }
      ready(how, result?.account)
      return
    }
    setBusy(null)
    if (how !== 'Email' || (result.confirmEmail === 'code' && !onConfirmCode)) {
      setSubmitError(labels.confirmUnavailable)
      setStatus(labels.confirmUnavailable)
      return
    }
    setMethod(how)
    setConfirm(result.confirmEmail)
    setCode('')
    setCodeError('')
    setDirection(1)
    setStep('confirm')
    setStatus(labels.confirmNeeded)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !offersEmail) return
    setSubmitted(true)
    setSubmitError('')
    const nextErrors = getErrors(name, email, withPassword ? password : null, labels)
    const firstInvalid = (Object.keys(nextErrors) as Field[]).find((field) => nextErrors[field])
    if (firstInvalid) {
      ;({ name: nameRef, email: emailRef, password: passwordRef })[firstInvalid].current?.focus()
      return
    }
    setBusy('form')
    setStatus(labels.creating)
    try {
      const [result] = await Promise.all([
        onSubmit?.({
          name: name.trim(),
          email: email.trim(),
          password: withPassword ? password : '',
          productUpdates: productUpdatesChoice && productUpdates,
        }),
        new Promise((resolve) => window.setTimeout(resolve, 700)),
      ])
      settle(result, 'Email')
    } catch (err) {
      setBusy(null)
      setSubmitError(authErrorMessage(err, labels.failed))
      setStatus(labels.notCreated)
    }
  }

  function continueWith(provider: AuthProvider) {
    if (busy || (live && !onProvider)) return
    setBusy(provider)
    setSubmitError('')
    setStatus(labels.opening(provider))
    if (!onProvider) {
      timers.current.push(
        window.setTimeout(() => {
          if (!name.trim()) setName('Dafni Rokka')
          if (!email.trim()) setEmail('dafni@mail.example')
          finish(provider)
        }, 900),
      )
      return
    }
    onProvider(provider).then(
      (result) => {
        // Nothing back is a redirect under way: stay busy.
        if (result) settle(result, provider)
      },
      (err: unknown) => {
        const message = authErrorMessage(err, labels.failed)
        setBusy(null)
        setSubmitError(message)
        setStatus(message)
      },
    )
  }

  function verify(value: string) {
    if (busy || !onConfirmCode) return
    if (value.length < 6) {
      setCodeError(labels.codeIncomplete)
      return
    }
    setBusy('code')
    setStatus(labels.checkingCode)
    onConfirmCode(email.trim(), value).then(
      () => ready(method),
      (err: unknown) => {
        const message = authErrorMessage(err, labels.codeMismatch)
        setBusy(null)
        setCode('')
        setCodeError(message)
        setStatus(message)
      },
    )
  }

  function changeCode(value: string) {
    if (busy) return
    setCode(value)
    if (codeError && value) setCodeError('')
    if (value.length === 6) verify(value)
  }

  function resend() {
    if (busy || !onResendConfirmation) return
    setBusy('resend')
    setCodeError('')
    onResendConfirmation(email.trim()).then(
      () => {
        setBusy(null)
        setCode('')
        setStatus(labels.sentAgain)
      },
      (err: unknown) => {
        const message = authErrorMessage(err, labels.failed)
        setBusy(null)
        setCodeError(message)
        setStatus(message)
      },
    )
  }

  /** Runs from the press itself: a browser opens its passkey sheet only for one. */
  function createPasskey() {
    if (busy) return
    setBusy('passkey')
    setPasskeyError('')
    setStatus(labels.creatingPasskey)
    const made = onCreatePasskey
      ? onCreatePasskey()
      : new Promise<void>((resolve) => {
          timers.current.push(window.setTimeout(resolve, 900))
        })
    made.then(
      () => {
        setPasskeyAdded(true)
        complete('Email')
      },
      (err: unknown) => {
        const message = authErrorMessage(err, labels.passkeyFailed)
        setBusy(null)
        setPasskeyError(message)
        setStatus(message)
      },
    )
  }

  function skipPasskey() {
    if (busy) return
    setPasskeyAdded(false)
    complete('Email')
  }

  /** Back to the form with the details kept, to correct the address. */
  function editDetails() {
    if (busy) return
    setDirection(-1)
    setStep('form')
    timers.current.push(window.setTimeout(() => emailRef.current?.focus(), 60))
  }

  function reset() {
    setName('')
    setEmail('')
    setPassword('')
    setProductUpdates(false)
    setTouched({ name: false, email: false, password: false })
    setSubmitted(false)
    setSubmitError('')
    setPasskeyError('')
    setPasskeyAdded(false)
    setDirection(-1)
    setStep('form')
    setStatus(labels.startAgain)
    timers.current.push(window.setTimeout(() => nameRef.current?.focus(), 60))
  }

  const firstName = name.trim().split(/\s+/)[0] || labels.there

  return (
    <section
      className="@container/signup w-[min(100%,432px)] min-w-0 overflow-hidden rounded-surface border border-line bg-surface font-body tracking-body text-ink [@media(max-width:480px)]:rounded-panel"
      aria-label={labels.region}
    >
      <motion.div className="overflow-hidden" style={{ height }}>
        <div ref={track} className="relative">
          <AnimatePresence mode="popLayout" initial={false} custom={custom}>
            {step === 'form' && (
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
                  <h2>{labels.title}</h2>
                  <p>{labels.intro}</p>
                </div>
                {offered.length > 0 && (
                  <>
                    <fieldset
                      className={cn(
                        'grid min-w-0 gap-2',
                        providerColumns[offered.length] ?? 'grid-cols-2',
                      )}
                      aria-label={labels.signUpWith}
                    >
                      {offered.map((provider) => (
                        <Button
                          key={provider}
                          type="button"
                          variant="secondary"
                          className="min-w-0 px-2 @max-[380px]/signup:gap-1.5 @max-[380px]/signup:text-xs"
                          aria-label={labels.signUpWithProvider(provider)}
                          loading={busy === provider}
                          aria-disabled={(!!busy && busy !== provider) || undefined}
                          onClick={() => continueWith(provider)}
                        >
                          <ProviderMark provider={provider} />
                          {provider}
                        </Button>
                      ))}
                    </fieldset>
                    {offersEmail && (
                      <div className="mx-0 my-5 flex items-center gap-3 text-xs/none text-ink-3 before:h-px before:flex-1 before:bg-line before:content-[''] after:h-px after:flex-1 after:bg-line after:content-['']">
                        {labels.or}
                      </div>
                    )}
                  </>
                )}
                {!offersEmail && shownError && (
                  <p role="alert" className="text-sm text-red">
                    {shownError}
                  </p>
                )}
                {offersEmail && (
                  <form
                    onSubmit={(event) => {
                      void submit(event)
                    }}
                    noValidate
                    className="grid gap-4"
                  >
                    <Input
                      ref={nameRef}
                      label={labels.name}
                      name="name"
                      autoComplete="name"
                      placeholder={labels.namePlaceholder}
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
                      label={labels.email}
                      name="email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder={labels.emailPlaceholder}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      onBlur={() => {
                        if (email) markTouched('email')
                      }}
                      error={visibleError('email')}
                      readOnly={!!busy}
                    />
                    {withPassword && (
                      <div className="grid min-w-0">
                        <PasswordField
                          ref={passwordRef}
                          label={labels.password}
                          messages={labels}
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
                    )}
                    {productUpdatesChoice && (
                      <div className="-my-2 mr-0 ml-[calc((var(--control-height-md)-18px)/-2)]">
                        <Checkbox
                          label={labels.productUpdates}
                          checked={productUpdates}
                          onCheckedChange={setProductUpdates}
                          disabled={!!busy}
                        />
                      </div>
                    )}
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
                    {/* Pressing the button must not blur the field being typed in: a blur shows
                      that field's error, the button moves down by the height of the message,
                      and a press near its top edge is released above it, so nothing is submitted. */}
                    <Button
                      className="w-full"
                      type="submit"
                      loading={busy === 'form'}
                      onMouseDown={(event) => event.preventDefault()}
                    >
                      {labels.submit}
                    </Button>
                  </form>
                )}
                {terms && (
                  <p className="mx-0 mt-4 mb-0 text-xs leading-body text-pretty text-ink-3">
                    {labels.agreeBefore}{' '}
                    <button
                      type="button"
                      className={textButtonClass}
                      onClick={() => (onTerms ? onTerms() : setStatus(labels.termsHint))}
                    >
                      {labels.terms}
                    </button>{' '}
                    {labels.agreeAnd}{' '}
                    <button
                      type="button"
                      className={textButtonClass}
                      onClick={() => (onPrivacy ? onPrivacy() : setStatus(labels.privacyHint))}
                    >
                      {labels.privacy}
                    </button>
                    {labels.agreeAfter}
                  </p>
                )}
              </motion.div>
            )}
            {step === 'confirm' && (
              <motion.div
                key="confirm"
                className={stepClass}
                custom={custom}
                variants={stepMotion}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <div className={headingClass}>
                  <h2 ref={confirmRef} tabIndex={-1}>
                    {labels.confirmTitle}
                  </h2>
                  <p>
                    {confirm === 'code'
                      ? labels.confirmCode(email.trim())
                      : labels.confirmLink(email.trim())}
                  </p>
                </div>
                {confirm === 'code' && (
                  <form
                    className="mb-4 grid gap-4"
                    onSubmit={(event) => {
                      event.preventDefault()
                      verify(code)
                    }}
                    noValidate
                  >
                    <OtpInput
                      label={labels.code}
                      value={code}
                      onChange={changeCode}
                      error={codeError}
                    />
                    <Button type="submit" className="w-full" loading={busy === 'code'}>
                      {labels.verify}
                    </Button>
                  </form>
                )}
                {confirm === 'link' && codeError && (
                  <p role="alert" className="mx-0 mt-0 mb-4 text-xs leading-body text-red">
                    {codeError}
                  </p>
                )}
                <div className="grid gap-2">
                  {onResendConfirmation && (
                    <Button
                      type="button"
                      variant="secondary"
                      className="w-full"
                      loading={busy === 'resend'}
                      onClick={resend}
                    >
                      {labels.resend}
                    </Button>
                  )}
                  <Button type="button" variant="ghost" className="w-full" onClick={editDetails}>
                    {labels.differentEmail}
                  </Button>
                </div>
              </motion.div>
            )}
            {step === 'passkey' && (
              <motion.div
                key="passkey"
                className={stepClass}
                custom={custom}
                variants={stepMotion}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <div className={headingClass}>
                  <h2 ref={passkeyRef} tabIndex={-1}>
                    {labels.passkeyTitle}
                  </h2>
                  <p>{labels.passkeyIntro}</p>
                </div>
                {passkeyError && (
                  <p role="alert" className="mx-0 mt-0 mb-4 text-xs leading-body text-red">
                    {passkeyError}
                  </p>
                )}
                <div className="grid gap-2">
                  <Button
                    type="button"
                    className="w-full"
                    loading={busy === 'passkey'}
                    onClick={createPasskey}
                  >
                    <KeyRound size={16} strokeWidth={1.75} aria-hidden="true" />
                    {labels.createPasskey}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full"
                    aria-disabled={busy === 'passkey' || undefined}
                    onClick={skipPasskey}
                  >
                    {labels.passkeyLater}
                  </Button>
                </div>
              </motion.div>
            )}
            {step === 'done' && (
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
                    {labels.welcome(firstName)}
                  </h2>
                  {(!live || labelOverrides?.readyBefore) && (
                    <p>
                      {labels.readyBefore}{' '}
                      <span className="wrap-anywhere text-ink">{email.trim()}</span>
                      {labels.readyAfter}
                    </p>
                  )}
                </div>
                <dl className="mx-0 mt-0 mb-6 grid border-t border-line p-0 [&_dd]:m-0 [&_dd]:text-right [&_div]:flex [&_div]:justify-between [&_div]:gap-4 [&_div]:border-b [&_div]:border-line [&_div]:py-3 [&_div]:text-sm [&_div]:leading-body [&_dt]:text-ink-2">
                  <div>
                    <dt>{labels.signedUpWith}</dt>
                    <dd>{method === 'Email' ? labels.methodEmail : method}</dd>
                  </div>
                  {offersPasskey && method === 'Email' && (
                    <div>
                      <dt>{labels.passkeyRow}</dt>
                      <dd>{passkeyAdded ? labels.passkeyAdded : labels.passkeySkipped}</dd>
                    </div>
                  )}
                  {productUpdatesChoice && (
                    <div>
                      <dt>{labels.productUpdatesRow}</dt>
                      <dd>{productUpdates ? labels.on : labels.off}</dd>
                    </div>
                  )}
                </dl>
                {!live && (
                  <Button type="button" variant="secondary" className="w-full" onClick={reset}>
                    {labels.startOver}
                  </Button>
                )}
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
          {labels.haveAccount}{' '}
          <button
            type="button"
            className={cn(textButtonClass, 'font-medium text-ink decoration-transparent')}
            onClick={() => (onSignIn ? onSignIn() : setStatus(labels.signInHint))}
          >
            {labels.signIn}
          </button>
        </span>
      </footer>
    </section>
  )
}

export default SignupForm
