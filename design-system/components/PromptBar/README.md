# PromptBar

An AI composer with @ sources, / commands, a model picker, file attachments, dictation and a send button that turns into stop while a reply is written, in rounded, pill and tall (hero) shapes.

## When to use

- Use it as the main prompt input of an assistant surface, where people pick context sources, run slash commands and switch models.
- Use `tall` for an empty-state hero ("What should Lyra draft?"), and the default height for a docked composer.
- Not for a whole chat panel with replies — use `ChatPanel` or `ChatThread`. Not for a plain search field — use `SearchField` or `ExpandingSearch`.

## Usage

```js
const { PromptBar } = window.Iris

h(PromptBar, { demo: false, placeholder: 'Ask the desk', onSend: (text) => ask(text) })
// a returned promise shows stop until it settles; a rejection puts the message back
h(PromptBar, {
  demo: false,
  onSend: (text, { files, model }) => desk.ask(text, files, model),
  onStop: () => desk.cancel(),
})
// or drive the busy state yourself while a reply streams
h(PromptBar, { demo: false, busy: streaming, onSend: send, onStop: stop })
// your own menus; an empty list, or false, leaves a control out
h(PromptBar, {
  demo: false,
  sources: [{ key: 'wire', name: 'Wire', desc: '342 sources', icon: h(MyIcon) }],
  commands: [],
  models: [],
  attachments: false,
  dictation: false,
  maxLength: 500,
  onSend: ask,
})
h(PromptBar, { variant: 'Pill', demo: false })
h(PromptBar, { tall: true, demo: false, placeholder: 'What should Lyra draft?' })
```

## Props

| Prop           | Type                                                                                    | Default                | Description                                                                                                                                                                                                                                                  |
| -------------- | --------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `variant`      | `"Rounded" \| "Pill"`                                                                   | `"Rounded"`            | Corner shape. Pill is fully rounded until it grows to several lines or holds attachments.                                                                                                                                                                    |
| `demo`         | `boolean`                                                                               | `true`                 | Runs the self-playing walkthrough (opening the @ menu, then the / menu, then upgrading the model) inside a 384px-tall stage. Set it to `false` in real surfaces.                                                                                             |
| `tall`         | `boolean`                                                                               | `false`                | Hero sizing: a multi-line input with the controls on their own row.                                                                                                                                                                                          |
| `placeholder`  | `string`                                                                                | `"Write a message…"`   | Input placeholder ("Listening…" while dictating).                                                                                                                                                                                                            |
| `sources`      | `{ key, name, desc, icon?, attach?, connect? }[]`                                       | 7 newsroom sources     | Rows of the @ menu. `attach` opens the file picker instead of adding a mention, and `connect` carries its own Connect button. An empty list turns the menu off.                                                                                              |
| `commands`     | `{ key, name, desc }[]`                                                                 | 5 newsroom commands    | Rows of the / menu; `name` starts with the slash. An empty list turns the menu off.                                                                                                                                                                          |
| `models`       | `{ key, name, tag?, flagship? }[]`                                                      | Large, Standard, Small | Models to pick from. Choosing a `flagship` plays the rainbow sweep. An empty list hides the picker, and `onSend` gets an empty model name.                                                                                                                   |
| `defaultModel` | `string`                                                                                | `"standard"`           | Key of the model chosen at first; the first one when it is not in the list.                                                                                                                                                                                  |
| `attachments`  | `boolean`                                                                               | `true`                 | Takes files from the picker, a drop or a paste. Turn it off when nothing receives them.                                                                                                                                                                      |
| `dictation`    | `boolean`                                                                               | `true`                 | The dictation button, which inserts a sample phrase. Turn it off in a real surface.                                                                                                                                                                          |
| `maxLength`    | `number`                                                                                | —                      | Longest prompt that can be typed.                                                                                                                                                                                                                            |
| `footer`       | `ReactNode`                                                                             | —                      | Quiet text beside the controls of a `tall` bar, such as what the answers draw on.                                                                                                                                                                            |
| `onSend`       | `(text: string, details: { files: File[]; model: string }) => void \| Promise<unknown>` | —                      | Called with the trimmed prompt, the attached files and the chosen model name on Enter (without Shift) or on the send button. Return a promise to show stop until it settles; a rejection puts the text and files back with "Not sent. Your message is back." |
| `busy`         | `boolean`                                                                               | —                      | A reply is being written: send becomes stop and the placeholder says how to stop. Overrides the state a returned promise sets.                                                                                                                               |
| `onStop`       | `() => void`                                                                            | —                      | Called when the stop button or Escape stops a reply. A stopped promise's later result is ignored.                                                                                                                                                            |

## Notes

- The default @ sources, / commands and models are demo data from an ErmisAI newsroom desk; pass your own `sources`, `commands` and `models`. The `demo` walkthrough is written for the defaults. When a menu has no rows, `@` and `/` are ordinary characters.
- Keyboard: typing `@` or `/` opens a menu. Arrow Up and Down move the gliding highlight, Enter or Tab picks, and Escape dismisses. Enter sends and Shift+Enter adds a newline. Arrow Up in an empty prompt brings back the last message sent. While busy, Escape (with no menu open) stops the reply.
- Attachments: the "Add photos & files" row opens the file picker; files can also be dropped on the composer (it shows "Drop to attach") or pasted. A paste of rich text that carries an image of itself keeps the text. Chips show the file name and remove on their own button.
- Send and stop are one `Button` whose two faces crossfade (reduced motion drops the blur). A press on stop within 320ms of sending is ignored, so a double-click on send does not stop the reply it started.
- Dictation is simulated: the mic button inserts a canned phrase. It does not use the Web Speech API.
- Choosing the flagship model plays a WebGL rainbow sweep (`glimm`) across the composer.
- Any pointer or key interaction stops the `demo` loop and hands control to the user.
- The send button is a `Button` (primary, icon-only).
- Reads `--surface`, `--field`, `--line`, `--line-strong`, `--ink`, `--ink-2`, `--ink-3`, `--accent`, `--accent-ink`, `--red` and the raised and overlay shadows.
