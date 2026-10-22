# HeroRelay

A designed full-screen split hero for a fictional workflow product, "Relay": headline and actions on the left, and on the right a live workflow graph that routes sample events node by node.

## When to use
- As a reference for a developer-tool landing page whose story is "events in, actions out", or as a starting point to fork.
- When you want motion that demonstrates the product rather than decorates the page.
- Not with your own copy as-is: the headline, description, graph and events are authored in the block. For your own content in this layout use `HeroSection` with `variant: "split"`, `title` and `media`.

## Usage
```js
const { HeroRelay } = window.Arcade;

h(HeroRelay, {
  primaryAction: { label: 'Start building', href: '/signup' },
  secondaryAction: { label: 'Read the docs', href: '/docs' },
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `primaryAction` | `HeroAction` | Start building | `{ label, href?, onClick?, external?, doneLabel? }`. With `doneLabel` and no `href` the button confirms in place. |
| `secondaryAction` | `HeroAction` | Read the docs | Same shape as `primaryAction`. |
| `animateIn` | `boolean` | `true` | Plays the staggered entrance once on mount. |
| `className` | `string` | none | Extra class on the section. |

## Notes
- Fills one full screen (min-height 100svh) and its own width: the graph is drawn at a fixed design size and scaled to fit, switching to a narrow layout below 520 px.
- The run advances only while the hero is on screen and the tab is visible; it loops through sample events and counts runs. Under reduced motion the graph holds still.
- Hard-coded content with no prop to override: the product name "Relay", copy naming Stripe, GitHub and Postgres, and node titles naming HubSpot, Slack and Linear (text only). Node icons are letter monograms; no logo files are requested.
- The graph is a `role="group"` labelled with the current sample run.

Source: arc-library `registry/blocks/hero-section` (hero-relay.tsx)
