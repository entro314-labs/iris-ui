'use client'

import { useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'

import { cn } from '@/lib/utils'

export interface RainGlassProps {
  /** How hard it rains, from 0 (a few drops) to 1 (a downpour). */
  rain?: number
  /** Lets a mouse or pen drag wipe the fog and the drops off the glass. */
  interactive?: boolean
  className?: string
}

/* Tuned by hand. The drop map is drawn at three quarter size, the fog map at half. */
const WATER_SCALE = 0.75
const FOG_SCALE = 0.5
/** The most drops on the pane at once. */
const MAX_DROPS = 140
/** A drop this big (css px) gets heavy enough to run. */
const RUN_AT = 7.5
/** Seconds a wiped patch takes to fog over again, faded in steps of FOG_STEP. */
const FOG_BACK = 9
const FOG_STEP = 0.25
/** How much the fog hides the view, 0 to 1. */
const FOG = 0.62
const WIPE_WIDTH = 64

const VERTEX = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

/*
 * The glass: the view goes soft and pale under the fog and clear where it was wiped. Each drop is a
 * tiny lens showing the view sharp and bent, with a highlight; a fine mist of beads too small to
 * show the view catches the light, and wiping takes it off.
 */
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 o;
uniform sampler2D uScene;
uniform sampler2D uWater;
uniform sampler2D uClear;
uniform vec2 uRes;
uniform vec3 uFog;
uniform float uFogAmount;

vec2 hash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

float mist(vec2 px, out vec2 normal) {
  vec2 cell = floor(px / 7.0);
  if (hash(cell + 7.7).x > 0.55) {
    normal = vec2(0.0);
    return 0.0;
  }
  vec2 h = hash(cell);
  vec2 center = (cell + 0.2 + 0.6 * h) * 7.0;
  float r = 0.6 + 1.7 * pow(hash(cell + 3.1).x, 3.0);
  vec2 d = (px - center) / r;
  normal = d;
  return sqrt(max(0.0, 1.0 - dot(d, d)));
}

vec3 scene(vec2 uv, float lod) {
  return textureLod(uScene, uv, lod).rgb;
}

float shine(vec2 n, float thick) {
  vec3 l = normalize(vec3(-0.45, 0.55, 0.7));
  return pow(max(dot(normalize(vec3(n.x, -n.y, thick + 0.15)), l), 0.0), 36.0);
}

void main() {
  vec2 uv = vUv;
  vec4 w = texture(uWater, uv);
  vec2 n = w.rg * 2.0 - 1.0;
  float thick = w.b;
  float clear = texture(uClear, uv).r;

  vec3 soft = mix(scene(uv, 5.0), uFog, uFogAmount);
  vec3 glass = mix(soft, scene(uv, 0.6), clear);

  vec2 aspect = vec2(uRes.y / uRes.x, 1.0);
  vec2 bent = uv + vec2(-n.x, n.y) * aspect * 0.07 * (0.5 + thick);
  vec3 drop = mix(scene(bent, 0.4), soft, 0.18);
  drop *= mix(0.8, 1.05, smoothstep(0.0, 0.6, thick));
  drop += shine(n, thick) * 0.55;
  float a = smoothstep(0.02, 0.18, thick);
  vec3 col = mix(glass, drop, a);

  vec2 mn;
  float m = mist(vec2(uv.x, 1.0 - uv.y) * uRes, mn) * (1.0 - clear);
  vec3 bead = mix(glass, scene(uv - mn * 0.004, 1.0), 0.5);
  bead = bead * mix(0.92, 1.06, m) + shine(mn, m) * 0.35;
  col = mix(col, bead, smoothstep(0.05, 0.4, m) * (1.0 - a) * 0.75);

  o = vec4(col, 1.0);
}`

interface Drop {
  x: number
  y: number
  r: number
  vy: number
  /** Sideways drift while running, so the path is not a ruler line. */
  drift: number
  /** Distance run since the last trail droplet. */
  trail: number
}

interface Pane {
  resize: (w: number, h: number, cssW: number, cssH: number) => void
  setScene: (scene: HTMLCanvasElement) => void
  setFog: (rgb: [number, number, number]) => void
  upload: (water: HTMLCanvasElement, clear: HTMLCanvasElement) => void
  draw: () => void
  destroy: () => void
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

function texture(gl: WebGL2RenderingContext, unit: number) {
  const tex = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  // A flat normal (data, not a colour) until the first upload.
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([128, 128, 0, 255]),
  )
  return tex
}

/** The WebGL side: one full-screen quad and three textures (view, water, wiped). */
function createPane(gl: WebGL2RenderingContext): Pane | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT)
  const program = gl.createProgram()
  if (!vertex || !fragment || !program) return null
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.bindAttribLocation(program, 0, 'aPos')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  const at = (name: string) => gl.getUniformLocation(program, name)

  const quad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  const sceneTex = texture(gl, 0)
  const waterTex = texture(gl, 1)
  const clearTex = texture(gl, 2)
  gl.useProgram(program)
  gl.uniform1i(at('uScene'), 0)
  gl.uniform1i(at('uWater'), 1)
  gl.uniform1i(at('uClear'), 2)
  gl.uniform1f(at('uFogAmount'), FOG)

  const upload = (unit: number, tex: WebGLTexture | null, source: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
  }

  return {
    resize: (w, h, cssW, cssH) => {
      gl.viewport(0, 0, w, h)
      gl.uniform2f(at('uRes'), cssW, cssH)
    },
    setScene: (scene) => {
      upload(0, sceneTex, scene)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    },
    setFog: (rgb) => gl.uniform3f(at('uFog'), rgb[0], rgb[1], rgb[2]),
    upload: (water, clear) => {
      upload(1, waterTex, water)
      upload(2, clearTex, clear)
    },
    draw: () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4),
    destroy: () => {
      gl.deleteTexture(sceneTex)
      gl.deleteTexture(waterTex)
      gl.deleteTexture(clearTex)
      gl.deleteBuffer(quad)
      gl.deleteProgram(program)
      gl.deleteShader(vertex)
      gl.deleteShader(fragment)
    },
  }
}

/** Parses any CSS colour, oklch included, by painting it into one pixel. */
function toRgb(color: string, probe: CanvasRenderingContext2D): [number, number, number] {
  probe.clearRect(0, 0, 1, 1)
  probe.fillStyle = color
  probe.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0] = probe.getImageData(0, 0, 1, 1).data
  return [r / 255, g / 255, b / 255]
}

/** A small seeded random, so the skyline is the same on every paint. */
function seeded(seed: number) {
  let t = seed
  return () => {
    t = (t + 0x6d_2b_79_f5) | 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4_294_967_296
  }
}

/**
 * The view behind the glass, painted from the theme's tokens: a flat skyline in line tones with lit
 * windows and a few street lights in the accent and series colours. Under the fog they read as soft
 * colour; through a drop they show sharp.
 */
function paintScene(
  target: HTMLCanvasElement,
  width: number,
  height: number,
  tone: CSSStyleDeclaration,
) {
  const ctx = target.getContext('2d')
  if (!ctx) return
  const token = (name: string) => tone.getPropertyValue(name).trim()
  target.width = Math.max(1, Math.round(width))
  target.height = Math.max(1, Math.round(height))
  const random = seeded(7)
  const lights = ['--accent', '--series-2', '--series-3', '--series-4'].map(token)
  ctx.fillStyle = token('--canvas')
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = token('--line-soft')
  ctx.fillRect(0, height * 0.72, width, height * 0.28)
  for (let x = -10; x < width;) {
    const w = 40 + random() * 70
    const top = height * (0.3 + random() * 0.32)
    ctx.globalAlpha = 1
    ctx.fillStyle = token(random() < 0.5 ? '--line-strong' : '--line')
    ctx.fillRect(x, top, w - 6, height * 0.78 - top)
    for (let wy = top + 10; wy < height * 0.74; wy += 14) {
      for (let wx = x + 7; wx < x + w - 14; wx += 11) {
        if (random() > 0.32) continue
        ctx.globalAlpha = 0.55 + random() * 0.4
        ctx.fillStyle = lights[Math.floor(random() * lights.length)] ?? ''
        ctx.fillRect(wx, wy, 5, 7)
      }
    }
    x += w
  }
  for (let i = 0; i < 14; i++) {
    ctx.globalAlpha = 0.18 + random() * 0.2
    ctx.fillStyle = lights[i % lights.length] ?? ''
    ctx.beginPath()
    ctx.arc(random() * width, height * (0.78 + random() * 0.18), 6 + random() * 16, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

/**
 * One drop as a normal map: red and green tilt the surface, blue is how thick the water is. Drawn
 * once, stamped for every drop. These channels are data, not colours.
 */
function dropSprite() {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  const image = ctx.createImageData(size, size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = ((x + 0.5) / size) * 2 - 1
      const dy = ((y + 0.5) / size) * 2 - 1
      const d = Math.hypot(dx, dy)
      const i = (y * size + x) * 4
      image.data[i] = 128 + dx * 127
      image.data[i + 1] = 128 + dy * 127
      image.data[i + 2] = Math.sqrt(Math.max(0, 1 - d * d)) * 255
      image.data[i + 3] = Math.min(1, Math.max(0, (1 - d) / 0.12)) * 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

function rainDrop(width: number, height: number): Drop {
  return {
    x: Math.random() * width,
    y: Math.random() * height * 0.95,
    r: 2.5 + Math.random() ** 2 * 6,
    vy: 0,
    drift: (Math.random() - 0.5) * 0.6,
    trail: 0,
  }
}

/** A running drop takes in whatever it runs into. */
function swallow(d: Drop, drops: Drop[]) {
  for (const other of drops) {
    if (other === d || other.r <= 0) continue
    const reach = (d.r + other.r) * 0.8
    if (
      Math.abs(other.x - d.x) < reach &&
      Math.abs(other.y - d.y) < reach &&
      Math.hypot(other.x - d.x, other.y - d.y) < reach
    ) {
      d.r = Math.min(16, Math.hypot(d.r, other.r * 0.9))
      other.r = 0
    }
  }
}

/**
 * Moves the drops on: heavy ones run, wipe a thin line through the fog, leave a trail and swallow
 * others.
 */
function stepDrops(drops: Drop[], dt: number, height: number, clear: CanvasRenderingContext2D) {
  const fresh: Drop[] = []
  for (const d of drops) {
    if (d.r < RUN_AT) continue
    // Heavier drops run faster; friction makes them stutter.
    const pull = 140 + d.r * 22
    d.vy += (pull - d.vy) * Math.min(1, dt * (Math.random() < 0.06 ? 0.4 : 3))
    const dy = d.vy * dt
    d.y += dy
    d.x += d.drift * dy * 0.25 + (Math.random() - 0.5) * 0.4
    d.trail += dy
    clear.beginPath()
    clear.arc(d.x * FOG_SCALE, d.y * FOG_SCALE, d.r * 0.7 * FOG_SCALE, 0, Math.PI * 2)
    clear.fill()
    if (d.trail > d.r * 3) {
      d.trail = -Math.random() * d.r * 4
      d.r *= 0.985
      fresh.push({
        x: d.x + (Math.random() - 0.5) * 2,
        y: d.y - d.r * 1.2,
        r: d.r * (0.14 + Math.random() * 0.14),
        vy: 0,
        drift: 0,
        trail: 0,
      })
    }
    swallow(d, drops)
    if (d.y - d.r > height) d.r = 0
  }
  return fresh
}

/** Stamps every drop into the water map. */
function paintWater(
  ctx: CanvasRenderingContext2D,
  drops: Drop[],
  sprite: HTMLCanvasElement,
  width: number,
  height: number,
) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = 'rgb(128, 128, 0)' // tokens-allow: a flat normal in the water map, data rather than a colour
  ctx.fillRect(0, 0, width * WATER_SCALE, height * WATER_SCALE)
  ctx.setTransform(WATER_SCALE, 0, 0, WATER_SCALE, 0, 0)
  for (const d of drops) {
    // A running drop pulls into a teardrop.
    const tall = d.vy > 20 ? 1.25 : 1
    ctx.drawImage(sprite, d.x - d.r, d.y - d.r * tall, d.r * 2, d.r * 2 * tall)
  }
}

/**
 * Rain on a fogged window, as a background that fills its positioned parent: drops land, grow,
 * merge and run, each one a small lens on the view behind, and dragging across the glass wipes the
 * fog away until it slowly mists over again. The view and the fog are drawn from the theme's tokens
 * and follow theme changes. WebGL 2 is required; without it nothing is drawn and the parent's own
 * background shows.
 */
export function RainGlass({ rain = 0.6, interactive = true, className }: RainGlassProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion() ?? false

  useEffect(() => {
    const canvas = canvasRef.current
    const root = canvas?.parentElement
    const gl = canvas?.getContext('webgl2', { alpha: false, antialias: false, depth: false })
    const pane = gl ? createPane(gl) : null
    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const sceneCanvas = document.createElement('canvas')
    const waterCanvas = document.createElement('canvas')
    const clearCanvas = document.createElement('canvas')
    const water = waterCanvas.getContext('2d')
    const clear = clearCanvas.getContext('2d')
    if (!canvas || !root || !pane || !probe || !water || !clear) return

    const sprite = dropSprite()
    let drops: Drop[] = []
    let width = 0
    let height = 0
    let raf = 0
    let last = 0
    let spawn = 0
    let fogClock = 0
    let onScreen = true
    let visible = true
    const hand = { down: false, x: 0, y: 0 }

    const render = () => {
      paintWater(water, drops, sprite, width, height)
      pane.upload(waterCanvas, clearCanvas)
      pane.draw()
    }

    // The view and the fog come from the tokens, so a theme change repaints both.
    const paintTones = () => {
      const tone = getComputedStyle(canvas)
      pane.setFog(toRgb(tone.getPropertyValue('--rain-glass-fog').trim(), probe))
      paintScene(sceneCanvas, width, height, tone)
      pane.setScene(sceneCanvas)
    }

    const build = () => {
      const rect = root.getBoundingClientRect()
      const resized = Math.abs(rect.width - width) > 1 || Math.abs(rect.height - height) > 1
      width = rect.width
      height = rect.height
      if (width < 2 || height < 2) return
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      pane.resize(canvas.width, canvas.height, width, height)
      waterCanvas.width = Math.round(width * WATER_SCALE)
      waterCanvas.height = Math.round(height * WATER_SCALE)
      clearCanvas.width = Math.round(width * FOG_SCALE)
      clearCanvas.height = Math.round(height * FOG_SCALE)
      clear.fillStyle = 'black'
      clear.fillRect(0, 0, clearCanvas.width, clearCanvas.height)
      // Running drops clear the fog in white.
      clear.fillStyle = 'white'
      if (resized || drops.length === 0) {
        // Start with drops already on the glass, none yet heavy enough to run.
        drops = Array.from({ length: Math.round(20 + rain * 40) }, () => {
          const d = rainDrop(width, height)
          d.r = Math.min(d.r, RUN_AT - 0.5)
          return d
        })
      }
      paintTones()
      render()
      canvas.dataset.ready = 'true'
    }

    const frame = (now: number) => {
      raf = 0
      if (!visible) return
      const dt = Math.min((now - (last || now - 16)) / 1000, 1 / 20)
      last = now
      // New drops land; once the glass is full, they land on others and make them heavy.
      spawn += dt * (4 + rain * 22)
      while (spawn > 1) {
        spawn -= 1
        if (drops.length < MAX_DROPS) drops.push(rainDrop(width, height))
        else {
          const d = drops[Math.floor(Math.random() * drops.length)]
          if (d) d.r = Math.min(14, d.r + 1.2)
        }
      }
      const fresh = stepDrops(drops, dt, height, clear)
      drops = drops.filter((d) => d.r > 0.6).concat(fresh)
      // Wiped glass fogs over again, in steps, so the 8-bit fog map keeps fading instead of
      // sticking at a faint grey.
      fogClock += dt
      if (fogClock > FOG_STEP) {
        clear.fillStyle = `rgba(0, 0, 0, ${(fogClock / FOG_BACK) * 2.4})` // tokens-allow: fog map alpha, data rather than a colour
        clear.fillRect(0, 0, clearCanvas.width, clearCanvas.height)
        clear.fillStyle = 'white'
        fogClock = 0
      }
      render()
      raf = requestAnimationFrame(frame)
    }
    // Reduced motion keeps a still frame: the settled drops, redrawn only when the glass is wiped.
    const start = () => {
      visible = onScreen && document.visibilityState === 'visible'
      if (!raf && visible && !reduced) {
        last = 0
        raf = requestAnimationFrame(frame)
      }
    }

    build()
    start()

    const sized = new ResizeObserver(build)
    sized.observe(root)
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? true
      start()
    })
    seen.observe(root)
    document.addEventListener('visibilitychange', start)
    // Iris switches themes with data-theme on <html>; the system scheme covers pages that follow it.
    const retone = () => {
      if (width < 2 || height < 2) return
      paintTones()
      render()
    }
    const themed = new MutationObserver(retone)
    themed.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class', 'style'],
    })
    const scheme = window.matchMedia('(prefers-color-scheme: dark)')
    scheme.addEventListener('change', retone)

    // Dragging wipes the glass like the side of a hand: the fog and the drops under it go.
    const wipe = (x: number, y: number) => {
      clear.strokeStyle = 'white'
      clear.lineCap = 'round'
      clear.lineWidth = WIPE_WIDTH * FOG_SCALE
      clear.filter = 'blur(3px)'
      clear.beginPath()
      clear.moveTo(hand.x * FOG_SCALE, hand.y * FOG_SCALE)
      clear.lineTo(x * FOG_SCALE, y * FOG_SCALE)
      clear.stroke()
      clear.filter = 'none'
      for (const d of drops) {
        if (Math.hypot(d.x - x, d.y - y) < WIPE_WIDTH / 2 + d.r * 0.5) d.r = 0
      }
      hand.x = x
      hand.y = y
      if (!raf) render()
    }
    const local = (event: PointerEvent) => {
      const rect = root.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }
    // Touch is left to scrolling: the parent's touch-action is not ours to change.
    const onDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || event.button !== 0) return
      if (
        event.target instanceof Element &&
        event.target.closest('a, button, input, textarea, select, label')
      )
        return
      const p = local(event)
      hand.down = true
      hand.x = p.x
      hand.y = p.y
      wipe(p.x, p.y)
    }
    const onMove = (event: PointerEvent) => {
      if (!hand.down) return
      const p = local(event)
      wipe(p.x, p.y)
    }
    const onUp = () => {
      hand.down = false
    }
    if (interactive) {
      root.addEventListener('pointerdown', onDown)
      root.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', onUp)
      window.addEventListener('pointercancel', onUp)
    }

    return () => {
      cancelAnimationFrame(raf)
      sized.disconnect()
      seen.disconnect()
      themed.disconnect()
      scheme.removeEventListener('change', retone)
      document.removeEventListener('visibilitychange', start)
      root.removeEventListener('pointerdown', onDown)
      root.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      pane.destroy()
    }
  }, [rain, interactive, reduced])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-ready="false"
      className={cn(
        'pointer-events-none absolute inset-0 block size-full opacity-0 transition-opacity duration-considered ease-standard data-[ready=true]:opacity-100',
        '[--rain-glass-fog:var(--page)]',
        className,
      )}
    />
  )
}

export default RainGlass
