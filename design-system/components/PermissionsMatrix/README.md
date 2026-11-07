# PermissionsMatrix

Roles by capabilities: grants that show when they come from an inherited role, row and column bulk toggles, and the pending changes listed for review before Save.

## When to use

- Workspace roles and what each can do, in admin settings.
- When roles build on one another, so it matters where a grant comes from.
- Not for one person's access; use a list of `Checkbox`es.

## Usage

```js
const { PermissionsMatrix } = window.Iris

h(PermissionsMatrix, {
  roles: [
    { id: 'viewer', label: 'Viewer' },
    { id: 'reviewer', label: 'Reviewer', inherits: 'viewer' },
  ],
  capabilities: [{ id: 'sessions', label: 'View sessions', group: 'Sessions' }],
  value: grants, // { roleId: { capabilityId: true | false } }
  onSave: saveGrants,
})
```

## Props

| Prop           | Type                                | Default         | Description                                        |
| -------------- | ----------------------------------- | --------------- | -------------------------------------------------- |
| `roles`        | `{ id, label, inherits? }[]`        | –               | Columns; `inherits` names the role it starts from. |
| `capabilities` | `{ id, label, group? }[]`           | –               | Rows, grouped under headings by `group`.           |
| `value`        | `PermissionGrants`                  | –               | Saved explicit grants; missing ones inherit.       |
| `onSave`       | `(grants) => void \| Promise<void>` | –               | Saves the pending grants.                          |
| `label`        | `string`                            | `"Permissions"` | The heading.                                       |

`effectiveGrant(grants, roles, role, capability)` is exported: it returns `{ granted, inherited }`.

## Notes

- A cell is a checkbox: filled in the control colour when granted on the role, outlined with a muted tick when inherited (its name says from which role), empty when not granted. A changed cell carries an accent ring.
- Grant all or Clear all on a column, Grant row or Clear row on a row.
- Edits stay pending; a panel lists each one as "Grant" or "Remove" in words, with Save and Discard.
