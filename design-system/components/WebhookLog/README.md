# WebhookLog

Webhook deliveries to one endpoint with status, latency and time, and the chosen one opened beside the list with its payload, the response and a Replay button.

## When to use

- A product's webhook settings, where people debug why their endpoint did not receive an event.
- Any outbound delivery log with payloads worth inspecting.
- Not for inbound request logs at volume; use `LogStream`.

## Usage

```js
const { WebhookLog } = window.Iris

h(WebhookLog, {
  endpoint: 'https://hooks.myroomie.example/opsisid',
  deliveries, // [{ id, event, status, latencyMs, time, attempt, payload, response }]
  onReplay: (id) => replay(id),
})
```

## Props

| Prop         | Type                            | Default                | Description                                         |
| ------------ | ------------------------------- | ---------------------- | --------------------------------------------------- |
| `deliveries` | `WebhookDelivery[]`             | –                      | Newest first. `status` is `null` when it timed out. |
| `endpoint`   | `string`                        | –                      | Shown in the header.                                |
| `onReplay`   | `(id) => void \| Promise<void>` | –                      | Shows Replay; a promise keeps the button busy.      |
| `label`      | `string`                        | `"Webhook deliveries"` | Names the log.                                      |

## Notes

- Each attempt reads as words: "200 OK", "503 Failed", "Timed out", with a green or red dot beside them. The header counts deliveries and failures.
- The list is a listbox: ↑ ↓ move and open a delivery. The payload opens in `JsonViewer`, two levels deep; the response body sits under it.
- Side by side from medium widths; stacked below.
