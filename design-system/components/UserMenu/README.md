# UserMenu

The account menu behind a person's avatar in an app's top bar: identity header, a few account destinations, inline status and theme switches, and sign out — opening as a bottom sheet on phones.

## When to use

- The signed-in user's entry point in a top bar or sidebar footer.
- When presence (available / busy / away) or a light / dark / system preference should be changeable without leaving the menu.
- When one person is signed in to several accounts or workspaces: pass `accounts` and the menu gains a Switch account page.
- For general action menus, use `DropdownMenu`. For a standalone light/dark toggle, use `ThemeSwitch`.

## Usage

```jsx
const { UserMenu } = window.Iris

;<UserMenu
  user={{ name: 'Katerina Vlachou', email: 'katerina@studio.example', plan: 'Team' }}
  showName
  status={status}
  onStatusChange={setStatus}
  theme={theme}
  onThemeChange={setTheme}
  items={[
    { label: 'Profile', icon: <UserIcon size={15} />, onSelect: openProfile },
    { label: 'Settings', icon: <SettingsIcon size={15} />, keys: ['⌘', ','], onSelect: openSettings },
  ]}
  onSignOut={() => auth.signOut()}
/>
```

## Props

| Prop                                          | Type                                                     | Default       | Description                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------- | -------------------------------------------------------- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user`                                        | `{ id?, name, email, plan?, avatarSrc?, avatarSrcSet? }` | —             | Required. Without `avatarSrc` the trigger and header show initials. `id` marks it in `accounts`.                                                                                                                                                                                                                           |
| `items`                                       | `{ label, icon?, keys?, onSelect? }[]`                   | `[]`          | Account destinations with optional shortcut hints. Keep it to three or four.                                                                                                                                                                                                                                               |
| `onSignOut`                                   | `() => void \| Promise<unknown>`                         | —             | Sign out handler. A promise shows progress on the item and closes the menu when it settles.                                                                                                                                                                                                                                |
| `signOutKeys`                                 | `string[]`                                               | —             | Shortcut hint for sign out.                                                                                                                                                                                                                                                                                                |
| `signOutHold`                                 | `number`                                                 | —             | Milliseconds Sign out has to be held before it runs; the row fills while held and shows "Hold" in place of `signOutKeys`.                                                                                                                                                                                                  |
| `accounts`                                    | `UserMenuUser[]`                                         | —             | Every account the person can switch between, the signed-in one included, each with an `id`. Two or more add a Switch account row.                                                                                                                                                                                          |
| `onAccountChange`                             | `(account) => void`                                      | —             | Called with the account chosen on the Switch account page; pass it back as `user`.                                                                                                                                                                                                                                         |
| `onAddAccount`                                | `() => void`                                             | —             | Shows Add account at the end of the Switch account page; choosing it closes the menu.                                                                                                                                                                                                                                      |
| `status` / `defaultStatus` / `onStatusChange` | `"available" \| "busy" \| "away"`                        | `"available"` | Passing `status` or `onStatusChange` shows the presence dot and an inline status switch.                                                                                                                                                                                                                                   |
| `theme` / `defaultTheme` / `onThemeChange`    | `"light" \| "dark" \| "system"`                          | `"system"`    | Theme preference; applying it to the page is up to the app.                                                                                                                                                                                                                                                                |
| `showTheme`                                   | `boolean`                                                | `true`        | Shows the inline light / dark / system switch.                                                                                                                                                                                                                                                                             |
| `showName`                                    | `boolean`                                                | `false`       | Shows the name and a chevron beside the avatar from 640px up.                                                                                                                                                                                                                                                              |
| `align`                                       | `"start" \| "center" \| "end"`                           | `"end"`       | Panel alignment to the trigger.                                                                                                                                                                                                                                                                                            |
| `open` / `defaultOpen` / `onOpenChange`       | `boolean`                                                | `false`       | Controlled or uncontrolled open state.                                                                                                                                                                                                                                                                                     |
| `portal`                                      | `boolean`                                                | `true`        | Renders the desktop panel in a portal on `<body>`; `false` keeps it inside the trigger's wrapper.                                                                                                                                                                                                                          |
| `ref`                                         | `Ref<HTMLButtonElement>`                                 | —             | The trigger button.                                                                                                                                                                                                                                                                                                        |
| `className`                                   | `string`                                                 | —             | Extra class on the trigger button.                                                                                                                                                                                                                                                                                         |
| `labels`                                      | `Partial<UserMenuLabels>`                                | English       | `trigger(name, status?)` (the trigger's name, "Account menu, Ioanna Sarri, Busy"), `status`, `available`, `busy`, `away`, `theme`, `light`, `dark`, `system`, `signOut`, `signingOut`, `hold`, `keepHolding`, `holdHint`, `switchAccount`, `back`, `addAccount`. Typing a letter in the menu jumps to rows by these words. |

## Notes

- Other button attributes and handlers (and `ref`) go to the trigger, so the library `Tooltip`, or any Base UI trigger, can wrap it: `h(Tooltip, { content: '…' }, h(UserMenu, …))`. Handlers you pass run before the component's own. It has no `tooltip` of its own: the trigger already shows the person's face, and its name says whose menu it is.
- The trigger is labelled "Account menu, {name}, {status}" with `aria-haspopup="menu"`. The panel is `role="menu"`; arrow keys move between items and into the status/theme segments (`menuitemradio`), Escape or Tab closes and returns focus to the trigger.
- Theme and status choices keep the menu open; everything else closes it.
- Switch account sits beside Sign out with the other accounts' faces stacked at its end. Choosing it (or → on it) pushes the accounts page in from the right while the panel springs to the new height; ← or Backspace, or the back row, slides the menu back. Focus lands on the signed-in account, which is a checked `menuitemradio`, and back on Switch account on return. The page that slides out is inert, so the keyboard and typeahead only reach the page in view. With reduced motion the pages swap with a short fade.
- `signOutHold`: press and hold the row (pointer, Enter or Space) and an inverted copy of it, `ink` with `page` text, is revealed left to right over the hold. Letting go early pulls the fill back and the hint reads "Keep holding". With reduced motion the fill fades in over the hold instead of sweeping. Assistive technology that activates without a press signs out directly, since it cannot hold; the row's description says "Press and hold to sign out". A hold in progress is dropped when the menu closes. An async `onSignOut` still shows its progress, with the row kept filled.
- Below 640px (`max-width: 639px`) it opens as a bottom sheet instead of an anchored panel.
- Presence dots differ by shape as well as colour (solid, barred, hollow); `PresenceDot` is also exported for use elsewhere.
