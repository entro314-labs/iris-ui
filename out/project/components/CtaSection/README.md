# CtaSection

A call to action as a centered closing section, a split layout beside a setup card that completes itself in view, or a compact dismissible banner.

## When to use
- `centered` as the last section of a landing page, after the proof.
- `split` when a small product visual (`visual`) or a list of benefit `points` helps the decision.
- `banner` for a one-line announcement at the top of a page or above content, which people can dismiss.
- Not for the first screen of a page: use `HeroSection`. Not for system notices: use `Alert` or `Toast`.

## Usage
```js
const { CtaSection } = window.Arcade;

h(CtaSection, {
  variant: 'centered',
  title: 'Give your team answers they can check',
  description: 'Connect your first source and see cited answers in minutes.',
  primaryAction: { label: 'Start free trial', href: '/signup' },
  secondaryAction: { label: 'Talk to sales', href: '/contact' },
  note: 'No credit card required',
  faces: [], // or up to 4 avatar URLs
});

h(CtaSection, { variant: 'banner', title: 'Shared prompt libraries are here', primaryAction: { label: 'See how it works', href: '/changelog' }, onDismiss: () => save('banner-dismissed') });
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `"centered" \| "split" \| "banner"` | `"centered"` | Layout. |
| `title` / `description` | `string` | per variant sample copy | Heading and supporting line. |
| `primaryAction` | `CtaAction` | per variant | `{ label, href?, onClick?, confirmedLabel? }`. With no `href` or `onClick`, the button confirms in place with `confirmedLabel`. |
| `secondaryAction` | `CtaAction \| null` | per variant | Not shown in the banner. `null` hides it. |
| `note` | `string` | none | Small print under the actions in `centered`. |
| `faces` | `string[]` | 4 sample portraits | Avatar image URLs beside the note in `centered`. Pass `[]` to hide them. |
| `points` | `string[]` | 3 sample points | Benefit lines in `split`. |
| `visual` | `ReactNode` | setup card | Replaces the split variant's self-completing setup card. |
| `onDismiss` | `() => void` | none | Banner only: shows a dismiss button and is called after the banner closes its gap. |
| `className` | `string` | none | Extra class. |

## Notes
- Pass `faces={[]}` (or your own image URLs): the default faces point at `/media/people/*.jpg`, which are not shipped with Arcade and render as broken images.
- The default `split` setup card ("Northwind" workspace) also shows four sample portraits from `/media/people/` that cannot be overridden; pass your own `visual` when you use `split`. The preview therefore shows `centered` and `banner`.
- The banner animates its own height to zero when dismissed so content below closes the gap; under reduced motion it disappears without animating.

Source: arc-library `registry/blocks/cta-section`
