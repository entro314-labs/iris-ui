# ScrollFade

A scroll container whose edges fade where there is more to see.

## When to use

- Lists, menus and chip rows that scroll inside a fixed height or width, where a hard edge would cut items.
- When you want the fade without scripts or custom scrollbars.
- For thin overlay scrollbars as well, use `ScrollArea`.

## Usage

```js
const { ScrollFade } = window.Iris;

h(ScrollFade, { style: { height: 220 }, tabIndex: 0, "aria-label": "Documents" }, rows);
h(ScrollFade, { orientation: "horizontal" }, chips);
```

## Props

| Prop          | Type                         | Default      | Description                                              |
| ------------- | ---------------------------- | ------------ | -------------------------------------------------------- |
| `orientation` | `"vertical" \| "horizontal"` | `"vertical"` | Which way the content scrolls.                           |
| …             | `div` props                  | —            | Passed to the container: size it with a height or width. |

## Notes

- The far edge fades until the end is reached; the near edge fades in once you leave the start. Both are mask gradients sized by a CSS scroll timeline, so there are no listeners. Browsers without scroll-driven animations show the far-edge fade only.
- Tune with CSS variables on the element: `--scroll-fade-size` (48px) and `--scroll-fade-buffer` (2rem, how much scroll it takes to fade fully).
- Make it focusable (`tabIndex: 0`) with an `aria-label` when it holds no focusable content, so keyboard users can scroll it.
