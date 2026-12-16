# PathDiagram

A branching diagram: one goal at the top, several parallel paths beneath it and a shared start at the bottom, joined by connectors that draw from the start up to the goal.

## When to use

- Showing that one goal can be reached in several parallel ways, each with a few items: kinds of work, tracks of a project, routes to a launch.
- A static explainer of how work is split, on a dashboard or a product page.
- Not for a sequence of steps; use `Stepper` or `Timeline`. Not for an arbitrary graph with many edges; use `Flowchart`.

## Usage

```js
const { PathDiagram } = window.Iris

h(PathDiagram, {
  goal: { eyebrow: 'Peak', title: 'Public launch', description: 'One goal, three ways up' },
  paths: [
    { id: 'deep-focus', title: 'Deep focus', tone: 'accent', items: ['Draft pricing page copy', 'Launch notes'] },
    { id: 'steady', title: 'Steady', tone: 'green', items: ['Publish legal information pages', 'Beta invites'] },
    { id: 'light-work', title: 'Light work', tone: 'neutral', items: ['Review cookie notice'] },
  ],
  start: { eyebrow: 'Base Camp', title: 'North ridge team' },
})
```

## Props

| Prop        | Type                                                  | Default                          | Description                                                                                                   |
| ----------- | ----------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `goal`      | `{ title, eyebrow?, description?, icon? }`            | Peak · Public launch             | The node at the top.                                                                                          |
| `paths`     | `{ id, title, description?, icon?, tone?, items? }[]` | Deep focus · Steady · Light work | The parallel paths. `tone` is `"accent" \| "green" \| "orange" \| "red" \| "neutral"`; `items` show as chips. |
| `start`     | `{ title, eyebrow?, description?, icon? }`            | Base Camp · North ridge team     | The node at the bottom.                                                                                       |
| `label`     | `string`                                              | `"Paths to the goal"`            | The accessible name of the diagram.                                                                           |
| `className` | `string`                                              | —                                | Extra classes on the figure.                                                                                  |

## Notes

- Layout: from 560px of its own width the paths sit side by side, the branches fork from a trunk above the start and meet in a trunk under the goal. Below that the paths stack on a single spine with a short branch to each card.
- Motion: the connectors draw segment by segment from the start up to the goal the first time the diagram scrolls into view. With reduced motion they are drawn from the start. Server rendered connectors draw on their own after 2.4s if scripts are late. The nodes and cards never move.
- Style: Aurora (see `@/lib/aurora`): each coloured connector is a ribbon of light, a soft glow in its tone under the crisp line; neutral paths and the shared trunk stay plain grey. The goal shines with a soft halo, icon discs and the start are lit from above, and each card takes a faint light of its tone along the top. The glow is subtle in light mode and stronger in dark.
- Accessibility: the diagram is a `figure` named by `label`, the paths an ordered list of cards; the connectors and icon discs are hidden from assistive technology. Path tone colours only the branch and icon; the title names the path.
- Reads `--ink`, `--page`, `--line-strong`, `--surface`, `--inset` and the tone colours with their `-tint`s.
