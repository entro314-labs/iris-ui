# CommandPalette

A keyboard-driven search surface for actions and pages, with grouped results, icons, and shortcut hints.

## When to use

- A global ⌘K launcher for power users: jump to pages, run actions, change preferences.
- A searchable action list inside a dialog or empty state.
- Not for picking a value in a form: use `Combobox` or `Select`. For a short fixed menu use `DropdownMenu`.

## Usage

```js
const { CommandPalette } = window.Iris

h(CommandPalette, {
  items: [
    { id: 'new-page', label: 'New page', group: 'Actions', shortcut: '⌘ N' },
    {
      id: 'tokens',
      label: 'Project tokens',
      description: 'Create and rotate tokens',
      group: 'Navigate',
      keywords: ['mcp', 'cli'],
    },
  ],
  placeholder: 'Search documents and commands',
  onSelect: (item) => run(item.id),
  autoFocus: true,
})
```

As a ⌘K dialog: the dialog owns the keys and the open state, the palette fills a bare dialog. Escape clears the search first and closes the dialog once the search is empty.

```js
const { CommandPalette, Dialog, DialogContent } = window.Iris

function Launcher() {
  const [open, setOpen] = React.useState(false)
  React.useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen((current) => !current)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  return h(
    Dialog,
    { open, onOpenChange: setOpen },
    h(
      DialogContent,
      { bare: true, title: 'Search' },
      h(CommandPalette, {
        items,
        shortcut: false,
        autoFocus: true,
        onSelect: (item) => {
          setOpen(false)
          run(item.id)
        },
        onClose: () => setOpen(false),
      }),
    ),
  )
}
```

## Props

| Prop            | Type                            | Default             | Description                                                                                                                                                                                             |
| --------------- | ------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`         | `CommandItem[]`                 | —                   | Required. `{ id, label, description?, group?, keywords?, icon?, shortcut? }`. Items without `group` fall under "Actions" (`labels.group`).                                                              |
| `placeholder`   | `string`                        | `"Search commands"` | Search field placeholder.                                                                                                                                                                               |
| `onSelect`      | `(item: CommandItem) => void`   | —                   | Called on click or Enter.                                                                                                                                                                               |
| `onClose`       | `() => void`                    | —                   | When set, shows an Esc button that calls it.                                                                                                                                                            |
| `label`         | `string`                        | `"Command palette"` | Accessible name of the search field.                                                                                                                                                                    |
| `autoFocus`     | `boolean`                       | `false`             | Focus the search field on mount, for a palette opened on demand.                                                                                                                                        |
| `query`         | `string`                        | —                   | The typed text, when you keep it (controlled). Without it the palette keeps its own.                                                                                                                    |
| `onQueryChange` | `(query: string) => void`       | —                   | Called with the text on every change, clear and Escape included, controlled or not.                                                                                                                     |
| `filter`        | `boolean`                       | `true`              | `false` shows `items` as given: you have matched them already (results from a server, or another rule than "contains").                                                                                 |
| `shortcut`      | `boolean`                       | `true`              | `false` stops the palette listening for ⌘K / Ctrl+K, for a shell that opens and closes it with those keys.                                                                                              |
| `labels`        | `Partial<CommandPaletteLabels>` | English             | `clear`, `close`, `results` (accessible names of the clear button, the Esc button and the list), `group` (heading of items without a group, "Actions"), `emptyTitle` and `emptyHint` (the empty state). |

## Notes

- The palette renders inline; wrap it in a `Dialog` (or your own layer) for a modal ⌘K experience. It has no open state of its own.
- Search matches label, description, group, and keywords. Up/Down/Home/End move the highlight, Enter runs it (or the top match after typing), Escape clears the query and then calls `onClose`. While it clears the query, the key stops at the palette, so a `Dialog` (or any layer that closes on Escape) around it stays open until the search is empty. The input uses `aria-activedescendant` over a `listbox`.
- It listens for ⌘K / Ctrl+K on the document and focuses its search field, so mount only one palette at a time, or pass `shortcut={false}` and handle the keys yourself. The ⌘ K hint stays drawn either way.
- For server search, pass `query`, `onQueryChange` and `filter={false}`, and replace `items` as results arrive; set `labels.emptyTitle` to say whether it is still searching or found nothing. Enter still runs the highlighted row, or the first one after typing.
- Filtering glides rows into place when they move a short distance and snaps for long jumps; the frame height morphs. Reduced motion removes the glide.
- Reads `--surface`, `--hover`, `--line`, `--line-soft`, `--ink`, `--ink-3`.
