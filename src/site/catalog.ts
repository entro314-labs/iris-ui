import fs from 'node:fs'
import path from 'node:path'

import registry from '../../registry.json'

/**
 * One entry of registry.json, the catalogue the site, the shadcn registry and the bundle are all
 * built from.
 */
export interface RegistryItem {
  name: string
  type: string
  title: string
  description: string
  categories?: string[]
  registryDependencies: string[]
  /** Components and blocks name their folder; foundation and lib items list their files. */
  dir?: string
  files?: Array<{ path: string; type: string }>
  meta: {
    kind: string
    group?: string
    /** The component's name on window.Iris, which is also its design-system card. */
    export?: string
    /** Extra cards that preview layouts of the same item. */
    variants?: string[]
    tags?: string[]
    /** Marks an item as new or recently updated; the site shows it as a badge. */
    status?: ItemStatus
    /** For an updated item: what changed, in one sentence. */
    changes?: string
  }
}

export type ItemStatus = 'new' | 'updated'

const isStatus = (value: unknown): value is ItemStatus => value === 'new' || value === 'updated'

/** Registry.json's items, with `meta.status` narrowed to the two values the site knows. */
export const items: RegistryItem[] = registry.items.map((item) => {
  const { status, ...meta } = item.meta
  return { ...item, meta: isStatus(status) ? { ...meta, status } : meta }
})

/**
 * Group order on the components index; items without a group (foundation, variants) are listed
 * under Foundation.
 */
export const GROUPS = [
  'AI interface',
  'Actions',
  'Inputs',
  'Data display',
  'Charts',
  'Feedback',
  'Overlays & disclosure',
  'Layout',
  'Text & motion',
  'Blocks',
]

/** One line per group, under its heading on the catalogue. */
export const GROUP_NOTES: Record<string, string> = {
  'AI interface':
    'Agents at work: prompts, traces, approvals, streamed answers and the states in between.',
  Actions: 'Buttons and menus, from a single action to groups that morph and confirm.',
  Inputs: 'Fields and pickers that format, validate and explain as people type.',
  'Data display': 'Tables, boards, cards and timelines for records people read and act on.',
  Charts: 'Charts that scrub, morph between datasets and say what they show.',
  Feedback: 'Progress, status and messages that keep people oriented.',
  'Overlays & disclosure': 'Dialogs, sheets, popovers and the ways to reveal more in place.',
  Layout:
    "Containers, stacks and dividers that set out a screen on the theme's surfaces and spacing.",
  'Text & motion': 'Headings, reveals and decorative motion with a reduced-motion path.',
  Blocks: 'Complete page sections built from the components: heroes, pricing, sign-in, FAQ.',
}

/** The anchor a group's section has on the catalogue. */
export const groupSlug = (group: string) =>
  group
    .toLowerCase()
    .replace(/[^a-z]+/g, '-')
    .replace(/^-|-$/g, '')

/** Items marked new, then items marked updated, each in catalogue order. */
export const changedItems = () => [
  ...items.filter((item) => item.meta.status === 'new'),
  ...items.filter((item) => item.meta.status === 'updated'),
]

const CARDS = path.join(process.cwd(), 'design-system', 'components')

/** Design-system cards that have a preview page. */
export function cardNames(): string[] {
  return fs
    .readdirSync(CARDS)
    .filter((name) => fs.existsSync(path.join(CARDS, name, 'preview.html')))
}

/** The cards that preview an item: its own component plus any layout variants. */
export function previewsFor(item: RegistryItem): string[] {
  return [item.meta.export, ...(item.meta.variants ?? [])].filter(
    (name): name is string => !!name && fs.existsSync(path.join(CARDS, name, 'preview.html')),
  )
}

export function readCard(name: string, file: 'preview.html' | 'README.md'): string | null {
  const full = path.join(CARDS, name, file)
  return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : null
}

/** Height and width from a preview's `<!-- @dsCard … height=N width=N -->` marker line. */
export function cardSize(html: string): { height: number; width: number | null } {
  const marker = html.split('\n', 1)[0] ?? ''
  const height = Number(/height=(\d+)/.exec(marker)?.[1] ?? 240)
  const width = /width=(\d+)/.exec(marker)?.[1]
  return { height, width: width ? Number(width) : null }
}
