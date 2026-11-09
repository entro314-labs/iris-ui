'use client'

import { useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { cn } from '@/lib/utils'

export type AsciiTextTone = 'accent' | 'ink' | 'series'

export interface AsciiTextProps {
  /** The word or short phrase to draw. */
  text: string
  /** Colours of the characters: the accent, the ink, or the first three chart series. */
  tone?: AsciiTextTone
  /**
   * Height of one character cell in pixels; smaller cells give finer detail. The word fills the
   * box.
   */
  cellSize?: number
  /** Tilts toward the pointer, scrambles characters near it, and sends a ripple on click. */
  interactive?: boolean
  /** Size and layout; the box needs a height (defaults to `h-40`). */
  className?: string
}

/**
 * Token names read at runtime: three glyph colours from the centre outward, and the block under the
 * text.
 */
const tones: Record<
  AsciiTextTone,
  { glyphs: [string, string, string]; block: string; text: string }
> = {
  accent: {
    glyphs: ['--accent-ink', '--accent', '--accent'],
    block: '--accent-tint',
    text: 'text-accent-ink',
  },
  ink: { glyphs: ['--ink', '--ink-2', '--ink-2'], block: '--hover-2', text: 'text-ink' },
  series: {
    glyphs: ['--series-1', '--series-2', '--series-3'],
    block: '--accent-tint',
    text: 'text-series-1',
  },
}

/** Characters from sparse to dense; brighter parts of the text pick denser characters. */
const CHARSET = ' .\'`^",:;Il!i~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$'
const GLYPH_WIDTH = 40
const GLYPH_HEIGHT = 64
const TEXT_PX = 256
const RIPPLES = 4

const VERTEX = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`

/*
 * The text is drawn into a texture on a plane in 3D, tilted and waved, then sampled once per
 * character cell; the brightness of each sample picks a character from the atlas. Hover scrambles
 * cells near the pointer, clicks send rings of random characters, and the intro decodes from noise.
 * Shader constants (wave size, scramble reach, ring width) are tuned by eye and kept as literals.
 */
const FRAGMENT = `#version 300 es
precision highp float;
#define RIPPLES ${RIPPLES}
uniform sampler2D uText;
uniform sampler2D uGlyphs;
uniform vec2 uSize;
uniform vec2 uCell;
uniform float uGlyphCount;
uniform float uTextAspect;
uniform vec2 uTilt;
uniform float uTime;
uniform vec3 uColors[3];
uniform vec4 uBlock;
uniform vec2 uPointer;
uniform float uHover;
uniform vec4 uRipples[RIPPLES];
uniform float uIntro;
uniform float uReady;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec4 scene(vec2 pixel) {
  vec2 ndc = vec2(pixel.x / uSize.x * 2.0 - 1.0, 1.0 - pixel.y / uSize.y * 2.0);
  float tanHalf = 0.41421356;
  vec3 dir = normalize(vec3(ndc.x * tanHalf * uSize.x / uSize.y, ndc.y * tanHalf, -1.0));
  vec3 origin = vec3(0.0, 0.0, 30.0);
  float cx = cos(uTilt.x);
  float sx = sin(uTilt.x);
  float cy = cos(uTilt.y);
  float sy = sin(uTilt.y);
  mat3 rotation = mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx) * mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
  vec3 normal = rotation * vec3(0.0, 0.0, 1.0);
  float facing = dot(dir, normal);
  if (abs(facing) < 0.0001) return vec4(0.0);
  vec3 hit = origin + dir * (-dot(origin, normal) / facing);
  vec3 local = transpose(rotation) * hit;
  // The plane fills the view height or width, whichever the text meets first, with a small margin.
  float viewHeight = 24.8528;
  float planeHeight = min(viewHeight, viewHeight * uSize.x / uSize.y / uTextAspect) * 0.92;
  float planeWidth = planeHeight * uTextAspect;
  float wave = 5.0 * sin(uTime);
  local.x -= sin(wave + local.y) * 0.5;
  local.y -= cos(wave) * 0.15;
  local.xy /= 1.0 + sin(wave + local.x) / 30.0;
  vec2 uv = vec2(local.x / planeWidth + 0.5, 0.5 - local.y / planeHeight);
  float t = sin(uTime);
  float red = texture(uText, uv + cos(t + uv.x) * 0.01).r;
  float green = texture(uText, uv + clamp(tan(uv.x - t * 0.5), -3.0, 3.0) * 0.01).g;
  float blue = texture(uText, uv - cos(t * 3.0 + uv.y) * 0.01).b;
  vec4 base = texture(uText, uv);
  float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  return vec4(red, green, blue, base.a) * inside;
}

void main() {
  vec2 pixel = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 cell = floor(pixel / uCell);
  vec2 local = fract(pixel / uCell);
  vec2 center = (cell + 0.5) * uCell;
  float tick = floor(uTime * 18.0);

  float ring = 0.0;
  vec2 push = vec2(0.0);
  for (int i = 0; i < RIPPLES; i++) {
    vec4 ripple = uRipples[i];
    if (ripple.w <= 0.0) continue;
    float radius = ripple.z * max(uSize.x, uSize.y) * 0.75;
    float gap = abs(distance(center, ripple.xy) - radius);
    float band = max(uCell.y * 3.0, 24.0);
    float strength = (1.0 - smoothstep(0.0, 1.2, ripple.z)) * (1.0 - smoothstep(0.0, band, gap));
    ring = max(ring, strength);
    push += normalize(center - ripple.xy + 0.001) * strength * uCell.y * 1.5;
  }

  vec4 base = scene(center - push);
  float content = step(0.02, base.a);
  float gray = clamp(dot(base.rgb, vec3(0.3, 0.6, 0.1)), 0.0, 1.0);
  float index = content > 0.0 ? max(1.0, floor(gray * (uGlyphCount - 1.0) + 0.5)) : 0.0;
  float randomGlyph = 1.0 + floor(hash(cell * 1.7 + tick * 0.37) * (uGlyphCount - 1.0));

  float reach = uSize.y * 0.18 * 1.1;
  float scramble = uHover * 0.6 * (1.0 - smoothstep(reach * 0.35, reach, distance(center, uPointer)));
  if (content > 0.0 && hash(cell + tick * 7.13) < scramble * 0.8) index = randomGlyph;
  if (hash(cell + tick * 3.1) < ring) index = randomGlyph;
  float decoding = step(hash(cell * 0.37 + 2.1), uIntro);
  if (content > 0.0 && decoding > 0.0) index = randomGlyph;

  float mask = texture(uGlyphs, vec2((index + local.x) / uGlyphCount, local.y)).a;
  float glyphAlpha = mask * max(content * (1.0 - decoding * 0.35), ring * 0.75);

  float spread = length((pixel - uSize * 0.5) / (uSize * 0.5)) * 0.7071;
  vec3 tint = mix(mix(uColors[0], uColors[1], smoothstep(0.0, 0.5, spread)), uColors[2], smoothstep(0.5, 1.0, spread));
  float blockAlpha = base.a * uBlock.a * (1.0 - uIntro);
  vec3 color = tint * glyphAlpha + uBlock.rgb * blockAlpha * (1.0 - glyphAlpha);
  float alpha = glyphAlpha + blockAlpha * (1.0 - glyphAlpha);
  fragColor = vec4(color, alpha) * uReady;
}`

type Rgba = [number, number, number, number]

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader
  gl.deleteShader(shader)
  return null
}

function link(gl: WebGL2RenderingContext): WebGLProgram | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT)
  const program = gl.createProgram()
  if (vertex && fragment) {
    gl.attachShader(program, vertex)
    gl.attachShader(program, fragment)
    gl.bindAttribLocation(program, 0, 'position')
    gl.linkProgram(program)
  }
  if (vertex) gl.deleteShader(vertex)
  if (fragment) gl.deleteShader(fragment)
  if (vertex && fragment && gl.getProgramParameter(program, gl.LINK_STATUS)) return program
  gl.deleteProgram(program)
  return null
}

/**
 * Resolves any CSS colour (tokens are oklch, some with alpha) to 0–1 sRGB channels and alpha
 * through a 1px canvas.
 */
function toRgba(color: string, scratch: CanvasRenderingContext2D): Rgba {
  scratch.clearRect(0, 0, 1, 1)
  // tokens-allow: resets the scratch canvas before parsing a colour
  scratch.fillStyle = '#000'
  scratch.fillStyle = color
  scratch.fillRect(0, 0, 1, 1)
  const [r = 0, g = 0, b = 0, a = 0] = scratch.getImageData(0, 0, 1, 1).data
  return [r / 255, g / 255, b / 255, a / 255]
}

/** The text as a white mask; only brightness and alpha are read by the shader. */
function drawText(text: string, family: string, weight: string): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const font = `${weight} ${TEXT_PX}px ${family}`
  ctx.font = font
  const width = Math.max(TEXT_PX * 0.6, ctx.measureText(text || ' ').width)
  canvas.width = Math.ceil(width + TEXT_PX * 0.3)
  canvas.height = Math.ceil(TEXT_PX * 1.3)
  ctx.font = font
  // tokens-allow: alpha mask texture, only brightness and alpha are read
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2)
  return canvas
}

/** One row of every character in CHARSET, as an alpha mask the shader samples per cell. */
function drawGlyphs(family: string): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  canvas.width = CHARSET.length * GLYPH_WIDTH
  canvas.height = GLYPH_HEIGHT
  ctx.font = `500 ${GLYPH_HEIGHT * 0.74}px ${family}`
  // tokens-allow: alpha mask texture, only alpha is read
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  Array.from(CHARSET).forEach((char, i) => {
    ctx.fillText(char, i * GLYPH_WIDTH + GLYPH_WIDTH / 2, GLYPH_HEIGHT / 2 + GLYPH_HEIGHT * 0.04)
  })
  return canvas
}

const subscribeHydration = () => () => {}

/**
 * A word drawn as moving ASCII art in the code face: the text sits on a gently tilting, waving
 * plane and each character cell picks a denser or sparser character from its brightness. Colours
 * come from the theme tokens and follow theme switches. Without WebGL2, or under reduced motion,
 * the word is shown as still text in the same face and colour.
 */
export function AsciiText({
  text,
  tone = 'accent',
  cellSize = 6,
  interactive = true,
  className,
}: AsciiTextProps) {
  const root = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  // Reduced motion is only known after hydration; the server and first client render both draw the canvas.
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  )
  const reduced = !!useReducedMotion() && hydrated
  const [glFailed, setGlFailed] = useState(false)
  const still = reduced || glFailed

  useEffect(() => {
    const host = root.current
    const canvas = canvasRef.current
    if (still || !host || !canvas) return
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
    })
    const scratch = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const program = gl ? link(gl) : null
    if (!gl || !program || !scratch) {
      setGlFailed(true)
      return
    }

    const buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const textTexture = gl.createTexture()
    const glyphTexture = gl.createTexture()
    const loc = (name: string) => gl.getUniformLocation(program, name)
    const u = {
      text: loc('uText'),
      glyphs: loc('uGlyphs'),
      size: loc('uSize'),
      cell: loc('uCell'),
      glyphCount: loc('uGlyphCount'),
      textAspect: loc('uTextAspect'),
      tilt: loc('uTilt'),
      time: loc('uTime'),
      colors: loc('uColors'),
      block: loc('uBlock'),
      pointer: loc('uPointer'),
      hover: loc('uHover'),
      ripples: loc('uRipples'),
      intro: loc('uIntro'),
      ready: loc('uReady'),
    }

    const upload = (texture: WebGLTexture, source: HTMLCanvasElement, smooth: boolean) => {
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST,
      )
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    }

    const state = {
      ready: false,
      textAspect: 1,
      time: 0,
      tiltX: 0,
      tiltY: 0,
      hover: 0,
      intro: 1,
      pointerX: 0,
      pointerY: 0,
      targetX: 0,
      targetY: 0,
      inside: false,
      visible: false,
      ripples: [] as Array<{ x: number; y: number; age: number }>,
    }
    const rippleData = new Float32Array(RIPPLES * 4)
    const colorData = new Float32Array(9)
    const blockData = new Float32Array(4)

    // The code face and the tone's colours come from the element itself, so they follow the theme.
    const readColors = () => {
      const css = getComputedStyle(host)
      const { glyphs, block } = tones[tone]
      glyphs.forEach((name, i) =>
        colorData.set(toRgba(css.getPropertyValue(name).trim(), scratch).slice(0, 3), i * 3),
      )
      blockData.set(toRgba(css.getPropertyValue(block).trim(), scratch))
    }
    let alive = true
    const build = () => {
      if (!alive) return
      const css = getComputedStyle(host)
      const textCanvas = drawText(text, css.fontFamily, css.fontWeight)
      const glyphCanvas = drawGlyphs(css.fontFamily)
      if (!textCanvas || !glyphCanvas) return
      upload(textTexture, textCanvas, false)
      upload(glyphTexture, glyphCanvas, true)
      state.textAspect = textCanvas.width / textCanvas.height
      state.ready = true
    }
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.round(host.clientWidth * dpr))
      canvas.height = Math.max(1, Math.round(host.clientHeight * dpr))
    }

    let raf = 0
    let last = 0
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = last ? Math.min(0.05, Math.max(0.001, (now - last) / 1000)) : 0.016
      last = now
      state.time += dt
      const dpr = canvas.width / Math.max(1, host.clientWidth)

      // Follows the pointer while inside, otherwise sways on its own; time constants tuned by eye.
      const pointing = interactive && state.inside
      const targetX = pointing ? state.targetY * 0.5 : Math.sin(state.time * 0.55) * 0.12
      const targetY = pointing ? state.targetX * 0.5 : Math.sin(state.time * 0.4 + 1.3) * 0.2
      const follow = 1 - Math.exp(-dt / 0.3)
      state.tiltX += (targetX - state.tiltX) * follow
      state.tiltY += (targetY - state.tiltY) * follow
      state.hover += ((pointing ? 1 : 0) - state.hover) * (1 - Math.exp(-dt / 0.2))
      if (state.ready && state.intro > 0) state.intro = Math.max(0, state.intro - dt / 1.4)

      rippleData.fill(0)
      state.ripples = state.ripples.filter((ripple) => (ripple.age += dt) < 1.3)
      state.ripples.slice(-RIPPLES).forEach((ripple, i) => {
        rippleData.set([ripple.x * dpr, ripple.y * dpr, ripple.age, 1], i * 4)
      })

      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(program)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, textTexture)
      gl.uniform1i(u.text, 0)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, glyphTexture)
      gl.uniform1i(u.glyphs, 1)
      gl.uniform2f(u.size, canvas.width, canvas.height)
      gl.uniform2f(u.cell, cellSize * 0.62 * dpr, cellSize * dpr)
      gl.uniform1f(u.glyphCount, CHARSET.length)
      gl.uniform1f(u.textAspect, state.textAspect)
      gl.uniform2f(u.tilt, state.tiltX, state.tiltY)
      gl.uniform1f(u.time, state.time)
      gl.uniform3fv(u.colors, colorData)
      gl.uniform4fv(u.block, blockData)
      gl.uniform2f(u.pointer, state.pointerX * dpr, state.pointerY * dpr)
      gl.uniform1f(u.hover, state.hover)
      gl.uniform4fv(u.ripples, rippleData)
      gl.uniform1f(u.intro, state.intro)
      gl.uniform1f(u.ready, state.ready ? 1 : 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    // Draws only while on screen and the tab is showing.
    const sync = () => {
      const run = state.visible && document.visibilityState === 'visible'
      if (run && !raf) {
        last = 0
        raf = requestAnimationFrame(frame)
      }
      if (!run && raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const locate = (event: PointerEvent) => {
      const rect = host.getBoundingClientRect()
      state.pointerX = event.clientX - rect.left
      state.pointerY = event.clientY - rect.top
      state.targetX = clamp((state.pointerX / Math.max(1, rect.width)) * 2 - 1, -1, 1)
      state.targetY = clamp((state.pointerY / Math.max(1, rect.height)) * 2 - 1, -1, 1)
    }
    const onMove = (event: PointerEvent) => {
      locate(event)
      state.inside = true
    }
    const onLeave = () => {
      state.inside = false
    }
    const onDown = (event: PointerEvent) => {
      if (!interactive) return
      locate(event)
      state.ripples.push({ x: state.pointerX, y: state.pointerY, age: 0 })
    }

    readColors()
    resize()
    build()
    const fonts = document.fonts
    void fonts.ready.then(build)
    fonts.addEventListener('loadingdone', build)
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host)
    const visibility = new IntersectionObserver(([entry]) => {
      state.visible = !!entry?.isIntersecting
      sync()
    })
    visibility.observe(host)
    const themeObserver = new MutationObserver(readColors)
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'data-accent', 'class'],
    })
    const scheme = matchMedia('(prefers-color-scheme: dark)')
    scheme.addEventListener('change', readColors)
    document.addEventListener('visibilitychange', sync)
    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerdown', onDown)
    host.addEventListener('pointerleave', onLeave)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      raf = 0
      fonts.removeEventListener('loadingdone', build)
      resizeObserver.disconnect()
      visibility.disconnect()
      themeObserver.disconnect()
      scheme.removeEventListener('change', readColors)
      document.removeEventListener('visibilitychange', sync)
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerdown', onDown)
      host.removeEventListener('pointerleave', onLeave)
      gl.deleteTexture(textTexture)
      gl.deleteTexture(glyphTexture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }, [still, text, tone, cellSize, interactive])

  return (
    <div
      ref={root}
      className={cn(
        '[container-type:size] relative h-40 w-full [touch-action:pan-y] overflow-hidden font-code font-semibold select-none',
        className,
      )}
    >
      <span className="sr-only">{text}</span>
      {still ? (
        <div
          aria-hidden="true"
          className={cn(
            'absolute inset-0 grid place-items-center text-[length:38cqh] leading-none whitespace-nowrap',
            tones[tone].text,
          )}
        >
          {text}
        </div>
      ) : (
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block size-full" />
      )}
    </div>
  )
}

export default AsciiText
