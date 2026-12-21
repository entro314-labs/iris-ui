'use client'

import { ArrowRight, Ellipsis, Plus, Trash2 } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'
import { DropdownMenu } from '@/registry/components/dropdown-menu/dropdown-menu'
import type { DropdownItem } from '@/registry/components/dropdown-menu/dropdown-menu'
import { Input } from '@/registry/components/input/input'
import { Select } from '@/registry/components/select/select'

/** A column notes are sorted into. */
export interface CaptureBucket {
  id: string
  label: string
  /** A short line under the column heading. */
  description?: string
}
/** One captured note and the bucket it sits in. */
export interface CaptureNote {
  id: string
  text: string
  /** The `id` of its bucket. */
  bucket: string
}
export interface CaptureBucketsProps {
  /** The columns, in order. */
  buckets?: CaptureBucket[]
  /** Controlled notes. Pair with `onNotesChange`. */
  notes?: CaptureNote[]
  /** Notes to start with when uncontrolled. */
  defaultNotes?: CaptureNote[]
  /** Called with the full list after a note is added, moved or removed. */
  onNotesChange?: (notes: CaptureNote[]) => void
  /** The accessible name of the whole board. */
  label?: string
  /** The label above the text field. */
  inputLabel?: string
  /** The label above the bucket choice. */
  bucketLabel?: string
  placeholder?: string
  /** The label on the add button. */
  addLabel?: string
  /** Shown in a column with no notes. */
  emptyText?: string
  /** Shows each note menu's name ("Actions for …") in a tooltip on hover and keyboard focus. */
  tooltip?: boolean
  className?: string
}

const defaultBuckets: CaptureBucket[] = [
  { id: 'not-started', label: 'Not started', description: 'Caught here, so it can wait' },
  { id: 'in-motion', label: 'In motion', description: 'Started, at your own pace' },
  { id: 'done', label: 'Done', description: 'Finished and kept' },
]
const defaultNoteList: CaptureNote[] = [
  { id: 'tax-return', text: 'Sort out the tax return', bucket: 'not-started' },
  { id: 'reply-sam', text: 'Reply to Sam', bucket: 'not-started' },
  { id: 'kitchen', text: 'Clean the kitchen', bucket: 'not-started' },
  { id: 'dentist', text: 'Book the dentist', bucket: 'in-motion' },
  { id: 'thursday', text: 'Check Thursday afternoon is free', bucket: 'in-motion' },
  { id: 'number', text: "Find the practice's number", bucket: 'done' },
  { id: 'sentence', text: 'Write the sentence you will say', bucket: 'done' },
]
const { spring, duration, ease } = motionTokens
const instant = { duration: 0 }

/**
 * A quick-capture field over a row of buckets. Type a note, pick its bucket and press Enter or Add;
 * the note settles into its column. Each note has a small menu to move it to another bucket or
 * remove it, so sorting works from the keyboard. Columns show their count and an empty line when
 * nothing is in them. Notes are controlled with `notes` and `onNotesChange`, or start from
 * `defaultNotes`.
 */
export function CaptureBuckets({
  buckets = defaultBuckets,
  notes,
  defaultNotes = defaultNoteList,
  onNotesChange,
  label = 'Notes',
  inputLabel = 'Note',
  bucketLabel = 'Bucket',
  placeholder = 'Write a note',
  addLabel = 'Add',
  emptyText = 'No notes here',
  tooltip = false,
  className,
}: CaptureBucketsProps) {
  const reduceMotion = !!useReducedMotion()
  const idPrefix = useId()
  const root = useRef<HTMLElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const counter = useRef(0)
  const [ownNotes, setOwnNotes] = useState(defaultNotes)
  const [draft, setDraft] = useState('')
  const [target, setTarget] = useState(buckets[0]?.id ?? '')
  const [fresh, setFresh] = useState<string | null>(null)
  const [focusNote, setFocusNote] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const current = notes ?? ownNotes
  const bucketOf = (id: string) => buckets.find((bucket) => bucket.id === id)
  const chosen = bucketOf(target) ? target : (buckets[0]?.id ?? '')

  const columnVars: CSSProperties & Record<'--capture-columns', number> = {
    '--capture-columns': Math.max(1, buckets.length),
  }

  const commit = (next: CaptureNote[]) => {
    if (notes === undefined) setOwnNotes(next)
    onNotesChange?.(next)
  }

  // A moved note mounts in its new column, so focus follows it there instead of falling back to the page.
  useEffect(() => {
    if (!focusNote) return
    const frame = requestAnimationFrame(() => {
      const trigger = root.current?.querySelector<HTMLElement>(
        `[data-note="${CSS.escape(focusNote)}"] button`,
      )
      trigger?.focus()
      setFocusNote(null)
    })
    return () => cancelAnimationFrame(frame)
  }, [focusNote])

  const add = () => {
    const text = draft.trim()
    const bucket = bucketOf(chosen)
    if (!text || !bucket) return
    counter.current += 1
    const id = `${idPrefix}-${counter.current}`
    setFresh(id)
    commit([...current, { id, text, bucket: bucket.id }])
    setDraft('')
    setAnnouncement(`Added to ${bucket.label}.`)
    field.current?.focus()
  }
  const move = (note: CaptureNote, bucket: CaptureBucket) => {
    setFresh(null)
    commit([...current.filter((other) => other.id !== note.id), { ...note, bucket: bucket.id }])
    setFocusNote(note.id)
    setAnnouncement(`Moved to ${bucket.label}.`)
  }
  const remove = (note: CaptureNote) => {
    commit(current.filter((other) => other.id !== note.id))
    setAnnouncement('Note removed.')
    requestAnimationFrame(() => field.current?.focus())
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter while an input method is composing confirms the composition, not the note.
    if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    add()
  }

  return (
    <section
      ref={root}
      aria-label={label}
      className={cn('@container/capture grid min-w-0 gap-4 text-ink', className)}
      style={columnVars}
    >
      <div className="grid items-end gap-3 @[560px]/capture:grid-cols-[minmax(0,1fr)_11rem_auto]">
        <Input
          ref={field}
          label={inputLabel}
          placeholder={placeholder}
          value={draft}
          autoComplete="off"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
        />
        <Select
          label={bucketLabel}
          value={chosen}
          onValueChange={setTarget}
          options={buckets.map((bucket) => ({ value: bucket.id, label: bucket.label }))}
        />
        <Button variant="primary" disabled={!draft.trim()} onClick={add}>
          <Plus size={16} strokeWidth={1.9} aria-hidden="true" />
          {addLabel}
        </Button>
      </div>

      <div className="grid min-w-0 gap-3 @[560px]/capture:grid-cols-[repeat(var(--capture-columns),minmax(0,1fr))]">
        {buckets.map((bucket) => {
          const items = current.filter((note) => note.bucket === bucket.id)
          const headingId = `${idPrefix}-${bucket.id}`
          return (
            <section
              key={bucket.id}
              aria-labelledby={headingId}
              className="grid min-w-0 content-start gap-3 rounded-card border border-line-soft bg-inset p-3"
            >
              <header className="grid gap-0.5 px-1">
                <div className="flex items-center gap-2">
                  <h3
                    id={headingId}
                    className="m-0 truncate text-sm leading-body font-medium text-ink"
                  >
                    {bucket.label}
                    <span className="sr-only">
                      , {items.length === 1 ? 'one note' : `${items.length} notes`}
                    </span>
                  </h3>
                  <span
                    className="inline-grid min-w-5 place-items-center rounded-full bg-surface px-1.5 text-xs leading-5 text-ink-2 tabular-nums shadow-hairline"
                    aria-hidden="true"
                  >
                    {items.length}
                  </span>
                </div>
                {bucket.description && (
                  <p className="m-0 text-xs leading-body text-ink-3">{bucket.description}</p>
                )}
              </header>
              <ul className="relative m-0 grid min-h-11 list-none content-start gap-2 p-0">
                <AnimatePresence initial={false} mode="popLayout">
                  {items.map((note) => {
                    const actions: DropdownItem[] = [
                      ...buckets
                        .filter((other) => other.id !== bucket.id)
                        .map((other) => ({
                          label: `Move to ${other.label}`,
                          icon: <ArrowRight size={15} strokeWidth={1.8} />,
                          onSelect: () => move(note, other),
                        })),
                      {
                        label: 'Remove',
                        icon: <Trash2 size={15} strokeWidth={1.8} />,
                        destructive: true,
                        separatorBefore: buckets.length > 1,
                        onSelect: () => remove(note),
                      },
                    ]
                    return (
                      <motion.li
                        key={note.id}
                        layoutId={`${idPrefix}-note-${note.id}`}
                        data-note={note.id}
                        className="flex min-w-0 items-start gap-1 rounded-control border border-line bg-surface py-1 pr-1 pl-3 shadow-hairline"
                        initial={
                          note.id === fresh && !reduceMotion
                            ? {
                                opacity: 0,
                                y: -8,
                                scale: 0.97,
                                filter: `blur(${motionTokens.blur.subtle}px)`,
                              }
                            : false
                        }
                        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                        exit={{
                          opacity: 0,
                          transition: reduceMotion ? instant : { duration: duration.instant },
                        }}
                        transition={
                          reduceMotion
                            ? instant
                            : {
                                layout: spring.smooth,
                                default: { duration: duration.standard, ease: [...ease.enter] },
                              }
                        }
                      >
                        <span className="min-w-0 flex-1 py-1 text-sm leading-body wrap-break-word text-ink">
                          {note.text}
                        </span>
                        <DropdownMenu
                          iconOnly
                          label={`Actions for ${note.text}`}
                          icon={<Ellipsis size={16} strokeWidth={1.8} />}
                          items={actions}
                          tooltip={tooltip}
                        />
                      </motion.li>
                    )
                  })}
                  {/* Present at first render it simply shows; it fades in when a column empties later. */}
                  {items.length === 0 && (
                    <motion.li
                      key="empty"
                      className="grid min-h-11 place-items-center rounded-control border border-dashed border-line px-3 text-xs leading-body text-ink-3"
                      initial={reduceMotion ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0, transition: instant }}
                      transition={
                        reduceMotion
                          ? instant
                          : { duration: duration.standard, delay: duration.fast }
                      }
                    >
                      {emptyText}
                    </motion.li>
                  )}
                </AnimatePresence>
              </ul>
            </section>
          )
        })}
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </section>
  )
}

export default CaptureBuckets
