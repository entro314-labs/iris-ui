# TextSwap

A few short phrases that take turns in one place, dropping in through a short blur (or sliding, flipping or scaling in, whole or letter by letter), holding while pointed at, with a crossfade under reduced motion.

## When to use

- The changing word in a headline or a sentence: the cities a product covers, the ways it is used.
- Three to six short phrases of similar length.
- Not for status that changes with real events; use `TextMorph` or `SlotText`. Not for content people need to read in full: only one phrase shows at a time.
- `stagger` moves a phrase piece by piece but never matches letters the two phrases share; for one label turning into a close relative (Publish, Published), use `TextMorph`.

## Usage

```js
const { TextSwap } = window.Iris

h('h2', null, 'Find a room in ', h(TextSwap, null, 'Athens', 'Thessaloniki', 'Berlin'))
h('p', null, 'Built for ', h(TextSwap, { effect: 'flip', stagger: 'characters' }, 'students', 'expats', 'Buddy Ups'))
```

## Props

| Prop            | Type                                         | Default  | Description                                         |
| --------------- | -------------------------------------------- | -------- | --------------------------------------------------- |
| `children`      | `ReactNode`                                  | –        | The phrases, each a child.                          |
| `interval`      | `number`                                     | `2.4`    | Seconds each phrase stays.                          |
| `play`          | `boolean`                                    | `true`   | Holds the current phrase while false.               |
| `pauseOnHover`  | `boolean`                                    | `true`   | Holds while the pointer is over it or it has focus. |
| `onIndexChange` | `(index: number) => void`                    | –        | Called once per phrase as it comes in.              |
| `effect`        | `"drop" \| "slide" \| "flip" \| "scale"`     | `"drop"` | How a phrase comes in and the last one leaves.      |
| `stagger`       | `"characters" \| "words"`                    | –        | Moves a string phrase piece by piece.               |
| `as`            | `"span" \| "p" \| "div" \| "strong" \| "em"` | `"span"` | Element rendered for each phrase.                   |

## Notes

- Screen readers read the phrase showing; put the full list in nearby copy when every option matters.
- The box follows the width of the phrase showing, so text around it reflows as phrases change; put it at the end of a line to keep that calm.
- Effects: `drop` falls in from above through a 2px blur (the default); `slide` rolls up from below inside a box clipped top and bottom; `flip` turns each phrase or piece over on an axis just behind the text; `scale` grows in while the old phrase swells away.
- `stagger` only splits plain strings; other children move as one block. Pieces follow the `stagger.char` or `stagger.word` step, shortened so a long phrase still finishes within about 0.35s. Screen readers get the whole phrase, not the pieces.
- Motion: every effect enters on the `smooth` spring and leaves on the `exit` duration; reduced motion crossfades in place, whole, for every effect.
