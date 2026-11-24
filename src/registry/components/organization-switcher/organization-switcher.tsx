'use client'

import { Building2, Check, Plus, UserRound } from 'lucide-react'
import { useState } from 'react'

import { authErrorMessage } from '@/lib/auth-flow'
import { cn } from '@/lib/utils'
import { DropdownMenu } from '@/registry/components/dropdown-menu/dropdown-menu'
import type { DropdownItem } from '@/registry/components/dropdown-menu/dropdown-menu'

export interface OrganizationOption {
  id: string
  name: string
}

/** Every word the switcher draws or announces. */
export interface OrganizationSwitcherLabels {
  /** The account outside any organization. */
  personal: string
  create: string
  /** `onSwitch` failed without a message of its own. */
  failed: string
}

export const defaultOrganizationSwitcherLabels: OrganizationSwitcherLabels = {
  personal: 'Personal account',
  create: 'Create organization',
  failed: "We couldn't switch. Try again.",
}

export interface OrganizationSwitcherProps {
  /** The organizations this person belongs to. Names are shown, so keep them distinct. */
  organizations: OrganizationOption[]
  /** The organization in use; `null` for the personal account. */
  activeId: string | null
  /**
   * Switch to an organization, or to the personal account with `null`. Throw an `Error` to show its
   * message, as `@/lib/auth-flow` handlers do. Pass the new `activeId` once it resolves.
   */
  onSwitch: (id: string | null) => void | Promise<void>
  /** Offer the personal account, for products that have one. */
  personal?: boolean
  /** Open your form for a new organization. Adds "Create organization". */
  onCreate?: () => void
  size?: 'sm' | 'md'
  /** Replace any of the switcher's words. */
  labels?: Partial<OrganizationSwitcherLabels>
  className?: string
}

/**
 * The organization a person is working in, as a menu of the ones they belong to. A `DropdownMenu`
 * whose trigger names the active one and whose rows switch.
 */
export function OrganizationSwitcher({
  organizations,
  activeId,
  onSwitch,
  personal = false,
  onCreate,
  size = 'md',
  labels: labelOverrides,
  className,
}: OrganizationSwitcherProps) {
  const labels = { ...defaultOrganizationSwitcherLabels, ...labelOverrides }
  const [error, setError] = useState('')
  const active = organizations.find((organization) => organization.id === activeId)
  const mark = (on: boolean) =>
    // The same box for every row, so names line up whether or not one is checked.
    on ? <Check size={15} strokeWidth={2} /> : <span className="block size-[15px]" />

  function choose(id: string | null) {
    if (id === activeId) return
    setError('')
    Promise.resolve()
      .then(async () => onSwitch(id))
      .catch((err: unknown) => setError(authErrorMessage(err, labels.failed)))
  }

  const items: DropdownItem[] = [
    ...(personal
      ? [
          {
            label: labels.personal,
            icon: mark(activeId === null),
            onSelect: () => choose(null),
          },
        ]
      : []),
    ...organizations.map((organization, index) => ({
      label: organization.name,
      icon: mark(organization.id === activeId),
      separatorBefore: personal && index === 0,
      onSelect: () => choose(organization.id),
    })),
    ...(onCreate
      ? [
          {
            label: labels.create,
            icon: <Plus size={15} strokeWidth={1.75} />,
            separatorBefore: true,
            onSelect: onCreate,
          },
        ]
      : []),
  ]

  return (
    <div className={cn('inline-grid min-w-0 gap-2', className)}>
      <DropdownMenu
        label={active?.name ?? labels.personal}
        icon={
          active ? (
            <Building2 size={15} strokeWidth={1.75} />
          ) : (
            <UserRound size={15} strokeWidth={1.75} />
          )
        }
        size={size}
        items={items}
      />
      {error && (
        <p role="alert" className="m-0 text-xs leading-body text-red">
          {error}
        </p>
      )}
    </div>
  )
}

export default OrganizationSwitcher
