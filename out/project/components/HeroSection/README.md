# HeroSection

A landing page hero that renders your own headline, description, actions, install line and media in a centered, split or minimal layout, or, without a title, one of three designed full-screen samples.

## When to use
- The first section of a landing page, with your own copy: pass `title` and the layout you want.
- `centered` for a headline-led page, `split` when you have a product visual for the right side (`media`), `minimal` for type only.
- Not for a page-level header inside the app: use `PageHeader`.
- Not for a closing call to action lower on the page: use `CtaSection`.

## Usage
```js
const { HeroSection } = window.Arcade;

h(HeroSection, {
  variant: 'split',
  title: 'Answers your team can trust',
  description: 'Arcade reads your docs, tickets and code, then answers with sources.',
  announcement: { label: 'New: shared prompt libraries', href: '/changelog' },
  primaryAction: { label: 'Start free trial', href: '/signup' },
  secondaryAction: { label: 'Book a demo', doneLabel: 'Demo requested' },
  install: [{ label: 'npm', command: 'npm install @arcade/sdk' }],
  meta: ['v3.8', 'SOC 2 Type II'],
  media: h(ProductShot),
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `"centered" \| "split" \| "minimal"` | `"centered"` | Layout for your content. Without `title` it picks a designed sample: `centered` is `HeroLumen`, `split` is `HeroRelay`, `minimal` is `HeroCadence`. |
| `title` | `string` | none | Your headline. When set, the hero renders your content (`HeroContent`) instead of a designed sample. |
| `description` | `string` | none | Supporting paragraph. |
| `announcement` | `HeroAction \| null` | none | A small pill link above the headline. |
| `primaryAction` / `secondaryAction` | `HeroAction \| null` | none | `{ label, href?, onClick?, external?, doneLabel? }`. With `href` it renders a link; with `doneLabel` and no `href` the button confirms in place for a moment. |
| `install` | `{ label, command }[] \| null` | none | Install commands; the first is shown with a `$` prompt and a copy button. |
| `media` | `ReactNode` | none | A visual beside your content in the split layout. |
| `meta` | `string[]` | none | Small facts under the content, such as version and licence. |
| `animateIn` | `boolean` | `true` | Plays the staggered entrance once on mount. |
| `className` | `string` | none | Extra class on the section. |

## Notes
- With your own `title` the hero keeps its natural height; the designed samples fill one full screen (100svh).
- Prefer passing `title`. The designed samples carry their own fictional products (Lumen, Relay, Cadence) and copy that names third-party services; see `HeroLumen`, `HeroRelay` and `HeroCadence`.
- The `HeroSectionBlock` demo wrapper adds a floating variant switcher over the hero; use `HeroSection` directly in product pages.
- Headline and description use the display and body type tokens; the entrance is a stagger of rise and fade. Under reduced motion only the opacity fades.

Source: arc-library `registry/blocks/hero-section`
