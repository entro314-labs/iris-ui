/** Sample comparison: CapyDB against generic kinds of Postgres hosting, not real products. */

/**
 * True is included, false is not, "partial" is limited, and a string prints as text (a limit, a
 * price).
 */
export type ComparisonValue = boolean | string | { value: boolean | string; note?: string }

export interface ComparisonColumn {
  id: string
  name: string
  /** A short line under the name, such as a price. */
  caption?: string
  /** Your product. It gets the tinted band and stays visible on phones. */
  highlight?: boolean
}

export interface ComparisonRow {
  id: string
  feature: string
  /** Secondary text under the feature name. */
  hint?: string
  values: Record<string, ComparisonValue>
}

export interface ComparisonSection {
  id: string
  title: string
  rows: ComparisonRow[]
}

export const comparisonColumns: ComparisonColumn[] = [
  { id: 'capydb', name: 'CapyDB', caption: '$15.99/mo on Ship', highlight: true },
  { id: 'vps', name: 'Self-managed VPS', caption: 'You run it' },
  { id: 'shared', name: 'Shared Postgres', caption: 'Shared resources' },
  { id: 'cloud', name: 'Big-cloud database', caption: 'Priced per resource' },
]

export const comparisonSections: ComparisonSection[] = [
  {
    id: 'databases',
    title: 'Databases',
    rows: [
      {
        id: 'cell',
        feature: 'Own database per project',
        hint: 'Every project runs in its own isolated cell',
        values: { capydb: true, vps: true, shared: false, cloud: true },
      },
      {
        id: 'versions',
        feature: 'Postgres versions',
        values: { capydb: '16 to 19', vps: 'Any', shared: 'One', cloud: 'Most' },
      },
      {
        id: 'pooled',
        feature: 'Pooled connection string',
        values: {
          capydb: true,
          vps: { value: 'partial', note: 'Set it up yourself' },
          shared: false,
          cloud: { value: 'partial', note: 'Extra service' },
        },
      },
      {
        id: 'kv',
        feature: 'Built-in K/V',
        values: {
          capydb: true,
          vps: false,
          shared: false,
          cloud: { value: 'partial', note: 'Separate product' },
        },
      },
    ],
  },
  {
    id: 'building',
    title: 'Building',
    rows: [
      {
        id: 'previews',
        feature: 'Preview databases',
        hint: 'Clone production for a pull request',
        values: {
          capydb: true,
          vps: false,
          shared: false,
          cloud: { value: 'partial', note: 'Manual snapshots' },
        },
      },
      {
        id: 'ephemeral',
        feature: 'Ephemeral databases',
        hint: 'Claim one within 72 h or it goes away',
        values: { capydb: true, vps: false, shared: false, cloud: false },
      },
      {
        id: 'advisor',
        feature: 'Index advisor',
        values: {
          capydb: true,
          vps: false,
          shared: false,
          cloud: { value: 'partial', note: 'Paid add on' },
        },
      },
      {
        id: 'agents',
        feature: 'Set up by a coding agent',
        hint: 'One approval, then the agent connects',
        values: { capydb: true, vps: false, shared: false, cloud: false },
      },
    ],
  },
  {
    id: 'recovery',
    title: 'Recovery',
    rows: [
      {
        id: 'backups',
        feature: 'Nightly backups',
        values: {
          capydb: true,
          vps: { value: 'partial', note: 'Your scripts' },
          shared: true,
          cloud: true,
        },
      },
      {
        id: 'pitr',
        feature: 'Point-in-time restore',
        values: { capydb: '7 days', vps: false, shared: false, cloud: true },
      },
      {
        id: 'pause',
        feature: 'Pause when idle',
        hint: 'Wakes in about 308 ms',
        values: {
          capydb: true,
          vps: false,
          shared: false,
          cloud: { value: 'partial', note: 'Some tiers' },
        },
      },
    ],
  },
  {
    id: 'safety',
    title: 'Safety',
    rows: [
      {
        id: 'tls',
        feature: 'Verified TLS',
        values: {
          capydb: true,
          vps: { value: 'partial', note: 'Your certificates' },
          shared: true,
          cloud: true,
        },
      },
      {
        id: 'confirm',
        feature: 'Confirmation before destructive work',
        values: { capydb: true, vps: false, shared: false, cloud: false },
      },
      {
        id: 'eu',
        feature: 'Hosted in the EU',
        values: {
          capydb: true,
          vps: true,
          shared: { value: 'partial', note: 'Depends on host' },
          cloud: { value: 'partial', note: 'Pick a region' },
        },
      },
    ],
  },
]
