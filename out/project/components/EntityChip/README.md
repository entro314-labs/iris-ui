# EntityChip

An inline reference to a supplier, person or record: a coloured monogram disc plus the name in a soft pill.

## When to use
- Naming entities inside running text, such as an agent's summary ("Northwind Supply is four days behind").
- When the reader benefits from recognising the same entity by colour across a paragraph.
- `Monogram` is exported too: the bare coloured disc for headings or list rows.
- Use **Avatar** for a person's photo/initials outside text, **ValuePill** for plain values, **Chip** for code tokens, and **StatusPill** when the reference carries a state.

## Usage
```js
const { EntityChip, Monogram } = window.Arcade;

h("p", null,
  h(EntityChip, { name: "Halden Logistics", color: "var(--accent)" }),
  " was late by under a day."
);
h(EntityChip, { name: "Maya Lindqvist", monogram: "ML", color: "var(--green)" });
h(Monogram, { color: "var(--orange)" }, "N");
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `name` | `string` | — (required) | Entity name shown in the pill; its first character is the default monogram. |
| `color` | `string` | `#e08a3c` (warm orange) | Any CSS colour for the disc; prefer tokens such as `var(--accent)`, `var(--green)`, `var(--red)`. |
| `monogram` | `ReactNode` | `name.charAt(0)` | Custom glyph in the disc (initials, `#`, a tiny icon). |
| `className` | `string` | — | Extra classes on the pill. |

`Monogram` props: `children` (glyph), `color` (default `#e08a3c`), `className`.

## Notes
- Purely presentational `span`s; wrap it in a link or button if it should navigate. The disc is not hidden from assistive tech, so the monogram is read before the name — keep it short.
- The disc text is white, so choose a `color` with enough contrast in both themes.
- Uses `--field` for the pill, `--shadow-hairline` for its edge and `--ink` for the 12px name.

Source: beautiful-ui `components/atoms/EntityChip.tsx`
