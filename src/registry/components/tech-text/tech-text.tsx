'use client'

import { useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'

import { cn } from '@/lib/utils'

export interface TechTextProps {
  /** The word or short line to set. It stays on one line and shrinks to fit its box. */
  text: string
  /**
   * How the text arrives once it is on screen: typed letter by letter, assembled from pixels, or
   * filled in between its type metrics. Reduced motion shows the text at once.
   */
  intro?: 'none' | 'type' | 'assemble' | 'metrics'
  /**
   * What the pointer reveals: the letter under it turns into a dashed outline, or a round lens
   * shows the outlines of everything beneath it.
   */
  reveal?: 'letter' | 'area'
  /** Draw the baseline, x-height, cap height and descender lines while a letter is selected. */
  guides?: boolean
  /** Glide the selection across the word on its own while the pointer is away. */
  sweep?: boolean
  /**
   * Letters can be dragged and spring home, and a click makes one jump with a ripple through its
   * neighbours. Adds keyboard control: arrows pick a letter, Enter makes it jump, Shift with an
   * arrow throws it.
   */
  interactive?: boolean
  className?: string
  style?: CSSProperties
}

type Intro = NonNullable<TechTextProps['intro']>

interface Settings {
  text: string
  intro: Intro
  reveal: NonNullable<TechTextProps['reveal']>
  guides: boolean
  sweep: boolean
  interactive: boolean
  reduced: boolean
}

interface Point {
  x: number
  y: number
}

interface Sprite {
  image: HTMLCanvasElement
  left: number
  top: number
}

interface Cell {
  x: number
  y: number
  size: number
  dx: number
  dy: number
  start: number
  land: number
}

interface Glyph {
  char: string
  x: number
  box: { x1: number; y1: number; x2: number; y2: number }
  index: number
  offset: Point
  velocity: Point
  outline: number
  shown: number
  cells: Cell[] | null
  assembled: number
  fill: Sprite
  dashes: Sprite
}

interface Layout {
  size: number
  baseline: number
  left: number
  right: number
  top: number
  bottom: number
  lines: Array<{ y: number; label: string }>
  bands: Array<{ y0: number; y1: number; up: boolean; order: number }>
}

/** Typography and colours read from the element, so classes and tokens drive the drawing. */
interface Type {
  family: string
  weight: string
  style: string
  size: number
  tracking: number
  align: 'left' | 'center' | 'right'
  ink: string
  accent: string
  label: string
}

/** Letter spring: stiffness and bounce of a letter returning home, tuned by feel. */
const SPRING = 320
const BOUNCE = 0.4
/** Each neighbour of a kicked letter jumps with this share of the previous one's push. */
const KICK_DECAY = 0.62
/** Intro timing in seconds: a short pause, then one pass over the whole word. */
const INTRO_DELAY = 0.15
const INTRO_DURATION = 2
/** Pixel specks that flicker around the selection frame. */
const SPECKS = 15
/** Opacity of each pixel in a comet running round the frame, head first. */
const COMET = [0.95, 0.55, 0.32, 0.16]
/** Dashed outline: dash and gap, and stroke width, in px. */
const DASH = [4, 2]
const STROKE = 1.5
/** Lens radius for reveal="area" in font sizes, and how much of it feathers out. */
const REACH = 1.35
const SOFTNESS = 0.7
const FALLOFF_STEPS = 8
/** Space kept clear at the sides for the frame and its corner handles, in px. */
const INSET = 12

const approach = (current: number, target: number, dt: number, seconds: number) =>
  current + (target - current) * (1 - Math.exp(-dt / seconds))

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp01((value - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

/** Stable hash noise in [0, 1), so specks and pixels scatter the same way every time. */
const noise = (...values: number[]) => {
  let h = 2_166_136_261
  for (const value of values) {
    h = Math.imul(h ^ (value | 0), 16_777_619)
    h ^= h >>> 13
    h = Math.imul(h, 0x5b_d1_e9_95)
    h ^= h >>> 15
  }
  return (h >>> 0) / 4_294_967_296
}

const signed = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0')

const context = (canvas: HTMLCanvasElement) => {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('TechText needs a 2D canvas context')
  return ctx
}

/**
 * A word drawn like a type specimen in a design tool. The letter under the pointer turns into a
 * dashed outline inside a selection frame with corner handles, flickering pixel specks and its
 * size; letters can be dragged and spring home, and a click makes one jump with a ripple through
 * its neighbours. Optional intros type, assemble or fill the word between its metric lines. Drawn
 * on a canvas in the element's own font and colour, with the selection in the accent.
 */
export function TechText({
  text,
  intro = 'none',
  reveal = 'letter',
  guides = false,
  sweep = true,
  interactive = true,
  className,
  style,
}: TechTextProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduced = Boolean(useReducedMotion())
  const settingsRef = useRef<Settings>({
    text,
    intro,
    reveal,
    guides,
    sweep,
    interactive,
    reduced,
  })
  const wakeRef = useRef(() => {})

  useEffect(() => {
    settingsRef.current = { text, intro, reveal, guides, sweep, interactive, reduced }
    wakeRef.current()
  })

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return
    const ctx = context(canvas)
    const scratch = document.createElement('canvas')
    const scratchCtx = context(scratch)

    let width = 1
    let height = 1
    let dpr = 1
    let raf = 0
    let last = performance.now()
    let visible = false
    let alive = true
    let layoutKey = ''
    let sizeDirty = true
    let requestedFont = ''
    let word: Layout | null = null
    let glyphs: Glyph[] = []
    let presence = 0
    let clock = 0
    let pulse = 0
    let placed = false
    let dragging = -1
    let keyIndex = -1
    let cursor = ''
    let introClock = 0
    let introKind: Intro | '' = ''
    let introducing = false
    let fontsReady = false
    let guideAlpha = 0
    const kicks: Array<{ index: number; at: number; velocity: number }> = []
    const press = { x: 0, y: 0, time: 0, index: -1 }
    const pointer = { x: 0, y: 0, inside: false }
    const grab = { x: 0, y: 0 }
    const lens = { x: 0, y: 0 }
    const frame = { x1: 0, y1: 0, x2: 0, y2: 0, alpha: 0, index: -1 }

    const refreshFonts = () => {
      layoutKey = ''
      wakeRef.current()
    }
    const fontsLoaded = () => {
      fontsReady = true
      refreshFonts()
    }

    const readType = (): Type => {
      const css = getComputedStyle(container)
      const size = Number.parseFloat(css.fontSize) || 16
      const align = css.textAlign
      const labelCss = getComputedStyle(canvas)
      return {
        family: css.fontFamily,
        weight: css.fontWeight,
        style: css.fontStyle,
        size,
        tracking: (Number.parseFloat(css.letterSpacing) || 0) / size,
        align:
          align === 'center' ? 'center' : align === 'right' || align === 'end' ? 'right' : 'left',
        ink: css.color,
        accent: labelCss.color,
        label: `${labelCss.fontWeight} ${labelCss.fontSize} ${labelCss.fontFamily}`,
      }
    }

    const fontFor = (type: Type, size: number) =>
      `${type.style} ${type.weight} ${size}px ${type.family}`

    const setFont = (target: CanvasRenderingContext2D, type: Type, size: number) => {
      target.font = fontFor(type, size)
      target.letterSpacing = `${type.tracking * size}px`
      target.textAlign = 'left'
      target.textBaseline = 'alphabetic'
    }

    /** Pre-renders one letter, filled or as a dashed outline, at the device pixel ratio. */
    const sprite = (
      type: Type,
      view: Layout,
      glyph: Pick<Glyph, 'char' | 'x' | 'box'>,
      stroke: boolean,
    ): Sprite => {
      const pad = Math.ceil(STROKE * 2 + 4)
      const left = glyph.box.x1 - pad
      const top = glyph.box.y1 - pad
      const image = document.createElement('canvas')
      image.width = Math.max(1, Math.ceil((glyph.box.x2 - glyph.box.x1 + pad * 2) * dpr))
      image.height = Math.max(1, Math.ceil((glyph.box.y2 - glyph.box.y1 + pad * 2) * dpr))
      const c = context(image)
      c.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr)
      setFont(c, type, view.size)
      if (stroke) {
        // A doubled stroke with the fill cut out leaves only the outer half: an outline outside the letter.
        c.lineJoin = 'round'
        c.lineWidth = STROKE * 2
        c.strokeStyle = type.ink
        c.setLineDash(DASH)
        c.strokeText(glyph.char, glyph.x, view.baseline)
        c.setLineDash([])
        c.globalCompositeOperation = 'destination-out'
        c.fillStyle = '#000' // tokens-allow: alpha mask, only the alpha cuts
        c.fillText(glyph.char, glyph.x, view.baseline)
        c.globalCompositeOperation = 'source-over'
      } else {
        c.fillStyle = type.ink
        c.fillText(glyph.char, glyph.x, view.baseline)
      }
      return { image, left, top }
    }

    const ensureLayout = (s: Settings, type: Type) => {
      const key = [
        s.text,
        fontFor(type, type.size),
        type.tracking,
        type.align,
        type.ink,
        width,
        height,
        dpr,
      ].join('|')
      if (key === layoutKey && word) return word
      layoutKey = key
      const wanted = fontFor(type, 64)
      if (wanted !== requestedFont) {
        requestedFont = wanted
        document.fonts.load(wanted, s.text).then(refreshFonts, refreshFonts)
      }

      // The element's font size is the largest the word gets; it shrinks to fit the box.
      const probe = scratchCtx
      setFont(probe, type, type.size)
      let m = probe.measureText(s.text)
      const fit = Math.min(
        1,
        (width - INSET * 2) / Math.max(m.actualBoundingBoxLeft + m.actualBoundingBoxRight, 1),
        (height * 0.66) / Math.max(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, 1),
      )
      const size = type.size * fit
      setFont(probe, type, size)
      m = probe.measureText(s.text)
      const inkWidth = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
      const inkHeight = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
      const start =
        type.align === 'left'
          ? INSET
          : type.align === 'right'
            ? width - INSET - inkWidth
            : (width - inkWidth) / 2
      const x = start + m.actualBoundingBoxLeft
      const baseline = (height - inkHeight) / 2 + m.actualBoundingBoxAscent
      const xHeight = baseline - probe.measureText('x').actualBoundingBoxAscent
      const capHeight = baseline - probe.measureText('H').actualBoundingBoxAscent
      const ascender = baseline - probe.measureText('d').actualBoundingBoxAscent
      const descender = baseline + probe.measureText('p').actualBoundingBoxDescent
      const top = baseline - m.actualBoundingBoxAscent
      const bottom = baseline + m.actualBoundingBoxDescent
      const inkTop = Math.min(top, capHeight) - 2
      const inkBottom = Math.max(bottom, baseline) + 2
      const next: Layout = {
        size,
        baseline,
        left: x - m.actualBoundingBoxLeft,
        right: x + m.actualBoundingBoxRight,
        top,
        bottom,
        lines: [
          { y: baseline, label: 'baseline' },
          { y: xHeight, label: 'x-height' },
          { y: capHeight, label: 'cap height' },
          ...(capHeight - ascender > Math.max(11, size * 0.06)
            ? [{ y: ascender, label: 'ascender' }]
            : []),
          { y: descender, label: 'descender' },
        ],
        // Bands the metrics intro fills, from the x-height band up and the descender band down.
        bands: [
          { y0: xHeight, y1: baseline, up: true, order: 0 },
          { y0: capHeight, y1: xHeight, up: true, order: 1 },
          { y0: inkTop, y1: capHeight, up: true, order: 2 },
          { y0: baseline, y1: inkBottom, up: false, order: 1 },
        ].filter((band) => band.y1 - band.y0 > 0.5),
      }
      word = next

      const previous = glyphs
      glyphs = []
      let prefix = ''
      Array.from(s.text).forEach((char, i) => {
        prefix += char
        const own = probe.measureText(char)
        const gx = x + probe.measureText(prefix).width - own.width
        if (!char.trim()) return
        const base = {
          char,
          x: gx,
          box: {
            x1: gx - own.actualBoundingBoxLeft,
            y1: baseline - own.actualBoundingBoxAscent,
            x2: gx + own.actualBoundingBoxRight,
            y2: baseline + own.actualBoundingBoxDescent,
          },
        }
        // A relayout (resize, theme, font load) keeps each letter's motion where it is.
        const kept = previous[glyphs.length]
        const same = kept?.char === char && kept.index === i
        glyphs.push({
          ...base,
          offset: same ? kept.offset : { x: 0, y: 0 },
          velocity: same ? kept.velocity : { x: 0, y: 0 },
          outline: same ? kept.outline : 0,
          shown: same ? kept.shown : 1,
          cells: null,
          assembled: 0,
          index: i,
          fill: sprite(type, next, base, false),
          dashes: sprite(type, next, base, true),
        })
      })
      if (dragging >= 0 && glyphs[dragging]?.index !== previous[dragging]?.index) dragging = -1
      if (frame.index >= 0 && glyphs[frame.index]?.char !== previous[frame.index]?.char)
        frame.index = -1
      if (keyIndex >= glyphs.length) keyIndex = glyphs.length - 1
      return next
    }

    const glyphAt = (x: number, y: number) => {
      if (!word || y < word.top - 24 || y > word.bottom + 24) return -1
      let best = -1
      let bestDistance = Infinity
      glyphs.forEach((glyph, i) => {
        const x1 = glyph.box.x1 + glyph.offset.x
        const x2 = glyph.box.x2 + glyph.offset.x
        const d = x < x1 ? x1 - x : x > x2 ? x - x2 : 0
        if (d < bestDistance) {
          bestDistance = d
          best = i
        }
      })
      return bestDistance < 28 ? best : -1
    }

    /** A radial alpha mask with a smoothstep edge; `softness` is the share of the radius that fades. */
    const falloff = (
      target: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      radius: number,
      strength: number,
    ) => {
      const inner = 1 - SOFTNESS
      const gradient = target.createRadialGradient(cx, cy, 0, cx, cy, radius)
      gradient.addColorStop(0, `rgba(0, 0, 0, ${strength})`) // tokens-allow: alpha mask
      for (let i = 0; i <= FALLOFF_STEPS; i++) {
        const t = i / FALLOFF_STEPS
        const eased = t * t * (3 - 2 * t)
        // tokens-allow: alpha mask
        gradient.addColorStop(inner + SOFTNESS * t, `rgba(0, 0, 0, ${strength * (1 - eased)})`)
      }
      return gradient
    }

    const blit = (
      target: CanvasRenderingContext2D,
      art: Sprite,
      dx: number,
      dy: number,
      originX: number,
      originY: number,
    ) => {
      target.drawImage(
        art.image,
        Math.round((art.left + dx) * dpr - originX),
        Math.round((art.top + dy) * dpr - originY),
      )
    }

    /** Reveal="area": cut a soft hole in the filled word and show the dashed outlines inside it. */
    const drawReveal = (view: Layout) => {
      const radius = view.size * REACH * dpr
      const cx = lens.x * dpr
      const cy = lens.y * dpr
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = falloff(ctx, cx, cy, radius, presence)
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2)
      ctx.globalCompositeOperation = 'source-over'

      const x0 = Math.max(0, Math.floor(cx - radius))
      const y0 = Math.max(0, Math.floor(cy - radius))
      const x1 = Math.min(canvas.width, Math.ceil(cx + radius))
      const y1 = Math.min(canvas.height, Math.ceil(cy + radius))
      if (x1 <= x0 || y1 <= y0) return
      const w = x1 - x0
      const h = y1 - y0
      if (scratch.width < w || scratch.height < h) {
        scratch.width = Math.max(scratch.width, w)
        scratch.height = Math.max(scratch.height, h)
      }
      scratchCtx.setTransform(1, 0, 0, 1, 0, 0)
      scratchCtx.globalCompositeOperation = 'source-over'
      scratchCtx.clearRect(0, 0, w, h)
      for (const glyph of glyphs)
        blit(scratchCtx, glyph.dashes, glyph.offset.x, glyph.offset.y, x0, y0)
      scratchCtx.globalCompositeOperation = 'destination-in'
      scratchCtx.fillStyle = falloff(scratchCtx, cx - x0, cy - y0, radius, 1)
      scratchCtx.fillRect(0, 0, w, h)
      scratchCtx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = presence
      ctx.drawImage(scratch, 0, 0, w, h, x0, y0, w, h)
      ctx.globalAlpha = 1
    }

    const crisp = (value: number) => (Math.round(value * dpr) + 0.5) / dpr

    /**
     * A point `distance` along the frame's edge, clockwise from the top left, with the outward
     * normal.
     */
    const perimeterPoint = (
      distance: number,
      w: number,
      h: number,
    ): [number, number, number, number] => {
      const around = 2 * (w + h)
      let d = ((distance % around) + around) % around
      if (d < w) return [frame.x1 + d, frame.y1, 0, -1]
      d -= w
      if (d < h) return [frame.x2, frame.y1 + d, 1, 0]
      d -= h
      if (d < w) return [frame.x2 - d, frame.y2, 0, 1]
      d -= w
      return [frame.x1, frame.y2 - d, -1, 0]
    }

    /**
     * Pixel specks that blink on a 3px grid just outside the frame, and two short comets running
     * round it.
     */
    const drawSpecks = (alpha: number, accent: string) => {
      const w = frame.x2 - frame.x1
      const h = frame.y2 - frame.y1
      if (w < 2 || h < 2) return
      const perimeter = 2 * (w + h)
      const seed = frame.index + 1
      const grid = 3
      ctx.fillStyle = accent
      ctx.strokeStyle = accent
      for (let k = 0; k < SPECKS; k++) {
        const period = 0.5 + noise(seed, k, 11) * 1.2
        const t = pulse / period + noise(seed, k, 17)
        const cycle = Math.floor(t)
        const life = t - cycle
        if (life > 0.7) continue
        const [px, py, nx, ny] = perimeterPoint(noise(seed, k, cycle) * perimeter, w, h)
        const pick = noise(seed, k, cycle, 2)
        const size = pick < 0.46 ? 2 : pick < 0.7 ? 3 : pick < 0.84 ? 5 : pick < 0.94 ? 8 : 11
        const large = size >= 8
        const out = (large ? 9 : 4) + Math.floor(noise(seed, k, cycle, 1) * 5) * grid
        const x = frame.x1 + Math.round((px + nx * out - frame.x1) / grid) * grid
        const y = frame.y1 + Math.round((py + ny * out - frame.y1) / grid) * grid
        const tone = noise(seed, k, cycle, 3)
        const blink = life < 0.06 || (life > 0.32 && life < 0.36) ? 0.35 : 1
        ctx.globalAlpha = alpha * (large ? 0.3 + 0.4 * tone : 0.3 + 0.6 * tone) * blink
        const left = Math.round(x - size / 2)
        const top = Math.round(y - size / 2)
        if (tone < 0.26 || (large && tone < 0.78)) {
          ctx.strokeRect(left + 0.5, top + 0.5, size, size)
          if (large && tone > 0.5) ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2)
        } else {
          ctx.fillRect(left, top, size, size)
        }
      }
      for (let j = 0; j < 2; j++) {
        const head = (pulse * 0.42 + j * 0.5) * perimeter
        for (const [i, fade] of COMET.entries()) {
          const [x, y] = perimeterPoint(head - i * 6, w, h)
          const size = i === 0 ? 3 : 2
          ctx.globalAlpha = alpha * fade
          ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size)
        }
      }
      ctx.globalAlpha = 1
    }

    /**
     * The selection: frame, corner handles, a tether to a moved letter's home, specks and a size
     * label.
     */
    const drawFrame = (s: Settings, type: Type) => {
      const glyph = glyphs[frame.index]
      if (!glyph || frame.alpha < 0.01) return
      const a = frame.alpha
      const x1 = crisp(frame.x1)
      const y1 = crisp(frame.y1)
      const x2 = crisp(frame.x2)
      const y2 = crisp(frame.y2)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.fillStyle = type.accent
      ctx.strokeStyle = type.accent
      ctx.lineWidth = 1

      const moved = Math.hypot(glyph.offset.x, glyph.offset.y)
      if (moved > 1) {
        const hx = (glyph.box.x1 + glyph.box.x2) / 2
        const hy = (glyph.box.y1 + glyph.box.y2) / 2
        ctx.beginPath()
        ctx.moveTo(hx, hy)
        ctx.lineTo(hx + glyph.offset.x, hy + glyph.offset.y)
        ctx.setLineDash([3, 4])
        ctx.globalAlpha = 0.45 * a
        ctx.stroke()
        ctx.setLineDash([])
        ctx.beginPath()
        ctx.rect(Math.round(hx) - 2, Math.round(hy) - 2, 4, 4)
        ctx.globalAlpha = 0.7 * a
        ctx.fill()
      }

      ctx.beginPath()
      ctx.rect(x1, y1, x2 - x1, y2 - y1)
      ctx.globalAlpha = 0.5 * a
      ctx.stroke()
      ctx.beginPath()
      const corners: Array<[number, number]> = [
        [x1, y1],
        [x2, y1],
        [x2, y2],
        [x1, y2],
      ]
      for (const [cx, cy] of corners) {
        ctx.rect(Math.round(cx) - 2, Math.round(cy) - 2, 5, 5)
      }
      ctx.globalAlpha = 0.95 * a
      ctx.fill()
      ctx.globalAlpha = 1

      if (!s.reduced) drawSpecks(a, type.accent)

      ctx.font = type.label
      ctx.textAlign = 'left'
      ctx.textBaseline = 'bottom'
      ctx.fillStyle = type.accent
      ctx.globalAlpha = 0.62 * a
      const label =
        moved > 1
          ? `${signed(Math.round(glyph.offset.x))}, ${signed(Math.round(-glyph.offset.y))}`
          : `${glyph.char}  ${Math.round(glyph.box.x2 - glyph.box.x1)} × ${Math.round(glyph.box.y2 - glyph.box.y1)}`
      ctx.fillText(label, Math.round(frame.x1), Math.round(frame.y1) - 7)
      ctx.globalAlpha = 1
    }

    /**
     * The metric lines across the word, each growing from the left by `growth(k)` and labelled at
     * the side with room.
     */
    const drawLines = (view: Layout, type: Type, alpha: number, growth: (k: number) => number) => {
      const pad = Math.max(12, view.size * 0.12)
      const x1 = Math.round(view.left - pad)
      const x2 = Math.round(view.right + pad)
      const room = width - x2 > x1
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.strokeStyle = type.accent
      ctx.fillStyle = type.accent
      ctx.lineWidth = 1
      ctx.font = type.label
      ctx.textBaseline = 'middle'
      ctx.textAlign = room ? 'left' : 'right'
      view.lines.forEach((line, k) => {
        const grow = growth(k)
        if (grow <= 0.001) return
        const y = crisp(line.y)
        const end = x1 + (x2 - x1) * grow
        ctx.globalAlpha = alpha * 0.4
        ctx.beginPath()
        ctx.moveTo(x1, y)
        ctx.lineTo(end, y)
        ctx.stroke()
        ctx.globalAlpha = alpha * 0.9
        ctx.fillRect(x1 - 1, Math.round(line.y) - 1, 3, 3)
        ctx.fillRect(Math.round(end) - 1, Math.round(line.y) - 1, 3, 3)
        ctx.globalAlpha = alpha * 0.62 * smoothstep(0.7, 1, grow)
        ctx.fillText(line.label, room ? x2 + 8 : x1 - 8, Math.round(line.y))
      })
      ctx.textAlign = 'left'
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalAlpha = 1
    }

    /**
     * Splits a filled letter into grid cells for the assemble intro. Each covered cell flies in
     * from a scattered spot; letters further right start later, so the word builds left to right.
     */
    const ensureCells = (glyph: Glyph, view: Layout) => {
      if (glyph.cells) return glyph.cells
      const art = glyph.fill
      const size = Math.max(3, Math.round(view.size / 26))
      const w = art.image.width
      const h = art.image.height
      const cells: Cell[] = []
      glyph.cells = cells
      glyph.assembled = 0
      if (w < 2 || h < 2) return cells
      const data = context(art.image).getImageData(0, 0, w, h).data
      const gx = Math.floor(art.left / size) * size
      const gy = Math.floor(art.top / size) * size
      const cols = Math.ceil((art.left + w / dpr - gx) / size) + 1
      const rows = Math.ceil((art.top + h / dpr - gy) / size) + 1
      const hit = new Uint8Array(cols * rows)
      for (let py = 0; py < h; py++) {
        for (let px = 0; px < w; px++) {
          if ((data[(py * w + px) * 4 + 3] ?? 0) < 24) continue
          const cx = Math.floor((art.left + px / dpr - gx) / size)
          const cy = Math.floor((art.top + py / dpr - gy) / size)
          hit[cy * cols + cx] = 1
        }
      }
      const center = (glyph.box.x1 + glyph.box.x2) / 2
      const along = clamp01((center - view.left) / Math.max(1, view.right - view.left))
      for (let k = 0; k < hit.length; k++) {
        if (!hit[k]) continue
        const angle = noise(glyph.index, k, 1) * Math.PI * 2
        const distance = view.size * (0.25 + 0.6 * noise(glyph.index, k, 2))
        const start = 0.03 + 0.36 * along + 0.12 * noise(glyph.index, k, 3)
        const land = start + 0.3 + 0.14 * noise(glyph.index, k, 4)
        cells.push({
          x: gx + (k % cols) * size,
          y: gy + Math.floor(k / cols) * size,
          size,
          dx: Math.cos(angle) * distance,
          dy: Math.sin(angle) * distance * 0.7,
          start,
          land,
        })
        glyph.assembled = Math.max(glyph.assembled, land)
      }
      return cells
    }

    const cellRect = (x: number, y: number, size: number): [number, number, number, number] => {
      const left = Math.round(x * dpr)
      const top = Math.round(y * dpr)
      return [left, top, Math.round((x + size) * dpr) - left, Math.round((y + size) * dpr) - top]
    }

    /** Landed cells show the letter through a clip; cells in flight are accent squares easing home. */
    const drawAssembling = (glyph: Glyph, progress: number, accent: string) => {
      const cells = glyph.cells ?? []
      ctx.save()
      ctx.beginPath()
      let landed = 0
      for (const cell of cells) {
        if (progress < cell.land) continue
        const [x, y, w, h] = cellRect(cell.x, cell.y, cell.size)
        ctx.rect(x, y, w, h)
        landed++
      }
      if (landed) {
        ctx.clip()
        blit(ctx, glyph.fill, 0, 0, 0, 0)
      }
      ctx.restore()
      ctx.fillStyle = accent
      for (const cell of cells) {
        if (progress < cell.start || progress >= cell.land) continue
        const u = (progress - cell.start) / (cell.land - cell.start)
        const eased = 1 - Math.pow(1 - u, 4)
        const size = cell.size * (0.4 + 0.6 * eased)
        const x = cell.x + (cell.size - size) / 2 + cell.dx * (1 - eased)
        const y = cell.y + (cell.size - size) / 2 + cell.dy * (1 - eased)
        const [left, top, w, h] = cellRect(x, y, size)
        ctx.globalAlpha = Math.min(1, u * 4) * (0.55 + 0.45 * eased)
        ctx.fillRect(left, top, Math.max(1, w), Math.max(1, h))
      }
      ctx.globalAlpha = 1
    }

    /** Metrics intro: the outline draws in, then the fill rises band by band from the x-height. */
    const drawFilling = (glyph: Glyph, lead: number, progress: number, view: Layout) => {
      const art = glyph.fill
      const left = Math.floor(art.left * dpr)
      const top = Math.floor(art.top * dpr)
      const w = art.image.width + 2
      const h = art.image.height + 2
      const fill = clamp01((progress - 0.24 - 0.28 * lead) / 0.48)
      const rects: Array<[number, number]> = []
      for (const band of view.bands) {
        const amount = smoothstep(0.3 * band.order, 0.3 * band.order + 0.4, fill)
        if (amount <= 0) continue
        const span = (band.y1 - band.y0) * amount
        const y0 = Math.round((band.up ? band.y1 - span : band.y0) * dpr)
        const y1 = Math.round((band.up ? band.y1 : band.y0 + span) * dpr)
        if (y1 > y0) rects.push([y0, y1 - y0])
      }
      const outline = smoothstep(0.08 + 0.2 * lead, 0.22 + 0.2 * lead, progress)
      if (outline > 0.001) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(left - 2, top - 2, w + 2, h + 2)
        for (const [y, span] of rects) ctx.rect(left - 2, y, w + 2, span)
        ctx.clip('evenodd')
        ctx.globalAlpha = outline
        blit(ctx, glyph.dashes, 0, 0, 0, 0)
        ctx.restore()
      }
      if (rects.length) {
        ctx.save()
        ctx.beginPath()
        for (const [y, span] of rects) ctx.rect(left - 2, y, w + 2, span)
        ctx.clip()
        blit(ctx, glyph.fill, 0, 0, 0, 0)
        ctx.restore()
      }
      ctx.globalAlpha = 1
    }

    /** A jump for one letter that ripples outwards, each neighbour later and weaker. */
    const kick = (index: number) => {
      const strength = (word ? word.size : 120) * 11
      kicks.push({ index, at: pulse, velocity: strength })
      for (let d = 1; d < glyphs.length; d++) {
        const velocity = strength * Math.pow(KICK_DECAY, d)
        if (velocity < 30) break
        for (const j of [index - d, index + d]) {
          if (j >= 0 && j < glyphs.length) kicks.push({ index: j, at: pulse + d * 0.055, velocity })
        }
      }
      wakeRef.current()
    }

    /** The keyboard's stand-in for a drag: throw a letter one way and let the spring bring it home. */
    const fling = (index: number, x: number, y: number) => {
      const glyph = glyphs[index]
      if (!glyph) return
      const strength = (word ? word.size : 120) * 9
      glyph.velocity.x += x * strength
      glyph.velocity.y += y * strength
      wakeRef.current()
    }

    const tick = (now: number) => {
      raf = 0
      const s = settingsRef.current
      if (sizeDirty) {
        sizeDirty = false
        width = Math.max(1, container.clientWidth)
        height = Math.max(1, container.clientHeight)
        dpr = Math.min(window.devicePixelRatio || 1, 2)
        const pixelWidth = Math.round(width * dpr)
        const pixelHeight = Math.round(height * dpr)
        if (canvas.width !== pixelWidth) canvas.width = pixelWidth
        if (canvas.height !== pixelHeight) canvas.height = pixelHeight
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000))
      last = now
      const type = readType()
      const view = ensureLayout(s, type)
      const damping = 2 * Math.sqrt(SPRING) * (1 - BOUNCE * 0.96)

      if (s.intro !== introKind) {
        introKind = s.intro
        introClock = 0
      }
      const introOn = introKind !== 'none' && !s.reduced && glyphs.length > 0
      if (introOn && fontsReady) introClock += dt
      const progress = introOn ? clamp01((introClock - INTRO_DELAY) / INTRO_DURATION) : 1
      introducing = introOn && progress < 1

      const keyed = !introducing && keyIndex >= 0 && !pointer.inside && dragging < 0
      const sweeping =
        !introducing && s.sweep && !s.reduced && !pointer.inside && dragging < 0 && !keyed
      if (sweeping) clock += dt
      pulse += dt
      let targetX = pointer.x
      let targetY = pointer.y
      const keyedGlyph = keyed ? glyphs[keyIndex] : undefined
      if (keyedGlyph) {
        targetX = (keyedGlyph.box.x1 + keyedGlyph.box.x2) / 2 + keyedGlyph.offset.x
        targetY = (keyedGlyph.box.y1 + keyedGlyph.box.y2) / 2 + keyedGlyph.offset.y
      } else if (sweeping) {
        targetX = view.left + (view.right - view.left) * (0.5 - 0.5 * Math.cos(clock * 0.45))
        targetY = view.top + (view.bottom - view.top) * (0.45 + 0.1 * Math.sin(clock * 0.8))
      }
      const active = !introducing && (pointer.inside || sweeping || dragging >= 0 || keyed)
      if (active && (!placed || s.reduced)) {
        lens.x = targetX
        lens.y = targetY
      } else if (active) {
        const lag = pointer.inside ? 0.05 : 0.22
        lens.x = approach(lens.x, targetX, dt, lag)
        lens.y = approach(lens.y, targetY, dt, lag)
      }
      placed = active
      const lensOn = s.reveal === 'area' && active && dragging < 0
      presence = approach(presence, lensOn ? 1 : 0, dt, 0.16)

      for (let k = kicks.length - 1; k >= 0; k--) {
        const due = kicks[k]
        if (!due || due.at > pulse) continue
        const glyph = glyphs[due.index]
        if (glyph) glyph.velocity.y -= due.velocity
        kicks.splice(k, 1)
      }

      let moving = false
      glyphs.forEach((glyph, i) => {
        const { offset, velocity } = glyph
        if (i === dragging) {
          offset.x = approach(offset.x, pointer.x - grab.x, dt, 0.03)
          offset.y = approach(offset.y, pointer.y - grab.y, dt, 0.03)
          velocity.x = 0
          velocity.y = 0
          moving = true
          return
        }
        const resting =
          Math.abs(offset.x) < 0.05 &&
          Math.abs(offset.y) < 0.05 &&
          Math.hypot(velocity.x, velocity.y) < 0.5
        // Reduced motion: a released letter is home at once.
        if (resting || s.reduced) {
          offset.x = 0
          offset.y = 0
          velocity.x = 0
          velocity.y = 0
          return
        }
        velocity.x += (-SPRING * offset.x - damping * velocity.x) * dt
        velocity.y += (-SPRING * offset.y - damping * velocity.y) * dt
        offset.x += velocity.x * dt
        offset.y += velocity.y * dt
        moving = true
      })

      let typing = -1
      if (introducing && introKind === 'type') {
        const step = 0.86 / glyphs.length
        const cursorAt = Math.min(glyphs.length - 1, Math.floor(progress / step))
        typing = progress < 0.93 ? cursorAt : -1
        glyphs.forEach((glyph, i) => {
          glyph.shown =
            i < cursorAt ? 1 : i === cursorAt ? smoothstep(0, step * 0.3, progress - i * step) : 0
        })
      } else {
        for (const glyph of glyphs) glyph.shown = 1
      }

      const focus = introducing
        ? typing
        : dragging >= 0
          ? dragging
          : keyed
            ? keyIndex
            : active
              ? glyphAt(lens.x, lens.y)
              : -1
      const selected = glyphs[focus]
      if (selected) {
        const bx1 = selected.box.x1 + selected.offset.x - 6
        const by1 = selected.box.y1 + selected.offset.y - 6
        const bx2 = selected.box.x2 + selected.offset.x + 6
        const by2 = selected.box.y2 + selected.offset.y + 6
        if (frame.index < 0 || frame.alpha < 0.02 || s.reduced) {
          frame.x1 = bx1
          frame.y1 = by1
          frame.x2 = bx2
          frame.y2 = by2
        }
        const glide = focus === dragging ? 0.02 : 0.08
        frame.x1 = approach(frame.x1, bx1, dt, glide)
        frame.y1 = approach(frame.y1, by1, dt, glide)
        frame.x2 = approach(frame.x2, bx2, dt, glide)
        frame.y2 = approach(frame.y2, by2, dt, glide)
        frame.index = focus
      }
      frame.alpha = approach(frame.alpha, focus >= 0 ? 1 : 0, dt, 0.1)

      glyphs.forEach((glyph, i) => {
        const target = introducing
          ? introKind === 'type' && typing >= 0 && i >= typing
            ? 1
            : 0
          : s.reveal === 'letter' && i === focus && i !== dragging
            ? 1
            : 0
        if (introducing && glyph.shown === 0) glyph.outline = target
        glyph.outline = approach(glyph.outline, target, dt, 0.09)
        if (Math.abs(glyph.outline - target) > 0.002) moving = true
        else glyph.outline = target
      })

      guideAlpha = approach(
        guideAlpha,
        s.guides && !introducing && (focus >= 0 || presence > 0.4) ? 1 : 0,
        dt,
        0.14,
      )

      const hovering = s.interactive && !introducing && focus >= 0 && pointer.inside
      const nextCursor = dragging >= 0 ? 'grabbing' : hovering ? 'grab' : ''
      if (nextCursor !== cursor) {
        cursor = nextCursor
        container.style.cursor = nextCursor
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = 1
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      // A moved letter leaves its dashed outline at home.
      for (const glyph of glyphs) {
        const moved = Math.hypot(glyph.offset.x, glyph.offset.y)
        if (moved > 1) {
          ctx.globalAlpha = Math.min(1, moved / 24) * 0.55
          blit(ctx, glyph.dashes, 0, 0, 0, 0)
          ctx.globalAlpha = 1
        }
      }
      if (introducing && introKind === 'metrics') {
        drawLines(view, type, 1 - smoothstep(0.84, 1, progress), (k) =>
          smoothstep(0.02 + 0.04 * k, 0.2 + 0.04 * k, progress),
        )
      } else if (guideAlpha > 0.005) {
        drawLines(view, type, guideAlpha * 0.6, () => 1)
      }
      glyphs.forEach((glyph, i) => {
        if (introducing && introKind === 'assemble') {
          ensureCells(glyph, view)
          if (progress < glyph.assembled) {
            drawAssembling(glyph, progress, type.accent)
            return
          }
        }
        if (introducing && introKind === 'metrics') {
          const lead = glyphs.length > 1 ? i / (glyphs.length - 1) : 0
          if (progress < 0.72 + 0.28 * lead) {
            drawFilling(glyph, lead, progress, view)
            return
          }
        }
        if (glyph.shown < 0.001) return
        if (glyph.outline < 0.999) {
          ctx.globalAlpha = (1 - glyph.outline) * glyph.shown
          blit(ctx, glyph.fill, glyph.offset.x, glyph.offset.y, 0, 0)
        }
        if (glyph.outline > 0.001) {
          ctx.globalAlpha = glyph.outline * glyph.shown
          blit(ctx, glyph.dashes, glyph.offset.x, glyph.offset.y, 0, 0)
        }
        ctx.globalAlpha = 1
      })
      if (presence > 0.001) drawReveal(view)
      drawFrame(s, type)

      const settling =
        moving ||
        introducing ||
        kicks.length > 0 ||
        (guideAlpha > 0.005 && guideAlpha < 0.995) ||
        Math.abs(presence - (lensOn ? 1 : 0)) > 0.002 ||
        (frame.alpha > 0.01 && frame.alpha < 0.99)
      // Specks keep a selected frame alive; reduced motion draws none, so it can rest.
      if (((active && !s.reduced) || settling) && visible && alive)
        raf = requestAnimationFrame(tick)
    }

    const wake = () => {
      if (raf || !visible || !alive) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    wakeRef.current = wake

    const resize = () => {
      sizeDirty = true
      wake()
    }

    const locate = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect()
      pointer.x = e.clientX - rect.left
      pointer.y = e.clientY - rect.top
    }
    const onMove = (e: PointerEvent) => {
      locate(e)
      pointer.inside = true
      wake()
    }
    const onLeave = () => {
      if (dragging >= 0) return
      pointer.inside = false
      wake()
    }
    const onDown = (e: PointerEvent) => {
      locate(e)
      pointer.inside = true
      keyIndex = -1
      const s = settingsRef.current
      const primary = e.pointerType !== 'mouse' || e.button === 0
      const index = introducing || !primary ? -1 : glyphAt(pointer.x, pointer.y)
      press.x = pointer.x
      press.y = pointer.y
      press.time = performance.now()
      press.index = index
      const pressed = glyphs[index]
      if (s.interactive && pressed) {
        dragging = index
        grab.x = pointer.x - pressed.offset.x
        grab.y = pointer.y - pressed.offset.y
        container.setPointerCapture(e.pointerId)
      }
      wake()
    }
    const onUp = (e: PointerEvent) => {
      if (dragging >= 0) {
        dragging = -1
        if (container.hasPointerCapture(e.pointerId)) container.releasePointerCapture(e.pointerId)
        const rect = container.getBoundingClientRect()
        pointer.inside =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
      }
      const s = settingsRef.current
      // A short press that barely moved is a click: the letter jumps.
      if (
        e.type === 'pointerup' &&
        press.index >= 0 &&
        s.interactive &&
        !s.reduced &&
        performance.now() - press.time < 450
      ) {
        const rect = container.getBoundingClientRect()
        if (Math.hypot(e.clientX - rect.left - press.x, e.clientY - rect.top - press.y) < 6) {
          kick(press.index)
        }
      }
      press.index = -1
      wake()
    }

    const throws = new Map<string, [number, number]>([
      ['ArrowLeft', [-1, 0]],
      ['ArrowRight', [1, 0]],
      ['ArrowUp', [0, -1]],
      ['ArrowDown', [0, 1]],
    ])
    const onKey = (e: KeyboardEvent) => {
      const s = settingsRef.current
      if (!s.interactive || introducing || !glyphs.length) return
      const lastIndex = glyphs.length - 1
      const current = Math.max(0, keyIndex)
      const direction = throws.get(e.key)
      if (e.shiftKey && direction) {
        keyIndex = current
        if (!s.reduced) fling(current, direction[0], direction[1])
      } else if (e.key === 'ArrowRight')
        keyIndex = keyIndex < 0 ? 0 : Math.min(lastIndex, keyIndex + 1)
      else if (e.key === 'ArrowLeft') keyIndex = keyIndex < 0 ? 0 : Math.max(0, keyIndex - 1)
      else if (e.key === 'Home') keyIndex = 0
      else if (e.key === 'End') keyIndex = lastIndex
      else if (e.key === 'Enter' || e.key === ' ') {
        keyIndex = current
        if (!s.reduced) kick(current)
      } else if (e.key === 'Escape' && keyIndex >= 0) keyIndex = -1
      else return
      e.preventDefault()
      pointer.inside = false
      wake()
    }
    const onFocus = () => {
      if (container.matches(':focus-visible') && glyphs.length) keyIndex = 0
      wake()
    }
    const onBlur = () => {
      keyIndex = -1
      wake()
    }

    container.addEventListener('pointermove', onMove, { passive: true })
    container.addEventListener('pointerenter', onMove, { passive: true })
    container.addEventListener('pointerdown', onDown, { passive: true })
    container.addEventListener('pointerup', onUp, { passive: true })
    container.addEventListener('pointercancel', onUp, { passive: true })
    container.addEventListener('pointerleave', onLeave, { passive: true })
    container.addEventListener('keydown', onKey)
    container.addEventListener('focus', onFocus)
    container.addEventListener('blur', onBlur)

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(container)
    // Off screen nothing draws, and an intro waits until it can be seen.
    const intersectionObserver = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting)
      wake()
    })
    intersectionObserver.observe(container)
    // Iris switches themes with data-theme on <html>; letters are re-rendered in the new ink.
    const themeObserver = new MutationObserver(wake)
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'style', 'data-theme'],
    })
    const scheme = window.matchMedia('(prefers-color-scheme: dark)')
    scheme.addEventListener('change', wake)
    document.fonts.ready.then(fontsLoaded, fontsLoaded)

    resize()

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      wakeRef.current = () => {}
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      themeObserver.disconnect()
      scheme.removeEventListener('change', wake)
      container.style.cursor = ''
      container.removeEventListener('pointermove', onMove)
      container.removeEventListener('pointerenter', onMove)
      container.removeEventListener('pointerdown', onDown)
      container.removeEventListener('pointerup', onUp)
      container.removeEventListener('pointercancel', onUp)
      container.removeEventListener('pointerleave', onLeave)
      container.removeEventListener('keydown', onKey)
      container.removeEventListener('focus', onFocus)
      container.removeEventListener('blur', onBlur)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative block h-[2em] w-full touch-pan-y rounded-card font-display text-5xl font-semibold tracking-display text-ink select-none',
        className,
      )}
      style={style}
      {...(interactive
        ? {
            role: 'group',
            tabIndex: 0,
            'aria-roledescription': 'interactive text',
            'aria-label': `${text}. Use the left and right arrow keys to pick a letter, Enter to make it jump, and Shift with an arrow key to throw it.`,
          }
        : { role: 'img', 'aria-label': text })}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 block size-full font-code text-micro font-normal text-[color:var(--tech-text-accent,var(--accent))]"
      />
    </div>
  )
}

export default TechText
