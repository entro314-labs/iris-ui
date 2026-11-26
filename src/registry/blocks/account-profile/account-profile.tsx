'use client'

import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'

import { useAuthTask } from '@/lib/auth-flow'
import { AccountSection } from '@/registry/components/account-section/account-section'
import { Avatar } from '@/registry/components/avatar/avatar'
import { Badge } from '@/registry/components/badge/badge'
import { Button } from '@/registry/components/button/button'
import { Input } from '@/registry/components/input/input'

/** Every word the block draws or announces. */
export interface AccountProfileLabels {
  /** A handler failed without a message of its own. */
  failed: string
  cancel: string
  profileTitle: string
  profileIntro: string
  name: string
  nameMissing: string
  save: string
  saved: string
  changePhoto: string
  removePhoto: string
  photoTooLarge: (megabytes: number) => string
  photoNotImage: string
  emailTitle: string
  emailIntro: string
  verified: string
  unverified: string
  changeEmail: string
  newEmail: string
  emailPlaceholder: string
  emailInvalid: string
  emailSame: string
  sendConfirmation: string
  confirmationSent: (address: string) => string
}

export const defaultAccountProfileLabels: AccountProfileLabels = {
  failed: 'Something went wrong. Try again.',
  cancel: 'Cancel',
  profileTitle: 'Profile',
  profileIntro: 'The name people see beside what you do.',
  name: 'Full name',
  nameMissing: 'Enter your name.',
  save: 'Save',
  saved: 'Saved.',
  changePhoto: 'Change photo',
  removePhoto: 'Remove photo',
  photoTooLarge: (megabytes) => `Choose a picture under ${megabytes} MB.`,
  photoNotImage: 'Choose a picture: a JPEG, PNG or WebP file.',
  emailTitle: 'Email',
  emailIntro: 'Where you sign in and where we write to you.',
  verified: 'Verified',
  unverified: 'Not verified',
  changeEmail: 'Change email',
  newEmail: 'New email',
  emailPlaceholder: 'name@example.com',
  emailInvalid: 'Enter a full address, like name@example.com.',
  emailSame: 'That is your address already.',
  sendConfirmation: 'Send confirmation',
  confirmationSent: (address) => `Check ${address} to confirm the change.`,
}

/**
 * The block draws the account it is given and calls a handler for every change; it keeps no account
 * data of its own. Handlers follow `@/lib/auth-flow`: throw an `Error` to show its message in the
 * section.
 */
export interface AccountProfileProps {
  name: string
  email: string
  photo?: string
  /** Shows a badge beside the address. Leave it out when you do not confirm addresses. */
  emailVerified?: boolean
  /** Store a new photo from the file chosen. Shows "Change photo". Pass the new `photo` after. */
  onChangePhoto?: (file: File) => Promise<void>
  /** Go back to initials. Shows "Remove photo" while there is one. */
  onRemovePhoto?: () => Promise<void>
  /** The largest photo accepted, in megabytes. */
  maxPhotoSize?: number
  /** Store a new name. Without it the name is only shown. */
  onSave?: (name: string) => Promise<void>
  /**
   * Start changing the address: send the confirmation. The address changes once it is confirmed, so
   * the block keeps showing the old one. Shows "Change email".
   */
  onChangeEmail?: (email: string) => Promise<void>
  /** Replace any of the block's words. */
  labels?: Partial<AccountProfileLabels>
  className?: string
}

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())

export function AccountProfile({
  name,
  email,
  photo,
  emailVerified,
  onChangePhoto,
  onRemovePhoto,
  maxPhotoSize = 5,
  onSave,
  onChangeEmail,
  labels: labelOverrides,
  className,
}: AccountProfileProps) {
  const labels = { ...defaultAccountProfileLabels, ...labelOverrides }
  const profileTask = useAuthTask(labels.failed)
  const emailTask = useAuthTask(labels.failed)
  const fileRef = useRef<HTMLInputElement>(null)
  /** The name being typed; `null` while the field shows the stored one. */
  const [draft, setDraft] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [changing, setChanging] = useState(false)
  const [nextEmail, setNextEmail] = useState('')
  const [sentTo, setSentTo] = useState('')
  const shownName = draft ?? name
  const dirty = draft !== null && draft.trim() !== name

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!onSave || !dirty) return
    const next = shownName.trim()
    setSaved(false)
    if (!next) {
      profileTask.setError(labels.nameMissing)
      return
    }
    if (await profileTask.run('save', async () => onSave(next))) {
      setDraft(null)
      setSaved(true)
    }
  }

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // The same file can be chosen again after a refusal.
    event.target.value = ''
    if (!file || !onChangePhoto) return
    setSaved(false)
    if (!file.type.startsWith('image/')) {
      profileTask.setError(labels.photoNotImage)
      return
    }
    if (file.size > maxPhotoSize * 1024 * 1024) {
      profileTask.setError(labels.photoTooLarge(maxPhotoSize))
      return
    }
    void profileTask.run('photo', async () => onChangePhoto(file))
  }

  function closeEmail() {
    setChanging(false)
    setNextEmail('')
    emailTask.setError('')
  }

  async function changeEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!onChangeEmail) return
    const address = nextEmail.trim()
    if (!isEmail(address)) {
      emailTask.setError(labels.emailInvalid)
      return
    }
    if (address.toLowerCase() === email.toLowerCase()) {
      emailTask.setError(labels.emailSame)
      return
    }
    if (await emailTask.run('send', async () => onChangeEmail(address))) {
      closeEmail()
      setSentTo(address)
    }
  }

  return (
    <div
      className={`@container/account grid w-[min(100%,640px)] min-w-0 gap-4 font-body tracking-body text-ink ${className ?? ''}`}
    >
      <AccountSection
        title={labels.profileTitle}
        intro={labels.profileIntro}
        error={profileTask.error}
      >
        {onChangePhoto && (
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <Avatar name={name || email} src={photo} size="xl" className="flex-none" />
            <input
              ref={fileRef}
              className="hidden"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              tabIndex={-1}
              aria-hidden="true"
              onChange={choosePhoto}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={profileTask.busy === 'photo'}
              onClick={() => fileRef.current?.click()}
            >
              {labels.changePhoto}
            </Button>
            {photo && onRemovePhoto && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                loading={profileTask.busy === 'remove'}
                onClick={() => {
                  void profileTask.run('remove', onRemovePhoto)
                }}
              >
                {labels.removePhoto}
              </Button>
            )}
          </div>
        )}
        <form
          className="flex min-w-0 flex-wrap items-end gap-3"
          onSubmit={(event) => {
            void save(event)
          }}
          noValidate
        >
          {!onChangePhoto && (
            <Avatar name={name || email} src={photo} size="lg" className="flex-none" />
          )}
          <div className="min-w-0 flex-[1_1_14rem]">
            <Input
              label={labels.name}
              name="name"
              autoComplete="name"
              value={shownName}
              readOnly={!onSave || !!profileTask.busy}
              onChange={(event) => {
                setDraft(event.target.value)
                setSaved(false)
                if (profileTask.error) profileTask.setError('')
              }}
            />
          </div>
          {onSave && (
            <Button
              type="submit"
              loading={profileTask.busy === 'save'}
              aria-disabled={!dirty || undefined}
            >
              {labels.save}
            </Button>
          )}
        </form>
        {saved && (
          <p role="status" className="m-0 text-sm leading-body text-green">
            {labels.saved}
          </p>
        )}
      </AccountSection>

      <AccountSection
        title={labels.emailTitle}
        intro={labels.emailIntro}
        error={emailTask.error}
        action={
          onChangeEmail &&
          !changing && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                setSentTo('')
                setChanging(true)
              }}
            >
              {labels.changeEmail}
            </Button>
          )
        }
      >
        <p className="m-0 flex min-w-0 flex-wrap items-center gap-2 text-sm leading-body">
          <span className="min-w-0 wrap-anywhere text-ink">{email}</span>
          {emailVerified !== undefined && (
            <Badge size="sm" tone={emailVerified ? 'success' : 'warning'}>
              {emailVerified ? labels.verified : labels.unverified}
            </Badge>
          )}
        </p>
        {sentTo && (
          <p role="status" className="m-0 text-sm leading-body text-green">
            {labels.confirmationSent(sentTo)}
          </p>
        )}
        {changing && (
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              void changeEmail(event)
            }}
            noValidate
          >
            <Input
              label={labels.newEmail}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={labels.emailPlaceholder}
              value={nextEmail}
              readOnly={!!emailTask.busy}
              onChange={(event) => {
                setNextEmail(event.target.value)
                if (emailTask.error) emailTask.setError('')
              }}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm" loading={emailTask.busy === 'send'}>
                {labels.sendConfirmation}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={closeEmail}>
                {labels.cancel}
              </Button>
            </div>
          </form>
        )}
      </AccountSection>
    </div>
  )
}

export default AccountProfile
