# OrganizationMembers

The people of an organization: invite by email with a role, change a role, remove a member and cancel a pending invitation. The block draws what it is given and calls a handler for every change.

## When to use

- The members tab of an organization or team's settings.
- For an owner or admin, with every handler; for a member, with none, as a plain list of who is in.
- Not for choosing what a role may do: use `PermissionsMatrix`.

## Usage

A withdrawn invite role falls back to the last available role. With no roles, invitations are disabled.

```js
const { OrganizationMembers } = window.Iris

h(OrganizationMembers, {
  members: team.members, // { id, name, email, photo?, role, you? }
  invitations: team.invitations, // { id, email, role, detail? }
  onInvite: (email, role) => api.invite(email, role).then(reload), // throw an Error to show its message
  onChangeRole: (memberId, role) => api.changeRole(memberId, role).then(reload),
  onRemove: (memberId) => api.remove(memberId).then(reload),
  onCancelInvitation: (id) => api.cancelInvitation(id).then(reload),
})
```

## Props

| Prop                 | Type                                        | Description                                                                                 |
| -------------------- | ------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `members`            | `{ id, name, email, photo?, role, you? }[]` | The people. `you` marks the person looking: their row has no role menu and no remove.       |
| `invitations`        | `{ id, email, role, detail? }[]`            | Invitations not accepted yet. Their section shows when there are any.                       |
| `roles`              | `{ value, label }[]`                        | The roles a member can have, the least privileged last. Owner, Admin and Member by default. |
| `onInvite`           | `(email, role) => Promise<void>`            | Invite an address with a role. Shows the invitation form.                                   |
| `onChangeRole`       | `(memberId, role) => Promise<void>`         | Change a member's role. Turns the role into a menu.                                         |
| `onRemove`           | `(memberId) => Promise<void>`               | Remove a member, after an inline confirmation.                                              |
| `onCancelInvitation` | `(invitationId) => Promise<void>`           | Cancel a pending invitation.                                                                |
| `labels`             | `Partial<OrganizationMembersLabels>`        | Every word the block draws or announces.                                                    |

## Notes

- The block keeps no team data. After a handler resolves, pass it the new `members` and `invitations`.
- Pass only the handlers the person looking may use. Without `onChangeRole` a role is a badge; without `onRemove` there is no remove; without `onInvite` there is no form.
- A new invitation starts on the last role of `roles`, the least privileged.
- Handlers follow `@/lib/auth-flow`: an `Error` a handler throws shows at the foot of its section.
- Each section is a labelled region, the rows are list items, and each role menu is named after its member.
