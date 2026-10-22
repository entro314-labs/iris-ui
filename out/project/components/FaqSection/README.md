# FaqSection

A frequently asked questions section as a centered accordion, a topic rail beside grouped questions, or a searchable list that highlights matches as you type.

## When to use
- Pricing, product and support pages that answer the same questions every week.
- `accordion` for up to about ten questions; `columns` when questions fall into categories; `search` for long lists.
- Not for a single expandable panel inside a form or card: use `Accordion` or `ExpandableCard`.
- Not for documentation with long answers, code or images; answers here are plain text.

## Usage
```js
const { FaqSection } = window.Arcade;

h(FaqSection, {
  variant: 'accordion',
  title: 'Questions, answered',
  description: 'What teams ask before they connect their first source.',
  items: [
    { question: 'Is my data used to train models?', answer: 'No. Prompts, files and answers stay in your workspace.', category: 'Privacy' },
    { question: 'How is usage billed?', answer: 'Plans are billed per seat.', category: 'Billing' },
  ],
  contact: { label: 'Still have a question?', description: 'Our team replies within a business day.', href: '/contact' },
});
```

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
| `variant` | `"accordion" \| "columns" \| "search"` | `"accordion"` | Centered list, category rail with groups, or a filter field. |
| `title` | `string` | "Frequently asked questions" | Heading. |
| `description` | `string` | sample line | Line under the heading. |
| `items` | `FaqItem[]` | 8 sample questions about Arcade | `{ question, answer, id?, category? }`. `answer` is plain text and is what search matches; `category` groups questions in `columns`. |
| `multiple` | `boolean` | `false` | Allow several answers open at once. |
| `value` / `defaultValue` | `string[]` | first item open | Open item ids (controlled / uncontrolled). Ids default to the question text. |
| `onValueChange` | `(value: string[]) => void` | none | Called when items open or close. |
| `category` / `onCategoryChange` | `string`, `(category) => void` | first category | Active category in `columns` (controlled). |
| `query` / `onQueryChange` | `string`, `(query) => void` | empty | Search text in `search` (controlled). |
| `contact` | `{ label, description?, href?, onClick? } \| null` | sample card | A way to reach a person, shown under the list. `null` hides it. |
| `className` | `string` | none | Extra class on the section. |

## Notes
- Pass your own `items`: the defaults are sample questions about Arcade as a component library (install, frameworks, licensing), not about your product.
- Search is accent and case insensitive and wraps matches in `<mark>`.
- Questions are disclosure buttons with `aria-expanded`; the section is labelled by its heading.
- Answers open their height on a spring; reduced motion opens them instantly.

Source: arc-library `registry/blocks/faq-section`
