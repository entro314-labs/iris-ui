# Component ideas

Candidates for new Iris UI components and blocks. Each one fills a gap in the current catalogue and maps to something our products need now; none of them duplicates an existing item. Every new item follows the usual path: source in `src/registry/`, an entry in `registry.json`, a card in `design-system/components/<Name>/`, and a page on the site.

Priority: **P1** means a product needs it now or it completes a family that is half-built. **P2** is clearly useful. **P3** is polish.

## AI interface

| Component         | What it does                                                                                                                                                                           | Who needs it              | Priority |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | -------- |
| `AgentTrace`      | Expandable timeline of one agent run: steps, tool calls with arguments and results, tokens and latency per step, failures inline. A deeper sibling of `ThinkingState` and `ToolChips`. | ErmisAI, notdocs, Anasa   | P1       |
| `SourceCitations` | Inline numbered citations in streamed text. Hovering a number shows the source card; a source list sits below the answer; you can jump between them.                                   | ErmisAI, notdocs          | P1       |
| `ModelPicker`     | Combobox of models showing context size, price per 1M tokens, speed and capability tags, with a compare popover.                                                                       | Every AI surface          | P1       |
| `GhostSuggestion` | Inline completion in a text field or editor (dimmed tail; Tab accepts, Esc rejects), with a word-by-word accept mode.                                                                  | Anasa, notdocs, Entropost | P2       |
| `TokenMeter`      | Context-window usage bar: prompt, history, tools and reply segments, with a warning before the window truncates.                                                                       | All AI surfaces           | P2       |
| `VoiceInput`      | Push-to-talk button with a live waveform, a transcript preview and a cancel gesture. Reduced motion shows a level meter instead.                                                       | Nami, MyRoomie mobile     | P2       |
| `EvalScorecard`   | Pass and fail grid of eval cases across model versions, with drill-down to the diff of a single case.                                                                                  | ErmisAI, Polaris          | P3       |
| `PromptDiff`      | Side-by-side prompt versions with their output for the same input.                                                                                                                     | Internal tooling          | P3       |

## Data and developer tools

| Component        | What it does                                                                                                                             | Who needs it              | Priority |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | -------- |
| `LogStream`      | Virtualized live log tail with level filters, regex search, pause on scroll and a highlighted request id.                                | CapyDB, Entrolytics       | P1       |
| `QueryConsole`   | SQL editor plus a result grid with typed columns, row count, timing and export, and an error state with the line marked.                 | CapyDB                    | P1       |
| `StatusTimeline` | 90-day uptime bars per service, with incident markers and a hover card per day (status-page style).                                      | CapyDB, Entrolytics       | P1       |
| `KeyValueEditor` | Editor for environment variables and secrets: masked values, reveal on hold, bulk paste of a `.env`, duplicate and empty-key validation. | CapyDB, PropertyOS        | P2       |
| `ApiKeyField`    | Field that shows a created key once, with copy, a reveal timer, a scope chip and revoke confirmation.                                    | Every developer surface   | P2       |
| `WebhookLog`     | Delivery attempts with status code, latency, payload viewer (reuses `JsonViewer`) and replay.                                            | Entropost, Epafi          | P2       |
| `CronBuilder`    | Picks a schedule visually, shows the next 5 runs in the user's time zone, and round-trips cron text.                                     | CapyDB backups, Entropost | P3       |
| `DiffViewer`     | Unified and split file diff with folded context, word-level highlights and comment anchors. Extends what `CodeBlock` does for diffs.     | notdocs, ErmisAI          | P2       |

## Product surfaces

| Component              | What it does                                                                                                                          | Who needs it                   | Priority |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | -------- |
| `ListingCard`          | Rental listing with a photo carousel, price per month, area, rooms, an availability date and a match badge; save and compare actions. | MyRoomie, RoomieRadr, FairRent | P1       |
| `CompatibilityScore`   | Ring or bar for a roommate or tenant match score, with a breakdown of factors (budget, schedule, habits) and an "explain" popover.    | MyRoomie                       | P1       |
| `FloorPlan`            | SVG floor plan with rooms that can be selected, measured areas, and furniture and door layers.                                        | MyRoomie, PropertyOS           | P2       |
| `AvailabilityCalendar` | Month grid of available, booked and pending ranges, with a check-in/check-out range selection and per-night prices.                   | MyRoomie, ReloFly              | P1       |
| `MapPins`              | Map container (provider-agnostic slot) with clustered price pins, a list sync on hover and a "search this area" action.               | MyRoomie, RoomieRadr           | P2       |
| `RentSplit`            | Splits a shared bill across roommates by room size, equal shares or custom shares, with a live per-person total.                      | MyRoomie, FairRent             | P2       |
| `ReviewSummary`        | Average rating with a distribution histogram, aspect scores and filterable review snippets.                                           | MyRoomie, Kumbatio             | P2       |
| `DocumentChecklist`    | Required documents with upload state, expiry warnings and reviewer comments. Pairs with `FileDropzone`.                               | ReloFly, OpsisID, PropertyOS   | P2       |
| `KanbanBoard`          | Columns with drag between them (keyboard-operable), WIP limits, collapsed columns and card quick actions.                             | Press Hub, Epafi               | P2       |
| `PermissionsMatrix`    | Roles × capabilities grid with inherited states, bulk toggles and a diff before saving.                                               | PropertyOS, Polaris            | P3       |
| `LocaleSwitch`         | Language and region switch (English/Ελληνικά and others) that previews dates, numbers and currency formatting.                        | Greek-market products          | P3       |

## Building blocks for the site and marketing

| Block               | What it does                                                                                                               | Priority |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------- |
| `ProductShowcase`   | A tabbed hero that switches between live component demos, for each product's landing page.                                 | P2       |
| `PricingCalculator` | Usage sliders that drive a price estimate and a recommended plan. Pairs with `PlanComparison`.                             | P2       |
| `CaseStudyGrid`     | Story cards with a metric headline, product tags and a filter.                                                             | P3       |
| `SpotlightTour`     | Onboarding tour that dims the page, moves a cutout between targets, and has step and keyboard controls.                    | P2       |
| `ShortcutSheet`     | Overlay listing keyboard shortcuts by section, searchable, generated from one shortcut map. Pairs with `ShortcutRecorder`. | P3       |

## Suggested order

1. `ListingCard`, `CompatibilityScore` and `AvailabilityCalendar`: they serve MyRoomie directly and use existing parts (`Carousel`, `ProgressRing`, `Calendar`).
2. `AgentTrace`, `SourceCitations` and `ModelPicker`: they complete the AI-interface family.
3. `LogStream`, `QueryConsole` and `StatusTimeline`: they turn the data group into a developer-tools set for CapyDB.
