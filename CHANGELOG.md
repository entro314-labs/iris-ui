# Changelog

## Unreleased

### Added

- Iris UI site at irisui.dev: a landing page built from the system's own blocks, a component catalogue (`/components`) with a page per item (live preview in both themes, install command, import line, guidelines), the brand book (`/brand`) and standalone previews (`/preview/<Name>`).
- shadcn registry at `/r/<item>.json` (index at `/r/registry.json`): 195 items that install under `components/iris/`. Use an item's URL, or register `"@iris": "https://irisui.dev/r/{name}.json"` in `components.json`.
- `foundation` registry item: tokens, fonts, the Tailwind theme, motion variables, focus rules and keyframes in one import. `strict.css` (optional) removes Tailwind's default palette.
- Docs sidebar on the catalogue, component pages and brand book: every component by group, the blocks and the brand book's sections, with a filter; a drawer on narrow screens.
- The brand book shows its tokens: colour swatches in both themes with WCAG contrast, type specimens, the spacing and control-height scales, radii, pills in use, shadows in both themes, easing curves and durations you can run, focus rings and the icon sizes.
- Visual regression checks for every component card (`pnpm visual:baseline`, `pnpm visual:check`).
- Docs for AI tools: `/llms.txt` lists the site and every component, `/components.md` is the catalogue as Markdown, and each component page has a Markdown version at `/components/<name>.md`.
- Component pages have Copy page (the page as Markdown) with a menu to view the Markdown or open it in Claude or ChatGPT; the install command switches between pnpm, npm, yarn and bun, remembered across the site; ← and → open the previous and next component in the group.
- Social preview images for the site and for every component (group, name, summary and a New or Updated mark), a sitemap and robots.txt.
- Right-click the mark in the header to copy it as SVG, download it as SVG or as the PNG app icon, or open the brand book.
- The Iris UI mark, Bloom: three petals turning around one centre on an Iris blue tile. It is the site's favicon (SVG, with a 16/32/48 ICO fallback), its iOS home-screen icon and the mark beside the name in the header and footer, and the brand book describes how to use it. `scripts/icons/render.mjs` rebuilds the raster icons from the SVG.
- New and Updated badges: items marked in `registry.json` (`meta.status`, with `meta.changes` for what changed) show a badge in the sidebar, the catalogue and on their page. The catalogue opens with What's new (new items, then updated ones with what changed), a row of section links with counts and a line under each group, and moves the install guide to its end. Component pages show what changed and link to the previous and next item in their group. The landing page's announcements count the new items, and a Just added section shows four of them live with a link to every one.
- `LevelBars`: a row of rising bars that reads a level on a short, fixed scale, raised one after another as it scrolls into view.
- `LevelDial`: a semicircle dial for picking a level on a short named scale. The needle sweeps to your choice, the level buttons are a keyboard-operable radio group, and content for each level crossfades in below.
- `SignalLine`: a decorative waveform with a gradient stroke, soft glow and faded fill that draws itself once and then breathes, for use behind a heading or as a thin separator.
- `WaveDivider`: a decorative band of three slow, drifting swells that separates two sections and stands still under reduced motion.
- `SectionHeader`: a heading unit with a drawn arc mark, an optional index and eyebrow on a hairline, and a display title with a standfirst beside or under it, for sections (h2) or pages (h1 with a marker and actions).
- `PhotoPrints`: two or three pictures shown as tilted paper prints that settle in on view and straighten a little on hover or focus.
- `Terminal`: a terminal window that types out a transcript of commands, output and status lines once, with an optional input line that runs your own commands.
- `CompatibilityScore`: a match score between two people. A ring shows the percentage and its band in words, bars show the weighted factors behind it, an explain panel gives the weighting, and optional side-by-side profiles tick the traits they share.
- `CaptureBuckets`: a quick-capture field over columns of notes. Enter adds a note to the chosen bucket, and each note moves to another bucket or is removed from its own menu, travelling between columns as it moves.
- `PathDiagram`: a goal at the top, parallel paths beneath it and a shared start, joined by connectors that draw from the start up to the goal and fold into a single spine on narrow widths.
- `FeatureBento` block: a feature grid of cards in large, wide, tall and small spans, each with an eyebrow, title, text and a visual built from components, collapsing to one column on phones.
- `ProjectLedger` block: a project index with stage filters and counts, spotlight cards led by a two-column feature, and a ledger of rows grouped under headings.
- `CtaSection` `variant="horizon"`: a closing band that stays dark in both themes, with an eyebrow, title, text and two actions over a glowing arc that draws itself in view.
- `StatusPill` takes an `icon` that replaces its dot, so states placed side by side differ by shape as well as colour.
- `DropdownMenu` takes `iconOnly` for a small round icon trigger, with `label` as its accessible name, for a row's own menu.
- `DiffViewer`: a unified diff of two texts with the changed words highlighted within each changed line, unchanged lines folded into "N unchanged lines" that open on a press, a `+N −M` count, and optional per-change toggles that keep or leave out each change; `applyHunks` rebuilds the text from the kept ones.
- `ChangeApproval`: approve an agent's write before it happens, with property changes shown as old → new and a body diff whose changes can each be left out ("Apply N changes"), then the outcome as a status pill.
- `ConflictResolver`: two versions of the same text that collided, with a recommended way out based on lines added, removed and colliding in a `RecommendationCard` whose alternatives hold the other ways out (keep mine, take theirs, keep editing), and the diff and both texts on tabs.
- `VersionHistory`: a document's saved versions, newest first, by people and agents, each with its time, message and `+N −M`, opening into its diff and restored after a confirm in place.
- `AgentTrace`: a data-driven agent run trace whose header shimmers with the step in flight, then folds into a summary such as "Read 2 documents · searched once", with reasoning, numbered spinning rings, inline failures, and time and tokens per step.
- `ChipRow`: chips on one line that fold the rest into a "+N" chip naming them in a tooltip and to screen readers, re-fitted on resize and when web fonts load.
- `RouteProgress`: a 2px bar at the top of the window that creeps while a route change is pending, then completes and fades.
- `KanbanBoard`: columns of cards you move by dragging or with Alt and the arrow keys, with WIP limits, locked and collapsed columns, a busy state while a move saves, a new card at each column's foot, and an optional quick-action menu on each card (Move to …, plus your own actions).
- `EventCalendar`: a month table that puts items on their dates, with previous, next and today controls, a "+N more" fold for busy days and a count of undated items.
- `TableOfContents`: an article's headings beside it; the one being read is marked as you scroll, including the headings of a short last section, a click scrolls to it and updates the address, and in a narrow container the list folds into an On this page disclosure. `variant="minimap"` shows a dash per heading instead, which opens the list on hover or press.
- `PropertyPanel`: a record's properties as one row of pills that expands to a read-only card, with an Edit mode that has a typed control for each field; Escape cancels and ⌘/Ctrl+Enter saves.
- `CollectionViews` block: one collection shown as a board, table, list, calendar or gallery, with type filter chips and a count shared by every view. Each type keeps its own statuses (a spec is a draft, a decision is accepted) and the board groups them by stage; a move on the board shows in all views.
- `PullQuote`: one standout quote set large with hanging quotation marks and its author on a hairline below; with a `url` the whole figure links to the source.
- `LineNav`: a vertical list of links drawn as a ruler, a hairline tick per item that stretches out for the current and hovered one.
- `MiddleTruncation`: text that fits its container by cutting from the middle, so file names keep their extension and IDs keep both ends; `truncateMiddle` is exported.
- `ScrollFade`: a scroll container whose edges fade where there is more to see, driven by a CSS scroll timeline with no script.
- `Timescale`: a ruler-style timeline with a tick per milestone, short labels and room for an entry, scrolling sideways with faded edges or running down the page.
- `SpotlightMark`: the Iris UI mark as an etched outline whose highlight follows the pointer, with a springy press and a haptic tap.
- `WheelPicker`: an iOS-style wheel for picking from a list, with inertia, looping, type-ahead, keyboard control and several wheels side by side; each wheel is a labelled spinbutton.
- `MetricsSection` block: the period, a ruled row of headline numbers with their change, and the trend as a line chart.
- `haptic` lib: a short haptic tap on touch devices, through the Vibration API or the system tap on iPhones.
- `ElasticSlider` takes `magnetic`: without marks, the thumb pulls to the nearest tenth of the range. Detent taps reach iPhones too.
- `RecommendationCard` takes `onAccept` (the option whose action was pressed), `busy` and `className`.
- `ProgressRing` takes `indeterminate`: a short arc spins around the step number while work of unknown length runs, and holds still under reduced motion.
- `Avatar` and `AvatarGroup` take `agent`: a coding agent shows as a square avatar named "· agent" in its label and tip.
- `ShareMenu`: a share button whose menu copies the link (with a Link copied toast), posts it to X or LinkedIn, or opens the device's share sheet where there is one.
- `DotGridSpotlight`: a background grid of dots in the token colours that grow and brighten into a soft spotlight around the pointer, anywhere over its parent.
- `StatusButton`: a `Button` that shows a spinner while its work runs, then a check with an optional label, then returns to rest, holding its width throughout. It follows the promise from `onClick`, or takes `status` from a form submission.
- `ArcTabs`: tabs whose selected tab flares into its panel through concave corners, like a browser tab strip. The frame, tab and panel radii are concentric from one `radius`, the selection card glides between tabs, and `appearance="flat"` leaves unselected tabs as labels with hairlines between them.
- `LogoMarquee` takes `variant`: `carousel`, `flip` and `swap` cycle the brands through four slots (two by two on narrow widths) instead of scrolling the row. The cycles are also exported on their own as `LogoCarousel`, `LogoFlip` and `LogoSwap`.
- `Divider`: a hairline between two pieces of content, horizontal or vertical, in soft, default or strong tone, with an optional label set into the line at its start, centre or end, and a `flush` mode that stands in for a border. It opens a new Layout group in the catalogue.
- `MiniCalendar`: a strip of consecutive days for picking one, with up to three dots for the items on each day, arrows and Page Up/Down that page by the strip's length, arrow keys that cross into the next page, and a selection that glides from day to day.
- `View`: a flex stack on the spacing scale with direction, gap, alignment, padding and wrapping, and `divided` to draw a `Divider` between children (kept valid inside lists).
- `Surface`: a plain container on one of the theme grounds (`card`, `flat`, `raised`, `overlay`, `canvas`, `inset` or `transparent`) with its matching edge, a radius token and padding from the spacing scale.
- `Spinner`: an indicator for work of unknown length in three forms (a turning ring, a ring of fading bars, three rising dots), four sizes and three tones, announced as a status with its own label or hidden when nearby text says the same. Under reduced motion the ring and dots breathe instead of moving.
- `Table`: a semantic table built from parts (`TableHead`, `TableBody`, `TableFoot`, `TableRow`, `TableHeading`, `TableCell`) with an optional frame, column borders, compact and default densities, a sticky head, sortable headings with `aria-sort`, numeric and shrink-to-fit columns, and highlighted, selected or clickable rows that run on Enter or Space.
- `Switch` takes `size` (`sm`, `md`, `lg`), any content as `label`, and a `description` line under the label that describes the switch to screen readers.
- `CheckboxGroup`: several related checkboxes under one legend that hold their checked values as one list in option order, with a select-all parent that shows a dash when only some are checked and skips disabled options, a horizontal layout, a description and an error message, and form submission by `name`.
- `Toolbar`, with `ToolbarGroup`, `ToolbarSeparator` and `ToolbarButton`: a row or column of any controls that is one tab stop. Arrow keys move and wrap between enabled controls (flipped in right-to-left layouts), Home and End jump to the ends, focus returns to the control used last, and tool buttons can be toggles.
- `AlertDialog`: a modal question that has to be answered, with a toned icon, the decision, its consequences and a named confirm button. It ignores presses outside, Escape cancels, focus starts on Cancel, and a promise from `onConfirm` keeps the button busy, closing on success and showing the error on failure. With `confirmPhrase` the confirm button stays off until people type that text, such as the name of what is being deleted.
- `Indicator`: a dot or a count pinned to a corner of an avatar, icon button or tab, cut out by a ring. Counts roll to their new value and cap at `max+`, the indicator scales in and out as it appears and goes, `shape="circle"` seats it on a round anchor's edge, and `pulse` marks something live.
- `Text`: text set in one of the brand book's type roles (display, title, heading, body, label, caption, code), rendered as the matching element, with a tone, alignment, a line clamp, balanced or pretty wrapping and tabular figures.
- `Prose`: typesetting for rendered Markdown and articles in two sizes. Headings, links, lists, quotes, inline and block code, keys, marks, tables, images and rules take the system's type and colours at zero specificity, and `.not-prose` opts a subtree out. The styles are also available as the `iris-prose` utility.
- `Gantt`: tasks as bars over days, weeks or months beside a list of their names, with groups, progress fills, today's line, weekend shading and dated markers. With `onTaskChange`, bars move by drag and resize from either end with a date tooltip, and from the keyboard (← → move a day, Shift changes the end) with the new dates announced.
- `Calendar` and `DatePicker` take `weekStartsOn` (`0` Sunday, `1` Monday), as `DateRangePicker` already did; Home and End move to the ends of that week.
- `DialogContent` takes `size`: `sm`, `md` (the default), `lg` or `xl` for 360, 440, 560 or 720px, keeping its margin from the screen edges.
- `RadioGroup` works uncontrolled with `defaultValue` (`value` and `onValueChange` are now optional) and takes `disabled` on the group or on single options.
- `Combobox` takes `onCreate`: when the typed text matches no option's label, a Create row follows the matches, reachable with the arrow keys like them, and the value it returns is selected. `createLabel` words the row.
- `CodeBlock` takes `lineNumbers` to number the source in a gutter and `highlightLines` (single lines or `[from, to]` ranges) to mark lines with an accent bar and tint, in the same row layout as its diffs; block comments and template strings stay coloured across the lines they span.
- `PackageCommand`: a command line with a pnpm, npm, yarn and bun switch and a copy button. The choice changes every package command on the page, follows across tabs and is remembered; `convertNpmCommand` turns an npm command into each manager's form. The site's install commands now use it.
- `TextSwap`: a few short phrases that take turns in one place, dropping in through a short blur on a timer, holding while pointed at or focused, and crossfading under reduced motion.
- `CircularText`: text set around a circle that turns slowly, sized from its own length in CSS, with a slot for a mark in the middle; it holds still under reduced motion and screen readers get the text once.
- `InputGroup`, with `InputGroupAddon`, `InputGroupInput`, `InputGroupTextarea` and `InputGroupButton`: a text field or growing textarea with addons beside it or in a row above or below, in one frame that answers focus, error and disabled, with a label, description and error. A press on an addon's text focuses the field.
- `Meter`: a reading on a known scale with its label and formatted value, as `role="meter"`. With `low`, `high` and `optimum` the bar turns green, orange or red by region as a native meter does, always with a status word beside it (`statusLabels`), and it moves on a spring as the value changes.
- `ToggleGroup` and `Toggle`: toggle buttons joined into one control, with one value at most (optionally required) or any number pressed, labels or icons alone, outline or ghost, horizontal or vertical, one tab stop and arrow keys; `Toggle` is a single pressed-or-not button.
- `Item`, with `ItemMedia`, `ItemContent`, `ItemTitle`, `ItemDescription`, `ItemActions`, `ItemHeader`, `ItemFooter` and `ItemGroup`: a list row with media, a title and description, actions and optional header and footer rows, plain, outlined or muted. With `href` the whole row is a link named by its title while its actions stay pressable.
- `FileType`: a page with a folded corner and the extension on a band tinted by its family (document, spreadsheet, image, archive, code, data and more), read from a file name, path, URL or MIME type and named for screen readers; `fileTypeOf` is exported.
- `CopyField`: a read-only value in a well with a copy button, for tokens, IDs, connection strings and webhook URLs. `masked` hides it behind dots with a Show value toggle that hides it again after `revealFor` seconds, and copying always copies the real value.
- `SlideToConfirm`: a pill track with a handle to drag to its end for a deliberate step, springing back when released short, with a shimmering instruction that fades as the handle passes, a done state, neutral, accent and danger tones, and slider keyboard control (arrow keys, Home, End, Enter).
- `Marquee`: a row of any content travelling sideways in a seamless loop, either way, holding on hover or when `paused`, fading into its edges, with the repeat hidden from screen readers and the keyboard, and the items wrapped and still under reduced motion. `LogoMarquee` now runs on it.
- `Accordion` takes `multiple` to keep several sections open, controlled `open` with `onOpenChange`, a list for `defaultOpen`, and `disabled` items that stay shut and out of the tab order.
- `Pagination` takes `showEdges`: the first and last pages stay beside the sliding window of five, with an ellipsis for the pages skipped between.
- `Breadcrumb` takes `maxItems`: a longer path keeps its first crumb and its tail and folds the middle behind an ellipsis button that opens it in place, the crumbs sliding in as they do when a path grows.
- `Textarea` takes `autoGrow` and `maxRows`: it grows with its text from its minimum height up to that many lines, then scrolls.
- `Progress` takes `value={null}` for work whose share is not known yet: a segment sweeps the track, the bar is `aria-busy` with no value announced, and reduced motion shows a still bar that breathes.
- `Tabs` takes `variant="underline"` (tabs on a hairline with an accent rule gliding under the selected one) and `orientation="vertical"` (a column of tabs beside the panel, as a tray or with the rule on its edge).
- `ToastStack` takes `top-right`, `top-center` and `top-left` positions: the stack mirrors, so new toasts drop in from the top edge, older ones tuck below and the list fans out downward.
- `Select` options take a `group`: runs of options in the same group sit under a heading, with a hairline between groups.
- `Frame` and `FramePanel`: a recessed tray holding one or more raised panels, with a title, description, actions and footer on the tray. The tray's radius minus its padding is the panel radius, so the corners nest.
- `Bookshelf`: a row of books that turn in 3D to show their covers, one open at a time.
- `Wallet`: a pocket of cards that pull out to show their detail, scaling with its width.
- `Menubar`: a row of menus with key hints, checkboxes, radio groups and submenus; an open menu hands over to its neighbour on hover or ← →.
- `Cascader`: a select for a choice inside a hierarchy, one column per level.
- `FilterBuilder`: rows of field, operator and value conditions joined by and or or, with nested groups under their own and or or (`maxDepth`).
- `EmojiPicker`: search, categories, recent emoji and a keyboard grid over a bundled set of about 550 emoji.
- `DataGrid`: a virtualized grid for long lists with pinned columns, sorting, resizing, cell-by-cell keyboard navigation and editing in place.
- `NavigationMenu`: top level destinations with springy panels of links, a gliding current indicator and a hover pill, usable in any header.
- `ListingCard`: a rental listing with a photo strip, rent, area, rooms, move-in date, a match badge and save and compare toggles.
- `AvailabilityCalendar`: nights that are available, booked or pending with their prices, for choosing a stay that never crosses a taken night.
- `SourceCitations`: numbered citations in streamed answers, with a source card on hover and links between the text and the source list.
- `ModelPicker`: choose an AI model by context window, price per million tokens, speed and capabilities, with a compare table.
- `LogStream`: a virtualized live log tail with level filters, text or regex search, pause on scroll and request pick-out.

### Changed

- Every component and block is styled with Tailwind v4 utilities on the Iris UI tokens; there are no CSS modules left.
- One component per job: `Button`, `Switch`, `SegmentedControl` and `CodeBlock` each have a single implementation. `Button` gains the `accent`, `success` and `quiet` variants and the `xs` size. `CodeBlock` takes `code`, `lines` or `diff`.
- The chat panel component is `ChatPanel` (was `ChatComposer`); the link and image provider is `IrisProvider`.
- Demo content across all components comes from our products (MyRoomie, CapyDB, notdocs, ErmisAI, Anasa, OpsisID, Entrolytics and others).
- `SidebarNav` uses lucide icons instead of a commercial icon set; `AgentScreen` and `LoadingState` no longer load media from outside hosts by default.
- Everything pressable is pill-shaped: buttons, calls to action, tabs, segmented controls, toggle and filter chips, pagination and icon buttons (icon-only buttons are circles; `Button` sizes itself square when its only child is an icon). The shape comes from one new token, `radius-button` (`rounded-button`); fields, menus, cards and panels keep their radii.
- Placeholder pictures in the demos switch to dark tones in dark mode.
- Docs pages (catalogue, component pages, brand book) drop the site footer where the sidebar shows; below the `lg` breakpoint, where the sidebar is a drawer, the footer stays.
- `Select` takes `size="sm"` for dense rows and `labelHidden` to keep its label for screen readers only.
- `EventCalendar` has week, day and agenda views: timed items on an hour scale, an all-day row, overlaps side by side and a line at the current time. With `onItemChange`, items move by drag or with the arrow keys.
- `ChatThread` takes replies (a quote that scrolls to the original and a reply preview in the composer), a New messages divider and long messages folded behind Show more.
- `SortableDataTable` takes `resizable`: drag or arrow-key a handle on each column edge to change its width.
- `SiteHeader` is built on `NavigationMenu`; its item and destination types are now `NavigationMenuItem` and `NavigationDestination`.

### Fixed

- No focus ring from pointer use. Chromium draws one whenever a script moves focus during a click, so a page's first click on a tab, choosing a menu option or a select value, opening or closing a dialog, picking a date and the like all left a ring behind. `Tabs`, `ArcTabs`, `Select`, `DropdownMenu`, `SplitButton`, `ButtonGroup`, `SwipeActions`, `Dialog`, `NotificationCenter`, `DatePicker`, `DateRangePicker`, `ExpandingSearch`, `MorphSelect`, `SiteHeader` and `PageHeader` now move focus without a ring after a pointer and keep it for the keyboard; the `use-pointer-focus` hook does this for your own components.
- `MoneyInput` starts on the first of `currencies` when no `currency` or `defaultCurrency` is given (it showed USD).
- `Slider`'s rolling readout no longer produces duplicate React keys for labels such as "30 requests / 10 s".
- `ColorPicker`'s contrast readout truncates instead of rounding, so it never shows 4.50 beside a grade that 4.499 earned.
- `StreamingText` keys its sources by domain and name, so two sources from one domain no longer collide.
- `AnnouncementBar` and `FaqSection` hydrate without mismatches when the visitor prefers reduced motion.
- `SlotText` measures each character again once web fonts finish loading; reels measured in the fallback font kept its wider spacing.
- `TaskRows` lands on its settled state at once when the visitor prefers reduced motion, instead of playing the status run on timers.
- `AnimatedCounter` with `animateOnView` shows its value at once when the visitor prefers reduced motion; it showed zeros until it scrolled into view.
- `StreamText` shows its whole text at once when the visitor prefers reduced motion, and still reports progress and done, so `SelectionActions` reaches its Keep and Discard step without the character stream.
- `LogoMarquee` under reduced motion wraps and centres its names on narrow widths; the row kept its full width and clipped them.

### Removed

- The legacy token aliases (`foreground`, `border`, `surface-muted`, `success`…); use the primary names (`ink`, `line`, `hover`, `green`…).
