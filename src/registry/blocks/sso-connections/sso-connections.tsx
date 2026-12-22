'use client'

import { KeyRound } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'

import { useAuthTask, useFieldTask } from '@/lib/auth-flow'
import { cn } from '@/lib/utils'
import { AccountSection } from '@/registry/components/account-section/account-section'
import { AlertDialog } from '@/registry/components/alert-dialog/alert-dialog'
import { Alert } from '@/registry/components/alert/alert'
import { Button } from '@/registry/components/button/button'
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
import { PasswordField } from '@/registry/components/password-field/password-field'
import SegmentedControl from '@/registry/components/segmented-control/segmented-control'
import { Skeleton } from '@/registry/components/skeleton/skeleton'
import { StatusPill } from '@/registry/components/status-pill/status-pill'
import { Textarea } from '@/registry/components/textarea/textarea'

/** How a connection signs people in. */
export type SsoConnectionType = 'oidc' | 'saml'

/** A connection to an organization's identity provider. */
export interface SsoConnection {
  id: string
  /** The email domain whose people sign in through it, or several, comma separated. */
  domain: string
  type: SsoConnectionType
  /** Who signs them in: the OpenID Connect issuer, or the SAML provider's entity ID. */
  provider?: string
  /**
   * Whether the domain is proven to be the organization's. Leave it out when the backend does not
   * ask for proof: no state is shown then.
   */
  domainVerified?: boolean
  /** A detail that tells two connections apart: "Client ID ending 4f2a". */
  detail?: string
}

/** A DNS record that proves a domain. A connection with several domains needs one on each. */
export interface SsoDnsRecord {
  /** The record's type: "TXT". */
  type: string
  /** Where it goes: "_auth-token-acme.example.com". */
  name: string
  value: string
}

/** What the identity provider needs from the app, shown beside the form to copy into it. */
export interface SsoAppValues {
  /** OpenID Connect: where the provider sends people back. */
  redirectUrl?: string
  /** SAML: where the provider posts its answer (the ACS URL). */
  acsUrl?: string
  /** SAML: the app's entity ID, which the answer is addressed to. */
  entityId?: string
  /** SAML: where the app's metadata can be read. */
  metadataUrl?: string
}

/** The fields of the form, as a `FieldError` names them. */
export type SsoConnectionField =
  | 'domain'
  | 'issuer'
  | 'clientId'
  | 'clientSecret'
  | 'metadata'
  | 'signInUrl'
  | 'idpEntityId'
  | 'certificate'

/**
 * What the form sends. `key` is made when the form opens and stays the same until it is sent, so
 * `appValues` can name the connection's addresses before it exists.
 */
export type SsoConnectionInput =
  | {
      key: string
      type: 'oidc'
      domain: string
      issuer: string
      clientId: string
      clientSecret: string
    }
  | { key: string; type: 'saml'; domain: string; source: 'metadata'; metadata: string }
  | {
      key: string
      type: 'saml'
      domain: string
      source: 'manual'
      signInUrl: string
      idpEntityId: string
      certificate: string
    }

/**
 * What adding answers: nothing, or the new connection's id, with the DNS records that prove its
 * domains when the backend asks for them. The block then opens them at once.
 */
export type SsoAddResult = void | { id: string; dnsRecords?: SsoDnsRecord[] }

/** Every word the block draws or announces. */
export interface SsoConnectionsLabels {
  /** A handler failed without a message of its own. */
  failed: string
  retry: string
  cancel: string
  title: string
  intro: string
  loading: string
  empty: string
  add: string
  addTitle: string
  addIntro: string
  type: string
  oidc: string
  saml: string
  domain: string
  domainDescription: string
  domainPlaceholder: string
  domainMissing: string
  domainInvalid: string
  issuer: string
  issuerDescription: string
  clientId: string
  clientSecret: string
  clientSecretDescription: string
  source: string
  sourceMetadata: string
  sourceManual: string
  metadata: string
  metadataDescription: string
  signInUrl: string
  idpEntityId: string
  certificate: string
  certificateDescription: string
  required: (field: string) => string
  urlInvalid: string
  appValuesTitle: string
  appValuesIntro: string
  redirectUrl: string
  acsUrl: string
  entityId: string
  metadataUrl: string
  connect: string
  connected: (domain: string) => string
  verified: string
  unverified: string
  verify: string
  /** The verify button while its record is open. */
  hideRecord: string
  verifyDomainOf: (domain: string) => string
  verifyIntro: (domain: string) => string
  recordType: string
  recordName: string
  recordValue: string
  checkNow: string
  domainProven: (domain: string) => string
  test: string
  testOf: (domain: string) => string
  testPassed: (domain: string) => string
  remove: string
  removeOf: (domain: string) => string
  removeQuestion: (domain: string) => string
  removeWarning: string
  removePhraseLabel: (domain: string) => string
}

export const defaultSsoConnectionsLabels: SsoConnectionsLabels = {
  failed: 'Something went wrong. Try again.',
  retry: 'Try again',
  cancel: 'Cancel',
  title: 'Single sign-on',
  intro: 'People at your domain sign in through your identity provider.',
  loading: 'Loading the connections',
  empty: 'No identity provider is connected yet.',
  add: 'Add a connection',
  addTitle: 'Connect an identity provider',
  addIntro: 'Make an app for this organization at your provider, then fill in its details here.',
  type: 'Protocol',
  oidc: 'OpenID Connect',
  saml: 'SAML',
  domain: 'Email domain',
  domainDescription: 'People whose address is at this domain sign in through the provider.',
  domainPlaceholder: 'example.com',
  domainMissing: 'Enter the email domain, like example.com.',
  domainInvalid: 'Enter a domain only, like example.com, without @ or https://.',
  issuer: 'Issuer URL',
  issuerDescription: 'The provider reads its sign-in addresses from here.',
  clientId: 'Client ID',
  clientSecret: 'Client secret',
  clientSecretDescription: 'Stored by the server. It is never shown again.',
  source: 'Provider details',
  sourceMetadata: 'Metadata XML',
  sourceManual: 'Enter by hand',
  metadata: 'Provider metadata',
  metadataDescription:
    'Paste the XML from your provider. It carries the sign-in URL and certificate.',
  signInUrl: 'Sign-in URL',
  idpEntityId: 'Provider entity ID',
  certificate: 'Signing certificate',
  certificateDescription: 'The PEM text, from -----BEGIN CERTIFICATE----- to the end.',
  required: (field) => `Enter the ${field.toLowerCase()}.`,
  urlInvalid: 'Enter a full address that starts with https://.',
  appValuesTitle: 'Give your provider these',
  appValuesIntro: 'Copy them into the app you made at your identity provider.',
  redirectUrl: 'Redirect URL',
  acsUrl: 'ACS URL',
  entityId: 'Entity ID',
  metadataUrl: 'Metadata URL',
  connect: 'Connect',
  connected: (domain) => `Connected ${domain}.`,
  verified: 'Verified',
  unverified: 'Domain not verified',
  verify: 'Verify domain',
  hideRecord: 'Hide record',
  verifyDomainOf: (domain) => `Verify ${domain}`,
  verifyIntro: (domain) =>
    `Nobody signs in through this connection until ${domain} is proven yours. Add this record to the domain's DNS, then check it. DNS changes can take a few minutes to show.`,
  recordType: 'Type',
  recordName: 'Name',
  recordValue: 'Value',
  checkNow: 'Check now',
  domainProven: (domain) => `${domain} is verified.`,
  test: 'Test',
  testOf: (domain) => `Test the connection for ${domain}`,
  testPassed: (domain) => `The connection for ${domain} works.`,
  remove: 'Remove',
  removeOf: (domain) => `Remove the connection for ${domain}`,
  removeQuestion: (domain) => `Remove the connection for ${domain}?`,
  removeWarning:
    'People at this domain can no longer sign in through your identity provider. Adding it again needs its details and a new DNS record.',
  removePhraseLabel: (domain) => `Type ${domain} to confirm`,
}

/**
 * The block draws the connections it is given and calls a handler for every change; it keeps no
 * connection data of its own. Pass only the handlers the person looking may use: without them the
 * page is a list. Handlers follow `@/lib/auth-flow`: throw an `Error` to show its message, or a
 * `FieldError` naming one of `SsoConnectionField` to show it under that field.
 */
export interface SsoConnectionsProps {
  connections: SsoConnection[]
  /** The connections are on their way: a placeholder stands in for the list. */
  loading?: boolean
  /** The connections could not be read. Shown in place of the list, with `onRetry`. */
  loadError?: string
  onRetry?: () => void
  /** The protocols a new connection can use, the first one chosen first. */
  types?: SsoConnectionType[]
  /** The app's own addresses for a connection being added, by its `key`. Shown beside the form. */
  appValues?: (key: string, type: SsoConnectionType) => SsoAppValues
  /** Add a connection. Shows the form. */
  onAdd?: (input: SsoConnectionInput) => Promise<SsoAddResult>
  /** The DNS records that prove a connection's domains. Shows "Verify domain" on one not verified. */
  onRequestDomainVerification?: (id: string) => Promise<SsoDnsRecord[]>
  /** Look for that record now. Resolve once the domain is verified; throw when it is not found. */
  onVerifyDomain?: (id: string) => Promise<void>
  /** Try a connection. Resolve when it works; throw what went wrong. Shows "Test". */
  onTest?: (id: string) => Promise<void>
  /** Remove a connection, after its domain is typed to confirm. */
  onRemove?: (id: string) => Promise<void>
  /** Replace any of the block's words. */
  labels?: Partial<SsoConnectionsLabels>
  className?: string
}

const bothTypes: SsoConnectionType[] = ['oidc', 'saml']
const formFields: SsoConnectionField[] = [
  'domain',
  'issuer',
  'clientId',
  'clientSecret',
  'metadata',
  'signInUrl',
  'idpEntityId',
  'certificate',
]
const DOMAIN = /^(?=.{1,253}$)(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/

/** A domain as people type it, the way the server keeps it: lower case, no "@" or scheme. */
const normalizeDomain = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')

/** A list of domains, comma separated, each normalized. */
const normalizeDomains = (value: string) =>
  value.split(',').map(normalizeDomain).filter(Boolean).join(',')

const isHttpUrl = (value: string) => {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

/** A key for a new connection: random, lower case, 12 characters. */
function newKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(12))
  return Array.from(bytes, (byte) => 'abcdefghijklmnopqrstuvwxyz0123456789'[byte % 36]).join('')
}

function AddConnectionForm({
  labels,
  types,
  appValues,
  onAdd,
  onDone,
  onCancel,
}: {
  labels: SsoConnectionsLabels
  types: SsoConnectionType[]
  appValues?: SsoConnectionsProps['appValues']
  onAdd: NonNullable<SsoConnectionsProps['onAdd']>
  onDone: (domain: string, result: SsoAddResult) => void
  onCancel: () => void
}) {
  const task = useFieldTask<SsoConnectionField>(labels.failed, formFields)
  const formId = useId()
  // Made once per form, so the addresses beside it stay the same until it is sent.
  const [key] = useState(newKey)
  const [chosen, setChosen] = useState<SsoConnectionType>(types[0] ?? 'oidc')
  const type = types.includes(chosen) ? chosen : (types[0] ?? 'oidc')
  const [source, setSource] = useState<'metadata' | 'manual'>('metadata')
  const [values, setValues] = useState<Record<SsoConnectionField, string>>({
    domain: '',
    issuer: '',
    clientId: '',
    clientSecret: '',
    metadata: '',
    signInUrl: '',
    idpEntityId: '',
    certificate: '',
  })
  // The form opens from a button that then goes away: the first field takes focus in its place.
  useEffect(() => {
    document.getElementById(`${formId}-domain`)?.focus()
  }, [formId])
  const app = appValues?.(key, type)
  const shown: Array<[string, string | undefined]> =
    type === 'oidc'
      ? [[labels.redirectUrl, app?.redirectUrl]]
      : [
          [labels.acsUrl, app?.acsUrl],
          [labels.entityId, app?.entityId],
          [labels.metadataUrl, app?.metadataUrl],
        ]
  const copies = shown.filter((pair): pair is [string, string] => !!pair[1])

  function field(name: SsoConnectionField) {
    return {
      name,
      value: values[name],
      error: task.errorOf(name),
      readOnly: !!task.busy,
      autoComplete: 'off',
      onChange: (event: { target: { value: string } }) => {
        const value = event.target.value
        setValues((current) => ({ ...current, [name]: value }))
        task.clearField(name)
      },
    }
  }

  /** The first field the form cannot send as it is, with what to do. */
  function check(): [SsoConnectionField, string] | null {
    const domain = normalizeDomains(values.domain)
    if (!domain) return ['domain', labels.domainMissing]
    if (!domain.split(',').every((each) => DOMAIN.test(each)))
      return ['domain', labels.domainInvalid]
    const needed: Array<[SsoConnectionField, string]> =
      type === 'oidc'
        ? [
            ['issuer', labels.issuer],
            ['clientId', labels.clientId],
            ['clientSecret', labels.clientSecret],
          ]
        : source === 'metadata'
          ? [['metadata', labels.metadata]]
          : [
              ['signInUrl', labels.signInUrl],
              ['idpEntityId', labels.idpEntityId],
              ['certificate', labels.certificate],
            ]
    for (const [name, label] of needed) {
      if (!values[name].trim()) return [name, labels.required(label)]
    }
    if (type === 'oidc' && !isHttpUrl(values.issuer.trim())) return ['issuer', labels.urlInvalid]
    if (type === 'saml' && source === 'manual' && !isHttpUrl(values.signInUrl.trim()))
      return ['signInUrl', labels.urlInvalid]
    return null
  }

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const problem = check()
    if (problem) {
      task.setFieldError(problem[0], problem[1])
      document.getElementById(`${formId}-${problem[0]}`)?.focus()
      return
    }
    const domain = normalizeDomains(values.domain)
    const input: SsoConnectionInput =
      type === 'oidc'
        ? {
            key,
            type,
            domain,
            issuer: values.issuer.trim(),
            clientId: values.clientId.trim(),
            clientSecret: values.clientSecret,
          }
        : source === 'metadata'
          ? { key, type, domain, source, metadata: values.metadata.trim() }
          : {
              key,
              type,
              domain,
              source,
              signInUrl: values.signInUrl.trim(),
              idpEntityId: values.idpEntityId.trim(),
              certificate: values.certificate.trim(),
            }
    const answer: { result?: SsoAddResult } = {}
    if (
      await task.run('add', async () => {
        answer.result = await onAdd(input)
      })
    ) {
      // The secret goes with the form: nothing keeps it once the connection is made.
      setValues((current) => ({ ...current, clientSecret: '' }))
      onDone(domain, answer.result)
    }
  }

  return (
    <div className="grid gap-5 rounded-card border border-line bg-canvas p-4 @min-[640px]/sso:p-5">
      <div className="grid gap-1">
        <h3 className="m-0 text-label leading-body font-medium text-ink">{labels.addTitle}</h3>
        <p className="m-0 text-sm leading-body text-pretty text-ink-2">{labels.addIntro}</p>
      </div>
      {types.length > 1 && (
        <SegmentedControl
          label={labels.type}
          size="sm"
          className="justify-self-start"
          value={type}
          onValueChange={(value) => {
            if (task.busy) return
            setChosen(value === 'saml' ? 'saml' : 'oidc')
            task.clearAll()
          }}
          options={types.map((item) => ({ value: item, label: labels[item] }))}
        />
      )}
      <div
        className={cn(
          'grid gap-5',
          copies.length > 0 && '@min-[720px]/sso:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]',
        )}
      >
        <form
          id={formId}
          className="grid min-w-0 content-start gap-4"
          onSubmit={(event) => {
            void submit(event)
          }}
          noValidate
        >
          <Input
            {...field('domain')}
            id={`${formId}-domain`}
            label={labels.domain}
            description={labels.domainDescription}
            placeholder={labels.domainPlaceholder}
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
          />
          {type === 'oidc' ? (
            <>
              <Input
                {...field('issuer')}
                id={`${formId}-issuer`}
                label={labels.issuer}
                description={labels.issuerDescription}
                placeholder="https://login.example.com"
                type="url"
                inputMode="url"
                spellCheck={false}
              />
              <Input
                {...field('clientId')}
                id={`${formId}-clientId`}
                label={labels.clientId}
                spellCheck={false}
              />
              <PasswordField
                {...field('clientSecret')}
                id={`${formId}-clientSecret`}
                label={labels.clientSecret}
                description={labels.clientSecretDescription}
                autoComplete="off"
              />
            </>
          ) : (
            <>
              <SegmentedControl
                label={labels.source}
                size="sm"
                className="justify-self-start"
                value={source}
                onValueChange={(value) => {
                  if (task.busy) return
                  setSource(value === 'manual' ? 'manual' : 'metadata')
                  task.clearAll()
                }}
                options={[
                  { value: 'metadata', label: labels.sourceMetadata },
                  { value: 'manual', label: labels.sourceManual },
                ]}
              />
              {source === 'metadata' ? (
                <Textarea
                  {...field('metadata')}
                  id={`${formId}-metadata`}
                  label={labels.metadata}
                  description={labels.metadataDescription}
                  rows={6}
                  spellCheck={false}
                  className="font-code text-xs"
                />
              ) : (
                <>
                  <Input
                    {...field('signInUrl')}
                    id={`${formId}-signInUrl`}
                    label={labels.signInUrl}
                    placeholder="https://login.example.com/saml/sso"
                    type="url"
                    inputMode="url"
                    spellCheck={false}
                  />
                  <Input
                    {...field('idpEntityId')}
                    id={`${formId}-idpEntityId`}
                    label={labels.idpEntityId}
                    spellCheck={false}
                  />
                  <Textarea
                    {...field('certificate')}
                    id={`${formId}-certificate`}
                    label={labels.certificate}
                    description={labels.certificateDescription}
                    rows={5}
                    spellCheck={false}
                    className="font-code text-xs"
                  />
                </>
              )}
            </>
          )}
          {task.error && (
            <p role="alert" className="m-0 text-xs leading-body text-red">
              {task.error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" loading={task.busy === 'add'}>
              {labels.connect}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
              {labels.cancel}
            </Button>
          </div>
        </form>
        {copies.length > 0 && (
          <aside
            aria-label={labels.appValuesTitle}
            className="grid min-w-0 content-start gap-3 rounded-card bg-surface p-4 shadow-card"
          >
            <div className="grid gap-1">
              <h4 className="m-0 text-label leading-body font-medium text-ink">
                {labels.appValuesTitle}
              </h4>
              <p className="m-0 text-xs leading-body text-pretty text-ink-2">
                {labels.appValuesIntro}
              </p>
            </div>
            {copies.map(([label, value]) => (
              <CopyField key={label} label={label} value={value} size="sm" />
            ))}
          </aside>
        )}
      </div>
    </div>
  )
}

/** The records that prove a connection's domains, and "Check now". */
function VerifyDomain({
  labels,
  connection,
  records: known,
  onRequestDomainVerification,
  onVerifyDomain,
  onVerified,
}: {
  labels: SsoConnectionsLabels
  connection: SsoConnection
  records?: SsoDnsRecord[]
  onRequestDomainVerification: (id: string) => Promise<SsoDnsRecord[]>
  onVerifyDomain?: (id: string) => Promise<void>
  onVerified: () => void
}) {
  const task = useAuthTask(labels.failed)
  const [records, setRecords] = useState<SsoDnsRecord[] | undefined>(known)
  const asked = useRef(false)
  useEffect(() => {
    if (records || asked.current) return
    asked.current = true
    void task.run('record', async () => {
      setRecords(await onRequestDomainVerification(connection.id))
    })
  })

  return (
    <div className="grid basis-full gap-3 rounded-control bg-canvas p-3 @min-[520px]/sso:p-4">
      <p className="m-0 text-sm leading-body text-pretty text-ink-2">
        {labels.verifyIntro(connection.domain)}
      </p>
      {records
        ? records.map((record) => (
            <div key={record.name} className="grid gap-2">
              <p className="m-0 text-sm leading-body text-ink">
                <span className="text-ink-2">{labels.recordType}</span>{' '}
                <span className="font-code text-xs">{record.type}</span>
              </p>
              <CopyField label={labels.recordName} value={record.name} size="sm" />
              <CopyField label={labels.recordValue} value={record.value} size="sm" />
            </div>
          ))
        : task.busy === 'record' && <Skeleton label={labels.loading} lines={2} />}
      {task.error && (
        <p role="alert" className="m-0 text-xs leading-body text-red">
          {task.error}
        </p>
      )}
      {records && onVerifyDomain && (
        <Button
          type="button"
          size="sm"
          className="justify-self-start"
          loading={task.busy === 'check'}
          onClick={() => {
            void task
              .run('check', async () => onVerifyDomain(connection.id))
              .then((done) => {
                if (done) onVerified()
              })
          }}
        >
          {labels.checkNow}
        </Button>
      )}
    </div>
  )
}

export function SsoConnections({
  connections,
  loading = false,
  loadError,
  onRetry,
  types = bothTypes,
  appValues,
  onAdd,
  onRequestDomainVerification,
  onVerifyDomain,
  onTest,
  onRemove,
  labels: labelOverrides,
  className,
}: SsoConnectionsProps) {
  const labels = { ...defaultSsoConnectionsLabels, ...labelOverrides }
  const listTask = useAuthTask(labels.failed)
  const [adding, setAdding] = useState(false)
  const [verifying, setVerifying] = useState<ReadonlySet<string>>(new Set())
  /** Records the add handler answered with, by connection, so they show without asking again. */
  const [records, setRecords] = useState<Record<string, SsoDnsRecord[]>>({})
  const [status, setStatus] = useState('')
  const addButton = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)

  function setOpen(id: string, open: boolean) {
    setVerifying((current) => {
      const next = new Set(current)
      if (open) next.add(id)
      else next.delete(id)
      return next
    })
  }

  return (
    <div
      className={cn(
        '@container/sso grid w-[min(100%,880px)] min-w-0 gap-4 font-body tracking-body text-ink',
        className,
      )}
    >
      <AccountSection
        title={labels.title}
        intro={labels.intro}
        error={listTask.error}
        action={
          onAdd &&
          !adding &&
          !loading &&
          !loadError && (
            <Button
              ref={addButton}
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setStatus('')
                setAdding(true)
              }}
            >
              {labels.add}
            </Button>
          )
        }
      >
        {status && (
          <p role="status" className="m-0 text-sm leading-body text-green">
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
          ) : connections.length === 0 ? (
            !adding && <p className="m-0 text-sm leading-body text-ink-2">{labels.empty}</p>
          ) : (
            <ItemGroup divided>
              {connections.map((connection) => {
                const open = verifying.has(connection.id)
                const canVerify =
                  connection.domainVerified === false && !!onRequestDomainVerification
                return (
                  <Item key={connection.id} as="li" size="sm" className="gap-y-3">
                    <ItemMedia variant="icon">
                      <KeyRound size={16} strokeWidth={1.75} aria-hidden="true" />
                    </ItemMedia>
                    <ItemContent>
                      <ItemTitle className="flex-wrap gap-y-1">
                        <span>{connection.domain.split(',').join(', ')}</span>
                        {connection.domainVerified !== undefined && (
                          <StatusPill
                            tone={connection.domainVerified ? 'green' : 'orange'}
                            className="flex-none"
                          >
                            {connection.domainVerified ? labels.verified : labels.unverified}
                          </StatusPill>
                        )}
                      </ItemTitle>
                      <ItemDescription lines={false} className="wrap-anywhere">
                        {[labels[connection.type], connection.provider, connection.detail]
                          .filter(Boolean)
                          .join(' · ')}
                      </ItemDescription>
                    </ItemContent>
                    <ItemActions className="flex-wrap @max-[560px]/sso:basis-full @max-[560px]/sso:pl-12">
                      {canVerify && (
                        <Button
                          type="button"
                          variant={open ? 'ghost' : 'secondary'}
                          size="sm"
                          aria-expanded={open}
                          aria-label={labels.verifyDomainOf(connection.domain)}
                          onClick={() => setOpen(connection.id, !open)}
                        >
                          {open ? labels.hideRecord : labels.verify}
                        </Button>
                      )}
                      {onTest && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={labels.testOf(connection.domain)}
                          loading={listTask.busy === `test:${connection.id}`}
                          onClick={() => {
                            setStatus('')
                            void listTask
                              .run(`test:${connection.id}`, async () => onTest(connection.id))
                              .then((done) => {
                                if (done) setStatus(labels.testPassed(connection.domain))
                              })
                          }}
                        >
                          {labels.test}
                        </Button>
                      )}
                      {onRemove && (
                        <AlertDialog
                          tone="danger"
                          trigger={
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              aria-label={labels.removeOf(connection.domain)}
                            >
                              {labels.remove}
                            </Button>
                          }
                          title={labels.removeQuestion(connection.domain)}
                          description={labels.removeWarning}
                          confirmLabel={labels.remove}
                          cancelLabel={labels.cancel}
                          confirmPhrase={connection.domain}
                          confirmPhraseLabel={labels.removePhraseLabel(connection.domain)}
                          onConfirm={async () => {
                            setStatus('')
                            await onRemove(connection.id)
                            // The row and its button go: focus lands on the list, not the page.
                            setTimeout(() => list.current?.focus())
                          }}
                        />
                      )}
                    </ItemActions>
                    {open && canVerify && (
                      <VerifyDomain
                        labels={labels}
                        connection={connection}
                        records={records[connection.id]}
                        onRequestDomainVerification={onRequestDomainVerification}
                        onVerifyDomain={onVerifyDomain}
                        onVerified={() => {
                          setOpen(connection.id, false)
                          setStatus(labels.domainProven(connection.domain))
                        }}
                      />
                    )}
                  </Item>
                )
              })}
            </ItemGroup>
          )}
        </div>
        {adding && onAdd && (
          <AddConnectionForm
            labels={labels}
            types={types}
            appValues={appValues}
            onAdd={onAdd}
            onCancel={() => {
              setAdding(false)
              requestAnimationFrame(() => addButton.current?.focus())
            }}
            onDone={(domain, result) => {
              setAdding(false)
              setStatus(labels.connected(domain))
              if (result?.dnsRecords?.length) {
                const { id, dnsRecords } = result
                setRecords((current) => ({ ...current, [id]: dnsRecords }))
                setOpen(id, true)
              }
            }}
          />
        )}
      </AccountSection>
    </div>
  )
}

export default SsoConnections
