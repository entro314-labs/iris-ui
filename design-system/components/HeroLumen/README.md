# HeroLumen

A designed full-screen centered hero: a headline over a drifting mesh, with a live product dashboard rising from the bottom edge, shown here for Entrolytics, privacy-first web analytics.

## When to use

- As a reference for a landing page that leads with the product screen, or as a starting point to fork.
- When the product UI is the proof and should be real markup (charts, a working range control) rather than a screenshot.
- Not with your own copy as-is: headline, description and dashboard are authored in the block. For your own content use `HeroSection` with `title`, or compose `HeroMesh` behind your own markup.

## Usage

```js
const { HeroLumen } = window.Iris;

h(HeroLumen, {
  primaryAction: { label: "Add your website", href: "/signup" },
  secondaryAction: { label: "See the plans", doneLabel: "Opening plans" },
});
```

## Props

| Prop              | Type         | Default          | Description                                                                    |
| ----------------- | ------------ | ---------------- | ------------------------------------------------------------------------------ |
| `primaryAction`   | `HeroAction` | Add your website | `{ label, href?, onClick?, external?, doneLabel? }`.                           |
| `secondaryAction` | `HeroAction` | See the plans    | Same shape.                                                                    |
| `animateIn`       | `boolean`    | `true`           | Plays the entrance (copy rises, the window settles from a tilt) once on mount. |
| `className`       | `string`     | none             | Extra class on the section.                                                    |

## Notes

- Fills one full screen (100svh, at least 600 px). The dashboard is drawn at 1200 px (or 600 px when narrow) and scaled to fit; it runs off the bottom of the screen into a fade.
- The dashboard is built from Iris UI `LineChart`, `Sparkline`, `SegmentedControl` and `Avatar`; its 30D / 90D / 12M range control changes every number and chart. It is a `figure` labelled as sample data.
- Hard-coded content with no prop to override: the Entrolytics copy, an `entrolytics.dev` address bar, and composed traffic numbers for capydb.dev, notdocs.dev and entrolytics.dev (visitors, pageviews, bounce rate, median visit, top pages). The signed-in person shows initials.
- Mesh colours are authored per theme in the block. Under reduced motion the mesh holds still and only opacity fades.
