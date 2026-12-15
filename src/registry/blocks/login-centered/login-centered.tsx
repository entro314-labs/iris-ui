'use client'

import { Check, FingerprintPattern, Mail } from 'lucide-react'
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react'
import type { MotionStyle, Transition, Variants } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, FormEvent, PointerEvent } from 'react'

import { isEmail, ProviderMark, authErrorMessage, isSecondFactor } from '@/lib/auth-flow'
import type { AuthProvider, AuthResult } from '@/lib/auth-flow'
import { motionTokens } from '@/lib/motion-tokens'
import { ProvidedLink } from '@/lib/provider'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { Input } from '@/registry/components/input/input'
import { OtpInput } from '@/registry/components/otp-input/otp-input'

type Step = 'passkey' | 'email' | 'code' | 'done'
type Mode = 'sign-in' | 'sign-up'
type PasskeyPhase = 'idle' | 'waiting' | 'verified'
export type LoginMethod = 'Passkey' | 'Email code' | AuthProvider

/** Every word the block draws or announces. */
export interface LoginCenteredLabels {
  /** The accessible name of the page, in each mode. */
  regionSignIn: string
  regionSignUp: string
  /** The product name in the top bar. Empty by default once the block runs your auth. */
  brand: string
  haveAccount: string
  noAccount: string
  signIn: string
  signUp: string
  title: string
  intro: string
  /** The intro when no passkey is offered. */
  introNoPasskey: string
  passkey: string
  passkeyWaiting: string
  passkeyVerified: string
  cancel: string
  useEmail: string
  /** The email button when it is the first way in, with no passkey above it. */
  continueWithEmail: string
  or: string
  singleSignOn: string
  continueWith: (provider: string) => string
  signUpTitle: string
  signUpIntro: string
  emailTitle: string
  emailIntro: string
  email: string
  workEmail: string
  emailPlaceholder: string
  emailMissing: string
  emailInvalid: string
  sendCode: string
  createAccount: string
  usePasskey: string
  /** The way back from the email step when no passkey is offered. */
  otherWays: string
  codeTitle: string
  /** Followed by the address: "Enter the code sent to name@example.com." */
  codeIntro: string
  change: string
  code: string
  /** The hint under the code field while the block simulates the email. */
  demoCode: (code: string) => string
  codeIncomplete: string
  codeMismatch: string
  verify: string
  verifyAndCreate: string
  verified: string
  resend: string
  /** Followed by the time left: "Resend code in 0:24". */
  resendIn: string
  resendWait: (seconds: number) => string
  welcome: string
  welcomeBack: string
  /** The words around the address on the last step. */
  readyBefore: string
  signedInBefore: string
  signedInAfter: string
  /** The last step's line when the sign in resolved to no address. */
  signedInAlone: string
  method: string
  methodPasskey: string
  methodEmailCode: string
  thisDevice: string
  /**
   * How long the device is remembered. An empty string leaves the row out, which is the default
   * once the block runs your auth: the length is your server's to say.
   */
  remembered: string
  signOut: string
  legal: string
  terms: string
  privacy: string
  /** A handler failed without a message of its own. */
  failed: string
  completed: (created: boolean, how: string) => string
  anEmailCode: string
  aPasskey: string
  waitingPasskey: string
  passkeyCanceled: string
  emailCodeHint: string
  opening: (provider: string) => string
  sendingCode: string
  codeSentTo: (address: string) => string
  checkingCode: string
  codeNoMatch: string
  codeVerified: string
  newCodeSent: string
  editEmail: string
  passkeyHint: string
  signInHint: string
  signUpHint: string
  signedOut: string
  /** Announced by a legal link that has nowhere to go yet. */
  opensHere: (link: string) => string
}

export const defaultLoginCenteredLabels: LoginCenteredLabels = {
  regionSignIn: 'Sign in',
  regionSignUp: 'Create an account',
  brand: '',
  haveAccount: 'Have an account?',
  noAccount: 'No account?',
  signIn: 'Sign in',
  signUp: 'Sign up',
  title: 'Sign in',
  intro: 'Use the passkey saved on this device. No password needed.',
  introNoPasskey: 'Choose how you want to sign in.',
  passkey: 'Sign in with passkey',
  passkeyWaiting: 'Waiting for your device',
  passkeyVerified: 'Passkey verified',
  cancel: 'Cancel',
  useEmail: 'Use email instead',
  continueWithEmail: 'Continue with email',
  or: 'or',
  singleSignOn: 'Single sign-on',
  continueWith: (provider) => `Continue with ${provider}`,
  signUpTitle: 'Create your account',
  signUpIntro: 'Enter your work email. We will send a code to confirm it.',
  emailTitle: 'Sign in with email',
  emailIntro: 'We will send a 6 digit code to your inbox.',
  email: 'Email',
  workEmail: 'Work email',
  emailPlaceholder: 'name@example.com',
  emailMissing: 'Enter your email address.',
  emailInvalid: 'Enter a full address, like name@example.com.',
  sendCode: 'Send code',
  createAccount: 'Create account',
  usePasskey: 'Use a passkey instead',
  otherWays: 'Other ways to sign in',
  codeTitle: 'Check your email',
  codeIntro: 'Enter the code sent to',
  change: 'Change',
  code: 'Verification code',
  demoCode: (code) => `Demo code: ${code}`,
  codeIncomplete: 'Enter all 6 digits.',
  codeMismatch: "That code didn't match. Check the latest email and try again.",
  verify: 'Verify',
  verifyAndCreate: 'Verify and create account',
  verified: 'Verified',
  resend: 'Resend code',
  resendIn: 'Resend code in',
  resendWait: (seconds) => `Resend code, available in ${seconds} seconds`,
  welcome: 'Welcome',
  welcomeBack: 'Welcome back',
  readyBefore: 'Your account is ready.',
  signedInBefore: 'You are signed in as',
  signedInAfter: '.',
  signedInAlone: 'You are signed in.',
  method: 'Method',
  methodPasskey: 'Passkey',
  methodEmailCode: 'Email code',
  thisDevice: 'This device',
  remembered: '',
  signOut: 'Sign out',
  legal: 'Legal',
  terms: 'Terms',
  privacy: 'Privacy',
  failed: 'Something went wrong. Try again.',
  completed: (created, how) => `${created ? 'Account created' : 'Signed in'} with ${how}`,
  anEmailCode: 'an email code',
  aPasskey: 'a passkey',
  waitingPasskey: 'Waiting for your passkey',
  passkeyCanceled: 'Passkey request canceled',
  emailCodeHint: 'We will email you a sign in code',
  opening: (provider) => `Opening ${provider}`,
  sendingCode: 'Sending a code',
  codeSentTo: (address) => `Code sent to ${address}`,
  checkingCode: 'Checking code',
  codeNoMatch: "Code didn't match",
  codeVerified: 'Code verified',
  newCodeSent: 'New code sent',
  editEmail: 'Edit your email',
  passkeyHint: 'Sign in with your passkey',
  signInHint: 'Sign in to your account',
  signUpHint: 'Create an account with your email',
  signedOut: 'Signed out',
  opensHere: (link) => `${link} opens here in your app (demo)`,
}

/**
 * Sample copy for the simulation, laid over the defaults until a sign-in handler is passed. The
 * defaults stay neutral, so a block that runs real auth names no sample product and no session
 * length its server may not keep.
 */
const sampleLoginCenteredLabels: Partial<LoginCenteredLabels> = {
  brand: 'Polaris',
  title: 'Sign in to Polaris',
  intro: 'Use the passkey saved on this device to open Launch desk. No password needed.',
  introNoPasskey: 'Choose how you want to sign in to Launch desk.',
  welcome: 'Welcome to Polaris',
  signedInBefore: 'You are signed in to Launch desk as',
  signedInAlone: 'You are signed in to Launch desk.',
  remembered: 'Remembered for 30 days',
}

/**
 * Without a sign-in handler the block is a simulation. With one it runs your auth, and offers only
 * the ways in that have a handler. Handlers follow `@/lib/auth-flow`: throw an `Error` to show its
 * message. Signing up is signing in by emailed code with a new address, so it uses the same two
 * handlers.
 */
export interface LoginCenteredProps {
  /** The code the simulated email contains. */
  demoCode?: string
  /** Fill the viewport (100dvh, no frame) when the block is the whole page. */
  fullScreen?: boolean
  /** The account a simulated passkey or single sign-on resolves to. */
  demoEmail?: string
  termsHref?: string
  privacyHref?: string
  /** Called once the sign in or sign up succeeds, simulated or real. */
  onSignIn?: (email: string, method: LoginMethod, mode: Mode) => void
  /** The single sign-on buttons, in order. An empty list leaves the row out. */
  providers?: AuthProvider[]
  /** Offer a passkey, as the first way in. */
  passkey?: boolean
  /** Send the code to this address. Also called to resend. Goes with `onVerifyCode`. */
  onSendCode?: (email: string) => Promise<void>
  /** Check the code. */
  onVerifyCode?: (email: string, code: string) => Promise<AuthResult>
  /** Run the passkey ceremony. */
  onPasskey?: () => Promise<AuthResult>
  /**
   * Start single sign-on. A handler that redirects resolves with nothing, and the button stays busy
   * while the browser leaves.
   */
  onProvider?: (provider: AuthProvider) => Promise<AuthResult>
  /** End the session from the signed-in step. */
  onSignOut?: () => Promise<void>
  /** Replace any of the block's words. */
  labels?: Partial<LoginCenteredLabels>
  className?: string
}
interface StepCustom {
  direction: number
  reduce: boolean
}

/* Shared class strings. Container steps follow the `login-centered` container: 520 px and 400 px. */
const ringBase = 'fill-none stroke-1 motion-reduce:transform-none'
const ringClass = `${ringBase} transform-[translate(calc(var(--dx,0px)*var(--k,1)),calc(var(--dy,0px)*var(--k,1)))]`
const axisClass = `${ringBase} stroke-line-soft transform-[translate(var(--dx,0px),var(--dy,0px))]`
const barClass =
  'flex min-w-0 items-center justify-between gap-4 px-6 @max-[520px]/login-centered:px-4'
const stepClass =
  'grid min-w-0 p-8 @max-[520px]/login-centered:p-6 @max-[400px]/login-centered:px-5'
const headingClass =
  'mb-6 grid gap-2 [&_h2]:m-0 [&_h2]:font-display [&_h2]:text-3xl [&_h2]:leading-display [&_h2]:font-normal [&_h2]:tracking-display [&_h2]:text-balance @max-[400px]/login-centered:[&_h2]:text-2xl [&_p]:m-0 [&_p]:text-sm [&_p]:leading-body [&_p]:text-pretty [&_p]:text-ink-2'
const addressClass = 'text-ink wrap-anywhere'
const textButtonClass =
  'relative mx-0 mt-4 -mb-2 inline-flex min-h-control-sm cursor-pointer items-center justify-self-center gap-2 rounded-button px-3 text-sm leading-body font-medium text-ink-2 [-webkit-tap-highlight-color:transparent] transition-[color,background-color] duration-fast ease-standard not-aria-disabled:hover:bg-hover not-aria-disabled:hover:text-ink not-aria-disabled:active:bg-hover not-aria-disabled:active:text-ink aria-disabled:cursor-default aria-disabled:font-normal aria-disabled:text-ink-3 motion-reduce:transition-none'

const RESEND_SECONDS = 30
const defaultProviders: AuthProvider[] = ['Google', 'Apple', 'GitHub']
/** Three across, or two by two once there are four. */
const providerColumns: Partial<Record<number, string>> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
}
/**
 * Concentric rings behind the card. Outer rings drift further, so the set reads as depth rather
 * than a flat pattern.
 */
const rings = Array.from({ length: 14 }, (_, index) => ({
  r: 224 + index * 60,
  k: 1 + index * 0.34,
  major: index % 3 === 2,
}))

/** Steps rise into place out of a small blur; going back, they settle down from above. */
const stepMotion: Variants = {
  enter: ({ direction, reduce }: StepCustom) =>
    reduce
      ? { opacity: 0 }
      : { opacity: 0, y: direction * 12, filter: `blur(${motionTokens.blur.soft}px)` },
  center: ({ reduce }: StepCustom) => ({
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: reduce
      ? { duration: motionTokens.duration.instant }
      : {
          y: motionTokens.spring.smooth,
          opacity: {
            duration: motionTokens.duration.standard,
            ease: motionTokens.ease.enter,
            delay: 0.06,
          },
          filter: {
            duration: motionTokens.duration.standard,
            ease: motionTokens.ease.enter,
            delay: 0.04,
          },
        },
  }),
  exit: ({ direction, reduce }: StepCustom) =>
    reduce
      ? { opacity: 0, transition: { duration: 0 } }
      : {
          opacity: 0,
          y: direction * -8,
          filter: `blur(${motionTokens.blur.soft}px)`,
          transition: { duration: motionTokens.duration.exit, ease: motionTokens.ease.standard },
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
    : {
        duration: motionTokens.duration.standard,
        ease: [...motionTokens.ease.enter],
      }) as Transition,
})
/**
 * Both header labels share one cell and cross-fade in place, so the switch never changes width when
 * the mode flips.
 */
const labelState = (active: boolean, reduce: boolean) =>
  active
    ? { opacity: 1, y: 0, filter: 'blur(0px)' }
    : { opacity: 0, y: reduce ? 0 : -6, filter: `blur(${reduce ? 0 : motionTokens.blur.subtle}px)` }
const labelTransition = (reduce: boolean): Transition =>
  reduce
    ? { duration: motionTokens.duration.instant }
    : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }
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

/** Two rings leave the fingerprint while the device is asked, then stop on their own. */
function PasskeyPulse({ reduce }: { reduce: boolean }) {
  return (
    <span className="relative inline-grid place-items-center">
      {!reduce &&
        [0, 1].map((index) => (
          <motion.span
            key={index}
            className="pointer-events-none absolute -inset-0.5 rounded-full border-[1.5px] border-current"
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: [0.7, 2.1], opacity: [0.6, 0] }}
            transition={{
              duration: 1.2,
              ease: [...motionTokens.ease.standard],
              delay: index * 0.6,
            }}
          />
        ))}
      <FingerprintPattern size={16} strokeWidth={1.75} aria-hidden="true" />
    </span>
  )
}

/**
 * The card follows its content on a spring only while the view changes; otherwise it stays auto, so
 * field messages open without lag.
 */
function useViewHeight(view: string, reduce: boolean) {
  const track = useRef<HTMLDivElement>(null)
  const height = useMotionValue<number | 'auto'>('auto')
  const measured = useRef(0)
  const gliding = useRef(false)
  const lastView = useRef(view)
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
    if (lastView.current === view) return
    lastView.current = view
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
  }, [view, reduce, height, glide])
  return { track, height }
}

/** Pointer drift for the line backdrop: fine pointers with hover only, never under reduced motion. */
function useDrift(reduce: boolean) {
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const x = useSpring(pointerX, { visualDuration: 0.9, bounce: 0 })
  const y = useSpring(pointerY, { visualDuration: 0.9, bounce: 0 })
  const dx = useTransform(x, (value) => `${value.toFixed(2)}px`)
  const dy = useTransform(y, (value) => `${value.toFixed(2)}px`)
  const canHover = useRef(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const query = window.matchMedia('(hover: hover) and (pointer: fine)')
    const sync = () => {
      canHover.current = query.matches
    }
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (reduce || !canHover.current || event.pointerType !== 'mouse') return
    const box = event.currentTarget.getBoundingClientRect()
    pointerX.set(((event.clientX - box.left) / box.width - 0.5) * -2)
    pointerY.set(((event.clientY - box.top) / box.height - 0.5) * -2)
  }
  const onPointerLeave = () => {
    pointerX.set(0)
    pointerY.set(0)
  }
  return { style: { '--dx': dx, '--dy': dy } as MotionStyle, onPointerMove, onPointerLeave }
}

export function LoginCentered({
  demoCode = '482913',
  fullScreen = false,
  demoEmail = 'katerina@studio.example',
  termsHref = '#terms',
  privacyHref = '#privacy',
  onSignIn,
  providers = defaultProviders,
  passkey: passkeyOffered = true,
  onSendCode,
  onVerifyCode,
  onPasskey,
  onProvider,
  onSignOut,
  labels: labelOverrides,
  className,
}: LoginCenteredProps) {
  /** One sign-in handler makes the block real: from then on nothing is simulated. */
  const live = !!(onSendCode ?? onVerifyCode ?? onPasskey ?? onProvider)
  const labels = {
    ...defaultLoginCenteredLabels,
    ...(live ? {} : sampleLoginCenteredLabels),
    ...labelOverrides,
  }
  const reduce = !!useReducedMotion()
  const [step, setStep] = useState<Step>('passkey')
  const [mode, setMode] = useState<Mode>('sign-in')
  const [direction, setDirection] = useState(1)
  const [passkey, setPasskey] = useState<PasskeyPhase>('idle')
  const [busy, setBusy] = useState<null | 'email' | 'code' | 'resend' | 'signout' | AuthProvider>(
    null,
  )
  const [verified, setVerified] = useState(false)
  const [email, setEmail] = useState('')
  const [touched, setTouched] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [sendError, setSendError] = useState('')
  const [homeError, setHomeError] = useState('')
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState('')
  const [resendIn, setResendIn] = useState(RESEND_SECONDS)
  const [account, setAccount] = useState(demoEmail)
  const [method, setMethod] = useState<LoginMethod>('Passkey')
  const [status, setStatus] = useState('')
  const passkeyRef = useRef<HTMLButtonElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const codeRef = useRef<HTMLDivElement>(null)
  const doneRef = useRef<HTMLHeadingElement>(null)
  const focusNext = useRef<Step | null>(null)
  const timers = useRef<number[]>([])
  /** Counts the requests started, so an answer to one that was cancelled is dropped. */
  const request = useRef(0)
  const view = step === 'email' ? `email-${mode}` : step
  const { track, height } = useViewHeight(view, reduce)
  const drift = useDrift(reduce)

  const offersPasskey = passkeyOffered && (!live || !!onPasskey)
  const offersCode = !live || !!(onSendCode && onVerifyCode)
  const offered = !live || onProvider ? providers : []
  const emailError =
    (touched || attempted) && !isEmail(email)
      ? email.trim()
        ? labels.emailInvalid
        : labels.emailMissing
      : sendError
  const custom: StepCustom = { direction, reduce }
  const signingUp = mode === 'sign-up'
  const methodName = (how: LoginMethod) =>
    how === 'Passkey' ? labels.methodPasskey : how === 'Email code' ? labels.methodEmailCode : how

  useEffect(() => {
    const pending = timers
    return () => pending.current.forEach(window.clearTimeout)
  }, [])
  useEffect(() => {
    if (step !== 'code' || resendIn <= 0) return
    const timer = window.setTimeout(() => setResendIn((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [step, resendIn])
  useEffect(() => {
    const target = focusNext.current
    focusNext.current = null
    if (target === 'passkey') passkeyRef.current?.focus()
    if (target === 'email') emailRef.current?.focus()
    if (target === 'done') doneRef.current?.focus()
    if (view === 'code') codeRef.current?.querySelector('input')?.focus()
  }, [view])

  function later(run: () => void, ms: number) {
    timers.current.push(window.setTimeout(run, ms))
  }
  /** Any new direction cancels whatever the previous one was still waiting on. */
  function settle() {
    timers.current.forEach(window.clearTimeout)
    timers.current = []
    request.current += 1
    setBusy(null)
    setVerified(false)
    setHomeError('')
  }
  function go(next: Step, towards: number, focus: Step | null = next === 'code' ? null : next) {
    focusNext.current = focus
    setDirection(towards)
    if (next === 'passkey') setPasskey('idle')
    setStep(next)
  }
  const focusCode = () => codeRef.current?.querySelector('input')?.focus()

  function complete(address: string, how: LoginMethod) {
    settle()
    setAccount(address)
    setMethod(how)
    go('done', 1)
    setStatus(
      labels.completed(
        signingUp,
        how === 'Email code' ? labels.anEmailCode : how === 'Passkey' ? labels.aPasskey : how,
      ),
    )
    onSignIn?.(address, how, mode)
  }

  /** The address a handler's answer carries, or the one the block already has. */
  const addressOf = (result: AuthResult, fallback: string) =>
    (result && 'account' in result ? result.account?.email : undefined) ?? fallback

  /** A shortcut failed: back to rest, with the message under the shortcuts. */
  function refuseShortcut(err: unknown) {
    const message = authErrorMessage(err, labels.failed)
    settle()
    setPasskey('idle')
    setHomeError(message)
    setStatus(message)
  }

  function startPasskey() {
    if (passkey !== 'idle' || busy) return
    setHomeError('')
    setPasskey('waiting')
    setStatus(labels.waitingPasskey)
    const verifiedAs = (address: string) => {
      setPasskey('verified')
      setStatus(labels.passkeyVerified)
      later(() => complete(address, 'Passkey'), 640)
    }
    if (!onPasskey) {
      later(() => verifiedAs(demoEmail), 1700)
      return
    }
    const started = (request.current += 1)
    onPasskey().then(
      (result) => {
        if (started !== request.current) return
        // No step of this block takes a second factor.
        if (isSecondFactor(result)) refuseShortcut(null)
        else verifiedAs(addressOf(result, ''))
      },
      (err: unknown) => {
        if (started === request.current) refuseShortcut(err)
      },
    )
  }

  function cancelPasskey() {
    settle()
    setPasskey('idle')
    setStatus(labels.passkeyCanceled)
    passkeyRef.current?.focus()
  }

  function switchToEmail() {
    if (passkey === 'verified' || busy) return
    settle()
    setPasskey('idle')
    setAttempted(false)
    go('email', 1)
    setStatus(labels.emailCodeHint)
  }

  function signInWith(provider: AuthProvider) {
    if (busy || passkey !== 'idle') return
    setBusy(provider)
    setHomeError('')
    setStatus(labels.opening(provider))
    if (!onProvider) {
      later(() => complete(demoEmail, provider), 900)
      return
    }
    const started = (request.current += 1)
    onProvider(provider).then(
      (result) => {
        // Nothing back is a redirect under way: stay busy.
        if (started !== request.current || !result) return
        if (isSecondFactor(result)) refuseShortcut(null)
        else complete(addressOf(result, ''), provider)
      },
      (err: unknown) => {
        if (started === request.current) refuseShortcut(err)
      },
    )
  }

  function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setAttempted(true)
    if (!isEmail(email)) {
      emailRef.current?.focus()
      return
    }
    const address = email.trim().toLowerCase()
    setBusy('email')
    setSendError('')
    setStatus(labels.sendingCode)
    const sent = () => {
      setBusy(null)
      setAccount(address)
      setCode('')
      setCodeError('')
      setResendIn(RESEND_SECONDS)
      go('code', 1)
      setStatus(labels.codeSentTo(address))
    }
    if (!onSendCode) {
      later(sent, 800)
      return
    }
    const started = (request.current += 1)
    onSendCode(address).then(
      () => {
        if (started === request.current) sent()
      },
      (err: unknown) => {
        if (started !== request.current) return
        const message = authErrorMessage(err, labels.failed)
        setBusy(null)
        setSendError(message)
        setStatus(message)
        emailRef.current?.focus()
      },
    )
  }

  function verify(value: string) {
    if (busy || verified) return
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
    const accept = (address: string) => {
      setBusy(null)
      setVerified(true)
      setStatus(labels.codeVerified)
      later(() => complete(address, 'Email code'), 600)
    }
    if (!onVerifyCode && live) {
      refuse(labels.failed, labels.failed)
      return
    }
    if (!onVerifyCode) {
      later(() => {
        if (value === demoCode) accept(account)
        else refuse(labels.codeMismatch, labels.codeNoMatch)
      }, 700)
      return
    }
    const started = (request.current += 1)
    onVerifyCode(account, value).then(
      (result) => {
        if (started !== request.current) return
        if (isSecondFactor(result)) refuse(labels.failed, labels.failed)
        else accept(addressOf(result, account))
      },
      (err: unknown) => {
        if (started !== request.current) return
        const message = authErrorMessage(err, labels.codeMismatch)
        refuse(message, message)
      },
    )
  }

  function changeCode(value: string) {
    if (busy || verified) return
    setCode(value)
    if (codeError && value) setCodeError('')
    if (value.length === 6) verify(value)
  }

  function resend() {
    if (busy || verified || resendIn > 0) return
    const sent = () => {
      setBusy(null)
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
    const started = (request.current += 1)
    onSendCode(account).then(
      () => {
        if (started === request.current) sent()
      },
      (err: unknown) => {
        if (started !== request.current) return
        const message = authErrorMessage(err, labels.failed)
        setBusy(null)
        setCodeError(message)
        setStatus(message)
      },
    )
  }

  function changeEmail() {
    settle()
    setAttempted(false)
    go('email', -1)
    setStatus(labels.editEmail)
  }

  function switchToPasskey() {
    settle()
    setMode('sign-in')
    go('passkey', -1)
    setStatus(offersPasskey ? labels.passkeyHint : labels.signInHint)
  }

  function switchMode() {
    settle()
    setAttempted(false)
    setSendError('')
    setCode('')
    if (signingUp) {
      setMode('sign-in')
      go('passkey', -1)
      setStatus(labels.signInHint)
      return
    }
    setMode('sign-up')
    go('email', 1)
    setStatus(labels.signUpHint)
  }

  const [signOutError, setSignOutError] = useState('')
  function signOut() {
    if (busy) return
    const signedOut = () => {
      settle()
      setEmail('')
      setTouched(false)
      setAttempted(false)
      setCode('')
      setMode('sign-in')
      go('passkey', -1)
      setStatus(labels.signedOut)
    }
    if (!onSignOut) {
      if (!live) signedOut()
      return
    }
    setSignOutError('')
    setBusy('signout')
    Promise.resolve()
      .then(onSignOut)
      .then(signedOut, (err: unknown) => {
        setBusy(null)
        const message = authErrorMessage(err, labels.failed)
        setSignOutError(message)
        setStatus(message)
      })
  }

  function openLegal(href: string, label: string) {
    return (event: { preventDefault: () => void }) => {
      if (!href.startsWith('#')) return
      event.preventDefault()
      setStatus(labels.opensHere(label))
    }
  }

  const passkeyLabel =
    passkey === 'waiting' ? (
      <>
        <PasskeyPulse reduce={reduce} />
        {labels.passkeyWaiting}
      </>
    ) : passkey === 'verified' ? (
      <>
        <Check size={16} strokeWidth={2} aria-hidden="true" />
        {labels.passkeyVerified}
      </>
    ) : (
      <>
        <FingerprintPattern size={16} strokeWidth={1.75} aria-hidden="true" />
        {labels.passkey}
      </>
    )

  return (
    <section
      className={cn(
        '@container/login-centered relative isolate grid w-full min-w-0 grid-rows-[var(--bar)_minmax(0,1fr)_var(--bar)] self-stretch justify-self-stretch overflow-hidden bg-page font-body tracking-body text-ink [--bar:64px]',
        fullScreen
          ? 'min-h-dvh rounded-none border-0'
          : 'min-h-[640px] rounded-panel border border-line',
        className,
      )}
      aria-label={signingUp ? labels.regionSignUp : labels.regionSignIn}
      onPointerMove={drift.onPointerMove}
      onPointerLeave={drift.onPointerLeave}
    >
      <motion.div
        className="pointer-events-none absolute inset-0 -z-1 mask-[radial-gradient(ellipse_72%_78%_at_50%_50%,#000_38%,transparent_100%)]"
        style={drift.style}
        aria-hidden="true"
      >
        <svg className="absolute inset-0 size-full overflow-visible">
          <svg x="50%" y="50%" overflow="visible">
            <line className={axisClass} x1="-2400" x2="2400" y1="0" y2="0" />
            <line className={axisClass} x1="0" x2="0" y1="-2400" y2="2400" />
            {rings.map((ring) => (
              <circle
                key={ring.r}
                className={cn(ringClass, ring.major ? 'stroke-line' : 'stroke-line-soft')}
                r={ring.r}
                cx="0"
                cy="0"
                style={{ '--k': ring.k } as CSSProperties}
              />
            ))}
          </svg>
        </svg>
      </motion.div>

      <header className={barClass}>
        <span className="inline-flex items-center gap-2 text-base/none font-medium [&_svg]:text-accent">
          {labels.brand}
        </span>
        {offersCode && (
          <p className="m-0 inline-flex min-w-0 items-center gap-1 text-sm leading-body whitespace-nowrap text-ink-2">
            <span className="relative inline-grid justify-items-end *:[grid-area:1/1]">
              {(['sign-in', 'sign-up'] as const).map((option) => (
                <motion.span
                  key={option}
                  aria-hidden={option !== mode || undefined}
                  initial={false}
                  animate={labelState(option === mode, reduce)}
                  transition={labelTransition(reduce)}
                >
                  {option === 'sign-up' ? labels.haveAccount : labels.noAccount}
                </motion.span>
              ))}
            </span>
            <button
              type="button"
              className="relative inline-grid min-h-control-sm cursor-pointer items-center justify-items-center rounded-button px-3 font-medium text-ink transition-[background-color] duration-fast ease-standard [-webkit-tap-highlight-color:transparent] *:[grid-area:1/1] hover:bg-hover active:bg-hover motion-reduce:transition-none @max-[400px]/login-centered:px-2"
              aria-label={signingUp ? labels.signIn : labels.signUp}
              onClick={switchMode}
            >
              {(['sign-in', 'sign-up'] as const).map((option) => (
                <motion.span
                  key={option}
                  aria-hidden="true"
                  initial={false}
                  animate={labelState(option === mode, reduce)}
                  transition={labelTransition(reduce)}
                >
                  {option === 'sign-up' ? labels.signIn : labels.signUp}
                </motion.span>
              ))}
            </button>
          </p>
        )}
      </header>

      <div className="grid min-w-0 place-items-center px-4 py-6 @max-[520px]/login-centered:p-4 @max-[400px]/login-centered:px-3">
        <div className="w-[min(100%,420px)] min-w-0 overflow-hidden rounded-surface border border-line bg-surface shadow-resting @max-[520px]/login-centered:rounded-panel">
          <motion.div className="overflow-hidden" style={{ height }}>
            <div ref={track} className="relative">
              <AnimatePresence mode="popLayout" initial={false} custom={custom}>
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
                      <h2>{labels.title}</h2>
                      <p>{offersPasskey ? labels.intro : labels.introNoPasskey}</p>
                    </div>
                    <div className="grid gap-3">
                      {offersPasskey && (
                        <Button
                          ref={passkeyRef}
                          type="button"
                          className="w-full"
                          aria-busy={passkey === 'waiting' || undefined}
                          aria-disabled={passkey !== 'idle' || !!busy || undefined}
                          onClick={startPasskey}
                        >
                          {passkeyLabel}
                        </Button>
                      )}
                      {(offersCode || passkey === 'waiting') && (
                        <Button
                          type="button"
                          variant={offersPasskey ? 'secondary' : 'primary'}
                          className="w-full"
                          aria-disabled={passkey === 'verified' || !!busy || undefined}
                          onClick={passkey === 'waiting' ? cancelPasskey : switchToEmail}
                        >
                          {passkey === 'waiting' ? (
                            labels.cancel
                          ) : (
                            <>
                              <Mail size={16} strokeWidth={1.75} aria-hidden="true" />
                              {offersPasskey ? labels.useEmail : labels.continueWithEmail}
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                    {offered.length > 0 && (
                      <>
                        {(offersPasskey || offersCode) && (
                          <div className="mx-0 my-5 flex items-center gap-3 text-xs/none text-ink-3 before:h-px before:flex-1 before:bg-line before:content-[''] after:h-px after:flex-1 after:bg-line after:content-['']">
                            {labels.or}
                          </div>
                        )}
                        <fieldset
                          className={cn(
                            'grid min-w-0 gap-2',
                            providerColumns[offered.length] ?? 'grid-cols-2',
                          )}
                          aria-label={labels.singleSignOn}
                        >
                          {offered.map((provider) => (
                            <Button
                              key={provider}
                              type="button"
                              variant="secondary"
                              className="min-w-0 px-2 @max-[400px]/login-centered:gap-1.5 @max-[400px]/login-centered:px-1 @max-[400px]/login-centered:text-xs"
                              aria-label={labels.continueWith(provider)}
                              aria-disabled={
                                passkey !== 'idle' || (!!busy && busy !== provider) || undefined
                              }
                              loading={busy === provider}
                              onClick={() => signInWith(provider)}
                            >
                              <ProviderMark provider={provider} />
                              {provider}
                            </Button>
                          ))}
                        </fieldset>
                      </>
                    )}
                    {homeError && (
                      <p role="alert" className="mx-0 mt-3 mb-0 text-xs leading-body text-red">
                        {homeError}
                      </p>
                    )}
                  </motion.div>
                )}

                {step === 'email' && (
                  <motion.div
                    key={`email-${mode}`}
                    className={stepClass}
                    custom={custom}
                    variants={stepMotion}
                    initial="enter"
                    animate="center"
                    exit="exit"
                  >
                    <div className={headingClass}>
                      {signingUp ? (
                        <>
                          <h2>{labels.signUpTitle}</h2>
                          <p>{labels.signUpIntro}</p>
                        </>
                      ) : (
                        <>
                          <h2>{labels.emailTitle}</h2>
                          <p>{labels.emailIntro}</p>
                        </>
                      )}
                    </div>
                    <form className="grid gap-4" onSubmit={submitEmail} noValidate>
                      <Input
                        ref={emailRef}
                        label={signingUp ? labels.workEmail : labels.email}
                        type="email"
                        name="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder={labels.emailPlaceholder}
                        value={email}
                        readOnly={busy === 'email'}
                        error={emailError}
                        onChange={(event) => setEmail(event.target.value)}
                        onBlur={() => {
                          if (email.trim()) setTouched(true)
                        }}
                      />
                      {/* Pressing the button must not blur the field being typed in: a blur shows that
                          field's error, the button moves down by the height of the message, and a press
                          in its upper part is released above it, so nothing is submitted. */}
                      <Button
                        type="submit"
                        className="w-full"
                        loading={busy === 'email'}
                        onMouseDown={(event) => event.preventDefault()}
                      >
                        {signingUp ? labels.createAccount : labels.sendCode}
                      </Button>
                    </form>
                    {!signingUp && (offersPasskey || offered.length > 0) && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="mx-0 mt-4 -mb-2 justify-self-center"
                        onClick={switchToPasskey}
                      >
                        {offersPasskey && (
                          <FingerprintPattern size={14} strokeWidth={1.75} aria-hidden="true" />
                        )}
                        {offersPasskey ? labels.usePasskey : labels.otherWays}
                      </Button>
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
                      <p>
                        {labels.codeIntro} <span className={addressClass}>{account}</span>.{' '}
                        <button
                          type="button"
                          className="cursor-pointer rounded-chip p-0 font-medium text-ink underline decoration-line-strong underline-offset-3 transition-[text-decoration-color] duration-fast ease-standard hover:decoration-current motion-reduce:transition-none"
                          onClick={changeEmail}
                        >
                          {labels.change}
                        </button>
                      </p>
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
                      <Button
                        type="submit"
                        className="w-full"
                        loading={busy === 'code'}
                        aria-disabled={verified || undefined}
                      >
                        {verified ? (
                          <>
                            <Check size={16} strokeWidth={2} aria-hidden="true" />
                            {labels.verified}
                          </>
                        ) : signingUp ? (
                          labels.verifyAndCreate
                        ) : (
                          labels.verify
                        )}
                      </Button>
                    </form>
                    <button
                      type="button"
                      className={textButtonClass}
                      aria-disabled={resendIn > 0 || verified || undefined}
                      aria-label={resendIn > 0 ? labels.resendWait(resendIn) : labels.resend}
                      onClick={resend}
                    >
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span
                          key={resendIn > 0 ? 'wait' : 'ready'}
                          className="inline-flex items-baseline gap-[.3em] whitespace-nowrap"
                          {...swap(reduce)}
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
                              ease: [...motionTokens.ease.inOut],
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
                            ease: [...motionTokens.ease.enter],
                            delay: 0.52,
                          },
                          opacity: { duration: motionTokens.duration.instant, delay: 0.52 },
                        }}
                      />
                    </svg>
                    <div className={headingClass}>
                      <h2 ref={doneRef} tabIndex={-1}>
                        {signingUp ? labels.welcome : labels.welcomeBack}
                      </h2>
                      {account ? (
                        <p>
                          {signingUp ? labels.readyBefore : labels.signedInBefore}{' '}
                          <span className={addressClass}>{account}</span>
                          {signingUp ? '' : labels.signedInAfter}
                        </p>
                      ) : (
                        <p>{signingUp ? labels.readyBefore : labels.signedInAlone}</p>
                      )}
                    </div>
                    <dl className="mx-0 -mt-2 mb-6 grid border-t border-line p-0 [&_dd]:m-0 [&_dd]:text-right [&_div]:flex [&_div]:justify-between [&_div]:gap-4 [&_div]:border-b [&_div]:border-line [&_div]:py-3 [&_div]:text-sm [&_div]:leading-body [&_dt]:text-ink-2">
                      <div>
                        <dt>{labels.method}</dt>
                        <dd>{methodName(method)}</dd>
                      </div>
                      {labels.remembered && (
                        <div>
                          <dt>{labels.thisDevice}</dt>
                          <dd>{labels.remembered}</dd>
                        </div>
                      )}
                    </dl>
                    {signOutError && (
                      <p role="alert" className="text-sm text-red">
                        {signOutError}
                      </p>
                    )}
                    {(!live || onSignOut) && (
                      <Button
                        type="button"
                        variant="secondary"
                        className="w-full"
                        loading={busy === 'signout'}
                        onClick={signOut}
                      >
                        {labels.signOut}
                      </Button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>

      <footer className={cn(barClass, 'text-xs leading-body text-ink-3')}>
        <output className="sr-only" aria-live="polite">
          {status}
        </output>
        <span
          className="relative block min-w-0 flex-1 *:block *:overflow-hidden *:text-ellipsis *:whitespace-nowrap"
          aria-hidden="true"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span key={status} {...swap(reduce)}>
              {status}
            </motion.span>
          </AnimatePresence>
        </span>
        <nav
          className="flex flex-none gap-1 [&_a]:inline-flex [&_a]:min-h-8 [&_a]:items-center [&_a]:rounded-button [&_a]:px-2 [&_a]:text-ink-2 [&_a]:no-underline [&_a]:transition-[color,background-color] [&_a]:duration-fast [&_a]:ease-standard [&_a]:hover:bg-hover [&_a]:hover:text-ink [&_a]:active:text-ink motion-reduce:[&_a]:transition-none"
          aria-label={labels.legal}
        >
          <ProvidedLink href={termsHref} onClick={openLegal(termsHref, labels.terms)}>
            {labels.terms}
          </ProvidedLink>
          <ProvidedLink href={privacyHref} onClick={openLegal(privacyHref, labels.privacy)}>
            {labels.privacy}
          </ProvidedLink>
        </nav>
      </footer>
    </section>
  )
}

export default LoginCentered
