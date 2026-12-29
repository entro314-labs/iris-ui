'use client'

import { KeyRound, TriangleAlert } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'

import { useAuthTask, useFieldTask } from '@/lib/auth-flow'
import { cn } from '@/lib/utils'
import { AccountSection } from '@/registry/components/account-section/account-section'
import { AlertDialog } from '@/registry/components/alert-dialog/alert-dialog'
import { Alert } from '@/registry/components/alert/alert'
import { Button } from '@/registry/components/button/button'
import { Checkbox } from '@/registry/components/checkbox/checkbox'
import { CopyField } from '@/registry/components/copy-field/copy-field'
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
import { MiddleTruncation } from '@/registry/components/middle-truncation/middle-truncation'
import { Select } from '@/registry/components/select/select'
import { Skeleton } from '@/registry/components/skeleton/skeleton'
import { StatusPill } from '@/registry/components/status-pill/status-pill'
import { TagInput } from '@/registry/components/tag-input/tag-input'

/** `removing`: a connection the server is still taking out, with what it accounted for. */
export type ScimTokenState = 'active' | 'expired' | 'revoked' | 'removing'

/**
 * A token a directory signs its SCIM requests with, or in `connections` mode a directory's
 * connection. Never the token itself.
 */
export interface ScimToken {
  id: string
  /** What it was made for: "Production directory". Without one the token reads by its `hint`. */
  name?: string
  /** A part of the token that is safe to show and tells it apart, such as its prefix. */
  hint?: string
  createdAt: Date | string
  /** When it stops working; `null` when it never does. */
  expiresAt?: Date | string | null
  /**
   * When the directory last used it; `null` when it never has. Leave it out when the backend does
   * not record it: nothing is shown then.
   */
  lastUsedAt?: Date | string | null
  state: ScimTokenState
}

/** What the form sends for a new token. */
export interface ScimTokenInput {
  /** Left out when the form asks for no name. */
  name?: string
  /**
   * Days it works for, or `null` for a token that never expires. In `connections` mode nothing is
   * asked and this is `null`: the server sets the expiry.
   */
  expiresInDays: number | null
}

/** What a removal answered: whether it is finished. */
export interface ScimRemoval {
  done: boolean
}

/** A token as it is answered, whole, to be shown once. */
export interface ScimTokenSecret {
  token: string
  /** When it stops working, to say so beside it. */
  expiresAt?: Date | string | null
}

/** The fields of the form, as a `FieldError` names them. */
export type ScimTokenField = 'name' | 'expiry'

/** Every word the block draws or announces. */
export interface ScimTokensLabels {
  /** A handler failed without a message of its own. */
  failed: string
  retry: string
  cancel: string
  title: string
  intro: string
  baseUrl: string
  baseUrlDescription: string
  tokensTitle: string
  tokensIntro: string
  loading: string
  empty: string
  create: string
  createTitle: string
  name: string
  namePlaceholder: string
  nameMissing: string
  expiry: string
  days: (days: number) => string
  never: string
  createToken: string
  unnamed: string
  active: string
  expired: string
  revoked: string
  removing: string
  created: (date: string) => string
  expires: (date: string) => string
  expiredOn: (date: string) => string
  noExpiry: string
  lastUsed: (date: string) => string
  neverUsed: string
  startsWith: string
  revoke: string
  revokeOf: (name: string) => string
  revokeQuestion: (name: string) => string
  revokeWarning: string
  revokedStatus: (name: string) => string
  /** `onRevoke` answered that the removal is not finished. */
  revokePending: (name: string) => string
  rotate: string
  rotateOf: (name: string) => string
  rotateQuestion: (name: string) => string
  rotateWarning: string
  onceTitle: string
  onceIntro: string
  onceToken: string
  /** Under the token, when the handler answered `expiresAt`. */
  onceUntil: (date: string) => string
  onceStored: string
  onceDone: string
  domainsTitle: string
  domainsIntro: string
  domains: string
  domainsPlaceholder: string
  domainInvalid: string
  saveDomains: string
  domainsSaved: string
}

export const defaultScimTokensLabels: ScimTokensLabels = {
  failed: 'Something went wrong. Try again.',
  retry: 'Try again',
  cancel: 'Cancel',
  title: 'Directory sync',
  intro: 'Your directory creates, updates and removes people here over SCIM.',
  baseUrl: 'SCIM base URL',
  baseUrlDescription: 'Paste it into your directory with a token below.',
  tokensTitle: 'Tokens',
  tokensIntro: 'The directory signs every request with one of these.',
  loading: 'Loading the tokens',
  empty: 'No tokens yet. Create one to connect your directory.',
  create: 'Create a token',
  createTitle: 'New token',
  name: 'Name',
  namePlaceholder: 'Production directory',
  nameMissing: 'Name the token, so you can tell it apart later.',
  expiry: 'Expires',
  days: (days) =>
    days % 365 === 0 ? `In ${days / 365} year${days === 365 ? '' : 's'}` : `In ${days} days`,
  never: 'Never',
  createToken: 'Create token',
  unnamed: 'Token',
  active: 'Active',
  expired: 'Expired',
  revoked: 'Revoked',
  removing: 'Being removed',
  created: (date) => `Created ${date}`,
  expires: (date) => `Expires ${date}`,
  expiredOn: (date) => `Expired ${date}`,
  noExpiry: 'Never expires',
  lastUsed: (date) => `Last used ${date}`,
  neverUsed: 'Never used',
  startsWith: 'Starts with',
  revoke: 'Revoke',
  revokeOf: (name) => `Revoke ${name}`,
  revokeQuestion: (name) => `Revoke ${name}?`,
  revokeWarning:
    'The directory can no longer sync with this token. People it created stay. This cannot be undone.',
  revokedStatus: (name) => `${name} is revoked.`,
  revokePending: (name) => `${name} is still being removed. Press Revoke again in a moment.`,
  rotate: 'New token',
  rotateOf: (name) => `New token for ${name}`,
  rotateQuestion: (name) => `Make a new token for ${name}?`,
  rotateWarning:
    'Give the new token to your directory. The one it uses now stops working, so it cannot sync until you do.',
  onceTitle: 'Copy this token now',
  onceIntro:
    'This is the only time it is shown. Once you close this, nobody can see it again, not even you. If it is lost, revoke it and create another.',
  onceToken: 'Token',
  onceUntil: (date) => `It works until ${date}.`,
  onceStored: 'I have stored the token in my directory or a password manager',
  onceDone: 'Done, hide the token',
  domainsTitle: 'Allowed email domains',
  domainsIntro: 'The directory can only create people with an address at one of these.',
  domains: 'Domains',
  domainsPlaceholder: 'example.com',
  domainInvalid: 'Enter a domain only, like example.com.',
  saveDomains: 'Save domains',
  domainsSaved: 'Domains saved.',
}

/** The words that differ when the list holds connections (`mode="connections"`). */
export const defaultScimConnectionsLabels: Partial<ScimTokensLabels> = {
  baseUrlDescription: 'Paste it into your directory with the token of a connection below.',
  tokensTitle: 'Connections',
  tokensIntro: 'A connection holds the token the directory signs every request with.',
  loading: 'Loading the connections',
  empty: 'No directory is connected yet.',
  create: 'Connect a directory',
  unnamed: 'Directory connection',
  active: 'Connected',
  revoke: 'Remove',
  revokeOf: (name) => `Remove ${name}`,
  revokeQuestion: (name) => `Remove ${name}?`,
  revokeWarning: 'Its token stops working, and the directory can no longer sync.',
  revokedStatus: (name) => `${name} is removed.`,
  revokePending: (name) => `${name} is still being removed. Press Remove again in a moment.`,
  onceIntro:
    'This is the only time it is shown. Once you close this, nobody can see it again, not even you. If it is lost, make a new token for the connection.',
}

/**
 * The block draws the tokens it is given and calls a handler for every change; it keeps no token
 * data of its own. A new token is held only while it is shown, once, and dropped when the person
 * closes it. With `mode="connections"` an item is a directory's connection: it is made without a
 * form, its token is replaced with `onRotate`, and it can be `removing` while the server takes it
 * out. Handlers follow `@/lib/auth-flow`: throw an `Error` to show its message, or a `FieldError`
 * naming one of `ScimTokenField` to show it under that field.
 */
export interface ScimTokensProps {
  /** The address the directory sends its requests to. Shown to copy. */
  baseUrl?: string
  tokens: ScimToken[]
  /**
   * What the list holds. `tokens` (the default) are made with a form. `connections` are made at
   * once, without one, and read as connections: `defaultScimConnectionsLabels` holds their words.
   */
  mode?: 'tokens' | 'connections'
  /** The tokens are on their way: a placeholder stands in for the list. */
  loading?: boolean
  /** The tokens could not be read. Shown in place of the list, with `onRetry`. */
  loadError?: string
  onRetry?: () => void
  /** Ask a name for a new token. On by default; turn it off for a backend that keeps none. */
  names?: boolean
  /** How many days a new token can work for, the first chosen first. */
  expiryOptions?: number[]
  /** Offer a token that never expires. On by default. */
  neverExpires?: boolean
  /** Make a token and answer it, whole. Shows "Create a token". */
  onCreate?: (input: ScimTokenInput) => Promise<ScimTokenSecret>
  /**
   * Replace the token of an active item and answer the new one, whole. Shows "New token" on each,
   * after a confirmation.
   */
  onRotate?: (id: string) => Promise<ScimTokenSecret>
  /**
   * Revoke a token, or remove a connection, after a confirmation. Answer `{ done: false }` when the
   * removal is not finished and has to be asked for again: the block says so, and offers it on an
   * item that is `removing`.
   */
  onRevoke?: (id: string) => Promise<ScimRemoval | undefined | void>
  /** The email domains the directory may create people at. Shows that setting. */
  allowedDomains?: string[]
  /** Save them. Without it the domains are shown read-only. */
  onChangeAllowedDomains?: (domains: string[]) => Promise<void>
  /** The locale and the IANA time zone dates are written in. */
  locale?: string
  timeZone?: string
  /** Replace any of the block's words. */
  labels?: Partial<ScimTokensLabels>
  className?: string
}

const defaultExpiries = [30, 90, 365]
const tokenFields: ScimTokenField[] = ['name', 'expiry']
const DOMAIN = /^(?=.{1,253}$)(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/
const normalizeDomain = (value: string) => value.trim().toLowerCase().replace(/^@/, '')

/**
 * The token, once. It warns before the page is left while it is up, and keeps nothing once "Done"
 * is pressed: the parent drops it.
 */
function ShownOnce({
  labels,
  token,
  until,
  onDone,
}: {
  labels: ScimTokensLabels
  token: string
  /** The day it stops working, written out. */
  until?: string
  onDone: () => void
}) {
  const [stored, setStored] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const titleId = useId()
  useEffect(() => {
    heading.current?.focus()
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  return (
    <section
      aria-labelledby={titleId}
      className="grid gap-4 rounded-card border-2 border-orange bg-orange-tint p-4 @min-[520px]/scim:p-5"
    >
      <div className="flex items-start gap-3">
        <TriangleAlert
          size={20}
          strokeWidth={1.75}
          aria-hidden="true"
          className="mt-0.5 flex-none text-orange"
        />
        <div className="grid gap-1">
          <h3
            id={titleId}
            ref={heading}
            tabIndex={-1}
            className="m-0 text-base leading-body font-semibold text-ink focus:outline-none"
          >
            {labels.onceTitle}
          </h3>
          <p className="m-0 text-sm leading-body text-pretty text-ink">{labels.onceIntro}</p>
        </div>
      </div>
      <CopyField
        label={labels.onceToken}
        value={token}
        description={until ? labels.onceUntil(until) : undefined}
      />
      <Checkbox
        label={labels.onceStored}
        checked={stored}
        onCheckedChange={(next) => setStored(next)}
      />
      <Button
        type="button"
        size="sm"
        className="justify-self-start"
        disabled={!stored}
        onClick={onDone}
      >
        {labels.onceDone}
      </Button>
    </section>
  )
}

function CreateTokenForm({
  labels,
  names,
  expiries,
  neverExpires,
  onCreate,
  onCreated,
  onCancel,
}: {
  labels: ScimTokensLabels
  names: boolean
  expiries: number[]
  neverExpires: boolean
  onCreate: NonNullable<ScimTokensProps['onCreate']>
  onCreated: (secret: ScimTokenSecret) => void
  onCancel: () => void
}) {
  const task = useFieldTask<ScimTokenField>(labels.failed, tokenFields)
  const nameId = useId()
  const [name, setName] = useState('')
  const options = [
    ...expiries.map((days) => ({ value: String(days), label: labels.days(days) })),
    ...(neverExpires ? [{ value: 'never', label: labels.never }] : []),
  ]
  const [expiry, setExpiry] = useState(options[0]?.value ?? 'never')
  const form = useRef<HTMLFormElement>(null)
  // The form opens from a button that then goes away: its first control takes focus in its place.
  useEffect(() => {
    form.current?.querySelector<HTMLElement>('input, button')?.focus()
  }, [])

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (names && !name.trim()) {
      task.setFieldError('name', labels.nameMissing)
      document.getElementById(nameId)?.focus()
      return
    }
    const input: ScimTokenInput = {
      ...(names ? { name: name.trim() } : {}),
      expiresInDays: expiry === 'never' ? null : Number(expiry),
    }
    const made: { secret?: ScimTokenSecret } = {}
    const done = await task.run('create', async () => {
      made.secret = await onCreate(input)
    })
    if (done && made.secret) onCreated(made.secret)
  }

  return (
    <form
      ref={form}
      className="grid gap-4 rounded-card border border-line bg-canvas p-4"
      onSubmit={(event) => {
        void submit(event)
      }}
      noValidate
    >
      <h4 className="m-0 text-label leading-body font-medium text-ink">{labels.createTitle}</h4>
      <div className="grid items-start gap-3 @min-[520px]/scim:grid-cols-[minmax(0,1fr)_11rem]">
        {names && (
          <Input
            id={nameId}
            label={labels.name}
            placeholder={labels.namePlaceholder}
            autoComplete="off"
            value={name}
            error={task.errorOf('name')}
            readOnly={!!task.busy}
            onChange={(event) => {
              setName(event.target.value)
              task.clearField('name')
            }}
          />
        )}
        <div className="grid gap-1">
          <Select
            label={labels.expiry}
            options={options}
            value={expiry}
            disabled={options.length < 2}
            onValueChange={(value) => {
              setExpiry(value)
              task.clearField('expiry')
            }}
          />
          {task.errorOf('expiry') && (
            <p role="alert" className="m-0 text-xs leading-body text-red">
              {task.errorOf('expiry')}
            </p>
          )}
        </div>
      </div>
      {task.error && (
        <p role="alert" className="m-0 text-xs leading-body text-red">
          {task.error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={task.busy === 'create'}>
          {labels.createToken}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          {labels.cancel}
        </Button>
      </div>
    </form>
  )
}

function AllowedDomains({
  labels,
  domains,
  onChange,
}: {
  labels: ScimTokensLabels
  domains: string[]
  onChange?: (domains: string[]) => Promise<void>
}) {
  const task = useAuthTask(labels.failed)
  const [value, setValue] = useState(domains)
  const [saved, setSaved] = useState(false)
  // New domains from the server replace the ones typed, once saved.
  const [given, setGiven] = useState(domains)
  if (given !== domains) {
    setGiven(domains)
    setValue(domains)
  }
  const changed = value.join(',') !== domains.join(',')

  return (
    <AccountSection title={labels.domainsTitle} intro={labels.domainsIntro} error={task.error}>
      <TagInput
        label={labels.domains}
        placeholder={labels.domainsPlaceholder}
        value={value}
        disabled={!onChange || !!task.busy}
        normalize={normalizeDomain}
        validate={(tag) => (DOMAIN.test(tag) ? null : labels.domainInvalid)}
        onValueChange={(next) => {
          setValue(next)
          setSaved(false)
        }}
      />
      {saved && (
        <p role="status" className="m-0 text-sm leading-body text-green">
          {labels.domainsSaved}
        </p>
      )}
      {onChange && (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="justify-self-start"
          disabled={!changed}
          loading={task.busy === 'save'}
          onClick={() => {
            const save = async () => {
              if (await task.run('save', async () => onChange(value))) setSaved(true)
            }
            void save()
          }}
        >
          {labels.saveDomains}
        </Button>
      )}
    </AccountSection>
  )
}

export function ScimTokens({
  baseUrl,
  tokens,
  mode = 'tokens',
  loading = false,
  loadError,
  onRetry,
  names = true,
  expiryOptions = defaultExpiries,
  neverExpires = true,
  onCreate,
  onRotate,
  onRevoke,
  allowedDomains,
  onChangeAllowedDomains,
  locale = 'en-GB',
  timeZone = 'UTC',
  labels: labelOverrides,
  className,
}: ScimTokensProps) {
  const connections = mode === 'connections'
  const labels = {
    ...defaultScimTokensLabels,
    ...(connections ? defaultScimConnectionsLabels : {}),
    ...labelOverrides,
  }
  const connect = useAuthTask(labels.failed)
  const [creating, setCreating] = useState(false)
  /** The new token, only while it is shown. Nothing else holds it. */
  const [secret, setSecret] = useState<ScimTokenSecret | null>(null)
  const [status, setStatus] = useState('')
  const createButton = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)

  const day = new Intl.DateTimeFormat(locale, {
    timeZone,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
  const moment = new Intl.DateTimeFormat(locale, {
    timeZone,
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  /** A token on show is not replaced unseen: no second one is made while it is up. */
  const canRotate = !!onRotate && !secret
  const tone = { active: 'green', expired: 'neutral', revoked: 'red', removing: 'orange' } as const

  function facts(token: ScimToken) {
    const parts = [labels.created(day.format(new Date(token.createdAt)))]
    if (token.expiresAt === null) parts.push(labels.noExpiry)
    else if (token.expiresAt !== undefined)
      parts.push(
        (token.state === 'expired' ? labels.expiredOn : labels.expires)(
          day.format(new Date(token.expiresAt)),
        ),
      )
    if (token.lastUsedAt === null) parts.push(labels.neverUsed)
    else if (token.lastUsedAt !== undefined)
      parts.push(labels.lastUsed(moment.format(new Date(token.lastUsedAt))))
    return parts.join(' · ')
  }

  return (
    <div
      className={cn(
        '@container/scim grid w-[min(100%,640px)] min-w-0 gap-4 font-body tracking-body text-ink',
        className,
      )}
    >
      {baseUrl && (
        <AccountSection title={labels.title} intro={labels.intro}>
          <CopyField
            label={labels.baseUrl}
            description={labels.baseUrlDescription}
            value={baseUrl}
          />
        </AccountSection>
      )}

      <AccountSection
        title={labels.tokensTitle}
        intro={labels.tokensIntro}
        action={
          onCreate &&
          !creating &&
          !secret &&
          !loading &&
          !loadError && (
            <Button
              ref={createButton}
              type="button"
              variant="secondary"
              size="sm"
              loading={connect.busy === 'create'}
              onClick={() => {
                setStatus('')
                if (!connections) {
                  setCreating(true)
                  return
                }
                // A connection is made at once: there is nothing to ask.
                void connect.run('create', async () => {
                  setSecret(await onCreate({ expiresInDays: null }))
                })
              }}
            >
              {labels.create}
            </Button>
          )
        }
      >
        {secret && (
          <ShownOnce
            labels={labels}
            token={secret.token}
            until={secret.expiresAt ? day.format(new Date(secret.expiresAt)) : undefined}
            onDone={() => {
              setSecret(null)
              list.current?.focus()
            }}
          />
        )}
        {creating && onCreate && !secret && (
          <CreateTokenForm
            labels={labels}
            names={names}
            expiries={expiryOptions}
            neverExpires={neverExpires}
            onCreate={onCreate}
            onCreated={(made) => {
              setCreating(false)
              setSecret(made)
            }}
            onCancel={() => {
              setCreating(false)
              requestAnimationFrame(() => createButton.current?.focus())
            }}
          />
        )}
        {connect.error && (
          <p role="alert" className="m-0 text-sm leading-body text-red">
            {connect.error}
          </p>
        )}
        {status && (
          <p role="status" className="m-0 text-sm leading-body text-ink-2">
            {status}
          </p>
        )}
        <div ref={list} tabIndex={-1} className="grid gap-4 focus:outline-none">
          {loading ? (
            <Skeleton label={labels.loading} lines={3} />
          ) : loadError ? (
            <Alert tone="danger" title={loadError}>
              {onRetry && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="mt-2"
                  onClick={onRetry}
                >
                  {labels.retry}
                </Button>
              )}
            </Alert>
          ) : tokens.length === 0 ? (
            <p className="m-0 text-sm leading-body text-ink-2">{labels.empty}</p>
          ) : (
            <ItemGroup divided>
              {tokens.map((token) => {
                const name = token.name ?? labels.unnamed
                return (
                  <Item key={token.id} as="li" size="sm">
                    <ItemMedia variant="icon">
                      <KeyRound size={16} strokeWidth={1.75} aria-hidden="true" />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle className="flex-wrap gap-y-1">
                        <span>{name}</span>
                        <StatusPill tone={tone[token.state]} className="flex-none">
                          {labels[token.state]}
                        </StatusPill>
                      </ItemTitle>
                      {token.hint && (
                        <span className="flex min-w-0 items-baseline gap-1.5 text-xs text-ink-2">
                          <span className="flex-none">{labels.startsWith}</span>
                          <MiddleTruncation className="font-code">{token.hint}</MiddleTruncation>
                        </span>
                      )}
                      <ItemDescription lines={false}>{facts(token)}</ItemDescription>
                    </ItemContent>
                    {((canRotate && token.state === 'active') ||
                      (onRevoke && (token.state === 'active' || token.state === 'removing'))) && (
                      <ItemActions className="@max-[480px]/scim:basis-full @max-[480px]/scim:pl-12">
                        {canRotate && token.state === 'active' && (
                          <AlertDialog
                            trigger={
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                aria-label={labels.rotateOf(name)}
                              >
                                {labels.rotate}
                              </Button>
                            }
                            title={labels.rotateQuestion(name)}
                            description={labels.rotateWarning}
                            confirmLabel={labels.rotate}
                            cancelLabel={labels.cancel}
                            onConfirm={async () => {
                              setStatus('')
                              setCreating(false)
                              if (onRotate) setSecret(await onRotate(token.id))
                            }}
                          />
                        )}
                        {onRevoke && (
                          <AlertDialog
                            tone="danger"
                            trigger={
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label={labels.revokeOf(name)}
                              >
                                {labels.revoke}
                              </Button>
                            }
                            title={labels.revokeQuestion(name)}
                            description={labels.revokeWarning}
                            confirmLabel={labels.revoke}
                            cancelLabel={labels.cancel}
                            onConfirm={async () => {
                              setStatus('')
                              const removal = await onRevoke(token.id)
                              setStatus(
                                removal && !removal.done
                                  ? labels.revokePending(name)
                                  : labels.revokedStatus(name),
                              )
                              // Its button goes: focus lands on the list, not the page.
                              setTimeout(() => list.current?.focus())
                            }}
                          />
                        )}
                      </ItemActions>
                    )}
                  </Item>
                )
              })}
            </ItemGroup>
          )}
        </div>
      </AccountSection>

      {allowedDomains && (
        <AllowedDomains
          labels={labels}
          domains={allowedDomains}
          onChange={onChangeAllowedDomains}
        />
      )}
    </div>
  )
}

export default ScimTokens
