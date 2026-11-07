# TextSwap

A few short phrases that take turns in one place, dropping in through a short blur, holding while pointed at, with a crossfade under reduced motion.

## When to use

- The changing word in a headline or a sentence: the cities a product covers, the ways it is used.
- Three to six short phrases of similar length.
- Not for status that changes with real events; use `TextMorph` or `SlotText`. Not for content people need to read in full: only one phrase shows at a time.

## Usage

```js
const { TextSwap } = window.Iris

h('h2', null, 'Find a room in ', h(TextSwap, null, 'Athens', 'Thessaloniki', 'Berlin'))
```

## Props

| Prop            | Type                                         | Default  | Description                                         |
| --------------- | -------------------------------------------- | -------- | --------------------------------------------------- |
| `children`      | `ReactNode`                                  | –        | The phrases, each a child.                          |
| `interval`      | `number`                                     | `2.4`    | Seconds each phrase stays.                          |
| `play`          | `boolean`                                    | `true`   | Holds the current phrase while false.               |
| `pauseOnHover`  | `boolean`                                    | `true`   | Holds while the pointer is over it or it has focus. |
| `onIndexChange` | `(index: number) => void`                    | –        | Called once per phrase as it comes in.              |
| `as`            | `"span" \| "p" \| "div" \| "strong" \| "em"` | `"span"` | Element rendered for each phrase.                   |

## Notes

- Screen readers read the phrase showing; put the full list in nearby copy when every option matters.
- The box follows the width of the phrase showing, so text around it reflows as phrases change; put it at the end of a line to keep that calm.
- Motion: the `smooth` spring with a 2px blur; reduced motion crossfades in place.
