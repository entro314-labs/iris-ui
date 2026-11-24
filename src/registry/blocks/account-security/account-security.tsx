'use client'

import { KeyRound, Monitor } from 'lucide-react'
import { useId, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'

import { ProviderMark, authErrorMessage } from '@/lib/auth-flow'
import type { AuthProvider } from '@/lib/auth-flow'
import { Badge } from '@/registry/components/badge/badge'
import { Button } from '@/registry/components/button/button'
import { ConfirmMorph } from '@/registry/components/confirm-morph/confirm-morph'
import { CopyField } from '@/registry/components/copy-field/copy-field'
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
import type { PasswordStrengthResult } from '@/registry/components/password-strength/password-strength'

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
export interface TwoFactorSetup {
  /** The `otpauth://` address the app reads. */
  uri: string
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
  setupIntro: string
  setupKey: string
  backupCodes: string
  backupCodesIntro: string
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
  twoFactorIntro: 'Ask for a code from your authenticator app after your password.',
  on: 'On',
  off: 'Off',
  turnOn: 'Turn on',
  turnOff: 'Turn off',
  confirmPassword: 'Your password',
  setupIntro: 'Add this account to your authenticator app, then enter the code it shows.',
  setupKey: 'Setup key',
  backupCodes: 'Backup codes',
  backupCodesIntro: 'Each works once when you cannot reach your app. Keep them somewhere safe.',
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
  /** Whether two-factor is on. Shows the two-factor section. */
  twoFactor?: boolean
  /** Start turning two-factor on: answer what the authenticator app needs. */
  onEnableTwoFactor?: (password: string) => Promise<TwoFactorSetup>
  /** Check the first code from the app, which is what turns two-factor on. */
  onConfirmTwoFactor?: (code: string) => Promise<void>
  onDisableTwoFactor?: (password: string) => Promise<void>
  /** Draw the setup address as a QR code, with the library of your choice. */
  qr?: (uri: string) => ReactNode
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
  /** Replace any of the block's words. */
  labels?: Partial<AccountSecurityLabels>
  className?: string
}

const noConnections: AccountConnection[] = []

/** One action at a time per section, with the message of the one that failed. */
function useTask(fallback: string) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  async function run(key: string, task: () => Promise<unknown>) {
    if (busy) return false
    setBusy(key)
    setError('')
    try {
      await task()
      return true
    } catch (err) {
      setError(authErrorMessage(err, fallback))
      return false
    } finally {
      setBusy(null)
    }
  }
  return { busy, error, setError, run }
}

function Section({
  title,
  intro,
  action,
  error,
  children,
}: {
  title: string
  intro: string
  action?: ReactNode
  error?: string
  children?: ReactNode
}) {
  const id = useId()
  return (
    <section
      className="grid min-w-0 gap-4 rounded-surface border border-line bg-surface p-6 @max-[420px]/account:p-5"
      aria-labelledby={id}
    >
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="grid min-w-0 flex-[1_1_14rem] gap-1">
          <h3 id={id} className="m-0 text-base leading-body font-medium text-ink">
            {title}
          </h3>
          <p className="m-0 text-sm leading-body text-pretty text-ink-2">{intro}</p>
        </div>
        {action}
      </div>
      {children}
      {error && (
        <p role="alert" className="m-0 text-xs leading-body text-red">
          {error}
        </p>
      )}
    </section>
  )
}

function PasswordSection({
  labels,
  minLength,
  onChangePassword,
}: {
  labels: AccountSecurityLabels
  minLength: number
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
  qr,
  onEnableTwoFactor,
  onConfirmTwoFactor,
  onDisableTwoFactor,
}: {
  labels: AccountSecurityLabels
  enabled: boolean
  qr?: (uri: string) => ReactNode
  onEnableTwoFactor?: (password: string) => Promise<TwoFactorSetup>
  onConfirmTwoFactor?: (code: string) => Promise<void>
  onDisableTwoFactor?: (password: string) => Promise<void>
}) {
  const task = useTask(labels.failed)
  const [asking, setAsking] = useState(false)
  const [password, setPassword] = useState('')
  const [setup, setSetup] = useState<TwoFactorSetup | null>(null)
  const [code, setCode] = useState('')
  const change = enabled ? onDisableTwoFactor : onEnableTwoFactor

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
      answer = await onEnableTwoFactor?.(password)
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
    if (await task.run('code', async () => onConfirmTwoFactor?.(value))) close()
    else setCode('')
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
          <p className="m-0 text-sm leading-body text-pretty text-ink-2">{labels.setupIntro}</p>
          {qr?.(setup.uri)}
          <CopyField
            label={labels.setupKey}
            value={new URL(setup.uri).searchParams.get('secret') ?? setup.uri}
            size="sm"
          />
          <CopyField
            label={labels.backupCodes}
            description={labels.backupCodesIntro}
            value={setup.backupCodes.join(' ')}
            size="sm"
          />
          {onConfirmTwoFactor ? (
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
          ) : (
            <Button type="button" size="sm" className="justify-self-start" onClick={close}>
              {labels.done}
            </Button>
          )}
        </div>
      )}
    </Section>
  )
}

export function AccountSecurity({
  onChangePassword,
  minLength = 8,
  twoFactor,
  onEnableTwoFactor,
  onConfirmTwoFactor,
  onDisableTwoFactor,
  qr,
  passkeys,
  onAddPasskey,
  onRemovePasskey,
  sessions,
  onRevokeSession,
  onRevokeOtherSessions,
  providers,
  connections = noConnections,
  onConnect,
  onDisconnect,
  labels: labelOverrides,
  className,
}: AccountSecurityProps) {
  const labels = { ...defaultAccountSecurityLabels, ...labelOverrides }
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
          onChangePassword={onChangePassword}
        />
      )}

      {twoFactor !== undefined && (
        <TwoFactorSection
          labels={labels}
          enabled={twoFactor}
          qr={qr}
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
    </div>
  )
}

export default AccountSecurity
