# PackageCommand

A command line with a pnpm, npm, yarn and bun switch and a copy button; the choice changes every package command on the page and is remembered.

## When to use

- Install and setup steps in docs, READMEs rendered on a site, and component pages.
- Any `npm install`, `npx`, `npm create` or `npm run` command that readers will run with their own package manager.
- Not for multi-line scripts or output; use `CodeBlock` or `Terminal`.

## Usage

When storage is blocked, the choice still applies across the page until reload.

```js
const { PackageCommand } = window.Iris

h(PackageCommand, { command: 'npx shadcn@latest add https://irisui.dev/r/gantt.json' })
h(PackageCommand, { command: 'npm install motion' })
```

`convertNpmCommand(command)` is exported too and returns `{ pnpm, npm, yarn, bun }`.

## Props

| Prop       | Type                                                          | Default             | Description                                                                             |
| ---------- | ------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------- |
| `command`  | `string`                                                      | –                   | The command as npm writes it; the others are converted from it.                         |
| `commands` | `Partial<Record<'pnpm' \| 'npm' \| 'yarn' \| 'bun', string>>` | –                   | Exact commands for managers whose form differs from the conversion.                     |
| `managers` | `('pnpm' \| 'npm' \| 'yarn' \| 'bun')[]`                      | all four            | Managers offered, in order.                                                             |
| `label`    | `string`                                                      | `"Package manager"` | Accessible name of the switch.                                                          |
| `tooltip`  | `boolean`                                                     | `false`             | Shows the copy button's name ("Copy command") in a tooltip on hover and keyboard focus. |

## Notes

- The switch is a radio group: one tab stop, arrow keys move and choose. The choice is stored under `iris-package-manager` in local storage and broadcast to every `PackageCommand` on the page and in other tabs; with storage blocked it still applies to the page.
- The server renders npm, so markup matches before hydration.
- Conversions: `npm install` becomes `pnpm add` / `yarn add` / `bun add`, `npx` becomes `pnpm dlx` / `yarn dlx` / `bunx --bun`, `npx create-x` becomes `pnpm create x`, `npm run` drops to the manager's own script call. Anything else is shown unchanged.
- The highlight glides between managers and the command swaps with a short rise; reduced motion swaps in place.
