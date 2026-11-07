# CaseStudyGrid

Story cards that lead with a number, tagged by product, with a filter by tag.

## When to use

- Customer or product stories on a marketing site, where one number carries each story.
- Prefer published facts to quotes: a number with its source reads as evidence.

## Usage

```js
const { CaseStudyGrid } = window.Iris

h(CaseStudyGrid, {
  title: 'Stories',
  stories: [
    {
      id: 'capydb',
      metric: '308 ms',
      metricLabel: 'median wake from idle',
      title: 'CapyDB publishes its benchmarks',
      summary: '…',
      tags: ['CapyDB'],
      href: '/stories/capydb',
    },
  ],
})
```

## Props

| Prop                    | Type          | Default     | Description                                                 |
| ----------------------- | ------------- | ----------- | ----------------------------------------------------------- |
| `stories`               | `CaseStudy[]` | –           | `{ id, metric, metricLabel, title, summary, tags, href? }`. |
| `title` / `description` | `string`      | `"Stories"` | The heading.                                                |
| `allLabel`              | `string`      | `"All"`     | The filter option that shows every story.                   |

## Notes

- The filter is a `SegmentedControl` built from the tags. Cards that leave fade out and the rest move into place on the `smooth` spring; under reduced motion they only fade. A status announces how many stories show.
- With `href`, the title is a link whose hit area covers the card.
