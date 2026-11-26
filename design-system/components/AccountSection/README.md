# AccountSection

A titled card of an account or settings page: what the section is for, the one action that belongs to it, its content and the error of the action that failed.

## When to use

- One card per setting or group of settings on an account, workspace or settings page: devices, connected apps, a key, notifications, a delete button.
- The account blocks (`AccountProfile`, `AccountSecurity`, `OrganizationMembers`) are built from it, so your own sections sit beside theirs and look the same.
- Not for a summary of read-only values: use a card of `TextRow`. Not for a page title: use `PageHeader`.

## Usage

```js
const { AccountSection, ItemGroup, Item, ItemContent, ItemTitle, ItemDescription, Button } = window.Iris

h(
  AccountSection,
  {
    id: 'devices',
    title: 'Devices',
    intro: 'Computers signed in to the command line tool.',
    action: h(Button, { variant: 'secondary', size: 'sm' }, 'Add a device'),
  },
  h(
    ItemGroup,
    { divided: true },
    h(
      Item,
      { as: 'li', size: 'sm' },
      h(
        ItemContent,
        null,
        h(ItemTitle, null, 'Studio Mac'),
        h(ItemDescription, null, 'Signed in 12 May · used 2 h ago'),
      ),
    ),
  ),
)
```

## Props

| Prop           | Type                    | Default     | Description                                                                                                       |
| -------------- | ----------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------- |
| `title`        | `string`                | —           | Required. The section's name, and its accessible name.                                                            |
| `intro`        | `ReactNode`             | —           | A sentence or two under the title.                                                                                |
| `action`       | `ReactNode`             | —           | The one action for the whole section, beside the title. It wraps under the title in a narrow card.                |
| `error`        | `string`                | —           | The message of the action that failed, announced at the foot of the section.                                      |
| `headingLevel` | `2 \| 3`                | `3`         | The title's heading level: 2 when the page title is the only heading above the sections.                          |
| `tone`         | `'neutral' \| 'danger'` | `'neutral'` | `danger` rules the card in red, for the section that deletes or cannot be undone.                                 |
| `id`           | `string`                | —           | An anchor, so a link can open the page at this section. The card keeps clear of a sticky header when scrolled to. |
| `className`    | `string`                | —           | Extra classes on the card, merged with `cn`.                                                                      |

## Notes

- The card is a `section` named by its title.
- It measures itself: under 420px wide its padding tightens, with no container needed around it.
- `danger` changes the border only. The words and the button inside say what is dangerous; colour alone does not.
- Reads `--surface`, `--line`, `--red`, `--ink`, `--ink-2`, `--radius-surface`.
