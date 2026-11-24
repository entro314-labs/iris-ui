# QrCode

A QR code for an address, a setup key or any text, dark on a white plate in both themes so a phone camera reads it.

## When to use

- Handing something from a screen to a phone: an authenticator setup address, a link to open, a payment request.
- Always beside the same value as text or a link, for people who cannot scan.
- Not as decoration: a code that leads nowhere teaches people not to scan the next one.

## Usage

```js
const { QrCode } = window.Iris

h(QrCode, {
  value: 'otpauth://totp/Acme:dafni@mail.example?secret=JBSWY3DPEHPK3PXP&issuer=Acme',
  label: 'Setup code for your authenticator app',
})
```

## Props

| Prop              | Type                       | Default  | Description                                                                                                   |
| ----------------- | -------------------------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| `value`           | `string`                   | required | What the code says.                                                                                           |
| `label`           | `string`                   | required | What the code is for, as its accessible name.                                                                 |
| `size`            | `number`                   | `176`    | The side of the code in pixels.                                                                               |
| `errorCorrection` | `"L" \| "M" \| "Q" \| "H"` | `"M"`    | How much of the code may be damaged and still read: 7%, 15%, 25% or 30%. More correction makes a denser code. |
| `className`       | `string`                   | –        | Added to the SVG.                                                                                             |

## Notes

- The plate is white and the modules black in the dark theme too. Cameras read dark on light, and many do not read the reverse, so these two colours are not tokens.
- The code keeps the four-module quiet zone the standard asks for, inside its own size. Do not crop it.
- A longer value makes more and smaller modules. Raise `size` before a long address gets hard to scan.
- It is one SVG path, drawn on the server or the client, with no canvas.
- The encoder is the `uqr` package.
