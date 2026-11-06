import { photo } from '@/lib/media'
import type { PhotoId } from '@/lib/media'

/** One story teased in an issue. `image` is a small square-cropped thumbnail. */
export interface NewsletterStory {
  title: string
  image: string
  minutes: number
}

/** One issue of the newsletter, as it appears on the stack. */
export interface NewsletterIssue {
  number: number
  /** Send date as it should read, such as "Friday, September 25". */
  date: string
  subject: string
  /** Up to three stories. */
  stories: NewsletterStory[]
}

/**
 * The publication shown beside the form: the next issue lands on the stack of recent ones when
 * someone subscribes.
 */
export interface NewsletterPublication {
  name: string
  /** The next issue. It is addressed to the new reader and joins the front of the stack on success. */
  upcoming: NewsletterIssue
  /** Recent issues, newest first. The first three make the stack. */
  recent: NewsletterIssue[]
}

const story = (title: string, image: PhotoId, minutes: number): NewsletterStory => ({
  title,
  image: photo(image).src,
  minutes,
})

export const newsletterCopy = {
  inline: {
    title: 'Five minutes on humane work design, every Friday',
    description:
      'One short essay and three notes on software that adapts to changing capacity, from the Kumbatio team.',
  },
  card: {
    title: 'Get the next letter on Friday',
    description:
      'One essay and three notes on working with your energy, not against it. Five minutes, once a week.',
  },
  privacy: 'No tracking pixels. Unsubscribe with one click.',
  privacyLink: { label: 'Privacy policy', href: '#privacy' },
}

/**
 * Sample publication: the Kumbatio letter. Dates follow a Friday send; thumbnails are the flat
 * placeholders in `@/lib/media`.
 */
export const newsletterPublication: NewsletterPublication = {
  name: 'Kumbatio notes',
  upcoming: {
    number: 149,
    date: 'Friday, 2 Oct',
    subject: 'Rest is empty, never an alarm',
    stories: [
      story('What a screen shows when the level is Rest', 'kumbatio-levels', 5),
      story('Deferral as a strategy, not a failure', 'meltemi-inbox', 4),
      story('Five levels, one shared library', 'anasa-note', 7),
    ],
  },
  recent: [
    {
      number: 148,
      date: 'Friday, 25 Sep',
      subject: 'Reading a day as a demand ledger',
      stories: [
        story('A reply-all thread of 41 asks for 40 min', 'meltemi-inbox', 4),
        story('Counting attention in minutes, not messages', 'kumbatio-levels', 3),
        story('Why a shipping notice still costs 2 min', 'meltemi-inbox', 6),
      ],
    },
    {
      number: 147,
      date: 'Friday, 18 Sep',
      subject: 'Interfaces that show less on a Low day',
      stories: [
        story('The ui-visibility strategy in practice', 'mpath-board', 5),
        story('Notifications that wait for a fuller day', 'kumbatio-levels', 3),
        story('Interaction forgiveness and the undo window', 'notdocs-spec', 4),
      ],
    },
    {
      number: 146,
      date: 'Friday, 11 Sep',
      subject: 'Productive hours fit inside work hours',
      stories: [
        story('ph ≤ wh, explained on one page', 'kumbatio-levels', 4),
        story('Planning at Peak, reviewing at Low', 'mpath-board', 3),
        story('Demand admission for mixed-neurotype teams', 'notdocs-spec', 5),
      ],
    },
  ],
}

/**
 * Readers shown under the stack and in the card. No faces by default; pass image URLs to show up to
 * three.
 */
export const newsletterReaders: { count: number; faces: string[] } = {
  count: 1240,
  faces: [],
}
