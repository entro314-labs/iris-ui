# OrganizationSwitcher

The organization a person is working in, as a menu of the ones they belong to, with the personal account and a way to create one.

## When to use

- In a top bar or a sidebar header, when a person can belong to more than one organization, team or workspace.
- Beside `UserMenu`, which holds the person; this holds where they are working.
- Not for switching between a person's own sign-ins: that is `UserMenu` with `accounts`.

## Usage

```js
const { OrganizationSwitcher } = window.Iris

h(OrganizationSwitcher, {
  organizations: [
    { id: 'o1', name: 'Acme' },
    { id: 'o2', name: 'Polaris Studio' },
  ],
  activeId: session.organizationId, // null for the personal account
  personal: true,
  onSwitch: (id) => api.setActiveOrganization(id).then(reload), // throw an Error to show its message
  onCreate: () => router.push('/organizations/new'),
})
```

## Props

| Prop            | Type                                            | Default  | Description                                                        |
| --------------- | ----------------------------------------------- | -------- | ------------------------------------------------------------------ |
| `organizations` | `{ id, name }[]`                                | required | The organizations this person belongs to.                          |
| `activeId`      | `string \| null`                                | required | The organization in use; `null` for the personal account.          |
| `onSwitch`      | `(id: string \| null) => void \| Promise<void>` | required | Switch to an organization, or to the personal account with `null`. |
| `personal`      | `boolean`                                       | `false`  | Offer the personal account, for products that have one.            |
| `onCreate`      | `() => void`                                    | none     | Open your form for a new organization. Adds "Create organization". |
| `size`          | `"sm" \| "md"`                                  | `"md"`   | The trigger's height, as `DropdownMenu`.                           |
| `labels`        | `Partial<OrganizationSwitcherLabels>`           | English  | `personal`, `create` and `failed`.                                 |

## Notes

- It is a `DropdownMenu`: the trigger names the active organization, a check marks it in the list, and the keyboard and focus behaviour are the menu's.
- The switcher keeps no state. After `onSwitch` resolves, pass it the new `activeId`; the trigger's label morphs to the new name.
- An `Error` thrown by `onSwitch` shows under the trigger, as `@/lib/auth-flow` handlers do.
- Names are the rows, so two organizations with the same name cannot be told apart. Keep them distinct, or add what distinguishes them to the name.
