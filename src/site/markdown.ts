import { GROUPS, changedItems, items, readCard } from './catalog'
import type { RegistryItem } from './catalog'
import { importLine, installedUsage } from './docs'
import { baseUrl, installCommand } from './urls'

/** An item's name as the site shows it. */
const label = (item: RegistryItem) => item.meta.export ?? item.title
const pageUrl = (item: RegistryItem) => `${baseUrl}/components/${item.name}`
const markdownUrl = (item: RegistryItem) => `${pageUrl(item)}.md`
const statusNote = (item: RegistryItem) =>
  item.meta.status === 'new'
    ? 'New'
    : item.meta.status === 'updated'
      ? `Updated: ${item.meta.changes ?? ''}`.trim()
      : null

/**
 * A component page as Markdown, for AI tools and anyone who wants the docs as text: the summary,
 * how to install and import it, what it brings in, and its guidelines (the card README, with the
 * window.Iris line swapped for the import).
 */
export function componentMarkdown(item: RegistryItem): string {
  const readme = item.meta.export ? readCard(item.meta.export, 'README.md') : null
  const imp = importLine(item, readme)
  // The README opens with its title and the same summary as the description; both are already above.
  const body = installedUsage(readme ?? '')
    .replace(/^# .*\n+/, '')
    .replace(/^[^\n#][^\n]*\n+/, '')
  const deps = item.registryDependencies
    .map((dep) => `[${dep}](${baseUrl}/components/${dep}.md)`)
    .join(', ')
  const note = statusNote(item)
  return [
    `# ${label(item)}`,
    '',
    `> ${item.description}`,
    '',
    [
      item.meta.group && `Group: ${item.meta.group}`,
      `Registry item: \`${item.name}\``,
      note && `Status: ${note}`,
      `Live preview: ${pageUrl(item)}`,
    ]
      .filter(Boolean)
      .join('  \n'),
    '',
    '## Install',
    '',
    '```bash',
    installCommand(item.name),
    '```',
    ...(imp ? ['', '```tsx', imp, '```'] : []),
    ...(deps ? ['', `Declared prerequisites include ${deps}.`] : []),
    `[Full dependencies and files (JSON)](${baseUrl}/r/${item.name}.json)`,
    ...(body ? ['', body.trim()] : []),
    '',
  ].join('\n')
}

/** The catalogue as Markdown: every item by group, each linking to its own Markdown page. */
export function catalogueMarkdown(): string {
  const line = (item: RegistryItem) =>
    `- [${label(item)}](${markdownUrl(item)})${item.meta.status ? ` (${item.meta.status === 'new' ? 'new' : 'updated'})` : ''}: ${item.description}`
  const groups = GROUPS.map((group) => ({
    group,
    list: items.filter((item) => item.meta.group === group),
  })).filter((g) => g.list.length)
  const foundation = items.filter((item) => !item.meta.group)
  return [
    '# Iris UI components and blocks',
    '',
    '> React components and page blocks on one token set, in light and dark, styled with Tailwind v4 and installed with the shadcn CLI.',
    '',
    '## Install',
    '',
    'Add the foundation (tokens, fonts, theme, focus rules), import it in `src/app/globals.css` after Tailwind, then add any item by its URL:',
    '',
    '```bash',
    installCommand('foundation'),
    '```',
    '',
    '```css',
    '@import "tailwindcss";',
    '@import "../components/iris/styles/foundation.css";',
    '```',
    '',
    ...groups.flatMap(({ group, list }) => [`## ${group}`, '', ...list.map(line), '']),
    '## Foundation and helpers',
    '',
    ...foundation.map(line),
    '',
  ].join('\n')
}

/**
 * /llms.txt: what Iris UI is and where the Markdown versions of its pages are, per the llms.txt
 * convention.
 */
export function llmsTxt(): string {
  const changed = changedItems()
  return [
    '# Iris UI',
    '',
    '> A design system for AI-native products: React components and page blocks on one token set, in light and dark, styled with Tailwind v4 and distributed as a shadcn registry.',
    '',
    `Every component page has a Markdown version: add \`.md\` to its URL, for example ${baseUrl}/components/button.md. The registry index is ${baseUrl}/r/registry.json.`,
    '',
    '## Docs',
    '',
    `- [Components and blocks](${baseUrl}/components.md): every item by group, with install instructions.`,
    `- [Brand book](${baseUrl}/brand): tokens, type, colour, motion and writing rules.`,
    '',
    ...(changed.length
      ? [
          '## New and updated',
          '',
          ...changed.map(
            (item) =>
              `- [${label(item)}](${markdownUrl(item)}): ${item.meta.changes ?? item.description}`,
          ),
          '',
        ]
      : []),
    '## Components',
    '',
    ...items
      .filter((item) => item.meta.group)
      .map((item) => `- [${label(item)}](${markdownUrl(item)}): ${item.description}`),
    '',
  ].join('\n')
}
