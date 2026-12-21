# AppShell

The frame of an application: a sidebar of navigation beside the page that collapses to an icon rail, and below 1024px a compact bar whose menu button opens the same navigation in a drawer.

## When to use

- The layout every signed-in page of a dashboard or console shares: brand, a workspace switcher, the sections of the product and the account.
- With `PageHeader` inside it for the header of each page; the shell holds only what stays the same from page to page.
- Not for a chat app's list of conversations: use `SidebarNav`.
- Not for a marketing site: use `SiteHeader`.

## Usage

```js
const { AppShell, OrganizationSwitcher, UserMenu } = window.Iris

h(
  AppShell,
  {
    className: 'h-dvh',
    brand: h(Logo), // mark and wordmark
    brandMark: h(LogoMark), // the mark alone, for the rail
    switcher: h(OrganizationSwitcher, { organizations, activeId, onSwitch }),
    nav: [
      {
        key: 'main',
        items: [
          { key: 'overview', label: 'Overview', href: '/', icon: h(LayoutDashboard, { size: 18 }) },
          { key: 'users', label: 'Users', href: '/users', icon: h(Users, { size: 18 }), badge: 12 },
        ],
      },
      {
        key: 'settings',
        label: 'Settings',
        items: [
          { key: 'keys', label: 'API keys', href: '/keys', icon: h(KeyRound, { size: 18 }) },
          { key: 'billing', label: 'Billing', href: '/billing', icon: h(CreditCard, { size: 18 }) },
        ],
      },
    ],
    activeKey: 'users', // from your router
    footer: h(UserMenu, { user, showName: true, onSignOut }),
    collapsed,
    onCollapsedChange: setCollapsed, // store it where your server can read it, so the first paint is right
  },
  page,
)
```

## Props

| Prop                                                 | Type                                                           | Default  | Description                                                                                                |
| ---------------------------------------------------- | -------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------- |
| `nav`                                                | `{ key, label?, items }[]`                                     | required | Groups of rows. A group's `label` sits above its rows and is hidden on the rail.                           |
| `items` (in a group)                                 | `{ key, label, href?, onSelect?, icon?, badge?, disabled? }[]` | required | A row is a link with `href` (through `IrisProvider`'s link) or a button with `onSelect`.                   |
| `activeKey`                                          | `string`                                                       | none     | The row of the current page. It is filled and carries `aria-current="page"`.                               |
| `children`                                           | `ReactNode`                                                    | required | The page. It scrolls inside the shell, in a `<main>`.                                                      |
| `brand`, `brandMark`                                 | `ReactNode`                                                    | none     | The top of the sidebar, and what stays of it on the rail. Without `brandMark` the rail clips `brand`.      |
| `switcher`                                           | `ReactNode`                                                    | none     | Under the brand, such as `OrganizationSwitcher`. Hidden on the rail; at the top of the drawer.             |
| `footer`                                             | `ReactNode`                                                    | none     | The bottom of the sidebar, usually `UserMenu`. On the rail only its avatar shows. Also in the compact bar. |
| `topbar`                                             | `ReactNode`                                                    | none     | A bar above the content: breadcrumb, a search trigger, actions.                                            |
| `collapsed`, `defaultCollapsed`, `onCollapsedChange` | `boolean`, `(collapsed) => void`                               | `false`  | The rail, controlled or not.                                                                               |
| `labels`                                             | `Partial<AppShellLabels>`                                      | English  | `navigation`, `collapse`, `expand`, `openMenu`, `closeMenu` and `skipToContent`.                           |
| `className`                                          | `string`                                                       | none     | The shell fills its container; give it a height, such as `h-dvh`.                                          |

## Notes

- From 1024px up the sidebar is 232px and collapses to a 56px rail. It is one tree clipped by the rail, so every glyph keeps its place: rows narrow to their icon, the copy fades with a small shift, and each row shows its label in a tooltip. An item without an `icon` shows the first letter of its label on the rail. The toggle at the bottom keeps focus as it flips, with `aria-expanded` and `aria-controls`.
- Below 1024px there is no sidebar: a bar with the menu button, `brand` and `footer`. The menu opens the switcher and the navigation in a `Drawer` from the left, which closes when a row is chosen and returns focus to the menu button.
- `brand` and `footer` are mounted twice, once for each layout, and CSS shows one. Keep their open state inside them (a `UserMenu` without `open`), or the hidden copy follows it too.
- The collapsed state comes only from props, never from storage during render, so the server and the first paint agree.
- Rows answer hover with a highlight that glides between them, as `SidebarNav` does. A skip link is the first stop of the keyboard and moves focus to the content.
- Reduced motion drops the width change and the copy's shift; the state changes at once.
