'use client'

import { createShader, playSweep, accentChain, ACCENTS } from 'glimm'
import { CircleAlert, Upload } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'
import { Button } from '@/registry/components/button/button'

/* The built-in "prism" palette is only cyan→indigo→magenta, so a sweep
 * reads as blue/purple. Build a true full-spectrum rainbow instead. */
const RAINBOW = accentChain([
  ACCENTS.red,
  ACCENTS.orange,
  ACCENTS.yellow,
  ACCENTS.green,
  ACCENTS.cyan,
  ACCENTS.blue,
  ACCENTS.purple,
])

/* ─────────────────────────────────────────────────────────
 * PROMPT BAR
 * A composer with real controls: attach, @ data sources,
 * / commands, a model picker, dictation, and send.
 * Type @ or / to open the menus; ↑↓ + Enter to pick.
 * Files come in from the attach row, a drop or a paste.
 * An onSend that returns a promise turns send into stop
 * until it settles; a rejection puts the message back.
 * Sources, commands and models are yours: pass an empty
 * list and its control is not drawn.
 * Variants: Rounded (card radius) · Pill (full radius).
 * ───────────────────────────────────────────────────────── */

function Icon({
  children,
  size = 15,
  strokeWidth = 1.8,
}: {
  children: React.ReactNode
  size?: number
  strokeWidth?: number
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

const GLYPHS = {
  clip: (
    <path d="m21.4 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
  ),
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  layers: (
    <g>
      <path d="M12 2 2 7l10 5 10-5-10-5z" />
      <path d="M2 17l10 5 10-5M2 12l10 5 10-5" />
    </g>
  ),
  globe: (
    <g>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </g>
  ),
  file: (
    <g>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M8 13h8M8 17h5" />
    </g>
  ),
  bell: (
    <g>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </g>
  ),
  send: <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z" />,
}

/* one face of the send / stop button; both share the cell and crossfade */
const face =
  'col-start-1 row-start-1 flex transition-[opacity,filter] duration-fast ease-standard motion-reduce:blur-none'

/** A row of the @ menu. */
export interface PromptBarSource {
  key: string
  name: string
  desc: string
  icon?: React.ReactNode
  /** Opens the file picker instead of adding a mention. */
  attach?: boolean
  /** Carries its own Connect button. */
  connect?: boolean
}

/** A row of the / menu; `name` starts with the slash. */
export interface PromptBarCommand {
  key: string
  name: string
  desc: string
}

export interface PromptBarModel {
  key: string
  name: string
  tag?: string
  /** Choosing it plays the rainbow sweep. */
  flagship?: boolean
}

const glyph = (name: keyof typeof GLYPHS) => <Icon size={15}>{GLYPHS[name]}</Icon>

/* an ErmisAI newsroom desk: the @ menu reaches its own wire, stories and drafts */
const SOURCES: PromptBarSource[] = [
  {
    key: 'attach',
    name: 'Add photos & files',
    desc: 'Upload from your computer',
    icon: glyph('clip'),
    attach: true,
  },
  { key: 'wire', name: 'Wire', desc: '342 of 350 sources monitored', icon: glyph('globe') },
  { key: 'stories', name: 'Stories', desc: '46 today, 7 in review', icon: glyph('layers') },
  { key: 'drafts', name: 'Drafts', desc: 'Localized drafts with sources', icon: glyph('file') },
  {
    key: 'signals',
    name: 'Signals',
    desc: 'Confidence and conflicts per story',
    icon: glyph('chart'),
  },
  {
    key: 'rules',
    name: 'Monitoring rules',
    desc: 'Alerts on the topics you follow',
    icon: glyph('bell'),
  },
  {
    key: 'delivery',
    name: 'Delivery',
    desc: 'Send approved stories',
    icon: glyph('send'),
    connect: true,
  },
]

const COMMANDS: PromptBarCommand[] = [
  { key: 'quick-brief', name: '/quick-brief', desc: '80–160 words' },
  { key: 'full-story', name: '/full-story', desc: '320–700 words' },
  { key: 'broadcast-script', name: '/broadcast-script', desc: 'A story written to be read aloud' },
  { key: 'digest-block', name: '/digest-block', desc: 'Roll stories into a digest' },
  { key: 'summarize', name: '/summarize', desc: 'Sum up the sources so far' },
]

const MODELS: PromptBarModel[] = [
  { key: 'large', name: 'Large', tag: 'Flagship', flagship: true },
  { key: 'standard', name: 'Standard', tag: 'Default' },
  { key: 'small', name: 'Small', tag: 'Fast' },
]

const DICTATION = 'Draft a quick brief on the ferry strike'

/* a press on stop this soon after sending is the second click of a
 * double-click on send, not a request to stop */
const STOP_GUARD_MS = 320

interface Attachment {
  id: string
  file: File
}

/* self-running demo: walk the @ menu, then the / menu, and repeat.
 * Any pointer or key interaction hands control to the user. */
const AUTO_STEPS: Array<{
  draft: string
  active?: number
  connect?: boolean
  modelOpen?: boolean
  model?: string
  hold: number
}> = [
  { draft: '', connect: false, model: 'standard', hold: 1100 },
  { draft: '@', active: 0, hold: 900 },
  { draft: '@', active: 1, hold: 620 },
  { draft: '@', active: 4, hold: 620 },
  { draft: '@', active: 6, hold: 700 },
  { draft: '@', active: 6, connect: true, hold: 1000 },
  { draft: '', hold: 700 },
  { draft: '/', active: 0, hold: 900 },
  { draft: '/', active: 1, hold: 620 },
  { draft: '/', active: 3, hold: 1000 },
  { draft: '', hold: 800 },
  // open the model picker and upgrade to the flagship → rainbow sweep
  { draft: '', modelOpen: true, hold: 1200 },
  { draft: '', model: 'large', hold: 2400 },
  { draft: '', hold: 900 },
]

/* the last @word or /word being typed, if any */
function parseToken(draft: string): { kind: 'at' | 'slash'; query: string; start: number } | null {
  const match = /(^|\s)([@/])([\w-]*)$/.exec(draft)
  if (!match) return null
  return {
    kind: match[2] === '@' ? 'at' : 'slash',
    query: match[3]!.toLowerCase(),
    start: match.index + match[1]!.length,
  }
}

export interface PromptBarProps {
  /** Corner shape: `Rounded` (card radius) or `Pill` (fully rounded until it grows). */
  variant?: string
  /** The self-running walkthrough; turn off when embedding in a real surface */
  demo?: boolean
  /** Hero sizing: a multi-line input with controls on their own row */
  tall?: boolean
  /** Input placeholder; "Listening…" while dictating and "Replying…" while busy. */
  placeholder?: string
  /** Rows of the @ menu. Defaults to a newsroom's; an empty list turns the menu off. */
  sources?: PromptBarSource[]
  /** Rows of the / menu. Defaults to a newsroom's; an empty list turns the menu off. */
  commands?: PromptBarCommand[]
  /** Models to pick from. Defaults to three samples; an empty list hides the picker. */
  models?: PromptBarModel[]
  /** Key of the model chosen at first; the first one when it is not in the list. */
  defaultModel?: string
  /** Takes files from the picker, a drop or a paste. Turn off when nothing receives them. */
  attachments?: boolean
  /** The dictation button, which inserts a sample phrase. Turn off in a real surface. */
  dictation?: boolean
  /** Longest prompt that can be typed. */
  maxLength?: number
  /** Quiet text beside the controls of a `tall` bar, such as what the answers draw on. */
  footer?: React.ReactNode
  /**
   * Called with the trimmed prompt, the attached files and the chosen model name (empty without
   * models). Return a promise to show the stop button until it settles; a rejection puts the
   * message and files back.
   */
  onSend?: (text: string, details: { files: File[]; model: string }) => void | Promise<unknown>
  /** A reply is being written: send turns into stop. Overrides the state a returned promise sets. */
  busy?: boolean
  /** Called when the stop button or Escape stops a reply. */
  onStop?: () => void
}

export function PromptBar({
  variant = 'Rounded',
  demo = true,
  tall = false,
  placeholder,
  sources = SOURCES,
  commands = COMMANDS,
  models = MODELS,
  defaultModel = 'standard',
  attachments: takesFiles = true,
  dictation = true,
  maxLength,
  footer,
  onSend,
  busy: busyProp,
  onStop,
}: PromptBarProps) {
  const pill = variant === 'Pill'
  const [draft, setDraft] = useState('')
  const [dismissed, setDismissed] = useState(false)
  const [plusOpen, setPlusOpen] = useState(false)
  const [modelOpen, setModelOpen] = useState(false)
  const [model, setModel] = useState<PromptBarModel | undefined>(
    () => models.find((m) => m.key === defaultModel) ?? models[0],
  )
  const hasModels = models.length > 0
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [pending, setPending] = useState(false)
  const busy = busyProp ?? pending
  const [failed, setFailed] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [connected, setConnected] = useState(false)
  const [active, setActive] = useState(0)
  const [listening, setListening] = useState(false)
  const [auto, setAuto] = useState(demo)
  const [autoStep, setAutoStep] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const wide = expanded || tall
  const hasPlus = takesFiles || sources.some((s) => !s.attach)
  const [rowBox, setRowBox] = useState<{ top: number; height: number } | null>(null)
  const [engaged, setEngaged] = useState(false)
  const [modelBox, setModelBox] = useState<{ top: number; height: number } | null>(null)
  const [modelHovered, setModelHovered] = useState<number | null>(null)
  const [modelMenuLeft, setModelMenuLeft] = useState(0)
  const [modelMenuBottom, setModelMenuBottom] = useState(0)
  const composerAnchorRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const measureRef = useRef<HTMLSpanElement>(null)
  const modelRef = useRef<HTMLButtonElement>(null)
  const rowRefs = useRef<Array<HTMLDivElement | null>>([])
  const modelRowRefs = useRef<Array<HTMLButtonElement | null>>([])
  const glimmRef = useRef<HTMLCanvasElement>(null)
  const shaderRef = useRef<ReturnType<typeof createShader> | null>(null)
  const sweepingRef = useRef(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const nextFileId = useRef(0)
  const dragDepth = useRef(0)
  const lastSent = useRef('')
  // each send gets a number; a stopped or superseded send's late result is ignored
  const sendRun = useRef(0)
  const stopArmedAt = useRef(0)

  /* hand control to the user: stop the demo loop, and when they aim at
   * the input itself, clear the demo's leftover draft for a clean start */
  const takeOver = (event: { target: EventTarget | null }) => {
    setAuto(false)
    if (auto && event.target === inputRef.current) setDraft('')
  }

  const atRows = takesFiles ? sources : sources.filter((s) => !s.attach)
  const parsed = dismissed ? null : parseToken(draft)
  // without rows to offer, @ and / are ordinary characters
  const token = parsed && (parsed.kind === 'at' ? atRows : commands).length > 0 ? parsed : null
  const menu: 'at' | 'slash' | null = plusOpen ? 'at' : (token?.kind ?? null)
  const query = plusOpen ? '' : (token?.query ?? '')

  const rows: Array<{ key: string; name: string; desc: string }> =
    menu === 'at'
      ? atRows.filter((s) => s.name.toLowerCase().includes(query))
      : menu === 'slash'
        ? commands.filter((c) => c.name.slice(1).startsWith(query))
        : []

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- a new menu or query resets the highlighted row
    setActive(0)
    setEngaged(false)
  }, [menu, query])

  /* a single highlight glides to the active row instead of each row
   * toggling its own background — matches the gliding pill in the nav */
  useLayoutEffect(() => {
    const target = rowRefs.current[active]
    if (target) setRowBox({ top: target.offsetTop, height: target.offsetHeight })
  }, [menu, query, active, connected, rows.length])

  /* same gliding highlight in the model menu — floats to the hovered
   * row, falling back to the currently-selected model */
  const modelIndex = models.findIndex((m) => m.key === model?.key)
  useLayoutEffect(() => {
    if (!modelOpen) return
    const target = modelRowRefs.current[modelHovered ?? modelIndex]
    if (target) setModelBox({ top: target.offsetTop, height: target.offsetHeight })
  }, [modelOpen, modelHovered, modelIndex])

  /* The menu is outside the clipped composer, so align it to the model
   * trigger by measurement instead of pinning it to the far-right edge. */
  useLayoutEffect(() => {
    if (!modelOpen || !composerAnchorRef.current || !modelRef.current) return
    const anchorRect = composerAnchorRef.current.getBoundingClientRect()
    const triggerRect = modelRef.current.getBoundingClientRect()
    setModelMenuLeft(
      Math.max(0, Math.min(triggerRect.left - anchorRect.left, anchorRect.width - 176)),
    )
    setModelMenuBottom(anchorRect.bottom - triggerRect.top + 8)
  }, [modelOpen, wide, model?.name])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- closing the model menu clears its hover
    if (!modelOpen) setModelHovered(null)
  }, [modelOpen])

  /* Build the shader with a pinned hue phase. createShader seeds its
   * internal hueShift from Math.random(), which made the sweep a different
   * colour on every reload — pin it so the rainbow is identical each time. */
  const makeShader = () => {
    const canvas = glimmRef.current
    if (!canvas) return null
    const random = Math.random
    Math.random = () => 0
    try {
      return createShader({
        canvas,
        palette: RAINBOW,
        direction: 'ltr',
        bandTight: 10,
        swellAmount: 0.85,
      })
    } finally {
      Math.random = random
    }
  }

  /* Glimm shader lives inside the composer, invisible at rest. Selecting
   * the flagship model fires a one-shot rainbow sweep across the interior. */
  useEffect(() => {
    if (!hasModels) return
    shaderRef.current = makeShader()
    return () => {
      shaderRef.current?.destroy()
      shaderRef.current = null
    }
  }, [hasModels])

  const celebrate = () => {
    if (sweepingRef.current) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // Recreate the shader per sweep so uTime restarts at 0 — the hue phase
    // (which drifts with time) is then identical on every trigger.
    shaderRef.current?.destroy()
    const shader = makeShader()
    shaderRef.current = shader
    if (!shader) return
    sweepingRef.current = true
    const sweep = playSweep(shader, {
      palette: RAINBOW,
      direction: 'ltr',
      sweepMs: 570,
      outroMs: 80,
      peakAlpha: 1.3,
      bandTight: 10,
      brightness: 1.4,
      swellAmount: 1,
      waveSpeed: 1.8,
      easing: 'easeOutExpo',
    })
    void sweep.done.finally(() => {
      sweepingRef.current = false
    })
  }

  const selectModel = (next: PromptBarModel) => {
    setModel(next)
    setModelOpen(false)
    if (next.flagship) celebrate()
  }

  /* autoplay: apply the current step, then advance after its hold */
  useEffect(() => {
    if (!auto) return
    const step = AUTO_STEPS[autoStep % AUTO_STEPS.length]!
    // oxlint-disable-next-line react/set-state-in-effect -- the autoplay demo applies one scripted step per tick
    setDraft(step.draft)
    if (step.active !== undefined) setActive(step.active)
    if (step.connect !== undefined) setConnected(step.connect)
    if (step.modelOpen !== undefined) setModelOpen(step.modelOpen)
    if (step.model) {
      const next = models.find((m) => m.key === step.model)
      if (next) selectModel(next)
    }
    const t = setTimeout(() => setAutoStep((s) => s + 1), step.hold)
    return () => clearTimeout(t)
  }, [auto, autoStep])

  /* dictation resolves after a beat, like a real transcript landing */
  useEffect(() => {
    if (!listening) return
    const t = setTimeout(() => {
      setDraft((current) => (current ? `${current.trimEnd()} ${DICTATION}` : DICTATION))
      setListening(false)
      inputRef.current?.focus()
    }, 2200)
    return () => clearTimeout(t)
  }, [listening])

  /* Move wrapped text above the controls, then grow to a compact maximum. */
  useLayoutEffect(() => {
    const input = inputRef.current
    const controls = controlsRef.current
    const measure = measureRef.current
    if (!input || !controls || !measure) return

    // send is always there; the others only when they are drawn
    const buttons = 1 + Number(hasPlus) + Number(dictation)
    const fixedControlsWidth = 28 * buttons + (modelRef.current?.offsetWidth ?? 0)
    const inlineGaps = 4 * (buttons + Number(hasModels))
    const inlineInputWidth = controls.clientWidth - fixedControlsWidth - inlineGaps
    const needsFullWidth = draft.includes('\n') || measure.offsetWidth + 8 > inlineInputWidth
    if (needsFullWidth !== expanded) {
      setExpanded(needsFullWidth)
    }

    const minHeight = 28
    const maxHeight = 100
    input.style.height = '0px'
    const contentHeight = input.scrollHeight
    input.style.height = `${Math.min(Math.max(contentHeight, minHeight), maxHeight)}px`
    input.style.overflowY = contentHeight > maxHeight ? 'auto' : 'hidden'
  }, [draft, expanded, hasPlus, hasModels, dictation])

  /* clicking anywhere outside the composer closes the open menus */
  useEffect(() => {
    if (!modelOpen && !plusOpen) return
    const close = (event: PointerEvent) => {
      if (!(event.target as Element).closest('[data-promptbar]')) {
        setModelOpen(false)
        setPlusOpen(false)
      }
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [modelOpen, plusOpen])

  const closeMenus = () => {
    setPlusOpen(false)
    setModelOpen(false)
  }

  useEffect(() => {
    if (busy) stopArmedAt.current = performance.now() + STOP_GUARD_MS
  }, [busy])

  const addFiles = (list: FileList | File[]) => {
    const next = Array.from(list, (file) => ({ id: `file-${++nextFileId.current}`, file }))
    if (next.length === 0) return
    setFailed(false)
    setAttachments((current) => [...current, ...next])
  }

  const pick = (row: { key: string; name: string }) => {
    const source = menu === 'at' ? atRows.find((s) => s.key === row.key) : undefined
    if (source?.attach) {
      fileRef.current?.click()
      if (token) setDraft(draft.slice(0, token.start))
    } else if (menu === 'at') {
      setDraft(`${token ? draft.slice(0, token.start) : draft}@${row.name} `)
    } else {
      setDraft(`${token ? draft.slice(0, token.start) : draft}${row.name} `)
    }
    setPlusOpen(false)
    setDismissed(false)
    inputRef.current?.focus()
  }

  const canSend = !busy && (draft.trim().length > 0 || attachments.length > 0)
  const send = () => {
    if (!canSend) return
    const sentDraft = draft
    const sentFiles = attachments
    lastSent.current = sentDraft
    setDraft('')
    setAttachments([])
    setFailed(false)
    closeMenus()
    const result = onSend?.(sentDraft.trim(), {
      files: sentFiles.map((a) => a.file),
      model: model?.name ?? '',
    })
    if (!(result instanceof Promise)) return
    const run = ++sendRun.current
    setPending(true)
    void result.then(
      () => {
        if (sendRun.current === run) setPending(false)
      },
      () => {
        if (sendRun.current !== run) return
        // not sent: the message and its files come back, unless new ones were started
        setPending(false)
        setFailed(true)
        setDraft((current) => current || sentDraft)
        setAttachments((current) => (current.length > 0 ? current : sentFiles))
      },
    )
  }

  const stop = () => {
    sendRun.current++
    setPending(false)
    onStop?.()
    inputRef.current?.focus()
  }

  return (
    <div
      data-promptbar
      className={demo ? 'flex min-h-[384px] w-full max-w-105 flex-col justify-end pb-8' : 'w-full'}
      onPointerDownCapture={takeOver}
      onKeyDownCapture={takeOver}
    >
      {/* composer is the anchor — menus grow up from its top edge */}
      <div ref={composerAnchorRef} className="relative">
        {/* ── @ / slash menu ─────────────────────────────── */}
        {menu && (
          <div
            onMouseLeave={() => setEngaged(false)}
            className="absolute inset-x-0 bottom-full z-10 mb-2 origin-bottom animate-prompt-bar-menu-in rounded-panel bg-surface p-1 shadow-raised"
          >
            {/* single gliding highlight — appears once a row is hovered */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-1 rounded-[calc(var(--radius-panel)-4px)] bg-hover"
              style={{
                top: rowBox?.top ?? 0,
                height: rowBox?.height ?? 0,
                opacity: rowBox && engaged && rows.length > 0 ? 1 : 0,
                transition:
                  'top var(--duration-standard) var(--ease-out-strong), height var(--duration-standard) var(--ease-out-strong), opacity var(--duration-fast) var(--ease-standard)',
              }}
            />
            {rows.map((row, i) => {
              const source = menu === 'at' ? atRows.find((s) => s.key === row.key) : undefined
              /* the row picks; a source that needs connecting carries its own Connect button beside it */
              return (
                <div
                  key={row.key}
                  ref={(el) => {
                    rowRefs.current[i] = el
                  }}
                  onMouseEnter={() => {
                    setActive(i)
                    setEngaged(true)
                  }}
                  className="relative z-10 flex h-9 w-full items-center rounded-[calc(var(--radius-panel)-4px)]"
                >
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => pick(row)}
                    className={`flex h-full min-w-0 flex-1 items-center gap-2.5 pl-2 text-left ${source?.connect ? 'pr-2.5' : 'pr-2'}`}
                  >
                    {source?.icon && (
                      <span className="flex size-5.5 shrink-0 items-center justify-center text-ink-2">
                        {source.icon}
                      </span>
                    )}
                    <span className="shrink-0 text-label-sm font-medium text-ink">{row.name}</span>
                    <span className="min-w-0 flex-1 truncate text-xs text-ink-3">{row.desc}</span>
                  </button>
                  {source?.connect && (
                    <button
                      type="button"
                      tabIndex={-1}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => setConnected((current) => !current)}
                      className={`shrink-0 pr-2 text-xs font-medium transition-colors duration-instant ${
                        connected ? 'text-green' : 'text-accent-ink hover:underline'
                      }`}
                    >
                      {connected ? 'Connected' : 'Connect'}
                    </button>
                  )}
                </div>
              )
            })}
            {rows.length === 0 && (
              <div className="flex h-9 items-center px-2 text-xs text-ink-3">
                No matches for “{query}”
              </div>
            )}
            <div className="mt-1 border-t border-line px-2 pt-1.5 pb-1 text-caption text-ink-3">
              {menu === 'at' ? 'Type to search sources & files' : 'Type to search commands'}
            </div>
          </div>
        )}

        {/* ── model menu ─────────────────────────────────── */}
        {modelOpen && (
          <div
            onMouseLeave={() => setModelHovered(null)}
            className="absolute z-10 w-44 origin-bottom-left animate-prompt-bar-menu-in rounded-panel bg-surface p-1 shadow-raised"
            style={{ left: modelMenuLeft, bottom: modelMenuBottom }}
          >
            {/* single gliding highlight — floats to the hovered / selected row */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-1 rounded-[calc(var(--radius-panel)-4px)] bg-hover"
              style={{
                top: modelBox?.top ?? 0,
                height: modelBox?.height ?? 0,
                opacity: modelBox && modelHovered !== null ? 1 : 0,
                transition:
                  'top var(--duration-standard) var(--ease-out-strong), height var(--duration-standard) var(--ease-out-strong), opacity var(--duration-fast) var(--ease-standard)',
              }}
            />
            {models.map((m, i) => (
              <button
                key={m.key}
                type="button"
                ref={(el) => {
                  modelRowRefs.current[i] = el
                }}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setModelHovered(i)}
                onClick={() => {
                  selectModel(m)
                  inputRef.current?.focus()
                }}
                className="relative z-10 flex h-7.5 w-full items-center gap-2 rounded-[calc(var(--radius-panel)-4px)] px-2 text-left"
              >
                <span className="min-w-0 flex-1 truncate text-label-sm font-medium text-ink">
                  {m.name}
                </span>
                <span className="shrink-0 text-caption text-ink-3">{m.tag}</span>
                <span className={`shrink-0 text-ink ${m.key === model?.key ? '' : 'invisible'}`}>
                  <Icon size={13} strokeWidth={2.5}>
                    <path d="M20 6L9 17l-5-5" />
                  </Icon>
                </span>
              </button>
            ))}
          </div>
        )}

        {/* ── composer ───────────────────────────────────── */}
        <div
          onDragEnter={(event) => {
            if (!takesFiles || !event.dataTransfer.types.includes('Files')) return
            dragDepth.current++
            setDragging(true)
          }}
          onDragLeave={(event) => {
            if (!takesFiles || !event.dataTransfer.types.includes('Files')) return
            dragDepth.current = Math.max(0, dragDepth.current - 1)
            if (dragDepth.current === 0) setDragging(false)
          }}
          onDragOver={(event) => {
            if (takesFiles && event.dataTransfer.types.includes('Files')) event.preventDefault()
          }}
          onDrop={(event) => {
            if (!takesFiles || !event.dataTransfer.types.includes('Files')) return
            event.preventDefault()
            dragDepth.current = 0
            setDragging(false)
            addFiles(event.dataTransfer.files)
          }}
          className={`relative isolate flex flex-col overflow-hidden border border-line bg-surface shadow-card transition-[border-color,border-radius] duration-fast focus-within:border-line-strong ${
            tall ? 'gap-2.5 p-3.5' : 'gap-1.5 p-1.5'
          } ${
            pill
              ? attachments.length > 0 || wide
                ? 'rounded-surface'
                : 'rounded-full'
              : tall
                ? 'rounded-panel'
                : 'rounded-card'
          }`}
        >
          {/* rainbow glimm sweep — plays across the interior on model change.
            explicit w/h: a <canvas> is a replaced element and won't stretch
            to inset-0 alone, which feeds back into the shader's ResizeObserver. */}
          {hasModels && (
            <canvas
              ref={glimmRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
              style={{ borderRadius: 'inherit' }}
            />
          )}
          <input
            ref={fileRef}
            type="file"
            multiple
            hidden
            onChange={(event) => {
              if (event.target.files) addFiles(event.target.files)
              // cleared so picking the same file again still fires
              event.target.value = ''
            }}
          />
          {/* shown while files are dragged over the composer */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-2 border border-dashed border-accent bg-surface text-label text-accent-ink transition-opacity duration-fast ease-standard ${
              dragging ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ borderRadius: 'inherit' }}
          >
            <Upload size={15} strokeWidth={1.75} />
            Drop to attach
          </div>
          <span
            ref={measureRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute text-label leading-4.5 whitespace-pre"
          >
            {draft}
          </span>

          {attachments.length > 0 && (
            <div className={`flex flex-wrap gap-1.5 pt-0.5 ${pill ? 'px-1' : 'px-0.5'}`}>
              {attachments.map(({ id, file }) => (
                <span
                  key={id}
                  className={`flex h-6.5 animate-prompt-bar-chip-in items-center gap-1.5 bg-field py-1 pr-1 pl-1.5 text-caption text-ink-2 shadow-hairline ${
                    pill ? 'rounded-full' : 'rounded-chip'
                  }`}
                >
                  <Icon size={12}>
                    <g>
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <path d="M14 2v6h6" />
                    </g>
                  </Icon>
                  <span className="max-w-36 truncate">{file.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => {
                      setAttachments((current) => current.filter((a) => a.id !== id))
                      inputRef.current?.focus()
                    }}
                    className="-my-1 flex size-6 items-center justify-center rounded-button text-ink-3 transition-colors duration-instant hover:bg-line/70 hover:text-ink"
                  >
                    <Icon size={10} strokeWidth={2.5}>
                      <path d="M18 6L6 18M6 6l12 12" />
                    </Icon>
                  </button>
                </span>
              ))}
            </div>
          )}

          <div ref={controlsRef} className="flex flex-wrap items-end gap-x-1 gap-y-1.5">
            {hasPlus && (
              <button
                type="button"
                aria-label={takesFiles ? 'Add attachments and sources' : 'Add sources'}
                aria-expanded={plusOpen}
                onClick={() => {
                  setModelOpen(false)
                  if (atRows.length === 0) {
                    fileRef.current?.click()
                    return
                  }
                  setPlusOpen((current) => !current)
                  inputRef.current?.focus()
                }}
                className={`flex size-7 shrink-0 items-center justify-center rounded-button text-ink-3 transition-[background-color,color,transform] duration-fast hover:bg-hover hover:text-ink active:scale-[0.94] ${plusOpen ? 'bg-hover text-ink' : ''}`}
              >
                <Icon size={16} strokeWidth={2}>
                  <path d="M12 5v14M5 12h14" />
                </Icon>
              </button>
            )}

            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              maxLength={maxLength}
              onChange={(event) => {
                setDraft(event.target.value)
                setDismissed(false)
                setPlusOpen(false)
                setFailed(false)
              }}
              onPaste={(event) => {
                const data = event.clipboardData
                if (!takesFiles || data.files.length === 0) return
                // rich text from a document carries an image of itself; keep the text
                if (data.types.includes('text/html') && data.getData('text/plain').trim()) return
                event.preventDefault()
                addFiles(data.files)
              }}
              onKeyDown={(event) => {
                if (menu && rows.length > 0) {
                  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                    event.preventDefault()
                    setEngaged(true)
                    setActive(
                      (current) =>
                        (current + (event.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length,
                    )
                    return
                  }
                  if ((event.key === 'Enter' && !event.shiftKey) || event.key === 'Tab') {
                    event.preventDefault()
                    pick(rows[active]!)
                    return
                  }
                }
                if (event.key === 'Escape') {
                  // open menus close first; with none open, Escape stops a reply
                  if (busy && !menu && !modelOpen) stop()
                  setDismissed(true)
                  closeMenus()
                  return
                }
                // Arrow Up in an empty prompt brings the last message back to edit
                if (event.key === 'ArrowUp' && draft === '' && lastSent.current) {
                  event.preventDefault()
                  setDraft(lastSent.current)
                  return
                }
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  send()
                }
              }}
              placeholder={
                listening
                  ? 'Listening…'
                  : busy
                    ? 'Replying… Escape to stop'
                    : (placeholder ?? 'Write a message…')
              }
              aria-label="Prompt"
              className={`${tall ? 'min-h-[68px] px-2 py-2 text-sm leading-5' : 'min-h-7 px-1 py-[5px] text-label leading-4.5'} min-w-0 resize-none bg-transparent wrap-anywhere text-ink outline-none placeholder:text-ink-3 ${
                wide ? 'order-first basis-full' : 'flex-1 basis-0'
              }`}
            />

            {/* model picker */}
            {hasModels && (
              <button
                ref={modelRef}
                type="button"
                aria-expanded={modelOpen}
                aria-label="Choose model"
                onClick={() => {
                  setPlusOpen(false)
                  setModelOpen((current) => !current)
                }}
                className="flex h-7 shrink-0 items-center gap-1 rounded-button px-1.5 text-xs font-medium text-ink-2 transition-colors duration-fast hover:bg-hover hover:text-ink"
              >
                {model?.name}
                <span className="text-ink-3">
                  <Icon size={11} strokeWidth={2.4}>
                    <path d="M6 9l6 6 6-6" />
                  </Icon>
                </span>
              </button>
            )}

            {tall && footer && (
              <div className="min-w-0 flex-1 self-center px-2 text-xs text-ink-2">{footer}</div>
            )}

            <div className="ml-auto flex shrink-0 items-center gap-1">
              {/* dictation */}
              {dictation && (
                <button
                  type="button"
                  aria-label={listening ? 'Stop dictation' : 'Start dictation'}
                  aria-pressed={listening}
                  onClick={() => setListening((current) => !current)}
                  className={`flex size-7 shrink-0 items-center justify-center rounded-button transition-[background-color,color,transform] duration-fast active:scale-[0.94] ${listening ? 'bg-accent-tint text-accent-ink' : 'text-ink-3 hover:bg-hover hover:text-ink'}`}
                >
                  {listening ? (
                    <span className="flex h-3.5 items-center gap-[2.5px]">
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className="h-full w-[2.5px] animate-prompt-bar-eq rounded-full bg-current"
                          style={{ animationDelay: `${i * 150}ms` }}
                        />
                      ))}
                    </span>
                  ) : (
                    <Icon size={15} strokeWidth={2}>
                      <g>
                        <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
                        <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
                      </g>
                    </Icon>
                  )}
                </button>
              )}

              {/* send — tactile circle; while a reply is written it is the stop button */}
              <Button
                type="button"
                size="xs"
                aria-label={busy ? 'Stop' : 'Send'}
                disabled={!busy && !canSend}
                onClick={() => {
                  if (!busy) send()
                  else if (performance.now() >= stopArmedAt.current) stop()
                }}
                className="shrink-0"
              >
                {/* the two faces crossfade, so send turning into stop reads as one control */}
                <span className="grid size-4 place-items-center">
                  <span className={cn(face, busy && 'opacity-0 blur-[2px]')}>
                    <Icon size={16} strokeWidth={2.4}>
                      <path d="M12 19V5M5 12l7-7 7 7" />
                    </Icon>
                  </span>
                  <span className={cn(face, !busy && 'opacity-0 blur-[2px]')}>
                    <span className="size-2.5 rounded-mark bg-current" />
                  </span>
                </span>
              </Button>
            </div>
          </div>
        </div>
      </div>
      <p
        role="status"
        className={failed ? 'mt-2 flex items-center gap-1.5 px-1 text-xs text-ink-2' : 'sr-only'}
      >
        {failed && (
          <>
            <CircleAlert size={14} strokeWidth={2} className="shrink-0 text-red" aria-hidden />
            Not sent. Your message is back.
          </>
        )}
      </p>
    </div>
  )
}

export default PromptBar
