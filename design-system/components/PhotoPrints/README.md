# PhotoPrints

Two or three pictures shown as prints on a desk: paper frames that lean a little, alternating sides, and straighten slightly when you point at them.

## When to use

- A personal or editorial touch beside a profile, an about section or a listing summary, where two or three pictures should feel handled rather than displayed.
- Not for browsing many pictures; use `Carousel`. Not for comparing two states of one picture; use `ImageCompare`.

## Usage

```js
const { PhotoPrints } = window.Iris;

h(PhotoPrints, {
  label: "Rooms on MyRoomie",
  photos: [
    {
      src: pangrati,
      alt: "A bright double room with a bed under the window",
      width: 300,
      height: 400,
      caption: "Pangrati · €420/month",
    },
    {
      src: exarchia,
      alt: "A studio with a desk by the window",
      width: 300,
      height: 400,
      caption: "Exarchia · €560/month",
    },
  ],
});
```

## Props

| Prop        | Type           | Default           | Description                                                                                                  |
| ----------- | -------------- | ----------------- | ------------------------------------------------------------------------------------------------------------ |
| `photos`    | `PhotoPrint[]` | two sample photos | `{ src, alt, width, height, caption?, href? }`. `alt` is required; `width` and `height` set the proportions. |
| `size`      | `number`       | `180`             | Width of each picture inside its frame, in px.                                                               |
| `label`     | `string`       | —                 | Names the set; with it the row is a `role="group"`.                                                          |
| `className` | `string`       | —                 | Extra classes on the row.                                                                                    |

## Notes

- Images render through the `IrisProvider` image component (a plain `<img>` by default, `next/image` if you pass it), with `fill` and a `sizes` hint.
- Each print is a `figure`; a caption becomes its `figcaption`. A print with `href` wraps its picture in the provider's link, and keyboard focus then straightens it the same way hover does. Prints without a link are not focusable.
- Motion: the prints settle in from below with a little extra tilt, one after another, the first time they scroll into view, and lift on a spring on hover. With reduced motion they rest at their tilt. Server rendered prints settle on their own after 2.4s if scripts are late.
- The row wraps on narrow containers. Reads `--surface`, `--line`, `--inset`, `--ink-2`, `--shadow-card` and `--radius-card`.
