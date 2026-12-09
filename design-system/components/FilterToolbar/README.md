# FilterToolbar

A row of removable filter chips with "Clear all" and an optional "Add filter" button that grows into a two-step field-then-value menu.

## When to use

- Above lists and tables to show which filters are applied and let people drop them one by one.
- When filters are discrete field/value pairs (Status · Available, City · Athens).
- When a field has too many values to list: mark it `searchable` and the menu narrows its options to the typed text, or hand the text out with `onQueryChange` and pass back what a server found.
- `FilterMenu` is also exported on its own when you only need the add-filter morphing menu.
- When a field takes several values at once (several regions, several activity codes): mark it `multiple`.
- Use **SearchField** for free-text search, and **ChipGroup** for a fixed set of toggleable options.

## Usage

```js
const { FilterToolbar } = window.Iris

const [filters, setFilters] = useState([{ id: 'status', label: 'Status', value: 'Available' }])
h(FilterToolbar, {
  label: 'Listing filters',
  filters,
  onRemove: (id) => setFilters((f) => f.filter((x) => x.id !== id)),
  onClearAll: () => setFilters([]),
  addFilter: {
    fields: [
      {
        id: 'status',
        label: 'Status',
        options: [
          { value: 'Available', hint: 214 },
          { value: 'Occupied', hint: 42 },
        ],
      },
      { id: 'city', label: 'City', options: ['Athens', 'Thessaloniki', 'Berlin', 'Munich'] },
    ],
    // chip.id is the field id, so a second pick for a field replaces the first (a `multiple` field's chips have an id per value, so they add up)
    onAdd: (chip) => setFilters((f) => [...f.filter((x) => x.id !== chip.id), chip]),
  },
})
```

## Props

| Prop         | Type                                                                                                                                            | Default            | Description                                                                                                                                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `filters`    | `FilterChip[]`                                                                                                                                  | — (required)       | Applied filters: `{ id: string; label: string; value?: string }`, shown as "label · value".                                                                                                                                                                                                                                                   |
| `onRemove`   | `(id: string) => void`                                                                                                                          | — (required)       | Remove one chip.                                                                                                                                                                                                                                                                                                                              |
| `onClearAll` | `() => void`                                                                                                                                    | —                  | Called by "Clear all" (shown while any filter is applied).                                                                                                                                                                                                                                                                                    |
| `addFilter`  | `{ fields: FilterField[]; onAdd: (chip, field, option) => void; label?: string; align?: "start" \| "end"; labels?: Partial<FilterMenuLabels> }` | —                  | Adds the Add filter trigger. `FilterField` = `{ id; label; icon?; options: (string \| { value; label?; hint?; icon? })[]; searchable?; multiple?; onQueryChange?; loading? }` (see Searchable fields and Multiple values). `onAdd` also receives the `FilterOption` picked.                                                                                                  |
| `children`   | `ReactNode`                                                                                                                                     | —                  | Extra controls placed in the action area (e.g. a sort menu).                                                                                                                                                                                                                                                                                  |
| `label`      | `string`                                                                                                                                        | `"Active filters"` | Accessible name of the toolbar group.                                                                                                                                                                                                                                                                                                         |
| `framed`     | `boolean`                                                                                                                                       | `true`             | `false` drops the surface, border, radius and padding, for chips set straight on the page under a toolbar of your own.                                                                                                                                                                                                                        |
| `labels`     | `Partial<FilterToolbarLabels>`                                                                                                                  | English            | `clearAll`, `empty` ("No filters applied"; `""` shows no note, and an unframed row then closes to nothing), `remove(text)` (a chip's remove button, "Remove Status: Active"), the announcements `added(text)`, `removed(text)`, `changed(label, value)` and `cleared`, and `anyValue` (the value `changed` gets when a chip loses its value). |

`FilterMenu` props: `fields`, `onSelect(chip, field, option)`, `onDeselect?(chip, field, option)` (a value of a `multiple` field turned off; the toolbar's own Add filter removes the chip through `onRemove`), `active?: FilterChip[]` (marks current values), `label?` (default `"Add filter"`), `align?` (default `"end"`), `labels?: Partial<FilterMenuLabels>`: `back` (the back button's name, "Back to fields"), and for searchable fields `search` (the input's placeholder and name, "Search"), `noResults` ("No matches"), `searching` ("Searching", while a search is out with nothing to show yet) and `results(count)` (the polite announcement, "3 results").

### Multiple values

- `multiple: true`: each value of the field is a toggle (`menuitemcheckbox`, or a checked row in a searchable field) and the menu stays open, so several can be picked in a row. A second pick no longer replaces the first.
- A value turned on reaches `onAdd` as a chip of its own: `id` is `"{field}:{value}"`, `label` the field's label, `value` the option's text, and `field` and `option` carry the field's id and the option's `value`. Add it to `filters`; the menu shows every chip whose `field` is the field's id checked, and the field's row lists their values. A value turned off removes its chip through `onRemove`. Chips you create from other state (a URL) need `field` and `option` to show checked.
- Each value is one chip, so the announcements ("Added Region · Attica") work per value.
- With `searchable`, toggling a value keeps the highlighted row and the typed text.

### Searchable fields

- `searchable: true`: the value step shows a search input above the options, and the menu narrows `options` to the typed text itself, matching label and value without regard to case or accents ("cote" finds "Côte d’Ivoire").
- `onQueryChange(query)`: the menu hands the text out and never filters; you search however you like (a server, synonyms, codes) and pass the results back as `options`. It is called with `''` when the field opens. Set `loading` while a request is out: the shown options stay, dimmed under a progress line along the input, and the list keeps its height until the new ones arrive.
- Focus moves into the input when the field opens. Up and Down move the active option while focus stays in the input (`role="combobox"` with `aria-activedescendant` over a `listbox`), Enter picks it, Escape steps back to the fields and a second Escape closes the menu. Left and Right move the caret. Result counts are announced politely.
- A field with neither prop renders and behaves exactly as before: a plain menu of values in which Escape closes the menu.

## Notes

- Removing a chip moves focus to its neighbour, or to the Add filter trigger when none are left; changes are announced through a polite live region.
- The menu is a dialog with arrow-key navigation (Up/Down, Home/End, Right/Left to enter and leave a field) and Escape to close.
- The menu panel renders in place, not in a portal, so keep ancestors free of `overflow: hidden`, and leave room below the toolbar for it.
- Chips enter and leave by growing/collapsing their slot; reduced motion makes changes instant.
- Below 520px the chips stack above the actions, and the actions wrap, so an extra control beside "Clear all" never makes the toolbar wider than a phone.
