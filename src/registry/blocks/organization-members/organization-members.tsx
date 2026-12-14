'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'

import { isEmail, useAuthTask } from '@/lib/auth-flow'
import { AccountSection } from '@/registry/components/account-section/account-section'
import { Avatar } from '@/registry/components/avatar/avatar'
import { Badge } from '@/registry/components/badge/badge'
import { Button } from '@/registry/components/button/button'
import { ConfirmMorph } from '@/registry/components/confirm-morph/confirm-morph'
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
import { Select } from '@/registry/components/select/select'

export interface OrganizationMember {
  id: string
  name: string
  email: string
  photo?: string
  /** A `value` of `roles`. */
  role: string
  /** The person looking at the page. Their own row has no role menu and no remove. */
  you?: boolean
}

export interface OrganizationInvitation {
  id: string
  email: string
  role: string
  /** When it was sent or when it runs out: "Expires in 2 days". */
  detail?: string
}

export interface OrganizationRole {
  value: string
  label: string
}

/** Every word the block draws or announces. */
export interface OrganizationMembersLabels {
  /** A handler failed without a message of its own. */
  failed: string
  cancel: string
  inviteTitle: string
  inviteIntro: string
  email: string
  emailPlaceholder: string
  emailInvalid: string
  role: string
  invite: string
  invited: (email: string) => string
  membersTitle: string
  membersIntro: (count: number) => string
  you: string
  roleOf: (name: string) => string
  remove: string
  removeMember: (name: string) => string
  removing: string
  removed: string
  invitationsTitle: string
  invitationsIntro: string
  cancelInvitation: string
  cancelInvitationTo: (email: string) => string
}

export const defaultOrganizationMembersLabels: OrganizationMembersLabels = {
  failed: 'Something went wrong. Try again.',
  cancel: 'Cancel',
  inviteTitle: 'Invite someone',
  inviteIntro: 'They get an email with a link to join.',
  email: 'Email',
  emailPlaceholder: 'name@example.com',
  emailInvalid: 'Enter a full address, like name@example.com.',
  role: 'Role',
  invite: 'Send invitation',
  invited: (email) => `Invitation sent to ${email}.`,
  membersTitle: 'Members',
  membersIntro: (count) => (count === 1 ? '1 person' : `${count} people`),
  you: 'You',
  roleOf: (name) => `Role of ${name}`,
  remove: 'Remove',
  removeMember: (name) => `Remove ${name}?`,
  removing: 'Removing',
  removed: 'Removed',
  invitationsTitle: 'Pending invitations',
  invitationsIntro: 'People who were invited and have not joined yet.',
  cancelInvitation: 'Cancel',
  cancelInvitationTo: (email) => `Cancel the invitation to ${email}`,
}

/**
 * The block draws the people it is given and calls a handler for every change; it keeps no team
 * data of its own. Pass only the handlers the person looking may use: without them the page is a
 * list. Handlers follow `@/lib/auth-flow`: throw an `Error` to show its message in the section.
 */
export interface OrganizationMembersProps {
  members: OrganizationMember[]
  /** Invitations not accepted yet. Shows their section when there are any. */
  invitations?: OrganizationInvitation[]
  /** The roles a member can have, the least privileged last. */
  roles?: OrganizationRole[]
  /** Invite an address with a role. Shows the invitation form. */
  onInvite?: (email: string, role: string) => Promise<void>
  /** Change a member's role. Turns the role into a menu. */
  onChangeRole?: (memberId: string, role: string) => Promise<void>
  /** Remove a member, after an inline confirmation. */
  onRemove?: (memberId: string) => Promise<void>
  onCancelInvitation?: (invitationId: string) => Promise<void>
  /** Replace any of the block's words. */
  labels?: Partial<OrganizationMembersLabels>
  className?: string
}

const defaultRoles: OrganizationRole[] = [
  { value: 'owner', label: 'Owner' },
  { value: 'admin', label: 'Admin' },
  { value: 'member', label: 'Member' },
]
const noInvitations: OrganizationInvitation[] = []

export function OrganizationMembers({
  members,
  invitations = noInvitations,
  roles = defaultRoles,
  onInvite,
  onChangeRole,
  onRemove,
  onCancelInvitation,
  labels: labelOverrides,
  className,
}: OrganizationMembersProps) {
  const labels = { ...defaultOrganizationMembersLabels, ...labelOverrides }
  const inviteTask = useAuthTask(labels.failed)
  const memberTask = useAuthTask(labels.failed)
  const invitationTask = useAuthTask(labels.failed)
  const lowestRole = roles.at(-1)?.value ?? ''
  const [email, setEmail] = useState('')
  const [selected, setRole] = useState(lowestRole)
  const role = roles.some((item) => item.value === selected) ? selected : lowestRole
  if (role !== selected) setRole(role)
  const [sent, setSent] = useState('')
  const roleLabel = (value: string) => roles.find((item) => item.value === value)?.label ?? value

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!onInvite || !role) return
    const address = email.trim()
    setSent('')
    if (!isEmail(address)) {
      inviteTask.setError(labels.emailInvalid)
      return
    }
    if (await inviteTask.run('invite', async () => onInvite(address, role))) {
      setEmail('')
      setSent(address)
    }
  }

  return (
    <div
      className={`@container/account grid w-[min(100%,640px)] min-w-0 gap-4 font-body tracking-body text-ink ${className ?? ''}`}
    >
      {onInvite && (
        <AccountSection
          title={labels.inviteTitle}
          intro={labels.inviteIntro}
          error={inviteTask.error}
        >
          <form
            className="grid items-end gap-3 @min-[520px]/account:grid-cols-[minmax(0,1fr)_10rem_auto]"
            onSubmit={(event) => {
              void invite(event)
            }}
            noValidate
          >
            <Input
              label={labels.email}
              name="email"
              type="email"
              inputMode="email"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={labels.emailPlaceholder}
              value={email}
              readOnly={!!inviteTask.busy}
              onChange={(event) => {
                setEmail(event.target.value)
                if (inviteTask.error) inviteTask.setError('')
              }}
            />
            <Select
              disabled={!roles.length}
              label={labels.role}
              options={roles}
              value={role}
              onValueChange={setRole}
            />
            <Button type="submit" disabled={!role} loading={inviteTask.busy === 'invite'}>
              {labels.invite}
            </Button>
          </form>
          {sent && (
            <p role="status" className="m-0 text-sm leading-body text-green">
              {labels.invited(sent)}
            </p>
          )}
        </AccountSection>
      )}

      <AccountSection
        title={labels.membersTitle}
        intro={labels.membersIntro(members.length)}
        error={memberTask.error}
      >
        <ItemGroup divided>
          {members.map((member) => (
            <Item key={member.id} as="li" size="sm">
              <ItemMedia>
                <Avatar name={member.name || member.email} src={member.photo} size="md" />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>
                  <span>{member.name || member.email}</span>
                  {member.you && (
                    <Badge size="sm" tone="info" variant="soft">
                      {labels.you}
                    </Badge>
                  )}
                </ItemTitle>
                {member.name && <ItemDescription>{member.email}</ItemDescription>}
              </ItemContent>
              <ItemActions>
                {onChangeRole && !member.you ? (
                  <Select
                    label={labels.roleOf(member.name || member.email)}
                    labelHidden
                    size="sm"
                    className="w-32"
                    options={roles}
                    value={member.role}
                    onValueChange={(next) => {
                      if (next !== member.role)
                        void memberTask.run(member.id, async () => onChangeRole(member.id, next))
                    }}
                  />
                ) : (
                  <Badge size="sm">{roleLabel(member.role)}</Badge>
                )}
                {onRemove && !member.you && (
                  <ConfirmMorph
                    label={labels.remove}
                    prompt={labels.removeMember(member.name || member.email)}
                    confirmLabel={labels.remove}
                    cancelLabel={labels.cancel}
                    pendingLabel={labels.removing}
                    doneLabel={labels.removed}
                    errorLabel={labels.failed}
                    onConfirm={async () => onRemove(member.id)}
                  />
                )}
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </AccountSection>

      {invitations.length > 0 && (
        <AccountSection
          title={labels.invitationsTitle}
          intro={labels.invitationsIntro}
          error={invitationTask.error}
        >
          <ItemGroup divided>
            {invitations.map((invitation) => (
              <Item key={invitation.id} as="li" size="sm">
                <ItemContent>
                  <ItemTitle>
                    <span>{invitation.email}</span>
                  </ItemTitle>
                  <ItemDescription>
                    {[roleLabel(invitation.role), invitation.detail].filter(Boolean).join(' · ')}
                  </ItemDescription>
                </ItemContent>
                {onCancelInvitation && (
                  <ItemActions>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={labels.cancelInvitationTo(invitation.email)}
                      loading={invitationTask.busy === invitation.id}
                      onClick={() => {
                        void invitationTask.run(invitation.id, async () =>
                          onCancelInvitation(invitation.id),
                        )
                      }}
                    >
                      {labels.cancelInvitation}
                    </Button>
                  </ItemActions>
                )}
              </Item>
            ))}
          </ItemGroup>
        </AccountSection>
      )}
    </div>
  )
}

export default OrganizationMembers
