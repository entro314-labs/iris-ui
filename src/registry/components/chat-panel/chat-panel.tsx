'use client'

import { useEffect, useRef, useState } from 'react'

import { Button } from '@/registry/components/button/button'

/* ─────────────────────────────────────────────────────────
 * CHAT — interactive panel with tabs, replies, and composer.
 * The reply sequence begins only after the user sends.
 * ───────────────────────────────────────────────────────── */

type Phase = 'idle' | 'sent' | 'reply1' | 'reply2' | 'done'

/* one scripted agent reply in the thread */
export interface ChatPanelMessage {
  label: string
  sub: string
  time: string
  body: string
}

const MESSAGES: ChatPanelMessage[] = [
  {
    label: 'Pageviews',
    sub: 'capydb.dev',
    time: '4s',
    body: 'Pulled 30 days of pageviews for /pricing and /docs.',
  },
  {
    label: 'Comparison',
    sub: 'Trend detection',
    time: '2s',
    body: '/pricing is up 12 % with stronger weekday peaks.',
  },
]

const SUGGESTIONS = ['Websites', 'Funnels']

export interface ChatPanelLabels {
  /** The pre-filled prompt shown in the first user bubble */
  initialPrompt: string
  /** Composer input placeholder */
  placeholder: string
}

const DEFAULT_LABELS: ChatPanelLabels = {
  initialPrompt: 'Compare capydb.dev traffic to last month',
  placeholder: 'Ask or tag a website with @',
}

function Section({
  label,
  sub,
  time,
  body,
  resolving,
}: {
  label: string
  sub: string
  time: string
  body: string
  resolving?: boolean
}) {
  return (
    <div
      className="flex w-full flex-col gap-1.5 transition-[opacity,filter,transform] duration-considered ease-out-strong"
      style={{
        opacity: resolving ? 0.55 : 1,
        filter: resolving ? 'blur(0.5px)' : 'blur(0)',
        transform: resolving ? 'scale(0.985)' : 'scale(1)',
        transformOrigin: 'top left',
        animation: 'fade-up var(--duration-considered) var(--ease-out-strong) both',
      }}
    >
      <div className="flex items-center gap-1 text-xs leading-snug">
        <span className="font-medium text-ink">{label}</span>
        <span className="text-ink-2">{sub}</span>
        <span className="text-ink">for {time}</span>
      </div>
      <p className="text-label leading-normal text-ink">{body}</p>
    </div>
  )
}

export default function ChatPanel({
  messages = MESSAGES,
  suggestions = SUGGESTIONS,
  labels,
  onSend,
}: {
  variant?: string
  /** Scripted agent replies revealed in sequence after the user sends */
  messages?: ChatPanelMessage[]
  /** Header chips (tabs) for switching context */
  suggestions?: string[]
  /** Prominent copy strings */
  labels?: Partial<ChatPanelLabels>
  /** Fired with the trimmed prompt text when the user sends */
  onSend?: (text: string) => void
} = {}) {
  const l = { ...DEFAULT_LABELS, ...labels }
  const [phase, setPhase] = useState<Phase>('done')
  const [draft, setDraft] = useState('')
  const [submitted, setSubmitted] = useState(l.initialPrompt)
  const [tab, setTab] = useState(suggestions[0] ?? '')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>
    if (phase === 'sent') t = setTimeout(() => setPhase('reply1'), 500)
    else if (phase === 'reply1') t = setTimeout(() => setPhase('reply2'), 1400)
    else if (phase === 'reply2') t = setTimeout(() => setPhase('done'), 1200)
    else return
    return () => clearTimeout(t)
  }, [phase])

  const sent = phase !== 'idle'
  const canSend = draft.trim().length > 0

  const send = () => {
    if (!canSend) return
    const text = draft.trim()
    setSubmitted(text)
    onSend?.(text)
    setDraft('')
    setPhase('sent')
  }

  return (
    <div className="flex h-[288px] w-full max-w-95 flex-col self-start overflow-hidden rounded-card bg-surface shadow-card">
      {/* header — tabs + actions */}
      <div className="flex shrink-0 items-center justify-between border-b border-line p-1.5">
        <div className="flex items-center">
          {suggestions.map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={tab === item}
              onClick={() => setTab(item)}
              className={`rounded-button px-2 py-[3px] text-label text-ink transition-[background-color,opacity] duration-instant ${tab === item ? 'bg-field' : 'opacity-50 hover:opacity-75'}`}
            >
              {item}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          {[
            <path key="p" d="M12 5v14M5 12h14" />,
            <g key="h">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </g>,
            <g key="e" fill="currentColor" stroke="none">
              <circle cx="5" cy="12" r="1.8" />
              <circle cx="12" cy="12" r="1.8" />
              <circle cx="19" cy="12" r="1.8" />
            </g>,
          ].map((icon, i) => (
            <button
              key={i}
              type="button"
              aria-label="Action"
              className="flex size-6 items-center justify-center rounded-button text-ink-3 transition-colors duration-instant hover:bg-hover hover:text-ink-2"
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {icon}
              </svg>
            </button>
          ))}
        </div>
      </div>

      {/* conversation — fixed region so the card never changes shape */}
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3 pt-2.5 pb-1">
        {/* user bubble — right aligned, soft block */}
        <div className="flex justify-end pl-14">
          <div
            className="rounded-control bg-field px-3 py-1.5 text-label leading-body text-ink transition-[opacity,transform] duration-standard ease-out-strong"
            style={{
              opacity: sent ? 1 : 0,
              transform: sent ? 'translateY(0)' : 'translateY(10px)',
            }}
          >
            {submitted}
          </div>
        </div>

        {messages[0] && (phase === 'reply1' || phase === 'reply2' || phase === 'done') ? (
          <Section
            label={messages[0].label}
            sub={messages[0].sub}
            time={messages[0].time}
            body={messages[0].body}
          />
        ) : null}
        {messages[1] && (phase === 'reply2' || phase === 'done') ? (
          <Section
            label={messages[1].label}
            sub={messages[1].sub}
            time={messages[1].time}
            body={messages[1].body}
            resolving={phase === 'reply2'}
          />
        ) : null}
      </div>

      {/* composer */}
      <div className="mt-auto shrink-0 p-1.5">
        <div
          role="presentation"
          onClick={() => inputRef.current?.focus()}
          className="flex cursor-text flex-col gap-2 rounded-control border border-line bg-field p-2.5 shadow-resting transition-[border-color] duration-fast focus-within:border-line-strong"
        >
          <input
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') send()
            }}
            placeholder={l.placeholder}
            aria-label="Chat prompt"
            className="min-h-4.5 bg-transparent text-label leading-body text-ink outline-none placeholder:text-ink-3"
          />
          <div className="flex items-center justify-end">
            <Button type="button" size="xs" aria-label="Send" disabled={!canSend} onClick={send}>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 19V5M5 12l7-7 7 7" />
              </svg>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
