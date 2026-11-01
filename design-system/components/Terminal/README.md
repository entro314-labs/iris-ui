# Terminal

A terminal window that types out a transcript of commands, output and status lines once, and can take commands of its own.

## When to use

- Showing what a CLI does: a short session of commands and their output on a landing page, in docs or in an onboarding step.
- A small command line people can try in the page, with your own commands, `help`, `clear`, history and Tab completion.
- Not for source code someone will copy; use `CodeBlock`, which has a file name, highlighting and a copy action. Not for one reply streaming into prose; use `StreamText`.

## Usage

```js
const { Terminal } = window.Iris;

h(Terminal, {
  title: "capydb",
  prompt: "~/capydb $",
  lines: [
    { kind: "command", text: "capydb projects list" },
    { kind: "output", text: "shop   17   Ship   Ready", delay: 500 },
    { kind: "status", tone: "success", text: "Cell ready in eu-north-1" },
  ],
});

// Interactive: an input line appears once the transcript has played.
h(Terminal, {
  lines: [{ kind: "output", text: "Type help to list the commands." }],
  commands: {
    projects: ["shop   Ready", "api    Ready"],
    preview: (args) => (args[0] === "list" ? ["pr-142   Ready"] : ["Usage: preview list"]),
  },
  height: 260,
});
```

## Props

| Prop         | Type                                             | Default        | Description                                                                                                                                                                                    |
| ------------ | ------------------------------------------------ | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lines`      | `TerminalLine[]`                                 | CapyDB session | The transcript. Each line is `{ kind: "command" \| "output", text }` or `{ kind: "status", tone, text, icon? }`, with an optional `delay` in ms after the previous line.                       |
| `commands`   | `Record<string, string[] \| (args) => string[]>` | —              | Makes the terminal interactive. Keys are command names; values are the lines printed, or a function of the words typed after the name. `help` and `clear` are built in unless you define them. |
| `title`      | `string`                                         | `"capydb"`     | Text in the title bar, and the name of the output log.                                                                                                                                         |
| `prompt`     | `string`                                         | `"~/capydb $"` | Shown before every command and on the input line.                                                                                                                                              |
| `height`     | `number \| string`                               | —              | Fixed body height. The body then scrolls and follows the newest line. Without it the body grows with the transcript.                                                                           |
| `inputLabel` | `string`                                         | `"Command"`    | Accessible name of the input line.                                                                                                                                                             |
| `className`  | `string`                                         | —              | Extra classes on the window.                                                                                                                                                                   |

Status tones are `success`, `warning`, `danger` and `info`, each with its own glyph (check, triangle, cross, info); pass `icon` to use another one.

## Notes

- Motion: the transcript plays once, line by line, the first time the terminal scrolls into view, with a caret blinking after the latest command until the last line is in. It never loops. With reduced motion every line is there from the start. Lines still to come already hold their space, so nothing below the terminal moves. Server rendered lines show on their own after 2.4s if scripts are late.
- Interactive mode: clicking the body focuses the input. Enter runs the command, the arrow keys step through earlier commands, Tab completes a command name (to the shared start when several match) and otherwise moves focus as usual, so the input never traps the keyboard. Unknown commands print a red line with a cross and point to `help`.
- Accessibility: the lines are a `role="log"` region with `aria-live="polite"`, so results of commands people run are announced; the input sits outside it, so typing is not. Status lines carry a glyph as well as colour; window dots and glyphs are hidden from assistive technology. A fixed-height log without an input can be focused to scroll it.
- Theming: the window follows the theme like `CodeBlock` (`--surface`, `--line`, `--ink`, `--ink-2`, `--ink-3`), with `--green`, `--orange`, `--red` and `--accent-ink` for status lines and the `--font-code` face. For a terminal that stays dark, wrap it in an element with `data-theme="dark"`.
- Output is plain text with spaces kept, so columns line up; long lines wrap.
