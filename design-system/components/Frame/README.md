# Frame

A recessed tray holding one or more raised panels, with a header (title, description, actions) and a footer on the tray, its corners nested so the panels sit concentric.

## When to use

- A section made of related panels: a plan with its usage and its price line, a settings group, a record with its details and its history.
- When a heading and actions belong to a group of panels rather than to one card.
- Not for a single box; use `Surface` or `Card`. For layout inside a panel, use `View`.

## Usage

```js
const { Frame, FramePanel, Button } = window.Iris

h(
  Frame,
  {
    title: 'Ship plan',
    description: 'notdocs production',
    actions: h(Button, { variant: 'secondary', size: 'sm' }, 'Change plan'),
  },
  h(FramePanel, null, usage),
  h(FramePanel, { padding: 'sm' }, price),
)
```

## Props

**Frame**

| Prop           | Type                              | Default     | Description                                   |
| -------------- | --------------------------------- | ----------- | --------------------------------------------- |
| `title`        | `ReactNode`                       | –           | Heading on the tray.                          |
| `description`  | `ReactNode`                       | –           | A line under the title.                       |
| `actions`      | `ReactNode`                       | –           | Buttons or a menu at the end of the header.   |
| `footer`       | `ReactNode`                       | –           | A row on the tray under the panels.           |
| `headingLevel` | `"h2" \| "h3" \| "h4"`            | `"h3"`      | The title's element, to fit the page outline. |
| `as`           | `"section" \| "div" \| "article"` | `"section"` | Element rendered.                             |

**FramePanel**: `padding` `"none"`, `"sm"` (12px) or `"md"` (16px); `none` for tables and row lists that bring their own.

## Notes

- The tray sits on `canvas` with a hairline ring and `window` radius (14px); 4px of padding leaves the panels at `card` radius (10px) on `shadow-card`, so the corners nest.
- Static: no motion.
