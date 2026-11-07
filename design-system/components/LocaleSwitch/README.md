# LocaleSwitch

A language and region switch, each option named in its own language, with a preview of how dates, numbers and prices are written.

## When to use

- Account and workspace settings for language and formats.
- Products that serve more than one market, such as English and Greek.

## Usage

```js
const { LocaleSwitch } = window.Iris

h(LocaleSwitch, { locales: ['en-GB', 'el-GR', 'pt-PT'], value: locale, onValueChange: setLocale })
```

## Props

| Prop                      | Type       | Default                 | Description                                                     |
| ------------------------- | ---------- | ----------------------- | --------------------------------------------------------------- |
| `locales`                 | `string[]` | –                       | BCP 47 tags such as `el-GR`.                                    |
| `value` / `onValueChange` | `string`   | –                       | The chosen locale.                                              |
| `currency`                | `string`   | `"EUR"`                 | The preview price's currency.                                   |
| `sampleDate`              | `Date`     | 22 Oct 2026, 09:41 UTC  | The preview date, fixed so the page never depends on the clock. |
| `label`                   | `string`   | `"Language and region"` | The field label.                                                |

## Notes

- Options come from `Intl.DisplayNames` in each locale's own language ("Ελληνικά (Ελλάδα)"). The preview is marked with that locale's `lang`, so screen readers read it in the right voice.
- Built on `Select`.
