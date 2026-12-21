'use client'

import {
  ChevronsLeft,
  ChevronsRight,
  Ellipsis,
  GripVertical,
  Lock,
  Plus,
  TriangleAlert,
} from 'lucide-react'
import {
  AnimatePresence,
  animate,
  motion,
  useIsPresent,
  useMotionValue,
  useReducedMotion,
} from 'motion/react'
import type { AnimationPlaybackControls, Transition, Variants } from 'motion/react'
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import { cn } from '@/lib/utils'
import { Avatar } from '@/registry/components/avatar/avatar'
import { DropdownMenu } from '@/registry/components/dropdown-menu/dropdown-menu'
import type { DropdownItem } from '@/registry/components/dropdown-menu/dropdown-menu'
import { ValuePill } from '@/registry/components/value-pill/value-pill'

export type KanbanTone = 'neutral' | 'accent' | 'green' | 'orange' | 'red'

/** A column of the board, in the order they show. */
export interface KanbanColumn {
  id: string
  label: string
  /** Colour of the dot before the label. The label names the column, so the dot is only a cue. */
  tone?: KanbanTone
  /**
   * Work-in-progress limit. The header shows the count against it and warns once the column holds
   * more.
   */
  limit?: number
  /** A locked column keeps its cards but refuses moves into it, by pointer or keyboard. */
  locked?: boolean
  /** Starts the column collapsed to a narrow strip. People can expand it from its header. */
  collapsed?: boolean
}

export interface KanbanBadge {
  label: string
  tone?: KanbanTone
}

/** One card. Extra fields are kept and handed back to `renderCard` and `onMove`. */
export interface KanbanItem {
  id: string
  /** The `id` of the column the card is in. */
  column: string
  title: string
  /** Up to two lines under the title on the default card. */
  description?: string
  /** Small pills on the default card, such as a priority. */
  badges?: KanbanBadge[]
  /** A person's name, shown as initials on the default card. */
  assignee?: string
}

export interface KanbanMove<T extends KanbanItem = KanbanItem> {
  /** The card, already in its new column. */
  item: T
  from: string
  to: string
  /** Its position in the new column, from 0. */
  index: number
  /** Every card in the new order, ready to keep as the next `items`. */
  items: T[]
}

/**
 * A quick action in a card's menu: a label, what it does, and optionally an icon or a destructive
 * style.
 */
export type KanbanCardAction = DropdownItem

export interface KanbanBoardProps<T extends KanbanItem = KanbanItem> {
  columns: KanbanColumn[]
  /** The cards. The board moves them on screen at once; a new array replaces what it shows. */
  items: T[]
  /**
   * Draws a card's content in place of the default title, description, badges and initials. Keep it
   * free of links and buttons: the whole card is the drag and keyboard target.
   */
  renderCard?: (item: T) => ReactNode
  /**
   * Called after a card moves. Return a promise to mark the card busy until it settles; a rejected
   * promise puts the card back.
   */
  onMove?: (move: KanbanMove<T>) => void | Promise<unknown>
  /**
   * Adds a “New” control at the foot of every unlocked column. The board shows the card once
   * `items` holds it.
   */
  onCreate?: (column: string, title: string) => void | Promise<unknown>
  /**
   * Gives every card a menu of quick actions: “Move to …” for each other column that takes cards,
   * then the actions returned here (return `[]` for the moves alone). The menu opens from a button
   * on the card, also reached with Tab.
   */
  cardActions?: (item: T) => KanbanCardAction[]
  /**
   * Called when a card is clicked, tapped or opened with Enter, for boards whose cards lead
   * somewhere. A drag is not a click.
   */
  onOpen?: (item: T) => void
  /**
   * The most columns open at once. Opening one more collapses the one that has been open longest,
   * so the board always fits its page. It may change with the screen: when it shrinks, the columns
   * opened longest ago fold first, and the first column last.
   */
  maxOpen?: number
  /**
   * The most cards a column shows. Past it the column stops at the bottom of that card and its
   * cards scroll inside it, the edges shaded where there is more to see.
   */
  maxVisible?: number
  /** Accessible name of the board, such as “Tasks”. */
  label?: string
  /** Shows each card menu's name ("Actions for …") in a tooltip on hover and keyboard focus. */
  tooltip?: boolean
  className?: string
}

interface Target {
  column: string
  index: number
}
interface Drag {
  id: string
  width: number
  target: Target | null
}
interface Press {
  id: string
  x: number
  y: number
  node: HTMLElement
  offsetX: number
  offsetY: number
  started: boolean
}

const dots: Record<KanbanTone, string> = {
  neutral: 'bg-ink-3',
  accent: 'bg-accent',
  green: 'bg-green',
  orange: 'bg-orange',
  red: 'bg-red',
}
/** Pointer travel, in px, before a press becomes a drag; a shorter press is a click. */
const THRESHOLD = 4
/** How near, in px, a lifted card must come to a scrolling column's edge to scroll it. */
const EDGE = 48
/** The most a column scrolls per frame while a card is held at its very edge, in px. */
const EDGE_SPEED = 14
const SHORTCUTS = 'Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown'
const standard = [...motionTokens.ease.standard] as [number, number, number, number]
const INTERACTIVE = "a,button,input,textarea,select,label,[contenteditable='true']"

/**
 * Moves one card to `column`, placing it before the card now at `index` there (not counting
 * itself), or last when `index` is past the end. The rest keep their order.
 */
export function moveItem<T extends KanbanItem>(
  items: readonly T[],
  id: string,
  column: string,
  index: number,
): T[] {
  const item = items.find((entry) => entry.id === id)
  if (!item) return [...items]
  const rest = items.filter((entry) => entry.id !== id)
  const moved: T = { ...item, column }
  const there = rest.filter((entry) => entry.column === column)
  const anchor = there[Math.max(0, index)]
  const at = anchor
    ? rest.indexOf(anchor)
    : there.length
      ? rest.indexOf(there.at(-1)!) + 1
      : rest.length
  return [...rest.slice(0, at), moved, ...rest.slice(at)]
}

/** The position a pointer at `y` would drop at, given the cards' top and bottom edges in order. */
export function dropIndex(
  y: number,
  cards: ReadonlyArray<{ top: number; bottom: number }>,
): number {
  const index = cards.findIndex((card) => y < (card.top + card.bottom) / 2)
  return index === -1 ? cards.length : index
}

/**
 * Columns of cards that people move by pointer or keyboard. Dragging lifts a card under the pointer
 * and draws a line where it would land; ⌥/Alt with the arrow keys moves the focused card to the
 * neighbouring column or along its own, and a polite live region says where it went. Locked and
 * collapsed columns refuse cards. Each column counts its cards, warns past its WIP limit, collapses
 * to a strip, can take a new card at its foot, and with `maxVisible` scrolls past that many cards.
 * Cards glide to their new place; with reduced motion they are simply there.
 */
export function KanbanBoard<T extends KanbanItem = KanbanItem>({
  columns,
  items,
  renderCard,
  onMove,
  onCreate,
  cardActions,
  onOpen,
  maxOpen,
  maxVisible,
  label = 'Board',
  tooltip = false,
  className,
}: KanbanBoardProps<T>) {
  const uid = useId()
  const reduced = useReducedMotion() ?? false
  const root = useRef<HTMLDivElement>(null)
  const cards = useRef(new Map<string, HTMLElement>())
  const focusNext = useRef<string | null>(null)
  const press = useRef<Press | null>(null)
  const ghost = useRef<HTMLDivElement>(null)
  const lists = useRef(new Map<string, HTMLElement>())
  /**
   * Where a card was on screen before it was mounted afresh in another place, so it can glide from
   * there.
   */
  const landing = useRef(new Map<string, DOMRect>())
  const takeLanding = useCallback((id: string) => {
    const rect = landing.current.get(id)
    landing.current.delete(id)
    return rect
  }, [])

  // The board keeps its own order so a move shows at once; new `items` from the owner replace it.
  // `known` holds the cards there before the last new `items`: a card outside it is new and fades in, the rest glide.
  const [state, setState] = useState(() => ({
    source: items,
    order: items,
    known: new Set(items.map((item) => item.id)),
  }))
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set())
  if (state.source !== items) {
    setPending(new Set())
    setState({ source: items, order: items, known: new Set(state.order.map((item) => item.id)) })
  }
  const order = state.source === items ? state.order : items
  const setOrder = (update: (current: T[]) => T[]) =>
    setState((current) =>
      current.source === items ? { ...current, order: update(current.order) } : current,
    )

  const requests = useRef(new Map<string, symbol>())
  useLayoutEffect(() => {
    const active = requests.current
    return () => active.clear()
  }, [items])
  // The open columns are kept in the order they would fold, first to fold first.
  // Before anyone has toggled one that is right to left, so the first column stays longest. The
  // collapsed set the rest of the board reads is derived from them and from `maxOpen`.
  const [opened, setOpened] = useState<readonly string[]>(() =>
    columns
      .filter((column) => !column.collapsed)
      .map((column) => column.id)
      .toReversed(),
  )
  const open = maxOpen === undefined ? opened : opened.slice(-maxOpen)
  const collapsed: ReadonlySet<string> = new Set(
    columns.filter((column) => !open.includes(column.id)).map((column) => column.id),
  )
  const [drag, setDrag] = useState<Drag | null>(null)
  const ghostX = useMotionValue(0)
  const ghostY = useMotionValue(0)
  const [message, setMessage] = useState({ text: '', count: 0 })
  // A repeated message would not be read again; a trailing no-break space on every other one makes it new.
  const announce = (text: string) => setMessage((current) => ({ text, count: current.count + 1 }))

  const columnOf = (id: string) => columns.find((column) => column.id === id)
  const inColumn = (list: readonly T[], id: string) => list.filter((item) => item.column === id)
  const refusal = (column: KanbanColumn) =>
    column.locked ? 'is locked' : collapsed.has(column.id) ? 'is collapsed' : null

  // A moved card is mounted afresh in its new column, so focus is put back on it.
  useLayoutEffect(() => {
    const id = focusNext.current
    if (!id) return
    const node = cards.current.get(id)
    if (!node) return
    focusNext.current = null
    if (document.activeElement !== node) node.focus({ preventScroll: true })
    // In a column that scrolls, the card may have moved out of its view. Offsets, not
    // scrollIntoView: a gliding card's box is still drawn where it was.
    const list = node.parentElement
    if (!list || list.scrollHeight <= list.clientHeight) return
    const top = node.offsetTop - 8
    const bottom = node.offsetTop + node.offsetHeight + 8
    if (top < list.scrollTop) list.scrollTop = top
    else if (bottom > list.scrollTop + list.clientHeight)
      list.scrollTop = bottom - list.clientHeight
  })

  // A column past `maxVisible` cards is as tall as its first `maxVisible` (and the slot of a
  // lifted card), measured again whenever one of them changes size.
  useLayoutEffect(() => {
    if (maxVisible === undefined) return
    const fit = () => {
      for (const list of lists.current.values()) {
        const rows = list.querySelectorAll<HTMLElement>(':scope > li:not([data-kanban-line])')
        const last = rows.length > maxVisible ? rows[maxVisible - 1] : undefined
        const padding = Number.parseFloat(getComputedStyle(list).paddingBottom)
        list.style.maxHeight = last ? `${last.offsetTop + last.offsetHeight + padding}px` : ''
      }
    }
    fit()
    const observer = new ResizeObserver(fit)
    for (const list of lists.current.values())
      for (const row of list.children) observer.observe(row)
    return () => observer.disconnect()
  })

  /**
   * `intoCollapsed` lets a drop or a card's menu send a card into a collapsed column. With few
   * columns open that is how most moves are made; the keyboard still stops at a collapsed column,
   * since the card would vanish from under the focus.
   */
  function move(id: string, to: string, index: number, keepFocus: boolean, intoCollapsed = false) {
    const item = order.find((entry) => entry.id === id)
    const target = columnOf(to)
    if (!item || !target || requests.current.has(id)) return
    const from = item.column
    const fromIndex = inColumn(order, from).indexOf(item)
    const source = columnOf(from)?.label ?? from
    if (from === to && index === fromIndex) return
    const refused = from === to || (intoCollapsed && !target.locked) ? null : refusal(target)
    if (refused) {
      announce(`${target.label} ${refused}. ${item.title} stays in ${source}.`)
      return
    }
    const next = moveItem(order, id, to, index)
    const count = inColumn(next, to).length
    const node = cards.current.get(id)
    // A card sent into a collapsed column is not drawn there, so it has nowhere to
    // glide to and takes no focus.
    const shown = !collapsed.has(to)
    if (from !== to && node && !reduced && shown && !landing.current.has(id))
      landing.current.set(id, node.getBoundingClientRect())
    const placed = Math.min(index, count - 1)
    setOrder(() => next)
    if (keepFocus && shown) focusNext.current = id
    const over = target.limit !== undefined && count > target.limit
    announce(
      from === to
        ? `Moved ${item.title} to position ${placed + 1} of ${count} in ${target.label}.`
        : `Moved ${item.title} to ${target.label}.${over ? ` ${target.label} is over its limit of ${target.limit}.` : ''}`,
    )
    const result = onMove?.({ item: { ...item, column: to }, from, to, index: placed, items: next })
    if (!(result instanceof Promise)) return
    const token = Symbol()
    requests.current.set(id, token)
    setPending((current) => new Set(current).add(id))
    const settle = () => {
      if (requests.current.get(id) !== token) return false
      requests.current.delete(id)
      setPending((current) => {
        const rest = new Set(current)
        rest.delete(id)
        return rest
      })
      return true
    }
    result.then(settle, () => {
      if (!settle()) return
      const back = cards.current.get(id)
      if (back && !reduced) landing.current.set(id, back.getBoundingClientRect())
      setOrder((current) => moveItem(current, id, from, fromIndex))
      announce(`Could not move ${item.title}. It is back in ${source}.`)
    })
  }

  /**
   * A card's menu: a move to every other column that takes cards (to its end), then the owner's
   * actions.
   */
  function actionsFor(item: T): DropdownItem[] | undefined {
    if (!cardActions) return undefined
    const moves = columns
      .filter((column) => column.id !== item.column && !column.locked)
      .map((column) => ({
        label: `Move to ${column.label}`,
        // After the menu has closed and handed focus back to its button, so the moved card can take focus from it.
        onSelect: () =>
          requestAnimationFrame(() =>
            move(item.id, column.id, inColumn(order, column.id).length, true, true),
          ),
      }))
    // The owner's actions follow the moves behind a separator, set on a copy of the first.
    const [first, ...rest] = cardActions(item)
    if (!first) return moves
    return [...moves, moves.length ? { ...first, separatorBefore: true } : first, ...rest]
  }

  function onCardKeyDown(event: KeyboardEvent<HTMLElement>, item: T) {
    // Enter on the card itself (not on its menu button) opens it.
    if (event.key === 'Enter' && !event.altKey && event.target === event.currentTarget) {
      onOpen?.(item)
      return
    }
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const column = columns.findIndex((entry) => entry.id === item.column)
    const siblings = inColumn(order, item.column)
    const index = siblings.indexOf(item)
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      // Alt+Left and Alt+Right are history navigation in some browsers.
      event.preventDefault()
      const to = columns[column + (event.key === 'ArrowRight' ? 1 : -1)]
      if (to) move(item.id, to.id, Math.min(index, inColumn(order, to.id).length), true)
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const next = index + (event.key === 'ArrowDown' ? 1 : -1)
      if (next >= 0 && next < siblings.length) move(item.id, item.column, next, true)
    }
  }

  // Pointer drag: a press past the threshold lifts a copy of the card under the pointer; the card leaves a slot behind.
  // Window listeners carry the drag, since the card itself unmounts while it is lifted.
  const latest = useRef({ move, drag, reduced })
  useLayoutEffect(() => {
    latest.current = { move, drag, reduced }
  })
  useEffect(() => {
    const place = (x: number, y: number) => {
      const current = press.current
      const board = root.current
      if (!current || !board) return
      const bounds = board.getBoundingClientRect()
      const scale = bounds.width / board.offsetWidth || 1
      ghostX.set((x - bounds.left - current.offsetX) / scale)
      ghostY.set((y - bounds.top - current.offsetY) / scale)
    }
    const hit = (x: number, y: number): Target | null => {
      const column = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-kanban-column]')
      if (!column || !root.current?.contains(column)) return null
      const id = column.dataset.kanbanColumn ?? ''
      const rects = [...column.querySelectorAll<HTMLElement>('[data-kanban-card]')]
        .filter((node) => node.dataset.kanbanCard !== press.current?.id)
        .map((node) => node.getBoundingClientRect())
      return { column: id, index: dropIndex(y, rects) }
    }
    const retarget = (x: number, y: number) => {
      const target = hit(x, y)
      setDrag((value) =>
        value && (value.target?.column !== target?.column || value.target?.index !== target?.index)
          ? { ...value, target }
          : value,
      )
    }
    // A lifted card held near the top or bottom edge of a column whose cards scroll scrolls them,
    // faster the closer it is, for as long as it stays there.
    let pointer: { x: number; y: number } | null = null
    let frame = 0
    const scrollColumn = () => {
      frame = 0
      if (!pointer || !press.current?.started) return
      const { x, y } = pointer
      const column = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-kanban-column]')
      const list = column ? lists.current.get(column.dataset.kanbanColumn ?? '') : undefined
      if (!list || list.scrollHeight <= list.clientHeight) return
      const rect = list.getBoundingClientRect()
      const pull =
        y < rect.top + EDGE
          ? -(rect.top + EDGE - y) / EDGE
          : y > rect.bottom - EDGE
            ? (y - rect.bottom + EDGE) / EDGE
            : 0
      const before = list.scrollTop
      list.scrollTop += Math.round(Math.max(-1, Math.min(1, pull)) * EDGE_SPEED)
      if (list.scrollTop === before) return
      retarget(x, y)
      frame = requestAnimationFrame(scrollColumn)
    }
    const onPointerMove = (event: PointerEvent) => {
      const current = press.current
      if (!current) return
      if (!current.started) {
        if (Math.hypot(event.clientX - current.x, event.clientY - current.y) < THRESHOLD) return
        const rect = current.node.getBoundingClientRect()
        const scale = rect.width / current.node.offsetWidth || 1
        current.started = true
        current.offsetX = current.x - rect.left
        current.offsetY = current.y - rect.top
        window.getSelection()?.removeAllRanges()
        place(event.clientX, event.clientY)
        setDrag({ id: current.id, width: rect.width / scale, target: null })
      }
      place(event.clientX, event.clientY)
      retarget(event.clientX, event.clientY)
      pointer = { x: event.clientX, y: event.clientY }
      if (!frame) frame = requestAnimationFrame(scrollColumn)
    }
    const end = (drop: boolean) => {
      const current = press.current
      press.current = null
      pointer = null
      cancelAnimationFrame(frame)
      frame = 0
      if (!current?.started) return
      const target = latest.current.drag?.target
      focusNext.current = current.id
      // The card is mounted again on drop, wherever it lands; it glides there from the lifted copy.
      if (ghost.current && !latest.current.reduced)
        landing.current.set(current.id, ghost.current.getBoundingClientRect())
      if (drop && target) latest.current.move(current.id, target.column, target.index, true, true)
      setDrag(null)
    }
    const onPointerUp = () => end(true)
    const onPointerCancel = () => end(false)
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && press.current?.started) {
        event.preventDefault()
        end(false)
      }
    }
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerCancel)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerCancel)
      window.removeEventListener('keydown', onKey)
      cancelAnimationFrame(frame)
    }
  }, [ghostX, ghostY, latest])

  function onCardPointerDown(event: ReactPointerEvent<HTMLElement>, item: T) {
    if (event.button !== 0 || press.current || requests.current.has(item.id)) return
    const origin = event.target instanceof Element ? event.target : null
    const control = origin?.closest(INTERACTIVE)
    if (control && event.currentTarget.contains(control)) return
    // On touch the card scrolls the page; only the grip starts a drag.
    if (event.pointerType === 'touch' && !origin?.closest('[data-kanban-grip]')) return
    press.current = {
      id: item.id,
      x: event.clientX,
      y: event.clientY,
      node: event.currentTarget,
      offsetX: 0,
      offsetY: 0,
      started: false,
    }
  }

  const alive = new Set(order.map((item) => item.id))
  const dragged = drag ? order.find((item) => item.id === drag.id) : undefined
  const transition = reduced ? { duration: 0 } : motionTokens.spring.smooth

  return (
    <section
      ref={root}
      aria-label={label}
      className={cn(
        'relative min-w-0 font-body tracking-body text-ink',
        drag && 'cursor-grabbing select-none',
        className,
      )}
    >
      <p id={`${uid}-hint`} className="sr-only">
        Press Alt (Option on a Mac) with the left or right arrow to move a card to the next column,
        or with the up or down arrow to move it within its column.
      </p>
      <span role="status" className="sr-only">
        {message.text}
        {message.count % 2 ? ' ' : ''}
      </span>
      <motion.div
        layoutScroll
        className="flex items-start gap-3 overflow-x-auto overscroll-x-contain pb-1"
      >
        {columns.map((column) => {
          const list = inColumn(order, column.id)
          const isCollapsed = collapsed.has(column.id)
          const over = column.limit !== undefined && list.length > column.limit
          const target = drag?.target?.column === column.id ? drag.target : null
          // A drag may drop on a collapsed column; only a locked one refuses it.
          const refused =
            target && dragged && dragged.column !== column.id && column.locked ? 'is locked' : null
          // The line shows where the card would land; not on its own slot, and not where it is refused.
          const sourceIndex = dragged && dragged.column === column.id ? list.indexOf(dragged) : -1
          const line = target && !refused && target.index !== sourceIndex ? target.index : -1
          const others = list.filter((item) => item.id !== drag?.id)
          const capped = maxVisible !== undefined && list.length > maxVisible
          const headingId = `${uid}-${column.id}`
          const toggle = () =>
            setOpened((current) => {
              const remaining = current.filter((id) => id !== column.id)
              return isCollapsed
                ? [...remaining, column.id].slice(maxOpen === undefined ? 0 : -maxOpen)
                : remaining
            })
          return (
            <div
              key={column.id}
              role="group"
              data-kanban-column={column.id}
              aria-labelledby={headingId}
              className={cn(
                'flex min-w-0 flex-col rounded-card border border-line-soft bg-inset transition-[flex-grow,flex-basis,min-width,box-shadow,background-color] duration-standard ease-standard motion-reduce:transition-none',
                // On a phone the open column takes most of the screen and the next one peeks.
                isCollapsed
                  ? 'min-w-12 flex-[0_0_48px]'
                  : 'max-w-80 min-w-[200px] flex-[1_1_0] max-sm:min-w-[76%]',
                target &&
                  !refused &&
                  'bg-[color-mix(in_oklab,var(--accent)_6%,var(--inset))] shadow-[inset_0_0_0_1px_var(--accent)]',
              )}
            >
              <ColumnHeader
                column={column}
                count={list.length}
                over={over}
                collapsed={isCollapsed}
                headingId={headingId}
                listId={`${headingId}-cards`}
                onToggle={toggle}
              />
              {!isCollapsed && (
                <motion.ul
                  ref={(node) => {
                    if (node) lists.current.set(column.id, node)
                    else lists.current.delete(column.id)
                  }}
                  id={`${headingId}-cards`}
                  layoutScroll={capped}
                  className={cn(
                    'relative m-0 flex list-none flex-col gap-2 px-2 pb-2',
                    capped && 'overflow-y-auto overscroll-y-contain scroll-fade-y *:shrink-0',
                  )}
                >
                  {/* popLayout takes a leaving card out of the flow at once, so the cards below close the gap as it fades. */}
                  <AnimatePresence initial={false} custom={alive} mode="popLayout">
                    {others.map((item, index) => [
                      index === line && <DropLine key="line" />,
                      sourceIndex === index && dragged && <Slot key="slot" />,
                      <Card
                        key={item.id}
                        item={item}
                        busy={pending.has(item.id)}
                        actions={actionsFor(item)}
                        tooltip={tooltip}
                        fresh={!state.known.has(item.id)}
                        hintId={`${uid}-hint`}
                        transition={transition}
                        reduced={reduced}
                        takeLanding={takeLanding}
                        register={(node) => {
                          if (node) cards.current.set(item.id, node)
                          else if (cards.current.get(item.id)?.isConnected === false)
                            cards.current.delete(item.id)
                        }}
                        onKeyDown={(event) => onCardKeyDown(event, item)}
                        onOpen={onOpen ? () => onOpen(item) : undefined}
                        onPointerDown={(event) => onCardPointerDown(event, item)}
                      >
                        {renderCard ? renderCard(item) : <DefaultCard item={item} />}
                      </Card>,
                    ])}
                    {sourceIndex === others.length && dragged && <Slot key="slot" />}
                    {line === others.length && <DropLine key="line" />}
                  </AnimatePresence>
                  {list.length === 0 && (
                    <li
                      className={cn(
                        'grid h-16 place-items-center rounded-control border border-dashed text-xs text-ink-3 transition-[color,border-color] duration-fast ease-standard motion-reduce:transition-none',
                        target && !refused ? 'border-accent text-accent-ink' : 'border-line-strong',
                      )}
                    >
                      {target && !refused ? 'Move here' : column.locked ? 'Locked' : 'Nothing here'}
                    </li>
                  )}
                </motion.ul>
              )}
              {!isCollapsed && onCreate && !column.locked && (
                // Outside the list, so it stays in view when the cards scroll.
                <div className="px-2 pb-2">
                  <NewCard
                    column={column}
                    onCreate={onCreate}
                    announce={announce}
                    reduced={reduced}
                  />
                </div>
              )}
            </div>
          )
        })}
      </motion.div>
      {drag && dragged && (
        <motion.div
          ref={ghost}
          aria-hidden="true"
          className="pointer-events-none absolute z-10"
          style={{ left: ghostX, top: ghostY, width: drag.width }}
        >
          <motion.div
            className={cn(cardClass, cardActions && 'pointer-coarse:pr-14')}
            initial={false}
            animate={reduced ? { scale: 1, rotate: 0 } : { scale: 1.02, rotate: 1.2 }}
            transition={motionTokens.spring.snappy}
            style={{ boxShadow: 'var(--shadow-floating)' }}
          >
            {renderCard ? renderCard(dragged) : <DefaultCard item={dragged} />}
            <Grip shifted={!!cardActions} />
          </motion.div>
        </motion.div>
      )}
    </section>
  )
}

const cardClass =
  'group/card relative block rounded-control border border-line bg-surface py-2.5 pr-8 pl-3 text-left shadow-resting'

/**
 * The drag handle. Next to an actions button it only shows on touch, where it is the only way to
 * start a drag; with a mouse the whole card drags.
 */
function Grip({ shifted = false }: { shifted?: boolean }) {
  return (
    <span
      data-kanban-grip=""
      aria-hidden="true"
      className={cn(
        'absolute top-2 grid size-6 cursor-grab touch-none place-items-center rounded-chip text-ink-3 opacity-0 transition-opacity duration-fast ease-standard group-hover/card:opacity-100 group-focus-visible/card:opacity-100 motion-reduce:transition-none pointer-coarse:opacity-100',
        shifted ? 'right-8 pointer-fine:hidden' : 'right-1.5',
      )}
    >
      <GripVertical size={14} strokeWidth={1.75} />
    </span>
  )
}

function Card({
  item,
  busy,
  actions,
  tooltip,
  fresh,
  hintId,
  transition,
  reduced,
  takeLanding,
  register,
  onKeyDown,
  onPointerDown,
  onOpen,
  children,
}: {
  item: KanbanItem
  busy: boolean
  /** The card's quick actions; without them the card has no menu. */
  actions?: DropdownItem[]
  tooltip: boolean
  /** New to the board, so it fades in; a moved card glides from where it was instead. */
  fresh: boolean
  hintId: string
  transition: Transition
  reduced: boolean
  takeLanding: (id: string) => DOMRect | undefined
  register: (node: HTMLElement | null) => void
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void
  /** See `onOpen` on the board. */
  onOpen?: () => void
  children: ReactNode
}) {
  const present = useIsPresent()
  const node = useRef<HTMLLIElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  // A card mounted in a new place (another column, or back from a drag) starts where it was seen last and glides into its slot.
  const id = item.id
  useLayoutEffect(() => {
    const from = takeLanding(id)
    const element = node.current
    const glide: AnimationPlaybackControls[] = []
    if (from && element) {
      const rect = element.getBoundingClientRect()
      const scale = rect.width / element.offsetWidth || 1
      x.jump((from.left - rect.left) / scale)
      y.jump((from.top - rect.top) / scale)
      glide.push(
        animate(x, 0, motionTokens.spring.smooth),
        animate(y, 0, motionTokens.spring.smooth),
      )
    }
    return () => glide.forEach((control) => control.stop())
  }, [id, takeLanding, x, y])
  // A card that leaves the board fades out; one that only moved to another column is gone at once, since its copy there glides in.
  const variants: Variants = {
    gone: (alive: ReadonlySet<string>) =>
      alive.has(item.id) || reduced
        ? { opacity: 0, transition: { duration: 0 } }
        : {
            opacity: 0,
            scale: 0.96,
            transition: { duration: motionTokens.duration.exit, ease: standard },
          },
  }
  return (
    // The card is the drag and keyboard target, so it takes focus itself; its content stays plain text.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <motion.li
      ref={(element) => {
        node.current = element
        register(element)
      }}
      layout={!reduced}
      style={{ x, y }}
      data-kanban-card={item.id}
      tabIndex={present ? 0 : -1}
      inert={!present}
      aria-busy={busy || undefined}
      aria-describedby={hintId}
      aria-keyshortcuts={SHORTCUTS}
      className={cn(cardClass, actions && 'pointer-coarse:pr-14', 'cursor-grab list-none')}
      variants={variants}
      initial={reduced || !fresh ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: busy ? 0.7 : 1, y: 0, scale: 1 }}
      exit="gone"
      transition={transition}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onClick={(event) => {
        // A lifted card unmounts, so a drag never ends in a click here. Clicks from the card's menu
        // arrive through React from outside this element and are not for the card.
        const origin = event.target instanceof Element ? event.target : null
        if (!origin || !event.currentTarget.contains(origin) || origin.closest(INTERACTIVE)) return
        onOpen?.()
      }}
    >
      {children}
      {busy ? (
        <span
          aria-hidden="true"
          className="absolute top-3.5 right-3 size-3 animate-kanban-board-spin rounded-full border-[1.5px] border-line-strong border-t-accent motion-reduce:animate-none"
        />
      ) : (
        <Grip shifted={!!actions} />
      )}
      {actions && !busy && (
        // Shown on hover and focus like the grip, and kept while its menu is open.
        <span className="absolute top-1.5 right-1 opacity-0 transition-opacity duration-fast ease-standard group-focus-within/card:opacity-100 group-hover/card:opacity-100 has-data-[state=open]:opacity-100 motion-reduce:transition-none pointer-coarse:opacity-100">
          <DropdownMenu
            iconOnly
            label={`Actions for ${item.title}`}
            icon={<Ellipsis size={16} strokeWidth={1.8} />}
            items={actions}
            tooltip={tooltip}
          />
        </span>
      )}
    </motion.li>
  )
}

function DefaultCard({ item }: { item: KanbanItem }) {
  const badges = item.badges ?? []
  return (
    <>
      {/* A title that is one long word breaks instead of leaving the card. */}
      <span className="block text-sm leading-snug font-medium text-pretty wrap-anywhere text-ink">
        {item.title}
      </span>
      {item.description && (
        // Without `block`, which undid the two-line clamp, and long words break.
        <span className="mt-1 line-clamp-2 text-xs leading-body wrap-anywhere text-ink-3">
          {item.description}
        </span>
      )}
      {(badges.length > 0 || item.assignee) && (
        // Badges wrap as whole pills in a narrow column, never inside one.
        <span className="mt-2.5 -mr-5 flex min-h-6 flex-wrap items-center gap-1">
          {badges.map((badge) => (
            <ValuePill key={badge.label} tone={badge.tone} className="mx-0! whitespace-nowrap">
              {badge.label}
            </ValuePill>
          ))}
          {item.assignee && <Avatar name={item.assignee} size="sm" className="ml-auto size-6" />}
        </span>
      )}
    </>
  )
}

function ColumnHeader({
  column,
  count,
  over,
  collapsed,
  headingId,
  listId,
  onToggle,
}: {
  column: KanbanColumn
  count: number
  over: boolean
  collapsed: boolean
  headingId: string
  listId: string
  onToggle: () => void
}) {
  const limited = column.limit !== undefined
  const counter = (
    <span
      className={cn(
        'inline-flex h-5 flex-none items-center gap-1 rounded-full px-1.5 text-xs font-medium tabular-nums',
        over ? 'bg-orange-tint text-orange' : 'bg-hover text-ink-2',
      )}
    >
      {over && <TriangleAlert size={11} strokeWidth={2} aria-hidden="true" />}
      <span aria-hidden="true">{limited ? `${count}/${column.limit}` : count}</span>
      <span className="sr-only">
        {count} {count === 1 ? 'card' : 'cards'}
        {limited ? `, limit ${column.limit}` : ''}
        {over ? ', over the limit' : ''}
      </span>
    </span>
  )
  const toggle = (
    <button
      type="button"
      aria-expanded={!collapsed}
      aria-controls={collapsed ? undefined : listId}
      aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${column.label}`}
      onClick={onToggle}
      className="grid size-6 flex-none place-items-center rounded-chip text-ink-3 transition-[color,background-color] duration-fast ease-standard hover:bg-hover hover:text-ink motion-reduce:transition-none"
    >
      {collapsed ? (
        <ChevronsRight size={14} strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <ChevronsLeft size={14} strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  )
  const lock = column.locked && (
    <Lock
      size={12}
      strokeWidth={2}
      className="flex-none text-ink-3"
      aria-label="Locked"
      role="img"
    />
  )
  const dot = (
    <span
      aria-hidden="true"
      className={cn('size-2 flex-none rounded-full', dots[column.tone ?? 'neutral'])}
    />
  )
  if (collapsed)
    return (
      <header className="flex flex-col items-center gap-2 px-1 py-2">
        {toggle}
        {counter}
        {lock}
        {dot}
        <h3
          id={headingId}
          className="m-0 text-sm leading-none font-medium whitespace-nowrap text-ink [writing-mode:vertical-rl]"
        >
          {column.label}
        </h3>
      </header>
    )
  return (
    <header className="flex min-h-11 items-center gap-2 py-2 pr-1.5 pl-3">
      {dot}
      <h3 id={headingId} className="m-0 min-w-0 truncate text-sm leading-body font-medium text-ink">
        {column.label}
      </h3>
      {lock}
      {counter}
      <span className="flex-1" />
      {toggle}
    </header>
  )
}

function DropLine() {
  // Net zero height inside the 8px gap, so nothing shifts while the line moves.
  return (
    <li
      aria-hidden="true"
      data-kanban-line=""
      className="my-[-5px] h-0.5 list-none rounded-full bg-accent"
    />
  )
}

function Slot() {
  return (
    <li
      aria-hidden="true"
      className="h-12 list-none rounded-control border border-dashed border-line-strong bg-[color-mix(in_oklab,var(--ink)_3%,transparent)]"
    />
  )
}

/**
 * “New” at the foot of a column: a title, Enter, and the owner adds the card. Escape or an empty
 * blur closes it.
 */
function NewCard({
  column,
  onCreate,
  announce,
  reduced,
}: {
  column: KanbanColumn
  onCreate: (column: string, title: string) => void | Promise<unknown>
  announce: (text: string) => void
  reduced: boolean
}) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const reopened = useRef(false)
  useEffect(() => {
    if (open) field.current?.focus()
    else if (reopened.current) button.current?.focus()
  }, [open])
  const close = () => {
    reopened.current = true
    setOpen(false)
    setTitle('')
  }
  if (!open)
    return (
      <button
        ref={button}
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-8 w-full items-center gap-1.5 rounded-control px-2 text-sm text-ink-3 transition-[color,background-color] duration-fast ease-standard hover:bg-hover hover:text-ink motion-reduce:transition-none"
      >
        <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
        New
        <span className="sr-only"> card in {column.label}</span>
      </button>
    )
  return (
    <motion.form
      initial={reduced ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: motionTokens.duration.fast, ease: standard }}
      onSubmit={(event) => {
        event.preventDefault()
        const value = title.trim()
        if (!value || busy) return
        const added = () => {
          setBusy(false)
          setTitle('')
          announce(`Added ${value} to ${column.label}.`)
        }
        const result = onCreate(column.id, value)
        if (!(result instanceof Promise)) {
          added()
          return
        }
        setBusy(true)
        result.then(added, () => {
          setBusy(false)
          announce(`Could not add ${value} to ${column.label}.`)
        })
      }}
    >
      <input
        ref={field}
        aria-label={`New card in ${column.label}`}
        placeholder="Title, then Enter"
        value={title}
        disabled={busy}
        aria-busy={busy || undefined}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            close()
          }
        }}
        onBlur={() => {
          if (title.trim() === '' && !busy) close()
        }}
        className="h-8 w-full rounded-control border border-line-strong bg-surface px-2.5 text-sm leading-body text-ink transition-[border-color] duration-fast ease-standard outline-none placeholder:text-ink-3 focus-visible:border-ink disabled:opacity-60 motion-reduce:transition-none"
      />
    </motion.form>
  )
}

export default KanbanBoard
