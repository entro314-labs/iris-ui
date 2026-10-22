# LoadingState

An inline loader for long-running agent work: a 3×3 pixel-grid animation, a shimmering label and a live elapsed timer.

## When to use
- Show that an agent is busy on something that takes seconds to minutes (indexing, drafting, running evals), where the elapsed time is useful.
- Pick a pattern: `Drive` (square cells, chevron wavefront), `Dots` (the same wave on round cells) or `Orbit` (a comet lapping the grid edge).
- Not for a step-by-step trace — use `ThinkingState`. Not for determinate progress — use `Progress` or `ProgressRing`. Not for content placeholders — use `Skeleton`.

## Usage
```js
const { LoadingState } = window.Arcade;

h(LoadingState, { variant: 'Drive', label: 'Indexing workspace' });
h(LoadingState, { variant: 'Orbit', label: 'Running evals' });
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `label` | `string` | `"Churning"` (`"Subway surfing"` for Surfer) | The shimmering status text. Pass your own. |
| `variant` | `"Drive" \| "Dots" \| "Orbit" \| "Surfer"` | `"Drive"` | Grid pattern. `Surfer` adds a video card below the Drive loader. |
| `videoSrc` | `string` | remote `subway-surfers-min.mp4` | Video for the `Surfer` variant only. |

## Notes
- Avoid `Surfer` in product UI. By default it streams a meme gameplay video from a third-party blob host. If the video fails, it shows "Video unavailable". Pass your own `videoSrc` if you need a media card.
- The root has `role="status"`. The timer counts up from mount in tenths of a second (`12.4s`, then `1m 3.2s`) and restarts when the component remounts.
- The bundle's global reduced-motion rule stops the grid and the label shimmer, but the timer keeps ticking.
- The grid cells use `--ink` at low opacity. The label shimmer runs between `--ink-3` and `--ink`, and the timer uses `--font-code` in `--ink-3`.

Source: beautiful-ui `components/primitives/LoadingState.tsx`
