import { CircleCheck, CircleDashed, Lightbulb, PencilRuler } from 'lucide-react'
import { createElement } from 'react'
import type { ReactNode } from 'react'

import type { StatusPillTone } from '@/registry/components/status-pill/status-pill'

/** A stage a project can be at. The icon keeps stages apart where colour alone would not. */
export interface LedgerStage {
  value: string
  label: string
  tone: StatusPillTone
  icon?: ReactNode
}

/** A heading the ledger rows are grouped under. */
export interface LedgerGroup {
  value: string
  label: string
  description?: string
}

export interface LedgerProject {
  id: string
  name: string
  /** One line on what it is. */
  tagline: string
  /** The `value` of one of the stages. */
  stage: string
  /** The `value` of one of the groups. */
  group: string
  href: string
  /** A short mono note, such as a domain or a release channel. */
  meta?: string
  /** Shown as a card above the ledger instead of a row in it. The first one leads, two columns wide. */
  spotlight?: boolean
}

const glyph = (icon: typeof CircleCheck) => createElement(icon, { size: 12, strokeWidth: 2.25 })

export const ledgerStages: LedgerStage[] = [
  { value: 'live', label: 'Live', tone: 'green', icon: glyph(CircleCheck) },
  { value: 'in-progress', label: 'In progress', tone: 'accent', icon: glyph(CircleDashed) },
  { value: 'in-design', label: 'In design', tone: 'neutral', icon: glyph(PencilRuler) },
  { value: 'ideation', label: 'Ideation', tone: 'neutral', icon: glyph(Lightbulb) },
]

export const ledgerGroups: LedgerGroup[] = [
  {
    value: 'developer',
    label: 'Developer and data tools',
    description: 'Databases, docs and analytics for small teams.',
  },
  {
    value: 'homes',
    label: 'Homes and rentals',
    description: 'Rooms, flatmates and moving for work.',
  },
  {
    value: 'capacity',
    label: 'Capacity-aware apps',
    description: 'Software that adapts to the day you are having.',
  },
  { value: 'mail', label: 'Mail', description: 'Desktop and hosted email clients.' },
]

/**
 * Demo index. Stages follow what each product's own files say: a public site makes it Live, a
 * stated status (public alpha, private beta, in design, early repo) is kept as the meta note, and
 * anything without either is In progress.
 */
export const ledgerProjects: LedgerProject[] = [
  {
    id: 'capydb',
    name: 'CapyDB',
    tagline: 'Managed Postgres where every project runs in its own isolated database cell.',
    stage: 'live',
    group: 'developer',
    href: '#capydb',
    meta: 'capydb.dev',
    spotlight: true,
  },
  {
    id: 'notdocs',
    name: 'notdocs',
    tagline:
      'A workspace on your git repo: pages, tasks and decisions are markdown files people and agents edit.',
    stage: 'live',
    group: 'developer',
    href: '#notdocs',
    meta: 'notdocs.dev',
    spotlight: true,
  },
  {
    id: 'myroomie',
    name: 'MyRoomie',
    tagline: 'Find a room or a flatmate, a place to work and support for moving for work.',
    stage: 'in-progress',
    group: 'homes',
    href: '#myroomie',
    meta: '27 interface languages',
    spotlight: true,
  },
  {
    id: 'entrolytics',
    name: 'Entrolytics',
    tagline: 'Privacy-first web analytics with no cookies and no consent banner.',
    stage: 'live',
    group: 'developer',
    href: '#entrolytics',
    meta: 'entrolytics.dev',
  },
  {
    id: 'moria',
    name: 'Moria',
    tagline: 'Deep search for macOS from its own local index, with nothing sent to the cloud.',
    stage: 'in-progress',
    group: 'developer',
    href: '#moria',
    meta: 'macOS · CLI · MCP',
  },
  {
    id: 'roomieradr',
    name: 'RoomieRadr',
    tagline: 'A free flatsharing personality quiz with 16 types and compatibility scores.',
    stage: 'live',
    group: 'homes',
    href: '#roomieradr',
    meta: 'radr.myroomieapp.com',
  },
  {
    id: 'relofly',
    name: 'ReloFly',
    tagline: 'Corporate relocation, tracked from preferences to settling in.',
    stage: 'ideation',
    group: 'homes',
    href: '#relofly',
    meta: 'Early repo',
  },
  {
    id: 'nami',
    name: 'Nami',
    tagline: 'The AI that meets you at the day you are actually having.',
    stage: 'in-design',
    group: 'capacity',
    href: '#nami',
  },
  {
    id: 'mpath',
    name: 'mpath',
    tagline: 'A project workspace that makes capacity and recovery part of the plan.',
    stage: 'in-design',
    group: 'capacity',
    href: '#mpath',
  },
  {
    id: 'anasa',
    name: 'Anasa',
    tagline: 'Local-first notes in plain Markdown files, with links, backlinks, tasks and boards.',
    stage: 'in-progress',
    group: 'capacity',
    href: '#anasa',
    meta: 'Public alpha',
  },
  {
    id: 'meltemi',
    name: 'Meltemi',
    tagline: 'A keyboard-first desktop email client with an encrypted local store.',
    stage: 'in-progress',
    group: 'mail',
    href: '#meltemi',
    meta: 'Private beta · 0.9.0',
  },
  {
    id: 'entropost',
    name: 'Entropost',
    tagline: 'A mail client that puts one letter on stage at a time.',
    stage: 'live',
    group: 'mail',
    href: '#entropost',
    meta: 'entropost.com',
  },
]
