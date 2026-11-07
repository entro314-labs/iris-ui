# VoiceInput

Push to talk: hold to record with a live waveform and timer, release to send, slide left or press Escape to cancel, and the transcript shown underneath; a level bar under reduced motion.

## When to use

- Voice notes, spoken check-ins and dictation into a chat or a form.
- Mobile-first surfaces where typing is the harder path.
- Not for continuous listening or calls; this records one message at a time.

## Usage

```js
const { VoiceInput } = window.Iris

h(VoiceInput, {
  label: 'Hold to talk',
  transcript, // from your speech service, as it arrives
  onStart: () => startTranscribing(),
  onStop: (audio) => send(audio),
  onCancel: () => discard(),
})
```

## Props

| Prop                              | Type       | Default          | Description                                                                                            |
| --------------------------------- | ---------- | ---------------- | ------------------------------------------------------------------------------------------------------ |
| `onStart` / `onStop` / `onCancel` | –          | –                | Recording started; ended with the audio `Blob` (or `null`); cancelled.                                 |
| `transcript`                      | `string`   | –                | The words so far, shown under the waveform.                                                            |
| `levels`                          | `number[]` | –                | Input levels 0–1 from your own audio pipeline; without them the component opens the microphone itself. |
| `recording`                       | `boolean`  | –                | The recording state, when `levels` come from outside.                                                  |
| `elapsed`                         | `number`   | –                | Seconds recorded, when the recording runs outside.                                                     |
| `label`                           | `string`   | `"Hold to talk"` | The button's name and the idle hint.                                                                   |

## Notes

- The microphone opens only when the button is pressed, never on mount. A blocked or missing microphone says so under the button.
- Pointer: hold to record, release to send, slide more than 80px left to arm cancel (the button turns red and says so), release to cancel. Keyboard: Enter or Space starts and stops; Escape cancels from anywhere.
- The waveform shows the last 32 levels; under reduced motion it becomes one level bar and the button does not grow. A status line reads the time and how to send or cancel.
- Transcription is yours: pass `transcript` from any speech-to-text service.
