# HeroRelay

A designed full-screen split hero: headline and actions on the left, and on the right a live flow graph that runs sample events node by node, shown here for OpsisID, EU identity verification.

## When to use

- As a reference for a landing page whose story is "something comes in, a rule decides, actions go out", or as a starting point to fork.
- When you want motion that demonstrates the product rather than decorates the page.
- Not with your own copy as-is: the headline, description, graph and sample sessions are authored in the block. For your own content in this layout use `HeroSection` with `variant: "split"`, `title` and `media`.

## Usage

```js
const { HeroRelay } = window.Iris;

h(HeroRelay, {
  primaryAction: { label: "Ask for a quote", href: "/contact" },
  secondaryAction: { label: "Read the docs", href: "/docs" },
});
```

## Props

| Prop              | Type         | Default         | Description                                                                                                       |
| ----------------- | ------------ | --------------- | ----------------------------------------------------------------------------------------------------------------- |
| `primaryAction`   | `HeroAction` | Ask for a quote | `{ label, href?, onClick?, external?, doneLabel? }`. With `doneLabel` and no `href` the button confirms in place. |
| `secondaryAction` | `HeroAction` | Read the docs   | Same shape as `primaryAction`.                                                                                    |
| `animateIn`       | `boolean`    | `true`          | Plays the staggered entrance once on mount.                                                                       |
| `className`       | `string`     | none            | Extra class on the section.                                                                                       |

## Notes

- Fills one full screen (min-height 100svh) and its own width: the graph is drawn at a fixed design size and scaled to fit, switching to a narrow layout below 520 px.
- The flow: a session is submitted, the checks run, the policy table decides; sessions that need a person go to the review queue and open a case, and every decision goes back by signed webhook. Approved sessions skip the review steps.
- The run advances only while the hero is on screen and the tab is visible; it loops through three sample sessions (`rental_lister` GR, `rental_seeker` PL, `aml_cdd` GR) and counts them. "Send test session" runs the next one at once. Under reduced motion each session shows its finished run.
- The graph is a `figure` labelled with the current sample session; each node's state is announced as text.
