'use client'

import { Check, KeyRound } from 'lucide-react'
import {
  AnimatePresence,
  LayoutGroup,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react'
import type { Transition, Variants } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'

import { ProviderMark, authErrorMessage, isSecondFactor } from '@/lib/auth-flow'
import type { AuthAccount, AuthProvider, AuthResult, SecondFactorMethod } from '@/lib/auth-flow'
import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Avatar } from '@/registry/components/avatar/avatar'
import { Button } from '@/registry/components/button/button'
import { Input } from '@/registry/components/input/input'
import { OtpInput } from '@/registry/components/otp-input/otp-input'

type Step = 'email' | 'code' | 'factor' | 'done'
export type SignInMethod = 'Email code' | 'Passkey' | AuthProvider
export type SignInAccount = AuthAccount

/** Every word the block draws or announces. */
export interface SignInLabels {
  /** The accessible name of the card. */
  region: string
  title: string
  intro: string
  email: string
  emailPlaceholder: string
  emailMissing: string
  emailInvalid: string
  /** The words around the suggested address: "Did you mean name@gmail.com?" */
  suggestionBefore: string
  suggestionAfter: string
  useSuggestion: (address: string) => string
  continue: string
  or: string
  passkey: string
  singleSignOn: string
  continueWith: (provider: string) => string
  codeTitle: string
  codeIntro: string
  changeEmail: string
  change: string
  code: string
  /** The hint under the code field while the block simulates the email. */
  demoCode: (code: string) => string
  verify: string
  resend: string
  /** Followed by the time left: "Resend code in 0:24". */
  resendIn: string
  resendWait: (seconds: number) => string
  codeIncomplete: string
  codeMismatch: string
  factorTitle: string
  factorIntro: Record<SecondFactorMethod, string>
  factorCode: string
  backupCode: string
  backupCodeMissing: string
  /** The button that switches to each second step. */
  useFactor: Record<SecondFactorMethod, string>
  startOver: string
  welcome: (firstName: string) => string
  /** The heading when the sign in resolved to no account. */
  welcomeBack: string
  signedInWith: string
  methodEmailCode: string
  methodPasskey: string
  thisBrowser: string
  /** How long the browser is remembered. An empty string leaves the row out. */
  remembered: string
  signOut: string
  noAccount: string
  signUp: string
  /** The name shown when an address gives none. */
  member: string
  /** A handler failed without a message of its own. */
  failed: string
  sendingCode: string
  codeSent: string
  newCodeSent: string
  checkingCode: string
  codeNoMatch: string
  editEmail: string
  factorNeeded: string
  waitingPasskey: string
  opening: (provider: string) => string
  signedIn: (how: string) => string
  /** How an email code reads inside `signedIn`. */
  anEmailCode: string
  signedOut: string
  emailChanged: (address: string) => string
  signUpHint: string
}

export const defaultSignInLabels: SignInLabels = {
  region: 'Sign in',
  title: 'Sign in to CapyDB',
  intro: 'Enter your email and we will send you a 6 digit code.',
  email: 'Email',
  emailPlaceholder: 'name@example.com',
  emailMissing: 'Enter your email address.',
  emailInvalid: 'Enter a full address, like name@example.com.',
  suggestionBefore: 'Did you mean',
  suggestionAfter: '?',
  useSuggestion: (address) => `Use ${address}`,
  continue: 'Continue',
  or: 'or',
  passkey: 'Sign in with a passkey',
  singleSignOn: 'Single sign-on',
  continueWith: (provider) => `Continue with ${provider}`,
  codeTitle: 'Check your email',
  codeIntro: 'Enter the 6 digit code we sent. It expires in 10 minutes.',
  changeEmail: 'Change email',
  change: 'Change',
  code: 'Verification code',
  demoCode: (code) => `For this demo, the code is ${code}.`,
  verify: 'Verify',
  resend: 'Resend code',
  resendIn: 'Resend code in',
  resendWait: (seconds) => `Resend code, available in ${seconds} seconds`,
  codeIncomplete: 'Enter all 6 digits.',
  codeMismatch: "That code didn't match. Check the latest email and try again.",
  factorTitle: 'One more step',
  factorIntro: {
    totp: 'Enter the 6 digit code from your authenticator app.',
    otp: 'Enter the 6 digit code we just sent you.',
    'backup-code': 'Enter one of the backup codes you saved. Each works once.',
  },
  factorCode: 'Code',
  backupCode: 'Backup code',
  backupCodeMissing: 'Enter a backup code.',
  useFactor: {
    totp: 'Use your authenticator app',
    otp: 'Send me a code',
    'backup-code': 'Use a backup code',
  },
  startOver: 'Start over',
  welcome: (firstName) => `Welcome back, ${firstName}`,
  welcomeBack: 'Welcome back',
  signedInWith: 'Signed in with',
  methodEmailCode: 'Email code',
  methodPasskey: 'Passkey',
  thisBrowser: 'This browser',
  remembered: 'Remembered for 30 days',
  signOut: 'Sign out',
  noAccount: 'No account?',
  signUp: 'Sign up',
  member: 'CapyDB member',
  failed: 'Something went wrong. Try again.',
  sendingCode: 'Sending a code',
  codeSent: 'Code sent',
  newCodeSent: 'New code sent',
  checkingCode: 'Checking code',
  codeNoMatch: "Code didn't match",
  editEmail: 'Edit your email',
  factorNeeded: 'One more step',
  waitingPasskey: 'Waiting for your passkey',
  opening: (provider) => `Opening ${provider}`,
  signedIn: (how) => `Signed in with ${how}`,
  anEmailCode: 'an email code',
  signedOut: 'Signed out',
  emailChanged: (address) => `Email changed to ${address}`,
  signUpHint: 'Sign up opens in your app',
}

export interface SignInProps {
  /** The code the simulated email contains. Used only while `onVerifyCode` is absent. */
  demoCode?: string
  /** Called once the sign in succeeds, simulated or real. */
  onSignIn?: (account: SignInAccount, method: SignInMethod) => void
  /** The single sign-on buttons, in order. An empty list leaves the row out. */
  providers?: AuthProvider[]
  /** Offer a passkey. */
  passkey?: boolean
  /**
   * Send the code to this address. Also called to resend. Without it the block simulates the email.
   * Handlers follow `@/lib/auth-flow`: throw an `Error` to show its message.
   */
  onSendCode?: (email: string) => Promise<void>
  /** Check the code. Without it the block compares against `demoCode`. */
  onVerifyCode?: (email: string, code: string) => Promise<AuthResult>
  /** Run the passkey ceremony. Without it the block simulates one. */
  onPasskey?: () => Promise<AuthResult>
  /**
   * Start single sign-on. A handler that redirects resolves with nothing, and the button stays busy
   * while the browser leaves.
   */
  onProvider?: (provider: AuthProvider) => Promise<AuthResult>
  /** Check the second step a handler asked for with `{ secondFactor }`. */
  onSecondFactor?: (code: string, method: SecondFactorMethod) => Promise<AuthResult>
  /** Send the code of the `otp` second step. Called when that step opens and on resend. */
  onSendSecondFactor?: () => Promise<void>
  /** End the session from the signed-in step. */
  onSignOut?: () => Promise<void>
  /** Open your sign up. Without it the link only announces itself. */
  onSignUp?: () => void
  /** Replace any of the block's words. */
  labels?: Partial<SignInLabels>
}
interface StepCustom {
  direction: number
  reduce: boolean
  still?: boolean
}

/* Shared class strings. Container steps follow the `sign-in` container at 380 px. */
const stepClass = 'grid min-w-0 p-8 @max-[380px]/sign-in:px-5 @max-[380px]/sign-in:py-6'
const headingClass =
  'mb-6 grid gap-2 [&_h2]:m-0 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:leading-display [&_h2]:font-normal [&_h2]:tracking-display [&_h2]:text-balance [&_h2]:[outline:none] @max-[380px]/sign-in:[&_h2]:text-2xl [&_p]:m-0 [&_p]:text-sm [&_p]:leading-body [&_p]:text-pretty [&_p]:text-ink-2'
const textButtonClass =
  'cursor-pointer rounded-chip p-0 font-medium text-ink underline decoration-line-strong underline-offset-3 transition-[text-decoration-color] duration-fast ease-standard hover:decoration-current motion-reduce:transition-none'
const avatarMover = 'relative z-1 inline-flex flex-none'

const RESEND_SECONDS = 30
const defaultProviders: AuthProvider[] = ['Google', 'Apple', 'GitHub']
/** Three across, or two by two once there are four. */
const providerColumns: Partial<Record<number, string>> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
}
const people: SignInAccount[] = [
  { name: 'Stelios Antoniou', email: 'stelios@studio.example' },
  { name: 'Katerina Vlachou', email: 'katerina@studio.example' },
  { name: 'Tomasz Wrona', email: 'tomasz@studio.example' },
  { name: 'Nefeli Kontou', email: 'nefeli@studio.example' },
  { name: 'Clara Weiss', email: 'clara@studio.example' },
]
const domainFixes: Record<string, string> = {
  'gmial.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'outlok.com': 'outlook.com',
  'outlook.co': 'outlook.com',
  'iclod.com': 'icloud.com',
  'icoud.com': 'icloud.com',
  'yaho.com': 'yahoo.com',
}

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
function suggestionFor(value: string) {
  const [local, domain, extra] = value.trim().toLowerCase().split('@')
  return local && domain && extra === undefined && domainFixes[domain]
    ? `${local}@${domainFixes[domain]}`
    : ''
}
/**
 * Known teammates keep their full name; anyone else gets a name from their address. Both show an
 * initials avatar.
 */
function accountFor(value: string, fallback: string, known: SignInAccount[]): SignInAccount {
  const email = value.trim().toLowerCase()
  const parts = email
    .split('@')[0]!
    .split(/[._+-]+/)
    .filter(Boolean)
  const match = known.find((person) => person.name.toLowerCase().split(' ')[0] === parts[0])
  if (match) return { ...match, email }
  return {
    name:
      parts
        .slice(0, 2)
        .map((part) => part[0]!.toUpperCase() + part.slice(1))
        .join(' ') || fallback,
    email,
  }
}

const stepMotion: Variants = {
  enter: ({ direction, reduce, still }: StepCustom) =>
    still
      ? { opacity: 1, x: 0, filter: 'blur(0px)' }
      : reduce
        ? { opacity: 0 }
        : { opacity: 0, x: direction * 28, filter: `blur(${motionTokens.blur.soft}px)` },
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
          x: direction * -20,
          filter: `blur(${motionTokens.blur.soft}px)`,
          transition: {
            x: motionTokens.spring.smooth,
            opacity: { duration: motionTokens.duration.exit, ease: motionTokens.ease.standard },
            filter: { duration: motionTokens.duration.exit },
          },
        },
}
/** Seconds roll down while the timer runs and back up when a new code restarts it. */
const roll: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    y: `${-0.7 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
  }),
  center: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: (direction: number) => ({
    opacity: 0,
    y: `${0.7 * direction}em`,
    filter: `blur(${motionTokens.blur.subtle}px)`,
  }),
}

function RollingTime({ seconds, reduce }: { seconds: number; reduce: boolean }) {
  const [shown, setShown] = useState({ seconds, direction: 1 })
  if (shown.seconds !== seconds) setShown({ seconds, direction: seconds < shown.seconds ? 1 : -1 })
  const text = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
  const transition: Transition = reduce
    ? { duration: 0 }
    : {
        y: motionTokens.spring.snappy,
        opacity: { duration: motionTokens.duration.fast },
        filter: { duration: motionTokens.duration.fast },
      }
  return (
    <span className="inline-flex tabular-nums">
      {text.split('').map((character, index) => (
        <span key={index} className="relative inline-flex justify-center *:inline-block">
          <AnimatePresence initial={false} mode="popLayout" custom={shown.direction}>
            <motion.span
              key={character}
              custom={shown.direction}
              variants={roll}
              initial="enter"
              animate="center"
              exit="exit"
              transition={transition}
            >
              {character}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  )
}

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

export function SignIn({
  demoCode = '123456',
  onSignIn,
  providers = defaultProviders,
  passkey = true,
  onSendCode,
  onVerifyCode,
  onPasskey,
  onProvider,
  onSecondFactor,
  onSendSecondFactor,
  onSignOut,
  onSignUp,
  labels: labelOverrides,
}: SignInProps) {
  const labels = { ...defaultSignInLabels, ...labelOverrides }
  const id = useId()
  const reduce = !!useReducedMotion()
  const [step, setStep] = useState<Step>('email')
  const [direction, setDirection] = useState(1)
  const [email, setEmail] = useState('')
  const [touched, setTouched] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [sendError, setSendError] = useState('')
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState('')
  const [resendIn, setResendIn] = useState(RESEND_SECONDS)
  const [busy, setBusy] = useState<
    null | 'email' | 'code' | 'resend' | 'factor' | 'signout' | 'passkey' | AuthProvider
  >(null)
  const [shortcutError, setShortcutError] = useState('')
  const [factors, setFactors] = useState<SecondFactorMethod[]>([])
  const [factor, setFactor] = useState<SecondFactorMethod>('totp')
  const [factorCode, setFactorCode] = useState('')
  const [factorError, setFactorError] = useState('')
  const [account, setAccount] = useState<SignInAccount>(people[0]!)
  const [method, setMethod] = useState<SignInMethod>('Email code')
  const [status, setStatus] = useState('')
  const emailRef = useRef<HTMLInputElement>(null)
  const codeRef = useRef<HTMLDivElement>(null)
  const factorRef = useRef<HTMLDivElement>(null)
  const doneRef = useRef<HTMLHeadingElement>(null)
  const focusNext = useRef<'email' | 'done' | null>(null)
  /** The method the first step used, kept while the second step runs. */
  const firstStep = useRef<SignInMethod>('Email code')
  const timers = useRef<number[]>([])
  const { track, height } = useStepHeight(step, reduce)

  const emailError =
    (touched || attempted) && !isEmail(email)
      ? email.trim()
        ? labels.emailInvalid
        : labels.emailMissing
      : sendError
  const suggestion = touched || attempted ? suggestionFor(email) : ''
  const methodName = (how: SignInMethod) =>
    how === 'Email code' ? labels.methodEmailCode : how === 'Passkey' ? labels.methodPasskey : how
  const firstName = account.name.split(' ')[0]
  const custom: StepCustom = { direction, reduce }
  const avatarTransition: Transition = reduce ? { duration: 0 } : motionTokens.spring.morph
  const rise = (index: number) => ({
    initial: reduce
      ? { opacity: 0 }
      : { opacity: 0, y: 10, filter: `blur(${motionTokens.blur.soft}px)` },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    transition: (reduce
      ? { duration: motionTokens.duration.instant }
      : {
          y: { ...motionTokens.spring.smooth, delay: 0.14 + index * motionTokens.stagger.line },
          opacity: {
            duration: motionTokens.duration.standard,
            ease: motionTokens.ease.enter,
            delay: 0.14 + index * motionTokens.stagger.line,
          },
          filter: {
            duration: motionTokens.duration.standard,
            delay: 0.14 + index * motionTokens.stagger.line,
          },
        }) as Transition,
  })

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach(window.clearTimeout)
  }, [])
  useEffect(() => {
    if (step !== 'code' || resendIn <= 0) return
    const timer = window.setTimeout(() => setResendIn((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [step, resendIn])
  useEffect(() => {
    const target = focusNext.current
    focusNext.current = null
    if (target === 'email') {
      emailRef.current?.focus()
      emailRef.current?.select()
    }
    if (target === 'done') doneRef.current?.focus()
    if (step === 'code') codeRef.current?.querySelector('input')?.focus()
    if (step === 'factor') factorRef.current?.querySelector('input')?.focus()
  }, [step])

  function later(run: () => void, ms: number) {
    timers.current.push(window.setTimeout(run, ms))
  }
  function go(next: Step, towards: number, focus: 'email' | 'done' | null = null) {
    focusNext.current = focus
    setDirection(towards)
    setStep(next)
  }
  const focusCode = () => codeRef.current?.querySelector('input')?.focus()

  function complete(next: SignInAccount, how: SignInMethod) {
    setBusy(null)
    setAccount(next)
    setMethod(how)
    go('done', 1, 'done')
    setStatus(labels.signedIn(how === 'Email code' ? labels.anEmailCode : methodName(how)))
    onSignIn?.(next, how)
  }

  /** Sends the code of the `otp` second step, when the app sends one. */
  function sendFactorCode() {
    if (!onSendSecondFactor) return
    onSendSecondFactor().then(
      () => setStatus(labels.codeSent),
      (err: unknown) => {
        const message = authErrorMessage(err, labels.failed)
        setFactorError(message)
        setStatus(message)
      },
    )
  }

  function openFactor(next: SecondFactorMethod) {
    setFactor(next)
    setFactorCode('')
    setFactorError('')
    if (next === 'otp') sendFactorCode()
  }

  /** Takes a handler's answer: on to the second step, or signed in. */
  function settle(result: AuthResult, how: SignInMethod, fallback: SignInAccount) {
    if (!isSecondFactor(result)) {
      complete(result?.account ?? fallback, how)
      return
    }
    const first = result.secondFactor[0]
    if (!first || !onSecondFactor) {
      // A second step was asked for and nothing can take it: say so where the person is looking.
      setBusy(null)
      setStatus(labels.failed)
      if (step === 'code') setCodeError(labels.failed)
      else setShortcutError(labels.failed)
      return
    }
    firstStep.current = how
    setBusy(null)
    setAccount(fallback)
    setFactors(result.secondFactor)
    openFactor(first)
    go('factor', 1)
    setStatus(labels.factorNeeded)
  }

  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setAttempted(true)
    if (!isEmail(email)) {
      emailRef.current?.focus()
      return
    }
    setBusy('email')
    setSendError('')
    setStatus(labels.sendingCode)
    const sent = () => {
      setBusy(null)
      setAccount(accountFor(email, labels.member, onSendCode ? [] : people))
      setCode('')
      setCodeError('')
      setResendIn(RESEND_SECONDS)
      go('code', 1)
      setStatus(labels.codeSent)
    }
    if (!onSendCode) {
      later(sent, 800)
      return
    }
    onSendCode(email.trim()).then(sent, (err: unknown) => {
      const message = authErrorMessage(err, labels.failed)
      setBusy(null)
      setSendError(message)
      setStatus(message)
      emailRef.current?.focus()
    })
  }

  function applySuggestion() {
    setEmail(suggestion)
    setStatus(labels.emailChanged(suggestion))
    emailRef.current?.focus()
  }

  function verify(value: string) {
    if (busy) return
    if (value.length < 6) {
      setCodeError(labels.codeIncomplete)
      focusCode()
      return
    }
    setBusy('code')
    setStatus(labels.checkingCode)
    const refuse = (message: string, announce: string) => {
      setBusy(null)
      setCode('')
      setCodeError(message)
      setStatus(announce)
      focusCode()
    }
    if (!onVerifyCode) {
      later(() => {
        if (value === demoCode) complete(account, 'Email code')
        else refuse(labels.codeMismatch, labels.codeNoMatch)
      }, 700)
      return
    }
    onVerifyCode(email.trim(), value).then(
      (result) => settle(result, 'Email code', account),
      (err: unknown) => {
        const message = authErrorMessage(err, labels.codeMismatch)
        refuse(message, message)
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
    if (busy || resendIn > 0) return
    const sent = () => {
      setResendIn(RESEND_SECONDS)
      setCode('')
      setCodeError('')
      setStatus(labels.newCodeSent)
      focusCode()
    }
    if (!onSendCode) {
      sent()
      return
    }
    setBusy('resend')
    setStatus(labels.sendingCode)
    onSendCode(email.trim()).then(
      () => {
        setBusy(null)
        sent()
      },
      (err: unknown) => {
        const message = authErrorMessage(err, labels.failed)
        setBusy(null)
        setCodeError(message)
        setStatus(message)
      },
    )
  }

  function changeEmail() {
    if (busy) return
    setAttempted(false)
    go('email', -1, 'email')
    setStatus(labels.editEmail)
  }

  function verifyFactor(value: string) {
    if (busy || !onSecondFactor) return
    const entered = value.trim()
    if (factor === 'backup-code' ? !entered : entered.length < 6) {
      setFactorError(factor === 'backup-code' ? labels.backupCodeMissing : labels.codeIncomplete)
      return
    }
    setBusy('factor')
    setStatus(labels.checkingCode)
    onSecondFactor(entered, factor).then(
      (result) => settle(result, firstStep.current, account),
      (err: unknown) => {
        const message = authErrorMessage(err, labels.codeMismatch)
        setBusy(null)
        setFactorCode('')
        setFactorError(message)
        setStatus(message)
      },
    )
  }

  function changeFactorCode(value: string) {
    if (busy) return
    setFactorCode(value)
    if (factorError && value) setFactorError('')
    if (factor !== 'backup-code' && value.length === 6) verifyFactor(value)
  }

  function signInWith(how: 'passkey' | AuthProvider) {
    if (busy) return
    const used: SignInMethod = how === 'passkey' ? 'Passkey' : how
    const handler = how === 'passkey' ? onPasskey : onProvider && (async () => onProvider(how))
    setBusy(how)
    setShortcutError('')
    setStatus(how === 'passkey' ? labels.waitingPasskey : labels.opening(how))
    if (!handler) {
      later(() => complete(people[0]!, used), how === 'passkey' ? 1100 : 900)
      return
    }
    handler().then(
      (result) => {
        // Single sign-on that resolves with nothing is a redirect under way: stay busy.
        if (how !== 'passkey' && !result) return
        settle(result, used, { name: '', email: '' })
      },
      (err: unknown) => {
        const message = authErrorMessage(err, labels.failed)
        setBusy(null)
        setShortcutError(message)
        setStatus(message)
      },
    )
  }

  function signOut() {
    if (busy) return
    const signedOut = () => {
      setBusy(null)
      setEmail(account.email)
      setTouched(false)
      setAttempted(false)
      setCode('')
      go('email', -1, 'email')
      setStatus(labels.signedOut)
    }
    if (!onSignOut) {
      signedOut()
      return
    }
    setBusy('signout')
    onSignOut().then(signedOut, (err: unknown) => {
      setBusy(null)
      setStatus(authErrorMessage(err, labels.failed))
    })
  }

  return (
    <section
      className="@container/sign-in w-[min(100%,432px)] min-w-0 overflow-hidden rounded-surface border border-line bg-surface font-body tracking-body text-ink [@media(max-width:480px)]:rounded-panel"
      aria-label={labels.region}
    >
      <LayoutGroup id={id}>
        <motion.div className="overflow-hidden" style={{ height }}>
          <div ref={track} className="relative">
            <AnimatePresence mode="popLayout" initial={false} custom={custom}>
              {step === 'email' && (
                <motion.div
                  key="email"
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
                  <form className="grid gap-4" onSubmit={submitEmail} noValidate>
                    <div className="grid min-w-0">
                      <Input
                        ref={emailRef}
                        label={labels.email}
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder={labels.emailPlaceholder}
                        value={email}
                        readOnly={busy === 'email'}
                        error={emailError}
                        onChange={(event) => {
                          setEmail(event.target.value)
                          if (sendError) setSendError('')
                        }}
                        onBlur={() => {
                          if (email.trim()) setTouched(true)
                        }}
                      />
                      <AnimatePresence initial={false}>
                        {suggestion && (
                          <motion.div
                            key="suggestion"
                            className="overflow-hidden [&_p]:m-0 [&_p]:px-0 [&_p]:pt-2 [&_p]:pb-1 [&_p]:text-xs [&_p]:leading-body [&_p]:wrap-anywhere [&_p]:text-ink-2"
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
                            <p>
                              {labels.suggestionBefore}{' '}
                              <button
                                type="button"
                                className={textButtonClass}
                                aria-label={labels.useSuggestion(suggestion)}
                                onClick={applySuggestion}
                              >
                                {suggestion}
                              </button>
                              {labels.suggestionAfter}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                    <Button type="submit" className="w-full" loading={busy === 'email'}>
                      {labels.continue}
                    </Button>
                  </form>
                  {(passkey || providers.length > 0) && (
                    <>
                      <div className="mx-0 my-5 flex items-center gap-3 text-xs/none text-ink-3 before:h-px before:flex-1 before:bg-line before:content-[''] after:h-px after:flex-1 after:bg-line after:content-['']">
                        {labels.or}
                      </div>
                      <div className="grid gap-2">
                        {passkey && (
                          <Button
                            type="button"
                            variant="secondary"
                            className="w-full"
                            loading={busy === 'passkey'}
                            onClick={() => signInWith('passkey')}
                          >
                            <KeyRound size={16} strokeWidth={1.75} aria-hidden="true" />
                            {labels.passkey}
                          </Button>
                        )}
                        {providers.length > 0 && (
                          <fieldset
                            className={cn(
                              'grid min-w-0 gap-2',
                              providerColumns[providers.length] ?? 'grid-cols-2',
                            )}
                            aria-label={labels.singleSignOn}
                          >
                            {providers.map((provider) => (
                              <Button
                                key={provider}
                                type="button"
                                variant="secondary"
                                className="min-w-0 px-2 @max-[380px]/sign-in:gap-1.5 @max-[380px]/sign-in:text-xs"
                                aria-label={labels.continueWith(provider)}
                                loading={busy === provider}
                                onClick={() => signInWith(provider)}
                              >
                                <ProviderMark provider={provider} />
                                {provider}
                              </Button>
                            ))}
                          </fieldset>
                        )}
                        {shortcutError && (
                          <p role="alert" className="m-0 text-xs leading-body text-red">
                            {shortcutError}
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </motion.div>
              )}

              {step === 'code' && (
                <motion.div
                  key="code"
                  className={stepClass}
                  custom={custom}
                  variants={stepMotion}
                  initial="enter"
                  animate="center"
                  exit="exit"
                >
                  <div className={headingClass}>
                    <h2>{labels.codeTitle}</h2>
                    <p>{labels.codeIntro}</p>
                  </div>
                  <div className="mb-6 flex min-w-0 items-center gap-3 rounded-control border border-line py-2 pr-2 pl-3 @max-[380px]/sign-in:gap-2 @max-[380px]/sign-in:pl-2 [&>button]:flex-none">
                    <motion.span
                      layoutId="account-avatar"
                      className={cn(avatarMover, 'size-8 text-xs/[inherit]')}
                      transition={avatarTransition}
                    >
                      <Avatar
                        name={account.name || labels.member}
                        src={account.photo}
                        size="xl"
                        className="size-full text-[length:inherit]"
                      />
                    </motion.span>
                    <span className="min-w-0 flex-1 text-sm leading-body wrap-anywhere">
                      {account.email}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={labels.changeEmail}
                      onClick={changeEmail}
                    >
                      {labels.change}
                    </Button>
                  </div>
                  <form
                    className="grid gap-4"
                    onSubmit={(event) => {
                      event.preventDefault()
                      verify(code)
                    }}
                    noValidate
                  >
                    <div ref={codeRef}>
                      <OtpInput
                        label={labels.code}
                        description={onVerifyCode ? undefined : labels.demoCode(demoCode)}
                        value={code}
                        onChange={changeCode}
                        error={codeError}
                      />
                    </div>
                    <Button type="submit" className="w-full" loading={busy === 'code'}>
                      {labels.verify}
                    </Button>
                  </form>
                  <button
                    type="button"
                    className="relative mx-0 mt-3 -mb-2 -ml-2 inline-flex min-h-control-sm cursor-pointer items-center justify-self-start rounded-button px-2 text-sm leading-body font-medium text-ink transition-[color,background-color] duration-fast ease-standard not-aria-disabled:hover:bg-hover aria-disabled:cursor-default aria-disabled:font-normal aria-disabled:text-ink-3 motion-reduce:transition-none"
                    aria-disabled={resendIn > 0 || undefined}
                    aria-label={resendIn > 0 ? labels.resendWait(resendIn) : labels.resend}
                    onClick={resend}
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={resendIn > 0 ? 'wait' : 'ready'}
                        className="inline-flex items-baseline gap-[.3em] whitespace-nowrap"
                        initial={
                          reduce
                            ? { opacity: 0 }
                            : { opacity: 0, y: 6, filter: `blur(${motionTokens.blur.soft}px)` }
                        }
                        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                        exit={
                          reduce
                            ? { opacity: 0, transition: { duration: 0 } }
                            : {
                                opacity: 0,
                                y: -4,
                                filter: `blur(${motionTokens.blur.subtle}px)`,
                                transition: { duration: motionTokens.duration.fast },
                              }
                        }
                        transition={
                          reduce
                            ? { duration: motionTokens.duration.instant }
                            : {
                                duration: motionTokens.duration.standard,
                                ease: motionTokens.ease.enter,
                              }
                        }
                      >
                        {resendIn > 0 ? (
                          <>
                            {labels.resendIn} <RollingTime seconds={resendIn} reduce={reduce} />
                          </>
                        ) : (
                          labels.resend
                        )}
                      </motion.span>
                    </AnimatePresence>
                  </button>
                </motion.div>
              )}

              {step === 'factor' && (
                <motion.div
                  key="factor"
                  className={stepClass}
                  custom={custom}
                  variants={stepMotion}
                  initial="enter"
                  animate="center"
                  exit="exit"
                >
                  <div className={headingClass}>
                    <h2>{labels.factorTitle}</h2>
                    <p>{labels.factorIntro[factor]}</p>
                  </div>
                  <form
                    className="grid gap-4"
                    onSubmit={(event) => {
                      event.preventDefault()
                      verifyFactor(factorCode)
                    }}
                    noValidate
                  >
                    <div ref={factorRef}>
                      {factor === 'backup-code' ? (
                        <Input
                          label={labels.backupCode}
                          autoComplete="one-time-code"
                          autoCapitalize="none"
                          spellCheck={false}
                          value={factorCode}
                          readOnly={busy === 'factor'}
                          error={factorError}
                          onChange={(event) => changeFactorCode(event.target.value)}
                        />
                      ) : (
                        <OtpInput
                          label={labels.factorCode}
                          value={factorCode}
                          onChange={changeFactorCode}
                          error={factorError}
                        />
                      )}
                    </div>
                    <Button type="submit" className="w-full" loading={busy === 'factor'}>
                      {labels.verify}
                    </Button>
                  </form>
                  <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm leading-body text-ink-2">
                    {factors
                      .filter((item) => item !== factor)
                      .map((item) => (
                        <button
                          key={item}
                          type="button"
                          className={textButtonClass}
                          onClick={() => {
                            if (!busy) openFactor(item)
                          }}
                        >
                          {labels.useFactor[item]}
                        </button>
                      ))}
                    <button type="button" className={textButtonClass} onClick={changeEmail}>
                      {labels.startOver}
                    </button>
                  </div>
                </motion.div>
              )}

              {step === 'done' && (
                <motion.div
                  key="done"
                  className={stepClass}
                  custom={{ ...custom, still: true }}
                  variants={stepMotion}
                  initial="enter"
                  animate="center"
                  exit="exit"
                >
                  <div className="relative mt-0 mr-0 mb-6 -ml-1 size-24">
                    <svg
                      className="absolute inset-0 size-full transform-[rotate(-90deg)] overflow-visible text-green"
                      viewBox="0 0 96 96"
                      aria-hidden="true"
                    >
                      <motion.circle
                        cx="48"
                        cy="48"
                        r="47"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{
                          pathLength: {
                            duration: motionTokens.duration.considered * 1.25,
                            ease: motionTokens.ease.inOut,
                            delay: 0.22,
                          },
                          opacity: { duration: motionTokens.duration.instant, delay: 0.22 },
                        }}
                      />
                    </svg>
                    <motion.span
                      layoutId="account-avatar"
                      className={cn(avatarMover, 'absolute inset-1 text-2xl/[inherit]')}
                      initial={
                        method === 'Email code' || reduce ? false : { opacity: 0, scale: 0.7 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      transition={avatarTransition}
                    >
                      <Avatar
                        name={account.name || labels.member}
                        src={account.photo}
                        size="xl"
                        className="size-full text-[length:inherit]"
                      />
                    </motion.span>
                    <motion.span
                      className="absolute right-0.5 bottom-1 z-2 grid size-[26px] place-items-center rounded-full border-2 border-surface bg-green text-surface"
                      aria-hidden="true"
                      initial={reduce ? false : { opacity: 0, scale: 0.4 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ ...motionTokens.spring.snappy, delay: 0.78 }}
                    >
                      <Check size={14} strokeWidth={2.25} />
                    </motion.span>
                  </div>
                  <motion.div className={headingClass} {...rise(0)}>
                    <h2 ref={doneRef} tabIndex={-1}>
                      {firstName ? labels.welcome(firstName) : labels.welcomeBack}
                    </h2>
                    <p className="wrap-anywhere">{account.email}</p>
                  </motion.div>
                  <motion.dl
                    className="mx-0 mt-0 mb-6 grid border-t border-line p-0 [&_dd]:m-0 [&_dd]:text-right [&_div]:flex [&_div]:justify-between [&_div]:gap-4 [&_div]:border-b [&_div]:border-line [&_div]:py-3 [&_div]:text-sm [&_div]:leading-body [&_dt]:text-ink-2"
                    {...rise(1)}
                  >
                    <div>
                      <dt>{labels.signedInWith}</dt>
                      <dd>{methodName(method)}</dd>
                    </div>
                    {labels.remembered && (
                      <div>
                        <dt>{labels.thisBrowser}</dt>
                        <dd>{labels.remembered}</dd>
                      </div>
                    )}
                  </motion.dl>
                  <motion.div {...rise(2)}>
                    <Button
                      type="button"
                      variant="secondary"
                      className="w-full"
                      loading={busy === 'signout'}
                      onClick={signOut}
                    >
                      {labels.signOut}
                    </Button>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </LayoutGroup>

      <footer className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line px-8 py-3 text-xs leading-body text-ink-3 @max-[380px]/sign-in:px-5">
        <output className="sr-only" aria-live="polite">
          {status}
        </output>
        <span
          className="relative block min-w-0 flex-[1_1_12rem] *:block *:overflow-hidden *:text-ellipsis *:whitespace-nowrap"
          aria-hidden="true"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={status}
              initial={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, y: 6, filter: `blur(${motionTokens.blur.soft}px)` }
              }
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={
                reduce
                  ? { opacity: 0, transition: { duration: 0 } }
                  : {
                      opacity: 0,
                      y: -4,
                      filter: `blur(${motionTokens.blur.subtle}px)`,
                      transition: { duration: motionTokens.duration.fast },
                    }
              }
              transition={
                reduce
                  ? { duration: motionTokens.duration.instant }
                  : { duration: motionTokens.duration.standard, ease: motionTokens.ease.enter }
              }
            >
              {status}
            </motion.span>
          </AnimatePresence>
        </span>
        <span className="whitespace-nowrap text-ink-2">
          {labels.noAccount}{' '}
          <button
            type="button"
            className={cn(textButtonClass, 'decoration-transparent')}
            onClick={() => (onSignUp ? onSignUp() : setStatus(labels.signUpHint))}
          >
            {labels.signUp}
          </button>
        </span>
      </footer>
    </section>
  )
}

export default SignIn
