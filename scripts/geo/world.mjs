#!/usr/bin/env node
/**
 * Generates src/registry/components/choropleth-map/world.ts: one SVG path per country, projected
 * once here so the map ships as plain path data and needs no projection code or fetch at runtime.
 *
 * Input: scripts/geo/countries-110m.json, a TopoJSON topology of country outlines at 1:110m (see
 * LICENSE), and scripts/geo/alpha2.json, which keys each shape (its ISO 3166-1 numeric `id`, or its
 * name when it has none) to the ISO 3166-1 alpha-2 code analytics data uses. Shapes with no alpha-2
 * code are drawn but carry no data; Antarctica is left out.
 *
 * Projection: Equal Earth, centred on the prime meridian. Rings that cross ±180° are split there,
 * so the line is the map's edge. Coordinates are rounded to 0.1 of a 1000-unit-wide map and written
 * as relative steps.
 *
 * Usage: node scripts/geo/world.mjs
 */
import fs from 'node:fs'

const topology = JSON.parse(fs.readFileSync('scripts/geo/countries-110m.json', 'utf8'))
const alpha2 = JSON.parse(fs.readFileSync('scripts/geo/alpha2.json', 'utf8'))
const OUT = 'src/registry/components/choropleth-map/world.ts'

// Equal Earth: an equal-area pseudocylindrical projection, as polynomial coefficients.
const A1 = 1.340264,
  A2 = -0.081106,
  A3 = 0.000893,
  A4 = 0.003796,
  M = Math.sqrt(3) / 2
function equalEarth(lambda, phi) {
  const theta = Math.asin(M * Math.sin(phi)),
    t2 = theta * theta,
    t6 = t2 * t2 * t2
  return [
    (lambda * Math.cos(theta)) / (M * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))),
    theta * (A1 + A2 * t2 + t6 * (A3 + A4 * t2)),
  ]
}
const X_MAX = equalEarth(Math.PI, 0)[0]
const WIDTH = 1000,
  SCALE = WIDTH / (2 * X_MAX)
const RAD = Math.PI / 180
const project = ([lon, lat]) => {
  const [x, y] = equalEarth(lon * RAD, lat * RAD)
  return [(x + X_MAX) * SCALE, -y * SCALE]
}

// Arcs are delta-encoded and quantized; decode each to absolute longitude and latitude.
const { scale, translate } = topology.transform
const arcs = topology.arcs.map((arc) => {
  let x = 0,
    y = 0
  return arc.map(([dx, dy]) => {
    x += dx
    y += dy
    return [x * scale[0] + translate[0], y * scale[1] + translate[1]]
  })
})
/** A ring is a run of arcs; a negative index is the arc reversed. Shared end points appear once. */
function ring(indices) {
  const points = []
  for (const index of indices) {
    const arc = index < 0 ? arcs[~index].toReversed() : arcs[index]
    points.push(...(points.length ? arc.slice(1) : arc))
  }
  return points
}

/**
 * The topology joins shapes cut at ±180° (Russia's far east, Fiji), so a ring can jump from one
 * edge to the other. Such a ring is drawn twice: once unwrapped east of the line and clipped to it,
 * once unwrapped west and clipped to it. Clipping is Sutherland–Hodgman against one meridian.
 */
function clipToMeridian(points, edge) {
  const inside = edge > 0 ? (p) => p[0] <= edge : (p) => p[0] >= edge
  const cross = (a, b) => {
    const t = (edge - a[0]) / (b[0] - a[0])
    return [edge, a[1] + t * (b[1] - a[1])]
  }
  const out = []
  for (let at = 0; at < points.length; at++) {
    const current = points[at],
      previous = points.at(at - 1)
    if (inside(current)) {
      if (!inside(previous)) out.push(cross(previous, current))
      out.push(current)
    } else if (inside(previous)) out.push(cross(previous, current))
  }
  return out
}
function splitAtAntimeridian(points) {
  const jumps = points.some((point, at) => at && Math.abs(point[0] - points[at - 1][0]) > 180)
  if (!jumps) return [points]
  const east = points.map(([lon, lat]) => [lon < 0 ? lon + 360 : lon, lat])
  const west = points.map(([lon, lat]) => [lon > 0 ? lon - 360 : lon, lat])
  return [clipToMeridian(east, 180), clipToMeridian(west, -180)].filter((part) => part.length > 2)
}

let top = Infinity,
  bottom = -Infinity
const projected = []
for (const geometry of topology.objects.countries.geometries) {
  const name = geometry.properties?.name ?? ''
  if (name === 'Antarctica') continue
  const key = geometry.id ?? name
  const polygons = geometry.type === 'Polygon' ? [geometry.arcs] : geometry.arcs
  const rings = polygons.flatMap((polygon) =>
    polygon
      .flatMap((indices) => splitAtAntimeridian(ring(indices)))
      .map((points) =>
        points.map((point) => {
          const [x, y] = project(point)
          top = Math.min(top, y)
          bottom = Math.max(bottom, y)
          return [x, y]
        }),
      ),
  )
  projected.push({ id: alpha2[key] ?? null, name, rings })
}

// Points are rounded to 0.1 with the map's top edge at y = 0, then written as steps from the point
// before (relative commands), which keeps the paths short. Steps between rounded points add up
// exactly, so no error builds along a ring.
const tenth = (value) => Math.round(value * 10)
const text = (value) => {
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  const whole = Math.floor(abs / 10),
    tenths = abs % 10
  return `${sign}${whole || !tenths ? whole : ''}${tenths ? `.${tenths}` : ''}`
}
const shifted = projected.map(({ id, name, rings }) => {
  let d = ''
  for (const points of rings) {
    const grid = []
    for (const [x, y] of points) {
      const next = [tenth(x), tenth(y - top)]
      const prev = grid.at(-1)
      if (!prev || prev[0] !== next[0] || prev[1] !== next[1]) grid.push(next)
    }
    if (grid.length < 3) continue
    d += `M${text(grid[0][0])} ${text(grid[0][1])}`
    // One l, then pairs: a lineto repeats until the next command. A minus sign separates numbers.
    const join = (part) => (part.startsWith('-') ? part : ` ${part}`)
    for (let at = 1; at < grid.length; at++) {
      const dx = text(grid[at][0] - grid[at - 1][0]),
        dy = text(grid[at][1] - grid[at - 1][1])
      d += `${at === 1 ? `l${dx}` : join(dx)}${join(dy)}`
    }
    d += 'z'
  }
  return { id, name, d }
})
const height = Math.ceil(bottom - top)

const body = `// Generated by scripts/geo/world.mjs from the country outlines in scripts/geo (see LICENSE). Do not edit.

/** A country outline: its ISO 3166-1 alpha-2 code (null for a shape without one), its English name, and its path. */
export interface WorldShape {
  id: string | null
  name: string
  d: string
}

/** The map's size in path units. */
export const WORLD_WIDTH = ${WIDTH}
export const WORLD_HEIGHT = ${height}

export const WORLD_SHAPES: WorldShape[] = ${JSON.stringify(shifted)}
`
fs.writeFileSync(OUT, body)
console.log(
  `${shifted.length} shapes, ${WIDTH}×${height}, ${(body.length / 1024).toFixed(1)} KiB → ${OUT}`,
)
