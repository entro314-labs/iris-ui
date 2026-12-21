'use client'

import { Building2, KeyRound, Monitor } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'

import { ProviderMark, isIdentityRequired, useAuthTask as useTask } from '@/lib/auth-flow'
import type {
  AuthProvider,
  DeleteAccountResult,
  IdentityWay,
  OwnedOrganization,
} from '@/lib/auth-flow'
import { AccountSection as Section } from '@/registry/components/account-section/account-section'
import { AlertDialog } from '@/registry/components/alert-dialog/alert-dialog'
import { Badge } from '@/registry/components/badge/badge'
import { Button } from '@/registry/components/button/button'
import { ConfirmMorph } from '@/registry/components/confirm-morph/confirm-morph'
import { CopyField } from '@/registry/components/copy-field/copy-field'
import { Dialog, DialogContent } from '@/registry/components/dialog/dialog'
import { Input } from '@/registry/components/input/input'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@/registry/components/item/item'
import { OtpInput } from '@/registry/components/otp-input/otp-input'
import { PasswordField } from '@/registry/components/password-field/password-field'
import { PasswordStrength } from '@/registry/components/password-strength/password-strength'
import type {
  PasswordRule,
  PasswordStrengthMessagesInput,
  PasswordStrengthResult,
} from '@/registry/components/password-strength/password-strength'
import { QrCode } from '@/registry/components/qr-code/qr-code'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'

/** A place the account is signed in. */
export interface AccountSession {
  id: string
  /** What signed in: "Chrome on macOS". */
  device: string
  /** Where and when: "Athens · active 2 hours ago". */
  detail?: string
  /** The session this page is open in. It cannot be signed out from here. */
  current?: boolean
}

export interface AccountPasskey {
  id: string
  name: string
  /** When it was added, or where it lives: "Added 12 May". */
  detail?: string
}

/** A single sign-on provider the account is connected to. */
export interface AccountConnection {
  provider: AuthProvider
  /** The address or name at the provider. */
  account?: string
}

/** What an authenticator app needs, and the codes that work without it. */
/** A second step that can be turned on from here. */
export type TwoFactorMethod = 'totp' | 'passkey'

export interface TwoFactorSetup {
  /** The `otpauth://` address the app reads. Left out when the second step is a passkey. */
  uri?: string
  /** Empty when the account keeps the codes it already has: none are shown then. */
  backupCodes: string[]
}

/** Every word the block draws or announces. */
export interface AccountSecurityLabels {
  /** A handler failed without a message of its own. */
  failed: string
  cancel: string
  continue: string
  passwordTitle: string
  passwordIntro: string
  changePassword: string
  currentPassword: string
  newPassword: string
  passwordMissing: string
  passwordShort: (minLength: number) => string
  savePassword: string
  passwordChanged: string
  twoFactorTitle: string
  twoFactorIntro: string
  on: string
  off: string
  turnOn: string
  turnOff: string
  /** Above the password field that turning two-factor on or off asks for. */
  confirmPassword: string
  /** Names the choice between second steps, when there is more than one. */
  method: string
  methodApp: string
  methodPasskey: string
  setupIntro: string
  /** Above the backup codes, when the second step is a passkey. */
  passkeySetupIntro: string
  confirmPasskey: string
  /** The accessible name of the QR code. */
  setupQr: string
  /** Above the key, for people who cannot scan. */
  setupKey: string
  backupCodes: string
  backupCodesIntro: string
  /** In place of the backup codes, when the account keeps the ones it has. */
  backupCodesKept: string
  setupCode: string
  codeIncomplete: string
  verify: string
  done: string
  passkeysTitle: string
  passkeysIntro: string
  addPasskey: string
  noPasskeys: string
  remove: string
  removePasskey: (name: string) => string
  removing: string
  removed: string
  sessionsTitle: string
  sessionsIntro: string
  thisDevice: string
  signOut: string
  signOutOf: (device: string) => string
  signOutOthers: string
  connectionsTitle: string
  connectionsIntro: string
  connect: string
  disconnect: string
  connectProvider: (provider: string) => string
  disconnectProvider: (provider: string) => string
  /** A connection without an account name to show. */
  connected: string
  notConnected: string
  /** The question a change waits on, when the server wants proof of who is asking first. */
  identityTitle: string
  /** What to do, for each way of answering it. */
  identityIntro: Record<IdentityWay, string>
  identityPassword: string
  identityCode: string
  identityBackupCode: string
  /** The button that emails the code, for the way that takes one sent to the account's address. */
  sendIdentityCode: string
  /** What to do once that code is on its way. */
  identityCodeSent: string
  resendIdentityCode: string
  backupCodeMissing: string
  /** The links to the other ways the account has. */
  useIdentityWay: Record<IdentityWay, string>
  closeIdentity: string
  deleteTitle: string
  deleteIntro: string
  /** The button of the section, and the answer that confirms the first question. */
  deleteAccount: string
  deleteQuestion: string
  deleteWarning: string
  /** The second question, when the account is the only owner of organizations. */
  deleteOrganizationsQuestion: (count: number) => string
  deleteOrganizationsWarning: string
  /** What has to be typed before the account is deleted over those organizations. */
  deleteOrganizationsPhrase: string
  deleteOrganizationsPhraseLabel: (phrase: string) => string
  deleteAnyway: string
  /** In place of the button, once a link to confirm is on its way to the account's address. */
  deleteEmailSent: string
  accountDeleted: string
}

export const defaultAccountSecurityLabels: AccountSecurityLabels = {
  failed: 'Something went wrong. Try again.',
  cancel: 'Cancel',
  continue: 'Continue',
  passwordTitle: 'Password',
  passwordIntro: 'Use a password you use nowhere else.',
  changePassword: 'Change password',
  currentPassword: 'Current password',
  newPassword: 'New password',
  passwordMissing: 'Enter your current password.',
  passwordShort: (minLength) => `Use at least ${minLength} characters.`,
  savePassword: 'Save password',
  passwordChanged: 'Password changed.',
  twoFactorTitle: 'Two-factor authentication',
  twoFactorIntro: 'Ask for a second step after your password.',
  on: 'On',
  off: 'Off',
  turnOn: 'Turn on',
  turnOff: 'Turn off',
  confirmPassword: 'Your password',
  method: 'Second step',
  methodApp: 'Authenticator app',
  methodPasskey: 'Passkey',
  setupIntro: 'Scan this with your authenticator app, then enter the code it shows.',
  passkeySetupIntro: 'Save these backup codes, then use your passkey to turn two-factor on.',
  confirmPasskey: 'Use your passkey',
  setupQr: 'Setup code for your authenticator app',
  setupKey: 'Or type this key into the app',
  backupCodes: 'Backup codes',
  backupCodesIntro:
    'Each works once when you cannot take the second step. Keep them somewhere safe.',
  backupCodesKept: 'The backup codes you already saved still work.',
  setupCode: 'Code from your app',
  codeIncomplete: 'Enter all 6 digits.',
  verify: 'Verify',
  done: 'Done',
  passkeysTitle: 'Passkeys',
  passkeysIntro: 'Sign in with your fingerprint, face or a security key.',
  addPasskey: 'Add a passkey',
  noPasskeys: 'No passkeys yet.',
  remove: 'Remove',
  removePasskey: (name) => `Remove ${name}?`,
  removing: 'Removing',
  removed: 'Removed',
  sessionsTitle: 'Where you are signed in',
  sessionsIntro: 'Sign out of a device you no longer use or do not recognise.',
  thisDevice: 'This device',
  signOut: 'Sign out',
  signOutOf: (device) => `Sign out of ${device}`,
  signOutOthers: 'Sign out everywhere else',
  connectionsTitle: 'Connected accounts',
  connectionsIntro: 'Sign in with an account you already have.',
  connect: 'Connect',
  disconnect: 'Disconnect',
  connectProvider: (provider) => `Connect ${provider}`,
  disconnectProvider: (provider) => `Disconnect ${provider}`,
  connected: 'Connected',
  notConnected: 'Not connected',
  identityTitle: 'First, is it you?',
  identityIntro: {
    password: 'Enter your password to go on.',
    'email-code': 'We will email a 6-digit code to the address of this account.',
    totp: 'Enter the 6-digit code from your authenticator app.',
    'backup-code': 'Enter one of the backup codes you saved. Each works once.',
    passkey: 'Confirm it is you with your security key or this device.',
  },
  identityPassword: 'Password',
  identityCode: 'Verification code',
  identityBackupCode: 'Backup code',
  sendIdentityCode: 'Email me a code',
  identityCodeSent: 'We emailed you a 6-digit code. Enter it here.',
  resendIdentityCode: 'Send it again',
  backupCodeMissing: 'Enter a backup code.',
  useIdentityWay: {
    password: 'Use your password',
    'email-code': 'Use a code by email',
    totp: 'Use your authenticator app',
    'backup-code': 'Use a backup code',
    passkey: 'Use a passkey',
  },
  closeIdentity: 'Cancel and close',
  deleteTitle: 'Delete account',
  deleteIntro: 'Remove your account and sign out everywhere. This cannot be undone.',
  deleteAccount: 'Delete account',
  deleteQuestion: 'Delete your account?',
  deleteWarning:
    'Your account, the ways you sign in and every place you are signed in are removed for good.',
  deleteOrganizationsQuestion: (count) =>
    count === 1
      ? 'Leave this organization without an owner?'
      : 'Leave these organizations without an owner?',
  deleteOrganizationsWarning:
    'You are the only owner. Once your account is gone, nobody can manage what is listed here. Make someone else an owner or delete it first, or go on.',
  deleteOrganizationsPhrase: 'delete my account',
  deleteOrganizationsPhraseLabel: (phrase) => `Type “${phrase}” to go on`,
  deleteAnyway: 'Delete account anyway',
  deleteEmailSent: 'We sent a link to your email address. Open it to finish deleting your account.',
  accountDeleted: 'Your account is deleted.',
}

/**
 * The block draws what it is given and calls a handler for every change; it keeps no account data
 * of its own. Each section shows when its data or its handler is passed. Handlers follow
 * `@/lib/auth-flow`: throw an `Error` to show its message in the section.
 */
export interface AccountSecurityProps {
  /** Change the password. Shows the password section. */
  onChangePassword?: (current: string, next: string) => Promise<void>
  /** The shortest new password the form accepts. */
  minLength?: number
  /**
   * The strength meter's rules: other requirements, or the built-in ones with translated labels
   * (`createPasswordRules`).
   */
  strengthRules?: PasswordRule[]
  /** The strength meter's words, translated or reworded. */
  strengthMessages?: PasswordStrengthMessagesInput
  /** Whether two-factor is on. Shows the two-factor section. */
  twoFactor?: boolean
  /** The second steps that can be turned on. More than one shows a choice. */
  twoFactorMethods?: TwoFactorMethod[]
  /** Start turning two-factor on: answer the backup codes, and what the authenticator app needs. */
  onEnableTwoFactor?: (password: string, method: TwoFactorMethod) => Promise<TwoFactorSetup>
  /**
   * Prove the second step, which is what turns two-factor on: check the first code from the app, or
   * run the passkey ceremony (the code is then empty).
   */
  onConfirmTwoFactor?: (code: string, method: TwoFactorMethod) => Promise<void>
  onDisableTwoFactor?: (password: string) => Promise<void>
  /** The account's passkeys. Shows the passkeys section. */
  passkeys?: AccountPasskey[]
  onAddPasskey?: () => Promise<void>
  onRemovePasskey?: (id: string) => Promise<void>
  /** Where the account is signed in. Shows the sessions section. */
  sessions?: AccountSession[]
  onRevokeSession?: (id: string) => Promise<void>
  onRevokeOtherSessions?: () => Promise<void>
  /** The providers an account can connect. Shows the connected accounts section. */
  providers?: AuthProvider[]
  /** The providers it is connected to. */
  connections?: AccountConnection[]
  onConnect?: (provider: AuthProvider) => Promise<void>
  onDisconnect?: (provider: AuthProvider) => Promise<void>
  /**
   * How the account can answer "is it you?", the first way shown first. With `onConfirmIdentity`
   * and at least one way, a change the server refuses for want of that proof opens the question in
   * a dialog and is made again once it is answered. A handler says the server refused for that by
   * throwing an `Error` named `IdentityRequired`. Without them the refusal shows as any other.
   */
  identityWays?: IdentityWay[]
  /**
   * Prove it: check the password or the code, or run the passkey ceremony (the value is then
   * empty). Throw an `Error` to show its message in the dialog.
   */
  onConfirmIdentity?: (way: IdentityWay, value: string) => Promise<void>
  /**
   * Email a code to the account's own address, for the `email-code` way. Without it that way is not
   * offered. The code goes out when the person asks for it, not when the question opens.
   */
  onSendIdentityCode?: () => Promise<void>
  /**
   * Delete the account. Shows the delete section. Resolve with nothing once it is deleted, with `{
   * confirmByEmail: true }` when a link to confirm went to the account's address, or with `{
   * soleOwnerOf }` when the account is the only owner of organizations: the block lists them, asks
   * for a typed confirmation, and calls this again with their ids.
   */
  onDeleteAccount?: (acknowledged?: string[]) => Promise<DeleteAccountResult>
  /** Replace any of the block's words. */
  labels?: Partial<AccountSecurityLabels>
  className?: string
}

const noConnections: AccountConnection[] = []
const noWays: IdentityWay[] = []
/** A text-only button, as the sign-in block's "use another way" links are. */
const textButtonClass =
  'cursor-pointer rounded-chip p-0 font-medium text-ink underline decoration-line-strong underline-offset-3 transition-[text-decoration-color] duration-fast ease-standard hover:decoration-current motion-reduce:transition-none'
const appOnly: TwoFactorMethod[] = ['totp']

/** A change that waits on "is it you?": how to make it again, and how to give it up. */
interface WaitingChange {
  id: number
  repeat: () => void
  giveUp: () => void
}

/**
 * Holds a change the server refused for want of proof of who is asking, while the person gives it.
 * `gate` wraps a handler: its promise stays open across the question, so the section that asked
 * keeps its button busy, then settles with the second try, or with the refusal when the person
 * gives up. The second try is not held again.
 */
function useIdentityStep(canAsk: boolean) {
  const [waiting, setWaiting] = useState<WaitingChange | null>(null)
  // Asking turned off drops the question during render, before the dialog can show it again.
  const [couldAsk, setCouldAsk] = useState(canAsk)
  if (couldAsk !== canAsk) {
    setCouldAsk(canAsk)
    if (!canAsk) setWaiting(null)
  }

  const sequence = useRef(0)
  const active = useRef<WaitingChange | null>(null)
  const enabled = useRef(canAsk)
  useLayoutEffect(() => {
    enabled.current = canAsk
    return () => {
      enabled.current = false
      active.current?.giveUp()
      active.current = null
    }
  }, [canAsk])

  // Only the dialog that owns this request may consume it, once.
  function finish(action: 'repeat' | 'giveUp') {
    if (!waiting || active.current !== waiting) return
    active.current = null
    setWaiting(null)
    waiting[action]()
  }

  function gate<Args extends unknown[], Result>(
    handler: ((...args: Args) => Promise<Result>) | undefined,
  ) {
    if (!handler || !canAsk) return handler
    return async (...args: Args): Promise<Result> => {
      try {
        return await handler(...args)
      } catch (err) {
        if (!isIdentityRequired(err) || !enabled.current || active.current) throw err
        return new Promise<Result>((resolve, reject) => {
          active.current = {
            id: ++sequence.current,
            repeat: () => {
              Promise.resolve()
                .then(async () => handler(...args))
                .then(resolve, reject)
            },
            giveUp: () => {
              reject(err)
            },
          }
          setWaiting(active.current)
        })
      }
    }
  }

  return {
    waiting,
    gate,
    /** The proof was given: the change is made again. */
    proved: () => {
      finish('repeat')
    },
    /** Given up: the change fails with the server's refusal. */
    giveUp: () => {
      finish('giveUp')
    },
  }
}

/** The fields of "is it you?", for the way being taken. Mounted anew for each question. */
function IdentityForm({
  labels,
  ways,
  onConfirmIdentity,
  onSendIdentityCode,
  onProved,
  onCancel,
}: {
  labels: AccountSecurityLabels
  ways: IdentityWay[]
  onConfirmIdentity: (way: IdentityWay, value: string) => Promise<void>
  onSendIdentityCode?: () => Promise<void>
  onProved: () => void
  onCancel: () => void
}) {
  const task = useTask(labels.failed)
  const [way, setWay] = useState<IdentityWay>(ways[0] ?? 'password')
  const [value, setValue] = useState('')
  /** A code is on its way to the account's address: the field for it shows. */
  const [codeSent, setCodeSent] = useState(false)
  const awaitsCode = way === 'email-code' && !codeSent

  async function sendCode() {
    if (!onSendIdentityCode) return
    if (await task.run('send', onSendIdentityCode)) {
      setValue('')
      setCodeSent(true)
    }
  }

  async function prove(entered: string) {
    if (way === 'password' && !entered) {
      task.setError(labels.passwordMissing)
      return
    }
    if ((way === 'totp' || way === 'email-code') && entered.length < 6) {
      task.setError(labels.codeIncomplete)
      return
    }
    if (way === 'backup-code' && !entered.trim()) {
      task.setError(labels.backupCodeMissing)
      return
    }
    if (
      await task.run('prove', async () =>
        onConfirmIdentity(
          way,
          way === 'password' ? entered : way === 'passkey' ? '' : entered.trim(),
        ),
      )
    )
      onProved()
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (awaitsCode) void sendCode()
        else void prove(way === 'passkey' ? '' : value)
      }}
      noValidate
    >
      <p className="m-0 text-ink-2">
        {way === 'email-code' && codeSent ? labels.identityCodeSent : labels.identityIntro[way]}
      </p>
      {way === 'password' && (
        <PasswordField
          label={labels.identityPassword}
          name="current-password"
          autoComplete="current-password"
          value={value}
          readOnly={!!task.busy}
          onChange={(event) => setValue(event.target.value)}
        />
      )}
      {(way === 'totp' || (way === 'email-code' && codeSent)) && (
        <OtpInput
          label={labels.identityCode}
          value={value}
          onChange={(next) => {
            if (task.busy) return
            setValue(next)
            if (next.length === 6) void prove(next)
          }}
        />
      )}
      {way === 'backup-code' && (
        <Input
          label={labels.identityBackupCode}
          name="backup-code"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          readOnly={!!task.busy}
          onChange={(event) => setValue(event.target.value)}
        />
      )}
      {task.error && (
        <p role="alert" className="m-0 text-red">
          {task.error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          size="sm"
          loading={task.busy === 'prove' || (awaitsCode && !!task.busy)}
        >
          {awaitsCode
            ? labels.sendIdentityCode
            : way === 'passkey'
              ? labels.confirmPasskey
              : labels.continue}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          {labels.cancel}
        </Button>
      </div>
      {(ways.length > 1 || (way === 'email-code' && codeSent)) && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3">
          {way === 'email-code' && codeSent && (
            <button
              type="button"
              className={textButtonClass}
              onClick={() => {
                if (!task.busy) void sendCode()
              }}
            >
              {labels.resendIdentityCode}
            </button>
          )}
          {ways
            .filter((other) => other !== way)
            .map((other) => (
              <button
                key={other}
                type="button"
                className={textButtonClass}
                onClick={() => {
                  if (task.busy) return
                  setWay(other)
                  setValue('')
                  task.setError('')
                }}
              >
                {labels.useIdentityWay[other]}
              </button>
            ))}
        </div>
      )}
    </form>
  )
}

function PasswordSection({
  labels,
  minLength,
  strengthRules,
  strengthMessages,
  onChangePassword,
}: {
  labels: AccountSecurityLabels
  minLength: number
  strengthRules: PasswordRule[] | undefined
  strengthMessages: PasswordStrengthMessagesInput | undefined
  onChangePassword: (current: string, next: string) => Promise<void>
}) {
  const task = useTask(labels.failed)
  const [open, setOpen] = useState(false)
  const [changed, setChanged] = useState(false)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [strength, setStrength] = useState<PasswordStrengthResult | null>(null)

  function close() {
    setOpen(false)
    setCurrent('')
    setNext('')
    task.setError('')
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!current) {
      task.setError(labels.passwordMissing)
      return
    }
    if (!next || strength?.short) {
      task.setError(labels.passwordShort(minLength))
      return
    }
    if (await task.run('save', async () => onChangePassword(current, next))) {
      close()
      setChanged(true)
    }
  }

  return (
    <Section
      title={labels.passwordTitle}
      intro={labels.passwordIntro}
      error={task.error}
      action={
        !open && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setChanged(false)
              setOpen(true)
            }}
          >
            {labels.changePassword}
          </Button>
        )
      }
    >
      {changed && (
        <p role="status" className="m-0 text-sm leading-body text-green">
          {labels.passwordChanged}
        </p>
      )}
      {open && (
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            void submit(event)
          }}
          noValidate
        >
          <PasswordField
            label={labels.currentPassword}
            name="current-password"
            autoComplete="current-password"
            value={current}
            readOnly={!!task.busy}
            onChange={(event) => setCurrent(event.target.value)}
          />
          <PasswordStrength
            label={labels.newPassword}
            name="new-password"
            autoComplete="new-password"
            value={next}
            shortLength={minLength}
            rules={strengthRules}
            messages={strengthMessages}
            readOnly={!!task.busy}
            onValueChange={(value, result) => {
              setNext(value)
              setStrength(result)
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" loading={task.busy === 'save'}>
              {labels.savePassword}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={close}>
              {labels.cancel}
            </Button>
          </div>
        </form>
      )}
    </Section>
  )
}

function TwoFactorSection({
  labels,
  enabled,
  methods,
  onEnableTwoFactor,
  onConfirmTwoFactor,
  onDisableTwoFactor,
}: {
  labels: AccountSecurityLabels
  enabled: boolean
  methods: TwoFactorMethod[]
  onEnableTwoFactor?: AccountSecurityProps['onEnableTwoFactor']
  onConfirmTwoFactor?: AccountSecurityProps['onConfirmTwoFactor']
  onDisableTwoFactor?: (password: string) => Promise<void>
}) {
  const task = useTask(labels.failed)
  const [chosen, setChosen] = useState<TwoFactorMethod>()
  // A method that is no longer offered falls back to the first that is.
  const method = chosen && methods.includes(chosen) ? chosen : (methods[0] ?? 'totp')
  const [asking, setAsking] = useState(false)
  const [password, setPassword] = useState('')
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null)
  const [code, setCode] = useState('')
  // Nothing to turn on when no second step is offered.
  const change = enabled ? onDisableTwoFactor : methods.length > 0 ? onEnableTwoFactor : undefined

  function close() {
    setAsking(false)
    setPassword('')
    setSetup(null)
    setCode('')
    task.setError('')
  }

  async function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!password) {
      task.setError(labels.passwordMissing)
      return
    }
    if (enabled) {
      if (await task.run('password', async () => onDisableTwoFactor?.(password))) close()
      return
    }
    let answer: TwoFactorSetup | undefined
    const started = await task.run('password', async () => {
      answer = await onEnableTwoFactor?.(password, method)
    })
    if (started && answer) {
      setAsking(false)
      setPassword('')
      setSetup(answer)
    }
  }

  async function verify(value: string) {
    if (value.length < 6) {
      task.setError(labels.codeIncomplete)
      return
    }
    if (await task.run('code', async () => onConfirmTwoFactor?.(value, 'totp'))) close()
    else setCode('')
  }

  async function confirmWithPasskey() {
    if (await task.run('code', async () => onConfirmTwoFactor?.('', 'passkey'))) close()
  }

  return (
    <Section
      title={labels.twoFactorTitle}
      intro={labels.twoFactorIntro}
      error={task.error}
      action={
        <div className="flex flex-none items-center gap-3">
          <Badge tone={enabled ? 'success' : 'neutral'}>{enabled ? labels.on : labels.off}</Badge>
          {change && !asking && !setup && (
            <Button type="button" variant="secondary" size="sm" onClick={() => setAsking(true)}>
              {enabled ? labels.turnOff : labels.turnOn}
            </Button>
          )}
        </div>
      }
    >
      {asking && (
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            void submitPassword(event)
          }}
          noValidate
        >
          {!enabled && methods.length > 1 && (
            <SegmentedControl
              label={labels.method}
              size="sm"
              className="justify-self-start"
              value={method}
              onValueChange={(value) => {
                if (!task.busy) setChosen(methods.find((item) => item === value))
              }}
              options={methods.map((item) => ({
                value: item,
                label: item === 'passkey' ? labels.methodPasskey : labels.methodApp,
              }))}
            />
          )}
          <PasswordField
            label={labels.confirmPassword}
            name="password"
            autoComplete="current-password"
            value={password}
            readOnly={!!task.busy}
            onChange={(event) => setPassword(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" loading={task.busy === 'password'}>
              {labels.continue}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={close}>
              {labels.cancel}
            </Button>
          </div>
        </form>
      )}
      {setup && (
        <div className="grid gap-4">
          {(method === 'totp' || setup.backupCodes.length > 0) && (
            <p className="m-0 text-sm leading-body text-pretty text-ink-2">
              {method === 'passkey' ? labels.passkeySetupIntro : labels.setupIntro}
            </p>
          )}
          {method === 'totp' && setup.uri && (
            <>
              <QrCode value={setup.uri} label={labels.setupQr} />
              <CopyField
                label={labels.setupKey}
                value={new URL(setup.uri).searchParams.get('secret') ?? setup.uri}
                size="sm"
              />
            </>
          )}
          {setup.backupCodes.length > 0 ? (
            <CopyField
              label={labels.backupCodes}
              description={labels.backupCodesIntro}
              value={setup.backupCodes.join(' ')}
              size="sm"
            />
          ) : (
            <p className="m-0 text-sm leading-body text-pretty text-ink-2">
              {labels.backupCodesKept}
            </p>
          )}
          {!onConfirmTwoFactor && (
            <Button type="button" size="sm" className="justify-self-start" onClick={close}>
              {labels.done}
            </Button>
          )}
          {onConfirmTwoFactor && method === 'passkey' && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                loading={task.busy === 'code'}
                onClick={() => {
                  void confirmWithPasskey()
                }}
              >
                {labels.confirmPasskey}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={close}>
                {labels.cancel}
              </Button>
            </div>
          )}
          {onConfirmTwoFactor && method === 'totp' && (
            <form
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault()
                void verify(code)
              }}
              noValidate
            >
              <OtpInput
                label={labels.setupCode}
                value={code}
                onChange={(value) => {
                  if (task.busy) return
                  setCode(value)
                  if (value.length === 6) void verify(value)
                }}
              />
              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="sm" loading={task.busy === 'code'}>
                  {labels.verify}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={close}>
                  {labels.cancel}
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </Section>
  )
}

/**
 * Deleting the account: one question, and a second one that has to be typed through when the
 * account is the only owner of organizations. Each question closes before the handler runs, so the
 * section's button carries the wait and "is it you?" can open alone.
 */
function DeleteAccountSection({
  labels,
  onDeleteAccount,
}: {
  labels: AccountSecurityLabels
  onDeleteAccount: (acknowledged?: string[]) => Promise<DeleteAccountResult>
}) {
  const task = useTask(labels.failed)
  /**
   * The organizations the server will not leave without an owner unasked. Kept while its question
   * closes.
   */
  const [owned, setOwned] = useState<OwnedOrganization[]>([])
  const [askingAboutOwned, setAskingAboutOwned] = useState(false)
  const [outcome, setOutcome] = useState<'sent' | 'deleted' | null>(null)

  function remove(acknowledged?: string[]) {
    void task.run('delete', async () => {
      const result = await onDeleteAccount(acknowledged)
      if (result && 'soleOwnerOf' in result) {
        setOwned(result.soleOwnerOf)
        setAskingAboutOwned(true)
        return
      }
      setOutcome(result && 'confirmByEmail' in result ? 'sent' : 'deleted')
    })
  }

  return (
    <Section
      tone="danger"
      title={labels.deleteTitle}
      intro={labels.deleteIntro}
      error={task.error}
      action={
        outcome === null && (
          <AlertDialog
            tone="danger"
            trigger={
              <Button type="button" variant="danger" size="sm" loading={task.busy === 'delete'}>
                {labels.deleteAccount}
              </Button>
            }
            title={labels.deleteQuestion}
            description={labels.deleteWarning}
            confirmLabel={labels.deleteAccount}
            cancelLabel={labels.cancel}
            onConfirm={() => {
              remove()
            }}
          />
        )
      }
    >
      {outcome !== null && (
        <p role="status" className="m-0 text-sm leading-body text-ink-2">
          {outcome === 'sent' ? labels.deleteEmailSent : labels.accountDeleted}
        </p>
      )}
      <AlertDialog
        tone="danger"
        open={askingAboutOwned}
        onOpenChange={setAskingAboutOwned}
        title={labels.deleteOrganizationsQuestion(owned.length)}
        description={labels.deleteOrganizationsWarning}
        confirmLabel={labels.deleteAnyway}
        cancelLabel={labels.cancel}
        confirmPhrase={labels.deleteOrganizationsPhrase}
        confirmPhraseLabel={labels.deleteOrganizationsPhraseLabel(labels.deleteOrganizationsPhrase)}
        onConfirm={() => {
          remove(owned.map((organization) => organization.id))
        }}
      >
        <ItemGroup divided>
          {owned.map((organization) => (
            <Item key={organization.id} as="li" size="sm">
              <ItemMedia variant="icon">
                <Building2 size={16} strokeWidth={1.75} aria-hidden="true" />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>
                  <span>{organization.name}</span>
                </ItemTitle>
              </ItemContent>
            </Item>
          ))}
        </ItemGroup>
      </AlertDialog>
    </Section>
  )
}

export function AccountSecurity({
  onChangePassword: changePassword,
  minLength = 8,
  strengthRules,
  strengthMessages,
  twoFactor,
  twoFactorMethods = appOnly,
  onEnableTwoFactor: enableTwoFactor,
  onConfirmTwoFactor: confirmTwoFactor,
  onDisableTwoFactor: disableTwoFactor,
  passkeys,
  onAddPasskey: addPasskey,
  onRemovePasskey: removePasskey,
  sessions,
  onRevokeSession: revokeSession,
  onRevokeOtherSessions: revokeOtherSessions,
  providers,
  connections = noConnections,
  onConnect: connect,
  onDisconnect: disconnect,
  identityWays: accountWays = noWays,
  onConfirmIdentity,
  onSendIdentityCode,
  onDeleteAccount: deleteAccount,
  labels: labelOverrides,
  className,
}: AccountSecurityProps) {
  const labels = { ...defaultAccountSecurityLabels, ...labelOverrides }
  // A code by email is a way only where the app can send one.
  const identityWays = onSendIdentityCode
    ? accountWays
    : accountWays.filter((way) => way !== 'email-code')
  // Every change goes through "is it you?": the ones the server lets through are untouched.
  const identity = useIdentityStep(!!onConfirmIdentity && identityWays.length > 0)
  const identityFields = useRef<HTMLDivElement | null>(null)
  const onChangePassword = identity.gate(changePassword)
  const onEnableTwoFactor = identity.gate(enableTwoFactor)
  const onConfirmTwoFactor = identity.gate(confirmTwoFactor)
  const onDisableTwoFactor = identity.gate(disableTwoFactor)
  const onAddPasskey = identity.gate(addPasskey)
  const onRemovePasskey = identity.gate(removePasskey)
  const onRevokeSession = identity.gate(revokeSession)
  const onRevokeOtherSessions = identity.gate(revokeOtherSessions)
  const onConnect = identity.gate(connect)
  const onDisconnect = identity.gate(disconnect)
  const onDeleteAccount = identity.gate(deleteAccount)
  const passkeyTask = useTask(labels.failed)
  const sessionTask = useTask(labels.failed)
  const connectionTask = useTask(labels.failed)
  const others = sessions?.some((session) => !session.current)

  return (
    <div
      className={`@container/account grid w-[min(100%,640px)] min-w-0 gap-4 font-body tracking-body text-ink ${className ?? ''}`}
    >
      {onChangePassword && (
        <PasswordSection
          labels={labels}
          minLength={minLength}
          strengthRules={strengthRules}
          strengthMessages={strengthMessages}
          onChangePassword={onChangePassword}
        />
      )}

      {twoFactor !== undefined && (
        <TwoFactorSection
          labels={labels}
          enabled={twoFactor}
          methods={twoFactorMethods}
          onEnableTwoFactor={onEnableTwoFactor}
          onConfirmTwoFactor={onConfirmTwoFactor}
          onDisableTwoFactor={onDisableTwoFactor}
        />
      )}

      {passkeys && (
        <Section
          title={labels.passkeysTitle}
          intro={labels.passkeysIntro}
          error={passkeyTask.error}
          action={
            onAddPasskey && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={passkeyTask.busy === 'add'}
                onClick={() => {
                  void passkeyTask.run('add', onAddPasskey)
                }}
              >
                {labels.addPasskey}
              </Button>
            )
          }
        >
          {passkeys.length === 0 ? (
            <p className="m-0 text-sm leading-body text-ink-3">{labels.noPasskeys}</p>
          ) : (
            <ItemGroup divided>
              {passkeys.map((passkey) => (
                <Item key={passkey.id} as="li" size="sm">
                  <ItemMedia variant="icon">
                    <KeyRound size={16} strokeWidth={1.75} aria-hidden="true" />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>
                      <span>{passkey.name}</span>
                    </ItemTitle>
                    {passkey.detail && <ItemDescription>{passkey.detail}</ItemDescription>}
                  </ItemContent>
                  {onRemovePasskey && (
                    <ItemActions>
                      <ConfirmMorph
                        label={labels.remove}
                        prompt={labels.removePasskey(passkey.name)}
                        confirmLabel={labels.remove}
                        cancelLabel={labels.cancel}
                        pendingLabel={labels.removing}
                        doneLabel={labels.removed}
                        errorLabel={labels.failed}
                        onConfirm={async () => onRemovePasskey(passkey.id)}
                      />
                    </ItemActions>
                  )}
                </Item>
              ))}
            </ItemGroup>
          )}
        </Section>
      )}

      {sessions && (
        <Section
          title={labels.sessionsTitle}
          intro={labels.sessionsIntro}
          error={sessionTask.error}
          action={
            onRevokeOtherSessions &&
            others && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                loading={sessionTask.busy === 'others'}
                onClick={() => {
                  void sessionTask.run('others', onRevokeOtherSessions)
                }}
              >
                {labels.signOutOthers}
              </Button>
            )
          }
        >
          <ItemGroup divided>
            {sessions.map((session) => (
              <Item key={session.id} as="li" size="sm">
                <ItemMedia variant="icon">
                  <Monitor size={16} strokeWidth={1.75} aria-hidden="true" />
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>
                    <span>{session.device}</span>
                  </ItemTitle>
                  {session.detail && <ItemDescription>{session.detail}</ItemDescription>}
                </ItemContent>
                <ItemActions>
                  {session.current ? (
                    <Badge tone="success" size="sm">
                      {labels.thisDevice}
                    </Badge>
                  ) : (
                    onRevokeSession && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={labels.signOutOf(session.device)}
                        loading={sessionTask.busy === session.id}
                        onClick={() => {
                          void sessionTask.run(session.id, async () => onRevokeSession(session.id))
                        }}
                      >
                        {labels.signOut}
                      </Button>
                    )
                  )}
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </Section>
      )}

      {providers && providers.length > 0 && (
        <Section
          title={labels.connectionsTitle}
          intro={labels.connectionsIntro}
          error={connectionTask.error}
        >
          <ItemGroup divided>
            {providers.map((provider) => {
              const connection = connections.find((item) => item.provider === provider)
              const change = connection ? onDisconnect : onConnect
              return (
                <Item key={provider} as="li" size="sm">
                  <ItemMedia variant="icon">
                    <ProviderMark provider={provider} />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>
                      <span>{provider}</span>
                    </ItemTitle>
                    <ItemDescription>
                      {connection ? (connection.account ?? labels.connected) : labels.notConnected}
                    </ItemDescription>
                  </ItemContent>
                  {change && (
                    <ItemActions>
                      <Button
                        type="button"
                        variant={connection ? 'ghost' : 'secondary'}
                        size="sm"
                        aria-label={
                          connection
                            ? labels.disconnectProvider(provider)
                            : labels.connectProvider(provider)
                        }
                        loading={connectionTask.busy === provider}
                        onClick={() => {
                          void connectionTask.run(provider, async () => change(provider))
                        }}
                      >
                        {connection ? labels.disconnect : labels.connect}
                      </Button>
                    </ItemActions>
                  )}
                </Item>
              )
            })}
          </ItemGroup>
        </Section>
      )}

      {onDeleteAccount && (
        <DeleteAccountSection labels={labels} onDeleteAccount={onDeleteAccount} />
      )}

      {onConfirmIdentity && (
        <Dialog
          open={identity.waiting !== null}
          onOpenChange={(open) => {
            if (!open) identity.giveUp()
          }}
        >
          <DialogContent
            title={labels.identityTitle}
            size="sm"
            closeLabel={labels.closeIdentity}
            // The field to type in, not the close button the dialog would otherwise start on.
            initialFocus={() =>
              identityFields.current?.querySelector<HTMLElement>('input, button') ?? true
            }
          >
            <div ref={identityFields}>
              <IdentityForm
                key={identity.waiting?.id}
                labels={labels}
                ways={identityWays}
                onConfirmIdentity={onConfirmIdentity}
                onSendIdentityCode={onSendIdentityCode}
                onProved={identity.proved}
                onCancel={identity.giveUp}
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

export default AccountSecurity
