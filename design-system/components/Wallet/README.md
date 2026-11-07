# Wallet

A pocket holding a short stack of cards with their tops showing: hovering raises a card, choosing it pulls it out to show its content, and the whole wallet scales with its width; still under reduced motion.

## When to use

- A handful of credentials, passes or plans where the name is enough at a glance and the detail is one step away: verification levels, membership passes, saved payment methods.
- A showcase or an about page, where the stack is part of the point.
- Not for more than five or so cards, or for anything people compare side by side; use `CardStack`, `RadioCards` or a list.

## Usage

```js
const {
  Wallet,
  WalletCards,
  WalletCard,
  WalletCardHeader,
  WalletCardTitle,
  WalletCardDescription,
  WalletCardContent,
  WalletPocket,
  WalletLabel,
} = window.Iris

h(
  Wallet,
  null,
  h(
    WalletCards,
    null,
    h(
      WalletCard,
      { style: { background: 'var(--accent)', color: 'var(--on-accent)' } },
      h(WalletCardHeader, null, h(WalletCardTitle, null, 'ID verified'), h(WalletCardDescription, null, 'Level 2')),
      h(WalletCardContent, null, 'Identity and face match passed'),
    ),
  ),
  h(WalletPocket, null, h(WalletLabel, null, 'OpsisID')),
)
```

## Parts

| Part                    | Element     | Notes                                                                  |
| ----------------------- | ----------- | ---------------------------------------------------------------------- |
| `Wallet`                | `div`       | 384px wide by default; set a width with a class and everything scales. |
| `WalletCards`           | `ul`        | The cards, back to front: the last one sits at the front.              |
| `WalletCard`            | `li`        | Defaults to `surface`; colour it with `style` or a class.              |
| `WalletCardHeader`      | `div`       | The row that shows above the pocket.                                   |
| `WalletCardTitle`       | `h3`        | Holds the button that pulls the card; `as` sets `h2`–`h4`.             |
| `WalletCardDescription` | `div`       | A short mono code or level at the end of the header.                   |
| `WalletCardContent`     | `div`       | Shown once the card is out; `inert` while it is in the pocket.         |
| `WalletPocket`          | `div` + SVG | The pocket, with grain, stitching and a thumb notch.                   |
| `WalletLabel`           | `div`       | A name or mark on the pocket's front.                                  |

## Notes

- The title's button is stretched over the whole card, so a click anywhere on it pulls the card; links and buttons inside the content stay clickable. Escape or a click outside puts it back and returns focus to the title.
- The cards fan out once, staggered, the first time half the wallet is in view, and a single light passes over the front card. Pulls use the `smooth` spring, settles the `snappy` one; the pocket gives a slight squeeze.
- Reduced motion: no fan-out, no hover lift, no shine and no squeeze; cards move to their places at once.
- Sizes are spacing steps of the wallet's own width, and type is in `cqw`, so the wallet keeps its proportions at any width. Cards sit on the `card` radius, the pocket on `window`. The card shadow falls upward, a deliberate exception to the token shadows: each card shades the one behind it, not the ground.
