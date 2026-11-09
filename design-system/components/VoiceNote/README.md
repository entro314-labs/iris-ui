# VoiceNote

A recorded voice message: play and pause, a dot waveform that fills as it plays and scrubs under the pointer or the arrow keys, a speed toggle, and a transcript whose words light up as they are spoken.

## When to use

- Voice messages in a chat or a comment thread, and spoken notes left on a record or a review.
- When you have a transcript with word timings, so people can read along or read instead of listening.
- Not for recording; use `VoiceInput` to capture the message. Not for long audio such as podcasts or calls.

## Usage

```js
const { VoiceNote } = window.Iris

h(VoiceNote, {
  label: 'Voice note from Myrto Lekka',
  src: note.audioUrl,
  duration: note.seconds,
  peaks: note.levels, // optional, 0–1 loudness across the recording
  words: note.words, // [{ word: 'Second', at: 0.3 }, { word: 'source', at: 0.78 }, …]
})
```

## Props

| Prop                    | Type                             | Default        | Description                                                                                               |
| ----------------------- | -------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------- |
| `words`                 | `{ word: string; at: number }[]` | —              | Required. The transcript in order, each word with the second it starts at.                                |
| `duration`              | `number`                         | —              | Required. Length of the recording in seconds.                                                             |
| `src`                   | `string`                         | —              | Audio URL. Without it the playhead runs on its own clock against the word timings.                        |
| `peaks`                 | `number[]`                       | —              | Loudness 0–1 across the recording, any resolution. Left out, the waveform is drawn from the word timings. |
| `defaultTranscriptOpen` | `boolean`                        | `true`         | Whether the transcript starts open.                                                                       |
| `label`                 | `string`                         | `"Voice note"` | Names the player's group for assistive tech, such as who sent it.                                         |
| …`div` props            |                                  |                | `className`, `style`, `aria-*`. The player is 384px wide by default and never wider than its container.   |

## Notes

- The waveform is a slider: press or drag anywhere on it to scrub; with focus, the arrow keys step 2 seconds and Home and End jump to the start and end. It reads as "0:04 of 0:11".
- The play button is a primary `Button`; speed cycles 1×, 1.5× and 2×; the transcript toggle reports `aria-expanded`. Audio is loaded only when `src` is set, and a recording that fails to load or play says so under the controls.
- Elapsed time rolls with `SlotText`. Reduced motion stops the dot transitions and the chevron turn, opens and closes the transcript with a fade instead of a height spring, and `SlotText` and `Button` switch to their own reduced paths.
- Reads `surface`, `shadow-card`, `radius-card`, `ink`/`ink-2` (spoken and upcoming words), `accent` (played dots), `red` (errors). Uses `Button` and `SlotText`.
