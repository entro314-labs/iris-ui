'use client'

import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react'
import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, Ref } from 'react'

import { motionTokens } from '@/lib/motion-tokens'
import {
  FLOOD_CARD,
  SERIES_HUES,
  TILE_GAP,
  floodStyle,
  floodTile,
  rampDomain,
  rampShare,
  rampTile,
  tileRadius,
} from '@/lib/tiles'
import type { ChartSurface, TilePaint } from '@/lib/tiles'
import { cn } from '@/lib/utils'

export interface TreemapNode {
  /** Stable identity, unique in the tree. A tile that survives a data change morphs to its new size. */
  id: string
  label: string
  /** Leaf size. A branch's size is the sum of its children. */
  value?: number
  /**
   * Optional second measure for shading, such as growth. A branch uses the size weighted mean of
   * its children.
   */
  color?: number
  children?: TreemapNode[]
}

/** The treemap's own words, for an interface that is not in English. */
export interface TreemapLabels {
  /** Names the breadcrumb, given the chart's `label`. */
  path: (label: string) => string
  /** The key help read with the tiles; `selectable` is true when `onSelect` is set. */
  keys: (selectable: boolean) => string
  /** Spoken role of the tile area. */
  roleDescription: string
  /** A share of the parent, given the formatted percentage and the parent's label. */
  share: (percent: string, parent: string) => string
  /** Added to a chosen leaf's description. */
  selected: string
  /** Headers of the table read by screen readers. */
  columnPath: string
  columnValue: string
  columnShare: string
}

const defaultLabels: TreemapLabels = {
  path: (label) => `${label} path`,
  keys: (selectable) =>
    selectable
      ? 'Arrow keys move between tiles, Enter zooms in or selects, Escape zooms out.'
      : 'Arrow keys move between tiles, Enter zooms in, Escape zooms out.',
  roleDescription: 'treemap',
  share: (percent, parent) => `${percent} of ${parent}`,
  selected: 'selected',
  columnPath: 'Path',
  columnValue: 'Value',
  columnShare: 'Share of parent',
}

/**
 * Use a treemap for a hierarchy of parts, such as revenue by region, country, and plan, when sizes
 * matter more than exact comparisons.
 *
 * Colour follows what the data says: the shading measure along the ramp when `colorLabel` names
 * one, a series colour for each top level branch when the tree has groups, and each tile's own size
 * along the ramp when it is one flat list.
 */
export interface TreemapProps {
  /** The root. Its label names the whole in the first breadcrumb. */
  data: TreemapNode
  /** What the whole is, such as "Revenue". Names the chart for assistive technology. */
  label: string
  formatValue?: (value: number) => string
  /**
   * Names the shading measure in the tooltip and scale, such as "Growth". Tiles then take the
   * ramp's colour for the measure, in five steps. Leave it out to colour the tiles by group, or by
   * size in a flat list.
   */
  colorLabel?: string
  formatColor?: (value: number) => string
  /** Range of the color measure. Defaults to the range of the leaves. */
  colorDomain?: [number, number]
  /** Controlled id of the node that fills the view. */
  focus?: string
  defaultFocus?: string
  onFocusChange?: (id: string) => void
  /** Id of a chosen leaf tile; it is ringed in the accent. */
  selected?: string
  /**
   * Called with a leaf tile's id when it is pressed or gets Enter: a leaf has nothing to zoom into,
   * so it can be chosen instead, to filter something else by it.
   */
  onSelect?: (id: string) => void
  /** Height of the tiles in pixels. */
  height?: number
  emptyLabel?: string
  /** Locale of the default value and percentage formats. */
  locale?: string
  labels?: Partial<TreemapLabels>
  /** `flood` makes the chart a coloured card that takes the colour of the value being read. */
  surface?: ChartSurface
  ref?: Ref<HTMLElement>
  className?: string
}

interface Rect {
  x: number
  y: number
  w: number
  h: number
}
interface Flat {
  id: string
  label: string
  value: number
  color: number | null
  depth: number
  parent: string | null
  children: string[]
  path: string[]
}
type Drawn = Rect & { o: number }

const { spring, ease, blur, duration } = motionTokens
const physical = (
  { visualDuration, bounce }: { visualDuration: number; bounce: number },
  restDelta = 0.0005,
) => {
  const root = (2 * Math.PI) / (visualDuration * 1.2)
  return {
    type: 'spring' as const,
    stiffness: root * root,
    damping: 2 * (1 - bounce) * root,
    restDelta,
    restSpeed: restDelta * 2,
  }
}
const zoom = physical({ visualDuration: 0.62, bounce: 0.06 })
const reveal = physical({ visualDuration: 0.9, bounce: 0 })
const glide = physical(spring.snappy, 0.01)
const follow = { stiffness: glide.stiffness, damping: glide.damping, restDelta: 0.01 }
const TILE =
  'group/tile invisible absolute top-0 left-0 flex cursor-pointer flex-col gap-px overflow-hidden bg-(--fill) px-2 py-[7px] data-[room=none]:p-0! text-(--on-fill) will-change-[transform,width,height] [transition:background-color_var(--duration-fast)_var(--ease-standard),color_var(--duration-fast)_var(--ease-standard),filter_var(--duration-fast)_var(--ease-standard)] motion-reduce:transition-none'
/** A group on the top level is a quiet frame around its tiles, with its name and total on one line. */
const BRANCH =
  'data-[level=1]:cursor-zoom-in data-[level=1]:flex-row data-[level=1]:items-start data-[level=1]:justify-between data-[level=1]:gap-2 data-[level=1]:bg-(--frame) data-[level=1]:px-2 data-[level=1]:py-[5px] data-[level=1]:text-(--on-frame)'

const INK: TilePaint = { fill: 'var(--ink)', text: 'var(--surface)' }
/** Text in a deep tone of the tile's own colour, for tiles too light for white. */
const deep = (color: string) => `color-mix(in oklab, ${color} 22%, black)`
/** The series colours, each with the text that reads on it in both themes. */
const HUES: TilePaint[] = [
  { fill: SERIES_HUES[0], text: 'var(--on-ramp)' },
  { fill: SERIES_HUES[1], text: 'var(--on-flood)' },
  { fill: SERIES_HUES[2], text: deep(SERIES_HUES[2]) },
  { fill: SERIES_HUES[3], text: deep(SERIES_HUES[3]) },
]
const FLOOD_HUES = [88, 62, 40, 18].map(floodTile)
/** A fifth branch and beyond stay neutral rather than reuse a colour. */
const huePaint = (index: number, flood: boolean) =>
  (flood ? FLOOD_HUES : HUES)[index] ??
  (flood ? floodTile(10) : { fill: 'var(--ink-2)', text: 'var(--surface)' })
/** The frame of a group, one step stronger while a tile in it is read. */
const frame = (reading: boolean, flood: boolean) =>
  flood
    ? `color-mix(in oklab, var(--surface) ${reading ? 68 : 85}%, black)`
    : reading
      ? 'var(--line-strong)'
      : 'var(--line)'
const PAD = 3,
  HEADER = 26,
  TIP = 14,
  STEPS = 5
const numberFormats = (locale: string) => ({
  amount: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }),
  percent: new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }),
})
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const inset = (r: Rect, top: number, side: number): Rect => ({
  x: r.x + side,
  y: r.y + top,
  w: Math.max(0, r.w - side * 2),
  h: Math.max(0, r.h - top - side),
})

function flatten(root: TreemapNode) {
  const flat = new Map<string, Flat>()
  const visit = (
    node: TreemapNode,
    depth: number,
    parent: string | null,
    path: string[],
  ): { value: number; weighted: number; colored: number } => {
    const kids = node.children ?? []
    let value = 0,
      weighted = 0,
      colored = 0
    if (kids.length)
      for (const kid of kids) {
        const r = visit(kid, depth + 1, node.id, depth === 0 ? [] : [...path, node.label])
        value += r.value
        weighted += r.weighted
        colored += r.colored
      }
    else {
      value = Math.max(0, node.value ?? 0)
      if (node.color !== undefined && Number.isFinite(node.color)) {
        weighted = node.color * value
        colored = value
      }
    }
    flat.set(node.id, {
      id: node.id,
      label: node.label,
      value,
      color: colored ? weighted / colored : null,
      depth,
      parent,
      children: kids.map((kid) => kid.id),
      path: depth === 0 ? [node.label] : [...path, node.label],
    })
    return { value, weighted, colored }
  }
  visit(root, 0, null, [])
  return flat
}

/**
 * Squarified layout: rows of tiles along the short side, each row closed when adding a tile would
 * make the worst aspect ratio worse.
 */
function squarify(items: Array<{ id: string; value: number }>, rect: Rect, out: Map<string, Rect>) {
  const list = items.filter((item) => item.value > 0).toSorted((a, b) => b.value - a.value)
  const total = list.reduce((sum, item) => sum + item.value, 0)
  if (!total || rect.w <= 0 || rect.h <= 0) {
    for (const item of items) out.set(item.id, { x: rect.x, y: rect.y, w: 0, h: 0 })
    return
  }
  const scale = (rect.w * rect.h) / total
  let { x, y, w, h } = rect,
    i = 0
  const worst = (row: number[], side: number) => {
    const sum = row.reduce((a, b) => a + b, 0),
      max = Math.max(...row),
      min = Math.min(...row)
    return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min))
  }
  while (i < list.length) {
    const side = Math.min(w, h),
      row: number[] = [list[i]!.value * scale]
    let j = i + 1
    while (j < list.length) {
      const next = [...row, list[j]!.value * scale]
      if (worst(next, side) > worst(row, side)) break
      row.push(list[j]!.value * scale)
      j++
    }
    const sum = row.reduce((a, b) => a + b, 0)
    if (w >= h) {
      const cw = sum / h
      let cy = y
      for (let k = i; k < j; k++) {
        const th = (list[k]!.value * scale) / cw
        out.set(list[k]!.id, { x, y: cy, w: cw, h: th })
        cy += th
      }
      x += cw
      w -= cw
    } else {
      const rh = sum / w
      let cx = x
      for (let k = i; k < j; k++) {
        const tw = (list[k]!.value * scale) / rh
        out.set(list[k]!.id, { x: cx, y, w: tw, h: rh })
        cx += tw
      }
      y += rh
      h -= rh
    }
    i = j
  }
  for (const item of items)
    if (!out.has(item.id)) out.set(item.id, { x: rect.x, y: rect.y, w: 0, h: 0 })
}

/**
 * Rects of every descendant when `focus` fills the view: its children fill the view, and each
 * branch holds its own children under a header.
 */
function layoutFrom(flat: Map<string, Flat>, focus: string, view: Rect) {
  const out = new Map<string, Rect>()
  const nest = (id: string, rect: Rect, top: boolean) => {
    const node = flat.get(id)!
    if (!node.children.length) return
    const room = top ? rect : inset(rect, rect.h > 48 && rect.w > 64 ? HEADER : PAD, PAD)
    const placed = new Map<string, Rect>()
    squarify(
      node.children.map((child) => ({ id: child, value: flat.get(child)!.value })),
      room,
      placed,
    )
    for (const [child, r] of placed) {
      const gapped = {
        x: r.x + TILE_GAP / 2,
        y: r.y + TILE_GAP / 2,
        w: Math.max(0, r.w - TILE_GAP),
        h: Math.max(0, r.h - TILE_GAP),
      }
      out.set(child, gapped)
      nest(child, gapped, false)
    }
  }
  nest(focus, view, true)
  return out
}
/** The affine map that carries rect `from` onto rect `to`, applied to `r`. */
const carry = (r: Rect, from: Rect, to: Rect): Rect => {
  const sx = to.w / (from.w || 1),
    sy = to.h / (from.h || 1)
  return { x: to.x + (r.x - from.x) * sx, y: to.y + (r.y - from.y) * sy, w: r.w * sx, h: r.h * sy }
}

const subscribeNothing = () => () => {}
function useReducedMotionSafe() {
  const hydrated = useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  )
  return !!useReducedMotion() && hydrated
}

export function Treemap({
  data,
  label,
  formatValue: givenFormatValue,
  colorLabel,
  formatColor: givenFormatColor,
  colorDomain,
  focus,
  defaultFocus,
  onFocusChange,
  selected,
  onSelect,
  height = 420,
  emptyLabel = 'No data yet',
  locale = 'en-US',
  labels: givenLabels,
  surface = 'plain',
  ref,
  className,
}: TreemapProps) {
  const labels = { ...defaultLabels, ...givenLabels }
  const { amount, percent } = useMemo(() => numberFormats(locale), [locale])
  const formatValue = givenFormatValue ?? ((value: number) => amount.format(value))
  const formatColor = givenFormatColor ?? ((value: number) => amount.format(value))
  const reduced = useReducedMotionSafe()
  const figure = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const tiles = useRef(new Map<string, HTMLDivElement>())
  useImperativeHandle(ref, () => figure.current!)
  const inView = useInView(figure, { once: true, amount: 0.25 })

  const signature = JSON.stringify(data)
  const flat = useMemo(() => flatten(data), [signature]) // eslint-disable-line react-hooks/exhaustive-deps
  const root = flat.get(data.id)!
  const nodes = useMemo(() => [...flat.values()].filter((node) => node.depth > 0), [flat])
  const [ownFocus, setOwnFocus] = useState(defaultFocus ?? data.id)
  const wanted = flat.get(focus ?? ownFocus)
  const center = wanted?.children?.length ? wanted : root
  const zoomTo = (id: string) => {
    if (focus === undefined) setOwnFocus(id)
    onFocusChange?.(id)
  }
  const [active, setActive] = useState<string | null>(null)
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null)

  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const node = stage.current
    if (!node || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setWidth(node.clientWidth))
    observer.observe(node)
    setWidth(node.clientWidth)
    return () => observer.disconnect()
  }, [])
  // Half a gap wider than the stage on every side, so the outer tiles sit flush with its edges.
  const view = useMemo<Rect>(
    () => ({
      x: -TILE_GAP / 2,
      y: -TILE_GAP / 2,
      w: width ? width + TILE_GAP : 0,
      h: height + TILE_GAP,
    }),
    [width, height],
  )
  const target = useMemo(() => layoutFrom(flat, center.id, view), [flat, center.id, view])
  const levelOf = (node: Flat) => node.depth - center.depth

  // Color scale: the shading measure in a few steps, so tiles of one step read as one colour.
  const leaves = nodes.filter((node) => !node.children.length && node.color !== null)
  const [lo, hi] =
    colorDomain ??
    (leaves.length
      ? [
          Math.min(...leaves.map((node) => node.color!)),
          Math.max(...leaves.map((node) => node.color!)),
        ]
      : [0, 1])
  const colored = colorLabel !== undefined && leaves.length > 0
  const grouped = root.children.some((id) => flat.get(id)!.children.length > 0)
  const flood = surface === 'flood'
  const branchOf = useMemo(() => {
    const map = new Map<string, number>()
    root.children.forEach((id, index) => {
      const walk = (at: string) => {
        map.set(at, index)
        flat.get(at)?.children.forEach(walk)
      }
      walk(id)
    })
    return map
  }, [flat, root])

  const sizes = rampDomain(
    center.children.map((id) => flat.get(id)!.value).filter((value) => value > 0),
  )
  const paintOf = (node: Flat): TilePaint => {
    if (colored) {
      if (node.color === null)
        return flood ? floodTile(8) : { fill: 'var(--line)', text: 'var(--ink)' }
      const share = rampShare(node.color, { low: lo, high: hi })
      return rampTile(Math.round(share * (STEPS - 1)) / (STEPS - 1), flood)
    }
    return grouped
      ? huePaint(branchOf.get(node.id) ?? 0, flood)
      : rampTile(rampShare(node.value, sizes), flood)
  }

  // Every tile keeps its on screen rect; a spring carries it to the new layout. Tiles entering or leaving ride the same zoom as the tile they belong to.
  const drawn = useRef(new Map<string, Drawn>())
  const levels = useRef(new Map<string, number>())
  const lastFocus = useRef<{ id: string; layout: Map<string, Rect> } | null>(null)
  const paint = () => {
    for (const node of nodes) {
      const el = tiles.current.get(node.id),
        d = drawn.current.get(node.id)
      if (!el) continue
      if (!d || d.o < 0.01 || d.w < 0.5 || d.h < 0.5) {
        el.style.visibility = 'hidden'
        el.style.pointerEvents = 'none'
        continue
      }
      el.style.visibility = 'visible'
      el.style.transform = `translate3d(${d.x.toFixed(2)}px, ${d.y.toFixed(2)}px, 0)`
      el.style.width = `${d.w.toFixed(2)}px`
      el.style.height = `${d.h.toFixed(2)}px`
      el.style.opacity = d.o.toFixed(3)
      el.style.pointerEvents = d.o > 0.6 ? 'auto' : 'none'
      const level = levels.current.get(node.id) ?? 0
      // A frame's corners run concentric with those of the tiles inside it.
      const radius = tileRadius(d.w, d.h)
      el.style.borderRadius = `${(level === 1 && node.children.length ? radius + PAD : radius).toFixed(2)}px`
      el.dataset.level = String(level)
      el.dataset.room = d.w > 64 && d.h > 38 ? (d.h > 54 ? 'full' : 'name') : 'none'
    }
  }
  const paintRef = useRef(paint)
  useLayoutEffect(() => {
    paintRef.current = paint
  })

  const shown = (inView || reduced) && width > 0
  useEffect(() => {
    if (!shown) return
    const prev = lastFocus.current
    const isUnder = (id: string, ancestor: string) => {
      for (
        let at: Flat | undefined = flat.get(id);
        at;
        at = at.parent ? flat.get(at.parent) : undefined
      )
        if (at.id === ancestor) return true
      return false
    }
    const visible = (node: Flat) => {
      const l = node.depth - center.depth
      return l >= 1 && l <= 2 && isUnder(node.id, center.id)
    }
    const nextVisible = new Set(nodes.filter(visible).map((node) => node.id))
    const before = new Map(drawn.current)
    const wasVisible = new Set([...before].filter(([, d]) => d.o > 0.5).map(([id]) => id))
    // The pivot: the tile that grows to fill the view, or the view that shrinks back into its tile.
    let toOld: ((r: Rect) => Rect) | null = null,
      toNew: ((r: Rect) => Rect) | null = null
    if (prev && prev.id !== center.id && before.size) {
      if (isUnder(center.id, prev.id)) {
        const inOld = prev.layout.get(center.id)
        if (inOld) {
          toOld = (r) => carry(r, view, inOld)
          toNew = (r) => carry(r, inOld, view)
        }
      } else if (isUnder(prev.id, center.id)) {
        const inNew = target.get(prev.id)
        if (inNew) {
          toOld = (r) => carry(r, inNew, view)
          toNew = (r) => carry(r, view, inNew)
        }
      }
    }
    const from = new Map<string, Drawn>(),
      to = new Map<string, Drawn>()
    const first = !before.size
    for (const node of nodes) {
      const goal = target.get(node.id),
        now = before.get(node.id)
      const inNext = nextVisible.has(node.id),
        inPrev = wasVisible.has(node.id)
      if (inNext && goal) {
        to.set(node.id, { ...goal, o: 1 })
        if (inPrev && now) from.set(node.id, now)
        else if (first)
          from.set(node.id, { x: goal.x + goal.w / 2, y: goal.y + goal.h / 2, w: 0, h: 0, o: 0 })
        else from.set(node.id, { ...(toOld ? toOld(goal) : goal), o: 0 })
        levels.current.set(node.id, levelOf(node))
      } else if (inPrev && now) {
        from.set(node.id, now)
        to.set(node.id, { ...(toNew ? toNew(now) : now), o: 0 })
      }
    }
    for (const node of nodes)
      if (!from.has(node.id)) drawn.current.set(node.id, { x: 0, y: 0, w: 0, h: 0, o: 0 })
    lastFocus.current = { id: center.id, layout: target }
    const finish = () => {
      for (const [id, d] of to) drawn.current.set(id, d)
      paintRef.current()
    }
    if (reduced) {
      finish()
      return
    }
    const controls = animate(0, 1, {
      ...(first ? reveal : zoom),
      onUpdate: (t) => {
        for (const [id, a] of from) {
          const b = to.get(id)!
          // On the first reveal, tiles grow in a quick wave from the largest.
          const local = first
            ? clamp(
                (t - Math.min(0.3, (1 - (b.w * b.h) / (view.w * view.h || 1)) * 0.3)) / 0.7,
                0,
                1,
              )
            : t
          drawn.current.set(id, {
            x: mix(a.x, b.x, local),
            y: mix(a.y, b.y, local),
            w: mix(a.w, b.w, local),
            h: mix(a.h, b.h, local),
            o: mix(a.o, b.o, local),
          })
        }
        paintRef.current()
      },
      onComplete: finish,
    })
    return () => controls.stop()
  }, [shown, target, reduced]) // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    paintRef.current()
  })

  const activeNode = active ? (flat.get(active) ?? null) : null
  const parentOf = (node: Flat) => (node.parent ? flat.get(node.parent)! : node)
  const share = (node: Flat, of: Flat) => (of.value ? node.value / of.value : 0)

  // Tooltip: trails the pointer, or sits by the tile in focus, and stays inside the chart.
  const tipX = useMotionValue(0),
    tipY = useMotionValue(0)
  const tipSpringX = useSpring(tipX, follow),
    tipSpringY = useSpring(tipY, follow)
  const wasOn = useRef(false)
  useLayoutEffect(() => {
    const bubble = tip.current
    if (!bubble || !activeNode || !width) {
      wasOn.current = false
      return
    }
    const r = target.get(activeNode.id)
    const ax = pointer?.x ?? (r ? r.x + r.w / 2 : 0),
      ay = pointer?.y ?? (r ? r.y + Math.min(r.h / 2, 28) : 0)
    const tw = bubble.offsetWidth,
      th = bubble.offsetHeight
    let left = ax + TIP
    if (left + tw > width) left = ax - TIP - tw
    let top = ay + TIP
    if (top + th > height) top = ay - TIP - th
    tipX.set(clamp(left, 0, Math.max(0, width - tw)))
    tipY.set(clamp(top, 0, Math.max(0, height - th)))
    if (!wasOn.current || reduced) {
      tipSpringX.jump(tipX.get())
      tipSpringY.jump(tipY.get())
    }
    wasOn.current = true
  })

  // Keyboard: arrows hop to the nearest tile in that direction on the top level, Enter zooms in, Escape zooms out.
  const topTiles = center.children.map((id) => flat.get(id)!).filter((node) => node.value > 0)
  const topOf = (node: Flat | null) => {
    let at = node
    while (at?.parent && at.parent !== center.id) at = flat.get(at.parent) ?? null
    return at && at.parent === center.id ? at : null
  }
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const current = topOf(activeNode)
    const dirs: Record<string, [number, number]> = {
      ArrowRight: [1, 0],
      ArrowLeft: [-1, 0],
      ArrowDown: [0, 1],
      ArrowUp: [0, -1],
    }
    if (event.key in dirs) {
      event.preventDefault()
      setPointer(null)
      if (!current) {
        setActive(topTiles[0]?.id ?? null)
        return
      }
      const [dx, dy] = dirs[event.key]!,
        o = target.get(current.id)!,
        ox = o.x + o.w / 2,
        oy = o.y + o.h / 2
      let best: Flat | null = null,
        score = Infinity
      for (const node of topTiles) {
        if (node.id === current.id) continue
        const r = target.get(node.id)
        if (!r) continue
        const vx = r.x + r.w / 2 - ox,
          vy = r.y + r.h / 2 - oy,
          along = vx * dx + vy * dy,
          across = Math.abs(vx * dy - vy * dx)
        if (along <= 1) continue
        const s = along + across * 1.5
        if (s < score) {
          score = s
          best = node
        }
      }
      if (best) setActive(best.id)
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      setPointer(null)
      setActive((event.key === 'Home' ? topTiles[0] : topTiles.at(-1))?.id ?? null)
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (current?.children.length) {
        event.preventDefault()
        zoomTo(current.id)
        setActive(current.children[0]!)
      } else if (current && onSelect) {
        event.preventDefault()
        onSelect(current.id)
      }
    } else if (event.key === 'Escape' || event.key === 'Backspace') {
      if (center.parent) {
        event.preventDefault()
        zoomTo(center.parent)
        setActive(center.id)
      } else if (active) {
        event.preventDefault()
        setActive(null)
      }
    }
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>, id: string) => {
    if (event.pointerType !== 'mouse') return
    const rect = stage.current?.getBoundingClientRect()
    if (rect) setPointer({ x: event.clientX - rect.left, y: event.clientY - rect.top })
    setActive(id)
  }
  const onTileClick = (node: Flat) => {
    const top = topOf(node)
    if (top?.children.length) zoomTo(top.id)
    else {
      if (top) onSelect?.(top.id)
      if (!activeNode || activeNode.id !== node.id) setActive(node.id)
    }
  }

  const trail: Flat[] = []
  for (let at: Flat | undefined = center; at; at = at.parent ? flat.get(at.parent) : undefined)
    trail.unshift(at)
  const empty = !root.value
  const describe = (node: Flat) =>
    `${node.path.join(', ')}, ${formatValue(node.value)}, ${labels.share(percent.format(share(node, parentOf(node))), parentOf(node).label)}${colored && node.color !== null ? `, ${colorLabel} ${formatColor(node.color)}` : ''}${selected === node.id ? `, ${labels.selected}` : ''}`
  const focusTop = topOf(activeNode)

  // The flood card takes the colour of the tile read out: its measure, or its size among the tiles
  // on view. At rest it takes the average.
  const floodShare = colored
    ? rampShare(activeNode?.color ?? center.color ?? lo, { low: lo, high: hi })
    : rampShare(activeNode?.value ?? center.value / Math.max(1, topTiles.length), sizes)

  return (
    <figure
      ref={figure}
      className={cn(
        'm-0 grid min-w-0 gap-3 font-body tracking-body text-ink',
        flood && FLOOD_CARD,
        className,
      )}
      style={flood ? floodStyle(floodShare) : undefined}
      aria-label={label}
    >
      {/* Breadcrumb on the left, the total of what fills the view on the right. The trail is pulled back by the crumb padding, so the first label lines up with the tiles. */}
      <div className="flex min-w-0 items-center justify-between gap-3">
        <nav className="-ml-1 min-w-0" aria-label={labels.path(label)}>
          <ol className="relative m-0 flex min-h-8 min-w-0 list-none flex-wrap items-center p-0">
            <AnimatePresence initial={false} mode="popLayout">
              {trail.map((node, index) => (
                <motion.li
                  key={node.id}
                  className="inline-flex min-w-0 items-center"
                  layout={reduced ? false : 'position'}
                  initial={{
                    opacity: 0,
                    x: reduced ? 0 : -6,
                    filter: reduced ? 'none' : `blur(${blur.subtle}px)`,
                  }}
                  animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                  exit={{
                    opacity: 0,
                    x: reduced ? 0 : -6,
                    transition: { duration: duration.instant, ease: [...ease.exit] },
                  }}
                  transition={{ ...spring.smooth }}
                >
                  {index > 0 && (
                    <span
                      className="px-1 text-(length:--text-sm) text-line-strong"
                      aria-hidden="true"
                    >
                      /
                    </span>
                  )}
                  {index < trail.length - 1 ? (
                    <button
                      type="button"
                      className="-mx-1 my-0 min-h-8 cursor-pointer rounded-button border-0 bg-transparent px-2 py-0 text-sm leading-body whitespace-nowrap text-ink-2 [-webkit-tap-highlight-color:transparent] [transition:color_var(--duration-fast)_var(--ease-standard),background-color_var(--duration-fast)_var(--ease-standard),transform_var(--duration-instant)_var(--ease-standard)] hover:bg-[color-mix(in_oklab,var(--ink)_5%,transparent)] hover:text-ink active:transform-[scale(.97)] motion-reduce:transition-none"
                      onClick={() => {
                        zoomTo(node.id)
                        setActive(null)
                      }}
                    >
                      {node.label}
                    </button>
                  ) : (
                    <span
                      className="px-1 text-sm leading-body font-medium whitespace-nowrap text-ink"
                      aria-current="location"
                    >
                      {node.label}
                    </span>
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
          </ol>
        </nav>
        <p className="relative m-0 inline-grid flex-none justify-items-end overflow-hidden text-sm leading-body font-medium text-ink tabular-nums">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={formatValue(center.value)}
              className="block"
              initial={{ opacity: 0, y: reduced ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduced ? 0 : -6 }}
              transition={{ duration: duration.standard, ease: [...ease.enter] }}
            >
              {formatValue(center.value)}
            </motion.span>
          </AnimatePresence>
        </p>
      </div>
      {/* Tiles are absolutely placed and sized each frame, so text never scales while a tile grows or shrinks. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the plot is a focusable chart widget explored by pointer and arrow keys; <fieldset> would add form semantics */}
      <div
        ref={stage}
        className="relative min-w-0 overflow-hidden rounded-control outline-none select-none [-webkit-tap-highlight-color:transparent]"
        style={{ height }}
        data-active={activeNode ? true : undefined}
        role="group"
        tabIndex={empty ? -1 : 0}
        aria-roledescription={labels.roleDescription}
        aria-label={`${label}, ${center.label}. ${labels.keys(onSelect !== undefined)}`}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        onPointerLeave={() => {
          setActive(null)
          setPointer(null)
        }}
      >
        {/* The frame loop writes data-level and data-room, so the tile rules that follow them stay attribute variants. A branch on the top level prints its name and total on one header line. */}
        {nodes.map((node) => {
          const top = topOf(node),
            isBranch = node.children.length > 0,
            lineage = focusTop?.id === node.id && active !== node.id,
            { fill, text } = active === node.id ? INK : paintOf(node)
          return (
            // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- a pointer shortcut; the stage handles arrow keys, Enter and Escape for the tiles
            <div
              key={node.id}
              ref={(element) => {
                if (element) tiles.current.set(node.id, element)
                else tiles.current.delete(node.id)
              }}
              className={cn(
                TILE,
                isBranch && BRANCH,
                // A ring in the accent with a clear channel inside it, so it shows on any fill.
                selected === node.id &&
                  active !== node.id &&
                  'shadow-[inset_0_0_0_2px_var(--accent),inset_0_0_0_4px_var(--surface)]',
                // Groups are told apart by colour, so the others step back while one is read.
                !colored &&
                  grouped &&
                  focusTop !== null &&
                  top !== null &&
                  focusTop.id !== top.id &&
                  'filter-[opacity(.35)]',
              )}
              data-branch={isBranch || undefined}
              data-active={active === node.id || undefined}
              data-selected={selected === node.id || undefined}
              data-lineage={lineage || undefined}
              data-dim={(focusTop !== null && top !== null && focusTop.id !== top.id) || undefined}
              style={
                {
                  '--fill': fill,
                  '--on-fill': text,
                  '--frame': active === node.id ? fill : frame(lineage, flood),
                  '--on-frame': active === node.id ? text : 'var(--ink)',
                  zIndex: node.depth,
                } as CSSProperties
              }
              onPointerMove={(event) => {
                event.stopPropagation()
                onPointerMove(event, node.id)
              }}
              onClick={(event) => {
                event.stopPropagation()
                onTileClick(node)
              }}
            >
              <span className="min-h-4 truncate text-label-sm leading-4 font-medium opacity-0 transition-opacity duration-fast ease-standard group-data-[room=full]/tile:opacity-100 group-data-[room=name]/tile:opacity-100 motion-reduce:transition-none">
                {node.label}
              </span>
              <span
                className={cn(
                  'flex h-4 flex-none flex-wrap overflow-hidden font-display text-label-sm leading-4 font-semibold whitespace-nowrap tabular-nums opacity-0 transition-opacity duration-fast ease-standard motion-reduce:transition-none',
                  isBranch
                    ? 'group-data-[level=1]/tile:not-group-data-[room=none]/tile:opacity-100 not-group-data-[level=1]/tile:group-data-[room=full]/tile:opacity-100'
                    : 'group-data-[room=full]/tile:opacity-100',
                )}
              >
                {/* A number too wide for its tile wraps past this strut, out of the clipped line, so it shows whole or not at all. */}
                <span className="h-4" />
                {formatValue(node.value)}
              </span>
            </div>
          )
        })}
        {empty && (
          <p className="pointer-events-none absolute inset-0 m-0 grid place-items-center text-(length:--text-sm) text-ink-3">
            {emptyLabel}
          </p>
        )}
        <motion.div
          ref={tip}
          className={cn(
            'pointer-events-none absolute top-0 left-0 z-50 grid max-w-[min(240px,100%)] min-w-[160px] grid-cols-[minmax(0,1fr)] gap-0.5 rounded-card border border-tooltip-border bg-tooltip-bg px-3 py-[10px] text-tooltip-fg shadow-floating [transition:opacity_var(--duration-fast)_var(--ease-standard),scale_var(--duration-fast)_var(--ease-standard)] motion-reduce:transition-none',
            activeNode ? 'scale-[1] opacity-100' : 'scale-[.96] opacity-0',
          )}
          style={{ x: reduced ? tipX : tipSpringX, y: reduced ? tipY : tipSpringY }}
          aria-hidden="true"
        >
          {activeNode && (
            <>
              <p className="m-0 truncate text-xs leading-body text-tooltip-muted">
                {activeNode.path.slice(0, -1).join(' / ') || root.label}
              </p>
              <p className="m-0 flex items-baseline justify-between gap-3 text-sm leading-snug">
                <span className="min-w-0 truncate">{activeNode.label}</span>
                <span className="flex-none font-medium tabular-nums">
                  {formatValue(activeNode.value)}
                </span>
              </p>
              <p className="m-0 text-xs leading-body text-tooltip-muted tabular-nums">
                {labels.share(
                  percent.format(share(activeNode, parentOf(activeNode))),
                  parentOf(activeNode).label,
                )}
              </p>
              {colored && activeNode.color !== null && (
                <p className="m-0 text-xs leading-body text-tooltip-muted tabular-nums">
                  {colorLabel} {formatColor(activeNode.color)}
                </p>
              )}
            </>
          )}
        </motion.div>
      </div>
      {/* The color scale: the same five steps the tiles take. */}
      {colored && (
        <div
          className="flex min-w-0 flex-wrap items-center gap-2 text-xs leading-body text-ink-3 tabular-nums"
          aria-hidden="true"
        >
          <span className="mr-1 text-ink-2">{colorLabel}</span>
          <span>{formatColor(lo)}</span>
          <span className="inline-flex gap-0.5">
            {Array.from({ length: STEPS }, (_, i) => (
              <span
                key={i}
                className="h-3 w-5 rounded-mark"
                style={{ background: rampTile(i / (STEPS - 1), flood).fill }}
              />
            ))}
          </span>
          <span>{formatColor(hi)}</span>
        </div>
      )}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {activeNode ? describe(activeNode) : `${center.label}, ${formatValue(center.value)}`}
      </p>
      {!empty && (
        <div className="sr-only">
          <table>
            <caption>{label}</caption>
            <thead>
              <tr>
                <th scope="col">{labels.columnPath}</th>
                <th scope="col">{labels.columnValue}</th>
                <th scope="col">{labels.columnShare}</th>
                {colored && <th scope="col">{colorLabel}</th>}
              </tr>
            </thead>
            <tbody>
              {nodes.map((node) => (
                <tr key={node.id}>
                  <th scope="row">{node.path.join(' / ')}</th>
                  <td>{formatValue(node.value)}</td>
                  <td>{percent.format(share(node, parentOf(node)))}</td>
                  {colored && <td>{node.color === null ? '' : formatColor(node.color)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </figure>
  )
}

export default Treemap
