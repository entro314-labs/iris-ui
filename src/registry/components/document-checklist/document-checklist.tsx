'use client'

import { CircleAlert, CircleCheck, CircleDashed, Clock, FileText, Upload } from 'lucide-react'
import { useId, useRef } from 'react'
import type { ReactNode } from 'react'

import { useToday } from '@/lib/use-today'
import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

export type DocumentStatus = 'missing' | 'uploaded' | 'in_review' | 'verified' | 'rejected'

export interface ChecklistDocument {
  id: string
  name: string
  /** What counts, such as "Issued in the last 3 months". */
  description?: string
  status: DocumentStatus
  file?: { name: string; size?: string }
  /** When the document stops being valid, as `YYYY-MM-DD`. */
  expires?: string
  /** A reviewer's note, such as why it was rejected. */
  comment?: { author: string; text: string }
}

export interface DocumentChecklistProps {
  documents: ChecklistDocument[]
  label: string
  /** Called with the chosen files for a document. Shows Upload on missing and rejected rows. */
  onUpload?: (id: string, files: File[]) => void
  /** File types the upload offers, as for `<input accept>`. */
  accept?: string
  /** Days before expiry when a document starts to warn. */
  warnDays?: number
  locale?: string
  className?: string
}

const statusInfo: Record<DocumentStatus, { word: string; icon: ReactNode; tone: string }> = {
  missing: {
    word: 'Missing',
    icon: <CircleDashed size={16} strokeWidth={1.8} />,
    tone: 'text-ink-2',
  },
  uploaded: {
    word: 'Uploaded',
    icon: <FileText size={16} strokeWidth={1.8} />,
    tone: 'text-ink-2',
  },
  in_review: {
    word: 'In review',
    icon: <Clock size={16} strokeWidth={1.8} />,
    tone: 'text-orange',
  },
  verified: {
    word: 'Verified',
    icon: <CircleCheck size={16} strokeWidth={1.8} />,
    tone: 'text-green',
  },
  rejected: {
    word: 'Rejected',
    icon: <CircleAlert size={16} strokeWidth={1.8} />,
    tone: 'text-red',
  },
}

const DAY = 864e5

/**
 * The documents a process needs, each with its state: missing, uploaded, in review, verified or
 * rejected. Expiring and expired documents warn, reviewer notes sit under their row, and missing or
 * rejected documents can be uploaded in place. A count at the top says how far along it is.
 */
export function DocumentChecklist({
  documents,
  label,
  onUpload,
  accept,
  warnDays = 30,
  locale = 'en-GB',
  className,
}: DocumentChecklistProps) {
  const uid = useId()
  const today = useToday()
  const inputs = useRef(new Map<string, HTMLInputElement>())
  const verified = documents.filter((document) => document.status === 'verified').length
  const date = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

  const expiry = (key: string) => {
    if (!today) return null
    const [year = 1970, month = 1, day = 1] = key.split('-').map(Number)
    const end = Date.UTC(year, month - 1, day)
    const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
    const days = Math.round((end - now) / DAY)
    const when = date.format(new Date(end))
    if (days < 0) return { text: `Expired ${when}`, tone: 'text-red' }
    if (days <= warnDays)
      return {
        text: `Expires ${when}, in ${days} ${days === 1 ? 'day' : 'days'}`,
        tone: 'text-orange',
      }
    return { text: `Valid until ${when}`, tone: 'text-ink-2' }
  }

  return (
    <section
      aria-labelledby={`${uid}-label`}
      className={cn('grid min-w-0 gap-3 font-body text-ink', className)}
    >
      <div className="grid gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id={`${uid}-label`} className="m-0 text-sm font-medium">
            {label}
          </h3>
          <span className="text-xs text-ink-2 tabular-nums">
            {verified} of {documents.length} verified
          </span>
        </div>
        <span className="h-1.5 overflow-hidden rounded-full bg-hover" aria-hidden="true">
          <span
            className="block h-full rounded-full bg-green transition-[width] duration-standard ease-standard motion-reduce:transition-none"
            style={{ width: `${documents.length ? (verified / documents.length) * 100 : 0}%` }}
          />
        </span>
      </div>
      <ul className="m-0 grid list-none overflow-hidden rounded-card bg-surface p-0 shadow-card">
        {documents.map((document) => {
          const info = statusInfo[document.status]
          const ends = document.expires ? expiry(document.expires) : null
          const canUpload =
            onUpload && (document.status === 'missing' || document.status === 'rejected')
          return (
            <li
              key={document.id}
              className="grid gap-2 border-b border-line-soft px-4 py-3 last:border-b-0"
            >
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
                <span className={cn('mt-0.5', info.tone)} aria-hidden="true">
                  {info.icon}
                </span>
                <span className="grid min-w-0 gap-0.5">
                  <span className="text-sm font-medium">{document.name}</span>
                  {document.description ? (
                    <span className="text-xs text-ink-2">{document.description}</span>
                  ) : null}
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                    <span className={info.tone}>{info.word}</span>
                    {document.file ? (
                      <span className="text-ink-2">
                        · {document.file.name}
                        {document.file.size ? `, ${document.file.size}` : ''}
                      </span>
                    ) : null}
                    {ends ? <span className={ends.tone}>· {ends.text}</span> : null}
                  </span>
                </span>
                {canUpload ? (
                  <>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => inputs.current.get(document.id)?.click()}
                    >
                      <Upload size={14} strokeWidth={1.8} aria-hidden="true" />
                      {document.status === 'rejected' ? 'Upload again' : 'Upload'}
                      <span className="sr-only"> {document.name}</span>
                    </Button>
                    <input
                      ref={(node) => {
                        if (node) inputs.current.set(document.id, node)
                        else inputs.current.delete(document.id)
                      }}
                      type="file"
                      accept={accept}
                      hidden
                      onChange={(event) => {
                        const files = Array.from(event.target.files ?? [])
                        if (files.length) onUpload(document.id, files)
                        event.target.value = ''
                      }}
                    />
                  </>
                ) : (
                  <span />
                )}
              </div>
              {document.comment ? (
                <blockquote
                  className={cn(
                    'm-0 ml-7 rounded-control border-l-2 px-3 py-2 text-xs leading-body',
                    document.status === 'rejected'
                      ? 'border-red bg-red-tint'
                      : 'border-line-strong bg-inset',
                  )}
                >
                  <span className="font-medium">{document.comment.author}: </span>
                  {document.comment.text}
                </blockquote>
              ) : null}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default DocumentChecklist
