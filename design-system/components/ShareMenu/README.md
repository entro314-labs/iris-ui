# ShareMenu

A share button whose menu copies the link, posts it to X or LinkedIn, or opens the device's own share sheet.

## When to use

- Articles, changelog posts, docs pages and public records that people pass on.
- Beside a title or in a page's action row, where a single icon is enough.
- Not for copying a secret, ID or command: use `CopyButton`. Not for inviting people into a workspace with permissions: that is a form, not a link.

## Usage

```js
const { ShareMenu } = window.Iris

h(ShareMenu, {
  title: 'Comments live in the repository',
  url: '/changelog/comments-in-the-repository',
  label: 'Share this post',
})
```

## Props

| Prop                       | Type              | Default   | Description                                                                    |
| -------------------------- | ----------------- | --------- | ------------------------------------------------------------------------------ |
| `title`                    | `string`          | required  | Passed to the system share sheet and shown under "Link copied".                |
| `url`                      | `string`          | required  | The address to share. A relative address is resolved against the current page. |
| `label`                    | `string`          | `"Share"` | Accessible name of the icon-only trigger, and its tooltip with `tooltip`.      |
| `tooltip`                  | `boolean`         | `false`   | Shows `label` in a tooltip on hover and keyboard focus.                        |
| `size`, `ref`, `className` | as `DropdownMenu` | —         | Passed to the trigger.                                                         |

## Notes

- Other button attributes and handlers (and `ref`) go to the trigger, so the library `Tooltip`, or any Base UI trigger, can wrap it: `h(Tooltip, { content: '…' }, h(ShareMenu, …))`. Handlers you pass run before the component's own.
- Built on `DropdownMenu` (icon-only trigger) and `Toast`. The address is resolved when an item is chosen, so the server render and the first client render match.
- Copy link writes the absolute address to the clipboard and raises a "Link copied" toast at the bottom right. Without clipboard access (an insecure page or a denied permission) it opens a prompt holding the link to copy by hand.
- Share on X and Share on LinkedIn open each site's share page in a new tab, without an opener or referrer.
- Other app shows only where `navigator.share` exists (most phones, Safari, Edge). Closing the sheet does nothing; any other failure falls back to copying the link.
- The X and LinkedIn marks are drawn in the text colour at 14 px.
