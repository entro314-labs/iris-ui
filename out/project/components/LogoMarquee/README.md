# LogoMarquee

A titled section with a slowly scrolling row of brand marks and names, plus a pause control.

## When to use
- Social proof on a landing page: customers, partners or the tools your product connects to.
- When you have six or more marks; the row is duplicated to loop seamlessly, so short lists repeat visibly.
- Not for a static grid of three or four logos; lay those out yourself or use `StatsBand` for numbers instead of names.
- Not for real third-party logos you have no rights to show.

## Usage
```js
const { LogoMarquee } = window.Arcade;

h(LogoMarquee, {
  title: 'Teams that ship with Arcade',
  description: 'Product, design and support teams use Arcade to plan, draft and review their work.',
  tone: 'mono',
  brands: [
    { name: 'Northwind', icon: '/logos/northwind.svg' },
    { name: 'Halden', icon: '/logos/halden.svg', color: 'var(--accent)' },
    { name: 'Quill', icon: '/logos/quill.svg', colorIcon: '/logos/quill-color.svg' },
  ],
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `title` | `string` | "Good work moves between tools" | Section heading. |
| `description` | `string` | sample line | Supporting text beside the heading. |
| `brands` | `LogoMarqueeBrand[]` | 7 sample brands | `{ name, icon, color?, colorIcon? }`. `icon` is the URL of a monochrome SVG, drawn as a CSS mask in the text colour; `color` tints it in color tone; `colorIcon` is a full colour SVG shown as an image in color tone. |
| `tone` | `"color" \| "mono"` | `"color"` | `color` shows each mark in its own colours; `mono` draws every mark in the text colour. |

## Notes
- Pass your own `brands` with real marks. The defaults are fictional, name-only brands (Northwind, Halden, Quill, Brightline, Fernway, Ostra, Kestrel); a brand with no `icon` or `colorIcon` renders its name without a mark. The preview adds simple inline `data:` SVG marks.
- Marks are 22 px; because `icon` is used as a mask, any opaque shape works and inherits `currentColor`.
- The motion pauses on hover (fine pointers) and with the Pause button, whose state is announced ("Motion paused"). Under reduced motion the row stops, the duplicate list is removed and the marks wrap and centre.
- The list is labelled "Illustrative tool logos"; the duplicate copy is `aria-hidden`.

Source: arc-library `registry/blocks/logo-marquee`
