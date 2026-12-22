'use client'

import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
} from 'motion/react'
import { useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import {
  FLOOD_CARD,
  SERIES_HUES,
  TILE_GAP,
  TILE_RADIUS,
  floodStyle,
  labelsFit,
  rampDomain,
  rampShare,
  tileRadius,
} from '@/lib/tiles'
import type { ChartSurface } from '@/lib/tiles'
import { cn } from '@/lib/utils'

export interface SankeyNode {
  /** Stable identity; links name nodes by it. A node that keeps its id morphs to its new place. */
  id: string
  /** Name beside the node, such as "/pricing". */
  label: string
  /**
   * The column the node stands in, from 0. Leave it out and the node goes one column right of the
   * furthest node that links into it.
   */
  column?: number
  /** Any CSS color. Defaults to the series palette, by the node's order in its column. */
  color?: string
}

export interface SankeyLink {
  source: string
  target: string
  value: number
}

/** The words the chart draws and reads out, for a language other than English. */
export interface SankeyLabels {
  /** A link: "/ to /pricing". */
  link: (source: string, target: string) => string
  /** The share of the source a link carries: "34% of /". */
  shareOf: (percent: string, source: string) => string
  /** What leaves a node without going on: "1,204 left". */
  left: (count: string) => string
  /** Told once when the chart takes focus. */
  keys: string
  columnFrom: string
  columnTo: string
}

const DEFAULT_LABELS: SankeyLabels = {
  link: (source, target) => `${source} to ${target}`,
  shareOf: (percent, source) => `${percent} of ${source}`,
  left: (count) => `${count} left`,
  keys: 'Use the arrow keys to move between nodes: up and down within a step, left and right along the flow.',
  columnFrom: 'From',
  columnTo: 'To',
}

/**
 * Use a Sankey diagram for quantities moving between stages, such as visitors moving between pages
 * or users moving from a channel to a plan.
 */
export interface SankeyProps {
  nodes: SankeyNode[]
  links: SankeyLink[]
  /** What flows, such as "Paths between pages". Names the chart. */
  label: string
  /** What is counted, such as "visitors". */
  unit?: string
  /** Plot height in pixels. The width follows the container. */
  height?: number
  /** Draws what leaves a node without going on as a short stub that ends there, with its count. */
  showExits?: boolean
  locale?: string
  formatValue?: (value: number) => string
  labels?: Partial<SankeyLabels>
  /** `flood` makes the chart a coloured card that takes the colour of the value being read. */
  surface?: ChartSurface
  className?: string
}

const { spring, duration, ease, stagger } = motionTokens
const NODE_WIDTH = 20,
  NODE_GAP = 14,
  LABEL_ROOM = 136,
  // How far an exit runs from its node, as a share of the way to the next column.
  EXIT_SPAN = 0.36,
  // Where a node's name starts, past the node, and how far apart it and an exit's count must stand.
  LABEL_INSET = 12,
  LABEL_LINE = 18
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

const subscribeNothing = () => () => {}
/**
 * Reduced motion is only known in the browser, so the first client render matches the server before
 * it takes effect.
 */
function useReducedMotionSafe() {
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  )
  return !!useReducedMotion() && hydrated
}

interface LaidNode {
  id: string
  label: string
  color: string
  column: number
  inflow: number
  outflow: number
  value: number
  x: number
  y: number
  h: number
}
interface LaidLink {
  key: string
  source: LaidNode
  target: LaidNode
  value: number
  width: number
  sy: number
  ty: number
}

/**
 * Lays out the diagram in pixels. Columns come from `column` or from the longest path into a node;
 * one scale turns values into heights so the fullest column fills the plot. Nodes start stacked by
 * value, then a few passes move each toward the weighted middle of the nodes it links with and push
 * overlaps apart, which untangles most crossings. Links leave and enter a node in the vertical
 * order of the node at their other end.
 */
function layout(nodes: SankeyNode[], links: SankeyLink[], width: number, height: number) {
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const valid = links.filter(
    (link) =>
      byId.has(link.source) &&
      byId.has(link.target) &&
      link.value > 0 &&
      link.source !== link.target,
  )
  // Columns: given, or one past the furthest node that links in. A cycle stops at the node count.
  const column = new Map<string, number>()
  for (const node of nodes) if (node.column !== undefined) column.set(node.id, node.column)
  const depth = (id: string, seen: Set<string>): number => {
    const given = column.get(id)
    if (given !== undefined) return given
    if (seen.has(id)) return 0
    seen.add(id)
    const parents = valid.filter((link) => link.target === id)
    const value = parents.length
      ? Math.max(...parents.map((link) => depth(link.source, seen) + 1))
      : 0
    seen.delete(id)
    return value
  }
  const laid = new Map<string, LaidNode>()
  for (const node of nodes) {
    const inflow = valid.filter((link) => link.target === node.id).reduce((s, l) => s + l.value, 0)
    const outflow = valid.filter((link) => link.source === node.id).reduce((s, l) => s + l.value, 0)
    if (inflow === 0 && outflow === 0) continue
    laid.set(node.id, {
      id: node.id,
      label: node.label,
      color: node.color ?? '',
      column: Math.min(depth(node.id, new Set()), nodes.length),
      inflow,
      outflow,
      value: Math.max(inflow, outflow),
      x: 0,
      y: 0,
      h: 0,
    })
  }
  const columns: LaidNode[][] = []
  for (const node of laid.values()) (columns[node.column] ??= []).push(node)
  const filled = columns.filter((col) => col.length)
  const last = filled.length - 1
  const span = Math.max(1, width - NODE_WIDTH)
  // The scale that lets the fullest column fill the height with its gaps.
  const k = Math.min(
    ...filled.map(
      (col) =>
        (height - NODE_GAP * (col.length - 1)) /
        Math.max(
          1,
          col.reduce((s, n) => s + n.value, 0),
        ),
    ),
  )
  filled.forEach((col, at) => {
    col.sort((a, b) => b.value - a.value)
    let y = 0
    col.forEach((node, rank) => {
      node.x = last === 0 ? 0 : (at / last) * span
      node.h = Math.max(1, node.value * k)
      node.y = y
      y += node.h + NODE_GAP
      node.color ||= SERIES_HUES[rank % SERIES_HUES.length]!
    })
  })
  const center = (node: LaidNode) => node.y + node.h / 2
  const resolve = (col: LaidNode[]) => {
    col.sort((a, b) => a.y - b.y)
    let y = 0
    for (const node of col) {
      node.y = Math.max(node.y, y)
      y = node.y + node.h + NODE_GAP
    }
    let bottom = height
    for (const node of col.toReversed()) {
      node.y = Math.min(node.y, bottom - node.h)
      bottom = node.y - NODE_GAP
    }
    for (const node of col) node.y = Math.max(0, node.y)
  }
  const relax = (col: LaidNode[], toward: 'source' | 'target') => {
    for (const node of col) {
      const near = valid.filter(
        (link) => (toward === 'source' ? link.target : link.source) === node.id,
      )
      const total = near.reduce((s, l) => s + l.value, 0)
      if (!total) continue
      const middle =
        near.reduce(
          (s, l) => s + center(laid.get(toward === 'source' ? l.source : l.target)!) * l.value,
          0,
        ) / total
      node.y += (middle - center(node)) * 0.6
    }
    resolve(col)
  }
  for (let pass = 0; pass < 6; pass++) {
    for (const col of filled.slice(1)) relax(col, 'source')
    for (const col of filled.slice(0, -1).toReversed()) relax(col, 'target')
  }
  // Link offsets: out of a node in the order of their targets, into a node in the order of their sources.
  const laidLinks: LaidLink[] = valid.map((link) => ({
    key: `${link.source}→${link.target}`,
    source: laid.get(link.source)!,
    target: laid.get(link.target)!,
    value: link.value,
    width: link.value * k,
    sy: 0,
    ty: 0,
  }))
  for (const node of laid.values()) {
    let sy = node.y
    for (const link of laidLinks
      .filter((l) => l.source === node)
      .toSorted((a, b) => center(a.target) - center(b.target))) {
      link.sy = sy
      sy += link.width
    }
    let ty = node.y
    for (const link of laidLinks
      .filter((l) => l.target === node)
      .toSorted((a, b) => center(a.source) - center(b.source))) {
      link.ty = ty
      ty += link.width
    }
  }
  const gapX = last === 0 ? span : span / last
  return { nodes: [...laid.values()], links: laidLinks, k, last, gapX }
}

/** A link as a filled band between two cubic curves, so its width is its value all the way along. */
function bandPath(x0: number, y0: number, x1: number, y1: number, w: number) {
  const m = (x0 + x1) / 2,
    f = (v: number) => v.toFixed(2)
  return `M${f(x0)} ${f(y0)}C${f(m)} ${f(y0)} ${f(m)} ${f(y1)} ${f(x1)} ${f(y1)}L${f(x1)} ${f(y1 + w)}C${f(m)} ${f(y1 + w)} ${f(m)} ${f(y0 + w)} ${f(x0)} ${f(y0 + w)}Z`
}

/** An exit as a block that is square where it leaves its node and has soft corners where it ends. */
function exitPath(x: number, y: number, w: number, h: number) {
  const r = tileRadius(w, h)
  return `M${x} ${y}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${y + h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${x}Z`
}

interface Tip {
  key: string
  primary: string
  secondary: string
}

export function Sankey({
  nodes,
  links,
  label,
  unit = '',
  height = 360,
  showExits = true,
  locale = 'en-US',
  formatValue,
  labels: labelsProp,
  surface = 'plain',
  className,
}: SankeyProps) {
  const labels = { ...DEFAULT_LABELS, ...labelsProp }
  const reduced = useReducedMotionSafe()
  // SVG ids are referenced from url(#…), so they keep to letters, digits and dashes.
  const id = `sankey${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const rootRef = useRef<HTMLDivElement>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const inView = useInView(rootRef, { once: true, amount: 0.3 })
  const shown = inView || reduced
  const number = useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }),
    [locale],
  )
  const percent = useMemo(
    () => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }),
    [locale],
  )
  const format = formatValue ?? ((value: number) => number.format(value))
  const suffix = unit ? ` ${unit}` : ''

  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const node = plotRef.current
    if (!node) return
    setWidth(node.clientWidth)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setWidth(node.clientWidth))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  // Labels sit beside their node, so the plot leaves room for them on the right of the last column.
  const plotWidth = Math.max(0, width - LABEL_ROOM)
  const diagram = useMemo(
    () => layout(nodes, links, plotWidth, height),
    [nodes, links, plotWidth, height],
  )

  // The node or link pointed at or focused traces its flow; everything else steps back.
  const [active, setActive] = useState<{ kind: 'node' | 'link'; key: string } | null>(null)
  const traced = useMemo(() => {
    if (!active) return null
    const keys = new Set<string>([active.key])
    if (active.kind === 'link') {
      const link = diagram.links.find((l) => l.key === active.key)
      if (link) keys.add(link.source.id).add(link.target.id)
      return keys
    }
    // Every link upstream and downstream of the node, so a page shows where its visitors came from and went.
    const walk = (nodeId: string, dir: 'up' | 'down') => {
      for (const link of diagram.links) {
        const from = dir === 'down' ? link.source.id : link.target.id
        const to = dir === 'down' ? link.target.id : link.source.id
        if (from !== nodeId || keys.has(link.key)) continue
        keys.add(link.key).add(to)
        walk(to, dir)
      }
    }
    walk(active.key, 'down')
    walk(active.key, 'up')
    return keys
  }, [active, diagram])
  const isLit = (key: string) => !traced || traced.has(key)

  // One bubble follows the pointer, or sits beside the node read from the keyboard.
  const tipX = useMotionValue(0),
    tipY = useMotionValue(0)
  const [tip, setTip] = useState<Tip | null>(null)
  const place = (rawX: number, y: number, glide: boolean) => {
    // The bubble stays inside the chart's box, so one at either edge is never cut off.
    const room = rootRef.current?.clientWidth ?? 0
    const x = room > 220 ? clamp(rawX, 110, room - 110) : rawX
    if (glide && !reduced) {
      animate(tipX, x, spring.snappy)
      animate(tipY, y, spring.snappy)
    } else {
      tipX.jump(x)
      tipY.jump(y)
    }
  }
  const nodeTip = (node: LaidNode): Tip => {
    const exits = node.column < diagram.last ? Math.max(0, node.inflow - node.outflow) : 0
    return {
      key: node.id,
      primary: `${node.label}: ${format(node.value)}${suffix}`,
      secondary: exits > 0 ? labels.left(format(exits)) : '',
    }
  }
  const linkTip = (link: LaidLink): Tip => ({
    key: link.key,
    primary: `${format(link.value)}${suffix}`,
    secondary: `${labels.link(link.source.label, link.target.label)} · ${labels.shareOf(percent.format(link.value / Math.max(1, link.source.value)), link.source.label)}`,
  })
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return
    const target =
      event.target instanceof Element
        ? event.target.closest<HTMLElement | SVGElement>('[data-kind]')
        : null
    const box = rootRef.current?.getBoundingClientRect()
    if (!target || !box) {
      setActive(null)
      setTip(null)
      return
    }
    const key = target.dataset.key ?? ''
    const node =
      target.dataset.kind === 'node' ? diagram.nodes.find((n) => n.id === key) : undefined
    const link =
      target.dataset.kind === 'link' ? diagram.links.find((l) => l.key === key) : undefined
    if (node) {
      if (active?.key !== key) setActive({ kind: 'node', key })
      setTip(nodeTip(node))
    } else if (link) {
      if (active?.key !== key) setActive({ kind: 'link', key })
      setTip(linkTip(link))
    } else return
    place(event.clientX - box.left, event.clientY - box.top, false)
  }

  // Keyboard: one tab stop; up and down within a column, left and right to the most connected neighbour.
  const [cursor, setCursor] = useState<string | null>(null)
  const focusNode = (node: LaidNode) => {
    setCursor(node.id)
    setActive({ kind: 'node', key: node.id })
    setTip(nodeTip(node))
    const plot = plotRef.current?.getBoundingClientRect(),
      box = rootRef.current?.getBoundingClientRect()
    if (plot && box)
      place(
        plot.left - box.left + node.x + NODE_WIDTH / 2,
        plot.top - box.top + node.y,
        tip !== null,
      )
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const ordered = diagram.nodes.toSorted((a, b) => a.column - b.column || a.y - b.y)
    const current = diagram.nodes.find((n) => n.id === cursor) ?? ordered[0]
    if (!current) return
    const sameColumn = ordered.filter((n) => n.column === current.column)
    const at = sameColumn.indexOf(current)
    const strongest = (dir: 'left' | 'right') => {
      const candidates = diagram.links
        .filter((l) => (dir === 'right' ? l.source === current : l.target === current))
        .toSorted((a, b) => b.value - a.value)
      const via = candidates[0]
      if (via) return dir === 'right' ? via.target : via.source
      const column = current.column + (dir === 'right' ? 1 : -1)
      return ordered
        .filter((n) => n.column === column)
        .toSorted((a, b) => Math.abs(a.y - current.y) - Math.abs(b.y - current.y))[0]
    }
    const moves: Partial<Record<string, LaidNode | undefined>> = {
      ArrowUp: sameColumn[at - 1],
      ArrowDown: sameColumn[at + 1],
      ArrowLeft: strongest('left'),
      ArrowRight: strongest('right'),
      Home: ordered[0],
      End: ordered.at(-1),
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      setActive(null)
      setTip(null)
      return
    }
    if (!(event.key in moves)) return
    event.preventDefault()
    const next = moves[event.key] ?? current
    focusNode(next)
  }

  const revealStep = reduced ? 0 : Math.min(stagger.line, 0.36 / Math.max(1, diagram.last + 1))
  const transitionFor = (column: number) =>
    reduced ? { duration: 0 } : { ...spring.morph, delay: shown ? column * revealStep : 0 }
  const readout = cursor ? diagram.nodes.find((n) => n.id === cursor) : undefined
  const readingOrder = diagram.nodes.toSorted((a, b) => a.column - b.column || a.y - b.y)

  // A traced path is drawn over the ribbons that step back.
  const ribbons = traced
    ? diagram.links.toSorted((a, b) => Number(isLit(a.key)) - Number(isLit(b.key)))
    : diagram.links
  // The flood surface takes the colour of the node or link being read, or of the average node.
  const flood = surface === 'flood'
  const nodeValues = diagram.nodes.map((node) => node.value)
  const shownValue =
    (active?.kind === 'link'
      ? diagram.links.find((link) => link.key === active.key)
      : diagram.nodes.find((node) => node.id === active?.key)
    )?.value ?? nodeValues.reduce((sum, value) => sum + value, 0) / Math.max(1, nodeValues.length)
  const ramp = rampDomain([...nodeValues, ...diagram.links.map((link) => link.value)])

  return (
    <div
      ref={rootRef}
      className={cn('relative isolate grid min-w-0 text-ink', flood && FLOOD_CARD, className)}
      style={flood ? floodStyle(rampShare(shownValue, ramp)) : undefined}
    >
      <div
        ref={plotRef}
        // One tab stop that reads the nodes in turn, as the other Iris charts' scrubbers do.
        role="slider"
        aria-orientation="horizontal"
        aria-valuemin={Math.min(1, diagram.nodes.length)}
        aria-valuemax={diagram.nodes.length}
        aria-valuenow={
          readout ? readingOrder.indexOf(readout) + 1 : Math.min(1, diagram.nodes.length)
        }
        aria-valuetext={
          readout ? `${nodeTip(readout).primary}. ${nodeTip(readout).secondary}` : label
        }
        tabIndex={0}
        aria-label={label}
        aria-describedby={`${id}-keys`}
        className="relative min-w-0 rounded-control outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        style={{ height }}
        onKeyDown={onKeyDown}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible') && !cursor) {
            const first = diagram.nodes.toSorted((a, b) => a.column - b.column || a.y - b.y)[0]
            if (first) focusNode(first)
          }
        }}
        onPointerMove={onPointerMove}
        onPointerLeave={() => {
          setActive(null)
          setTip(null)
        }}
        onBlur={() => {
          setCursor(null)
          setActive(null)
          setTip(null)
        }}
      >
        <svg className="block overflow-visible" width="100%" height={height} aria-hidden="true">
          <defs>
            {/* The flow sweeps in from the left the first time the chart is seen. */}
            <clipPath id={`${id}-reveal`}>
              <motion.rect
                x={-4}
                y={-4}
                height={height + 8}
                initial={{ width: reduced ? plotWidth + LABEL_ROOM + 8 : 0 }}
                animate={{ width: shown ? plotWidth + LABEL_ROOM + 8 : 0 }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { duration: duration.considered * 2, ease: [...ease.inOut] }
                }
              />
            </clipPath>
          </defs>
          <g clipPath={`url(#${id}-reveal)`}>
            {showExits &&
              diagram.nodes.map((node) => {
                const exits = node.column < diagram.last ? node.inflow - node.outflow : 0
                if (exits <= 0) return null
                const h = exits * diagram.k,
                  x = node.x + NODE_WIDTH + TILE_GAP,
                  y = node.y + node.h - h,
                  w = diagram.gapX * EXIT_SPAN
                return (
                  <motion.path
                    key={`exit-${node.id}`}
                    data-kind="node"
                    data-key={node.id}
                    className="fill-line"
                    initial={false}
                    animate={{
                      d: exitPath(x, y, w, h),
                      opacity: isLit(node.id) ? 1 : 0.35,
                    }}
                    transition={{ d: transitionFor(0), opacity: { duration: duration.fast } }}
                  />
                )
              })}
            {/* Ribbons cross, so at rest they are flat mixes of their source's colour that let each other show. A traced path is solid, cased in the surface colour. */}
            {ribbons.map((link) => {
              const d = bandPath(
                link.source.x + NODE_WIDTH + TILE_GAP,
                link.sy,
                link.target.x - TILE_GAP,
                link.ty,
                link.width,
              )
              const lit = isLit(link.key)
              const read = traced !== null && lit
              return (
                <motion.path
                  key={link.key}
                  data-kind="link"
                  data-key={link.key}
                  className={cn(
                    'cursor-default stroke-surface [paint-order:stroke]',
                    read ? 'stroke-2' : 'stroke-0',
                  )}
                  style={{ fill: link.source.color }}
                  initial={false}
                  animate={{ d, opacity: lit ? (read ? 1 : 0.4) : 0.12 }}
                  transition={{ d: transitionFor(0), opacity: { duration: duration.fast } }}
                />
              )
            })}
          </g>
          {diagram.nodes.map((node) => {
            const lit = isLit(node.id)
            return (
              <g key={node.id} data-kind="node" data-key={node.id} className="cursor-default">
                <motion.rect
                  x={node.x}
                  width={NODE_WIDTH}
                  rx={tileRadius(NODE_WIDTH * 2, node.h, TILE_RADIUS)}
                  style={{ fill: node.color }}
                  initial={{ y: node.y + node.h / 2, height: 0, opacity: 0 }}
                  animate={
                    shown
                      ? { y: node.y, height: node.h, opacity: lit ? 1 : 0.35 }
                      : { y: node.y + node.h / 2, height: 0, opacity: 0 }
                  }
                  transition={{
                    ...transitionFor(node.column),
                    opacity: { duration: duration.fast },
                  }}
                />
                {cursor === node.id && (
                  <rect
                    x={node.x - 3}
                    y={node.y - 3}
                    width={NODE_WIDTH + 6}
                    height={node.h + 6}
                    rx={TILE_RADIUS + 1}
                    className="fill-none stroke-ink stroke-2"
                  />
                )}
              </g>
            )
          })}
        </svg>
        {/* Names stand right of their node on a chip of the surface, so they read over the ribbons; the plot keeps room for the last column's. What left is counted inside its exit. */}
        {diagram.nodes.map((node) => {
          const exits =
            showExits && node.column < diagram.last ? Math.max(0, node.inflow - node.outflow) : 0
          const exitHeight = exits * diagram.k
          const left = labels.left(format(exits))
          const counted =
            exitHeight >= LABEL_LINE && labelsFit([left], diagram.gapX * EXIT_SPAN - LABEL_INSET)
          const exitMiddle = node.y + node.h - exitHeight / 2
          const middle = node.y + node.h / 2
          const spot = {
            x: node.x + NODE_WIDTH + LABEL_INSET,
            opacity: shown ? (isLit(node.id) ? 1 : 0.4) : 0,
          }
          const transition = {
            x: transitionFor(node.column),
            y: transitionFor(node.column),
            opacity: {
              duration: duration.standard,
              delay: shown ? node.column * revealStep + 0.12 : 0,
            },
          }
          return (
            <div
              key={node.id}
              data-kind="node"
              data-key={node.id}
              className="cursor-default text-xs leading-none whitespace-nowrap tabular-nums"
              aria-hidden="true"
            >
              <motion.span
                className="absolute top-0 left-0"
                initial={false}
                animate={{
                  ...spot,
                  y: counted ? Math.min(middle, exitMiddle - LABEL_LINE) : middle,
                }}
                transition={transition}
              >
                <span className="absolute left-0 -ml-1.5 flex -translate-y-1/2 gap-1.5 rounded-chip bg-surface px-1.5 py-1">
                  <span className="font-medium text-ink">{node.label}</span>
                  <span className="text-ink-3">{format(node.value)}</span>
                </span>
              </motion.span>
              {counted && (
                <motion.span
                  className="absolute top-0 left-0"
                  initial={false}
                  animate={{ ...spot, y: exitMiddle }}
                  transition={transition}
                >
                  <span className="absolute left-0 -translate-y-1/2 text-ink-2">{left}</span>
                </motion.span>
              )}
            </div>
          )
        })}
      </div>
      <span id={`${id}-keys`} className="sr-only">
        {labels.keys}
      </span>

      <motion.div
        className="pointer-events-none absolute top-0 left-0 z-5 size-0"
        style={{ x: tipX, y: tipY }}
        aria-hidden="true"
      >
        <motion.div
          className="absolute bottom-3 left-0 block origin-bottom rounded-control border border-tooltip-border bg-tooltip-bg px-3 pt-[7px] pb-2 whitespace-nowrap text-tooltip-fg shadow-floating will-change-[transform,opacity]"
          style={{ x: '-50%' }}
          initial={false}
          animate={tip ? { opacity: 1, scale: 1 } : { opacity: 0, scale: reduced ? 1 : 0.96 }}
          transition={
            tip
              ? { ...spring.snappy, opacity: { duration: duration.fast, ease: [...ease.enter] } }
              : { duration: duration.instant, ease: [...ease.standard] }
          }
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {tip && (
              <motion.span
                key={tip.key}
                className="grid"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: duration.fast } }}
                exit={{ opacity: 0, transition: { duration: duration.instant } }}
              >
                <span className="text-sm leading-snug font-medium tabular-nums">{tip.primary}</span>
                {tip.secondary && (
                  <span className="text-xs leading-snug text-tooltip-muted">{tip.secondary}</span>
                )}
              </motion.span>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>

      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{labels.columnFrom}</th>
              <th scope="col">{labels.columnTo}</th>
              <th scope="col">{unit || label}</th>
            </tr>
          </thead>
          <tbody>
            {diagram.links.map((link) => (
              <tr key={link.key}>
                <th scope="row">{link.source.label}</th>
                <td>{link.target.label}</td>
                <td>
                  {format(link.value)}
                  {suffix}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default Sankey
