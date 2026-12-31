import * as THREE from 'three'
import type { Expression } from '../book3d/story/types'
import type { Eyes, FullSpec, Mouth, Nose, Tilak } from './spec'

const hex = (c: THREE.Color) => `#${c.getHexString()}`
/** iris gradient stops from one base colour: near-black top → base → warm, light bottom */
function irisStops(base: string) {
  const b = new THREE.Color(base)
  return [
    hex(b.clone().multiplyScalar(0.25)),
    hex(b.clone().multiplyScalar(0.75)),
    hex(b.clone().lerp(new THREE.Color('#d08a3a'), 0.55)),
    hex(b.clone().lerp(new THREE.Color('#f0b860'), 0.7)),
  ]
}

/**
 * The face is drawn in 2D (like an anime/manga face) and projected onto the
 * head as a decal. Drawn features read far better than modelled ones at this
 * level of detail, and swapping two textures gives a cheap blink.
 *
 * Canvas space ↔ head space: the decal covers DECAL_SIZE metres, centred
 * DECAL_Y below the head origin. X(), Y() convert metres → pixels.
 */
export const DECAL_SIZE = 0.22
export const DECAL_Y = -0.01
const S = 512
const X = (x: number) => S / 2 + (x / DECAL_SIZE) * S
const Y = (y: number) => (S * (DECAL_SIZE / 2 + DECAL_Y - y)) / DECAL_SIZE

const INK = '#1d120c'

/**
 * What an expression changes, on top of the character's own face.
 * Brow offsets in head metres (+ = up); lids multiply the eye opening.
 */
interface Mood {
  browIn: number
  browPeak: number
  browTail: number
  top: number
  bot: number
  iris: number
  mouth?: 'smile' | 'sad' | 'open' | 'grin' | 'snarl'
  tears?: boolean
  blush?: number
}
const PLAIN: Mood = { browIn: 0, browPeak: 0, browTail: 0, top: 1, bot: 1, iris: 1 }
const MOODS: Record<Expression, Mood> = {
  neutral: PLAIN,
  smile: { ...PLAIN, browPeak: 0.002, mouth: 'smile' },
  shy: { ...PLAIN, browIn: 0.004, top: 0.72, mouth: 'smile', blush: 0.3 },
  love: { ...PLAIN, browPeak: 0.003, top: 0.8, bot: 0.8, mouth: 'smile', blush: 0.22 },
  laugh: { ...PLAIN, browPeak: 0.004, top: 0.7, bot: 0.6, mouth: 'grin', blush: 0.12 },
  surprised: { ...PLAIN, browIn: 0.008, browPeak: 0.008, browTail: 0.006, top: 1.22, bot: 1.12, iris: 0.8, mouth: 'open' },
  sad: { ...PLAIN, browIn: 0.01, browPeak: 0.001, browTail: -0.006, top: 0.78, mouth: 'sad' },
  cry: { ...PLAIN, browIn: 0.013, browPeak: 0.001, browTail: -0.008, top: 0.7, bot: 0.85, mouth: 'sad', tears: true },
  angry: { ...PLAIN, browIn: -0.011, browPeak: 0, browTail: 0.006, top: 0.82, bot: 0.85, iris: 0.86, mouth: 'snarl' },
}

/** eye shape per style, in head metres; iris radii in pixels */
const EYE: Record<Eyes, { inner: [number, number]; outer: [number, number]; top: number; bot: number; iris: [number, number]; flick: number }> = {
  calm: { inner: [0.016, -0.004], outer: [0.062, 0.007], top: 0.024, bot: -0.019, iris: [24, 31], flick: 10 },
  sharp: { inner: [0.016, -0.003], outer: [0.063, 0.015], top: 0.021, bot: -0.015, iris: [22, 28], flick: 16 },
  gentle: { inner: [0.017, -0.006], outer: [0.062, 0.004], top: 0.029, bot: -0.022, iris: [26, 33], flick: 12 },
  fierce: { inner: [0.017, 0.001], outer: [0.064, 0.017], top: 0.018, bot: -0.012, iris: [17, 21], flick: 18 },
  old: { inner: [0.017, -0.004], outer: [0.06, 0.002], top: 0.018, bot: -0.017, iris: [21, 25], flick: 4 },
  vanara: { inner: [0.019, -0.002], outer: [0.059, 0.004], top: 0.026, bot: -0.024, iris: [25, 30], flick: 6 },
  intense: { inner: [0.015, -0.003], outer: [0.064, 0.006], top: 0.026, bot: -0.021, iris: [20, 22], flick: 7 },
  soft: { inner: [0.017, -0.001], outer: [0.066, -0.002], top: 0.017, bot: -0.017, iris: [22, 27], flick: 5 },
  bright: { inner: [0.018, -0.005], outer: [0.06, 0.006], top: 0.03, bot: -0.021, iris: [26, 32], flick: 9 },
}

function eye(ctx: CanvasRenderingContext2D, side: -1 | 1, closed: boolean, iris: string[], style: Eyes, mood: Mood) {
  // side: -1 = his right eye (viewer's left), 1 = his left eye
  const base = EYE[style]
  const e = { ...base, top: base.top * mood.top, bot: base.bot * mood.bot, iris: base.iris.map((r) => r * mood.iris) as [number, number] }
  const inner = { x: X(side * e.inner[0]), y: Y(e.inner[1]) }
  const outer = { x: X(side * e.outer[0]), y: Y(e.outer[1]) }
  const midX = (inner.x + outer.x) / 2
  const topY = Y(e.top)
  const botY = Y(e.bot)

  const upper = new Path2D()
  upper.moveTo(inner.x, inner.y)
  upper.bezierCurveTo(inner.x + (midX - inner.x) * 0.4, topY, midX + (outer.x - midX) * 0.5, topY, outer.x, outer.y)

  if (closed) {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.strokeStyle = INK
    ctx.lineWidth = 6
    const lid = new Path2D()
    lid.moveTo(inner.x, inner.y + 2)
    lid.quadraticCurveTo(midX, Y(e.inner[1] - 0.004), outer.x + side * 6, outer.y)
    ctx.stroke(lid)
    if (style === 'gentle') lashes(ctx, side, outer, midX, topY + 14)
    ctx.restore()
    return
  }

  // sclera, clipped to the almond
  const almond = new Path2D()
  almond.moveTo(inner.x, inner.y)
  almond.bezierCurveTo(inner.x + (midX - inner.x) * 0.4, topY, midX + (outer.x - midX) * 0.5, topY, outer.x, outer.y)
  almond.bezierCurveTo(midX + (outer.x - midX) * 0.4, botY, inner.x + (midX - inner.x) * 0.3, botY, inner.x, inner.y)
  ctx.save()
  ctx.clip(almond)
  ctx.fillStyle = style === 'fierce' ? '#f3e6d6' : '#f7efe8'
  ctx.fill(almond)

  // iris + pupil: a tall anime oval, dark on top, warm amber at the bottom
  const ix = midX - side * 3
  const iy = (topY + botY) / 2 + 2
  const [rx, ry] = e.iris
  const g = ctx.createLinearGradient(0, iy - ry, 0, iy + ry)
  g.addColorStop(0, iris[0])
  g.addColorStop(0.45, iris[1])
  g.addColorStop(0.8, iris[2])
  g.addColorStop(1, iris[3])
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.ellipse(ix, iy, rx, ry, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#1a0c05'
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.fillStyle = '#0e0603'
  ctx.beginPath()
  ctx.ellipse(ix, iy - 2, rx * 0.38, ry * 0.42, 0, 0, Math.PI * 2)
  ctx.fill()
  // upper-lid shadow on the eyeball
  const sh = ctx.createLinearGradient(0, topY, 0, topY + 22)
  sh.addColorStop(0, 'rgba(70,35,20,0.55)')
  sh.addColorStop(1, 'rgba(70,35,20,0)')
  ctx.fillStyle = sh
  ctx.fillRect(inner.x - 30 * side - 40, topY - 10, 180, 40)
  // highlights
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.ellipse(ix + side * rx * 0.33, iy - ry * 0.4, rx * 0.3, ry * 0.3, side * 0.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 0.7
  ctx.beginPath()
  ctx.arc(ix - side * rx * 0.33, iy + ry * 0.45, 3.5, 0, Math.PI * 2)
  ctx.fill()
  if (style === 'gentle') {
    // an extra sparkle: softer, dreamier eyes
    ctx.globalAlpha = 0.85
    ctx.beginPath()
    ctx.arc(ix + side * rx * 0.05, iy + ry * 0.15, 2.6, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // lash line: thick, heavier toward the outer corner
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = INK
  ctx.lineWidth = style === 'old' ? 5.5 : 7.5
  ctx.stroke(upper)
  ctx.lineWidth = style === 'gentle' ? 9 : 10
  ctx.beginPath()
  ctx.moveTo(midX + (outer.x - midX) * 0.3, topY + 4)
  ctx.quadraticCurveTo(outer.x - side * 4, topY + 5, outer.x + side * e.flick, outer.y - e.flick * 0.6)
  ctx.stroke()
  if (style === 'gentle') lashes(ctx, side, outer, midX, topY)
  // crease above the lid (a heavy, drooping lid for the old)
  ctx.strokeStyle = style === 'old' ? 'rgba(110,60,40,0.7)' : 'rgba(110,60,40,0.5)'
  ctx.lineWidth = style === 'old' ? 3 : 2.5
  ctx.beginPath()
  ctx.moveTo(inner.x + side * 14, Y(e.top + 0.004))
  ctx.quadraticCurveTo(midX, Y(e.top + (style === 'old' ? 0.006 : 0.01)), outer.x + side * (style === 'old' ? 6 : -4), Y(e.outer[1] + 0.013))
  ctx.stroke()
  // soft lower lid
  ctx.strokeStyle = 'rgba(95,50,32,0.55)'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(midX + side * 4, botY + 2)
  ctx.quadraticCurveTo(midX + side * 24, botY, outer.x - side * 2, outer.y + 6)
  ctx.stroke()
  if (style === 'gentle') {
    // a few lower lashes
    ctx.lineWidth = 1.8
    for (let k = 0; k < 3; k++) {
      const x = midX + side * (10 + k * 9)
      ctx.beginPath()
      ctx.moveTo(x, botY + 1 - k)
      ctx.lineTo(x + side * 3, botY + 7 - k)
      ctx.stroke()
    }
  }
  ctx.restore()
}

/** separate upper lashes flicking out past the outer corner */
function lashes(ctx: CanvasRenderingContext2D, side: -1 | 1, outer: { x: number; y: number }, midX: number, topY: number) {
  ctx.save()
  ctx.strokeStyle = INK
  ctx.lineCap = 'round'
  ctx.lineWidth = 3.4
  for (let k = 0; k < 3; k++) {
    const x = midX + (outer.x - midX) * (0.45 + k * 0.25)
    const y = topY + 3 + k * 4
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + side * 6, y - 8, x + side * 13, y - 12 + k * 2)
    ctx.stroke()
  }
  ctx.restore()
}

/** brow line per eye style: [inner, peak, tail] heights and thickness */
const BROW: Record<Eyes, { a: number; peak: number; tail: number; thick: number }> = {
  calm: { a: 0.04, peak: 0.05, tail: 0.041, thick: 1 },
  sharp: { a: 0.038, peak: 0.051, tail: 0.052, thick: 1 },
  gentle: { a: 0.043, peak: 0.056, tail: 0.046, thick: 0.62 },
  fierce: { a: 0.031, peak: 0.048, tail: 0.058, thick: 1.15 },
  old: { a: 0.041, peak: 0.049, tail: 0.037, thick: 1.25 },
  vanara: { a: 0.042, peak: 0.05, tail: 0.046, thick: 1.6 },
  intense: { a: 0.036, peak: 0.046, tail: 0.043, thick: 1.35 },
  soft: { a: 0.043, peak: 0.046, tail: 0.033, thick: 0.95 },
  bright: { a: 0.045, peak: 0.056, tail: 0.048, thick: 0.85 },
}

function brow(ctx: CanvasRenderingContext2D, side: -1 | 1, weight: number, style: Eyes, colour: string, mood: Mood) {
  const o = BROW[style]
  const b = { ...o, a: o.a + mood.browIn, peak: o.peak + mood.browPeak, tail: o.tail + mood.browTail }
  const a = { x: X(side * 0.012), y: Y(b.a) }
  const peak = { x: X(side * 0.048), y: Y(b.peak) }
  const tail = { x: X(side * 0.07), y: Y(b.tail) }
  ctx.save()
  // weight thickens the brow around its own centre line
  const cy = peak.y
  ctx.translate(0, cy)
  ctx.scale(1, weight * b.thick)
  ctx.translate(0, -cy)
  ctx.fillStyle = colour
  ctx.beginPath()
  ctx.moveTo(a.x, a.y + 7)
  ctx.quadraticCurveTo(a.x + side * 4, a.y - 8, peak.x - side * 18, peak.y - 5)
  ctx.quadraticCurveTo(peak.x, peak.y - 7, tail.x, tail.y)
  ctx.quadraticCurveTo(peak.x, peak.y + 2, peak.x - side * 20, peak.y + 6)
  ctx.quadraticCurveTo(a.x + side * 10, a.y + 9, a.x, a.y + 7)
  ctx.fill()
  if (style === 'old') {
    // bushy: a few stray hairs off the top edge
    ctx.strokeStyle = colour
    ctx.lineWidth = 2
    for (let k = 0; k < 6; k++) {
      const x = a.x + (tail.x - a.x) * (0.15 + k * 0.14)
      ctx.beginPath()
      ctx.moveTo(x, peak.y - 2)
      ctx.lineTo(x + side * 7, peak.y - 9)
      ctx.stroke()
    }
  }
  ctx.restore()
}

/** mouths that only an expression can ask for */
function moodMouth(ctx: CanvasRenderingContext2D, kind: 'sad' | 'open' | 'grin', lips: boolean) {
  ctx.save()
  ctx.lineCap = 'round'
  const red = lips ? '#b8323f' : '#8a4334'
  if (kind === 'sad') {
    // corners pulled down, lower lip pushed up
    if (lips) {
      ctx.fillStyle = '#c2414c'
      ctx.beginPath()
      ctx.moveTo(X(-0.019), Y(-0.088))
      ctx.quadraticCurveTo(X(-0.008), Y(-0.073), X(0), Y(-0.076))
      ctx.quadraticCurveTo(X(0.008), Y(-0.073), X(0.019), Y(-0.088))
      ctx.quadraticCurveTo(X(0), Y(-0.099), X(-0.019), Y(-0.088))
      ctx.fill()
    }
    ctx.strokeStyle = lips ? '#7a1f27' : '#6e2f24'
    ctx.lineWidth = 3.6
    ctx.beginPath()
    ctx.moveTo(X(-0.02), Y(-0.089))
    ctx.bezierCurveTo(X(-0.009), Y(-0.078), X(0.009), Y(-0.078), X(0.02), Y(-0.089))
    ctx.stroke()
    ctx.strokeStyle = 'rgba(123,53,40,0.45)'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(X(-0.008), Y(-0.099))
    ctx.quadraticCurveTo(X(0), Y(-0.095), X(0.008), Y(-0.099))
    ctx.stroke()
  } else if (kind === 'open') {
    ctx.fillStyle = '#5a1c18'
    ctx.strokeStyle = red
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.ellipse(X(0), Y(-0.086), 17, 20, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
  } else {
    // an open, happy smile with the upper teeth showing
    const m = new Path2D()
    m.moveTo(X(-0.027), Y(-0.074))
    m.quadraticCurveTo(X(0), Y(-0.081), X(0.027), Y(-0.074))
    m.quadraticCurveTo(X(0.02), Y(-0.101), X(0), Y(-0.101))
    m.quadraticCurveTo(X(-0.02), Y(-0.101), X(-0.027), Y(-0.074))
    ctx.fillStyle = '#6a211c'
    ctx.fill(m)
    ctx.save()
    ctx.clip(m)
    ctx.fillStyle = '#fbf6ee'
    ctx.fillRect(X(-0.03), Y(-0.07), X(0.03) - X(-0.03), Y(-0.085) - Y(-0.07))
    ctx.restore()
    ctx.strokeStyle = red
    ctx.lineWidth = 3.6
    ctx.stroke(m)
  }
  ctx.restore()
}

/** wet lower lids and a tear track down each cheek */
function tears(ctx: CanvasRenderingContext2D) {
  ctx.save()
  ctx.lineCap = 'round'
  for (const s of [-1, 1]) {
    ctx.strokeStyle = 'rgba(225,242,255,0.9)'
    ctx.lineWidth = 3.4
    ctx.beginPath()
    ctx.moveTo(X(s * 0.028), Y(-0.02))
    ctx.quadraticCurveTo(X(s * 0.04), Y(-0.025), X(s * 0.052), Y(-0.017))
    ctx.stroke()
    const g = ctx.createLinearGradient(0, Y(-0.022), 0, Y(-0.082))
    g.addColorStop(0, 'rgba(205,232,252,0.55)')
    g.addColorStop(1, 'rgba(225,243,255,0.95)')
    ctx.strokeStyle = g
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(X(s * 0.043), Y(-0.024))
    ctx.quadraticCurveTo(X(s * 0.05), Y(-0.05), X(s * 0.046), Y(-0.076))
    ctx.stroke()
    ctx.fillStyle = 'rgba(235,247,255,0.95)'
    ctx.beginPath()
    ctx.ellipse(X(s * 0.046), Y(-0.08), 5, 7.5, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function nose(ctx: CanvasRenderingContext2D, kind: Nose) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.strokeStyle = 'rgba(140,70,45,0.75)'
  ctx.lineWidth = 3.4
  const line = (w: number, ...p: [number, number][]) => {
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(X(p[0][0]), Y(p[0][1]))
    ctx.quadraticCurveTo(X(p[1][0]), Y(p[1][1]), X(p[2][0]), Y(p[2][1]))
    ctx.stroke()
  }
  if (kind === 'straight') {
    // anime-style: just a small shadow tick under the tip
    line(3.4, [0.002, -0.04], [0.008, -0.046], [0.011, -0.05])
  } else {
    const wide = kind === 'broad' ? 0.0165 : kind === 'strong' ? 0.013 : 0.011
    const tip = kind === 'hooked' ? -0.057 : -0.052
    // nostril wings and the underside of the tip
    for (const s of [-1, 1]) line(3.2, [s * wide * 0.85, tip + 0.009], [s * wide * 1.25, tip + 0.001], [s * wide * 0.7, tip - 0.001])
    line(3, [-wide * 0.45, tip - 0.002], [0, tip - (kind === 'hooked' ? 0.007 : 0.003)], [wide * 0.45, tip - 0.002])
    // bridge: a shadow down one side
    ctx.strokeStyle = 'rgba(140,70,45,0.42)'
    if (kind === 'hooked') line(3, [0.007, 0.012], [0.015, -0.015], [0.008, -0.042])
    else line(3, [0.008, 0.01], [0.0065, -0.015], [0.009, -0.038])
  }
  ctx.restore()
}

/** beard shadow: jaw, chin and upper lip */
function stubble(ctx: CanvasRenderingContext2D) {
  ctx.save()
  let seed = 7
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 1500; i++) {
    const x = (r() - 0.5) * 0.17
    const y = -0.055 - r() * 0.06
    const jaw = Math.abs(x) > 0.05 || y < -0.1 || (y > -0.074 && Math.abs(x) < 0.032)
    if (!jaw || y > -0.045 - (0.085 - Math.abs(x)) * 0.2) continue
    ctx.fillStyle = `rgba(60,36,26,${0.18 + r() * 0.25})`
    ctx.fillRect(X(x), Y(y), 1.8, 3.4)
  }
  ctx.restore()
}

function mouth(ctx: CanvasRenderingContext2D, kind: Mouth) {
  ctx.save()
  ctx.lineCap = 'round'
  const shade = (alpha: number, w: number) => {
    const lip = ctx.createRadialGradient(X(0), Y(-0.085), 2, X(0), Y(-0.085), w)
    lip.addColorStop(0, `rgba(196,98,84,${alpha})`)
    lip.addColorStop(1, 'rgba(196,98,84,0)')
    ctx.fillStyle = lip
    ctx.beginPath()
    ctx.ellipse(X(0), Y(-0.086), w, 11, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  switch (kind) {
    case 'smile':
      shade(0.65, 34)
      ctx.strokeStyle = '#7b3528'
      ctx.lineWidth = 3.6
      ctx.beginPath()
      ctx.moveTo(X(-0.024), Y(-0.076))
      ctx.bezierCurveTo(X(-0.01), Y(-0.081), X(0.01), Y(-0.081), X(0.024), Y(-0.076))
      ctx.stroke()
      ctx.strokeStyle = 'rgba(123,53,40,0.35)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(X(-0.009), Y(-0.094))
      ctx.quadraticCurveTo(X(0), Y(-0.096), X(0.009), Y(-0.094))
      ctx.stroke()
      break
    case 'firm':
      // set, determined: straight, ends turned very slightly down
      shade(0.45, 28)
      ctx.strokeStyle = '#6e2f24'
      ctx.lineWidth = 3.6
      ctx.beginPath()
      ctx.moveTo(X(-0.02), Y(-0.08))
      ctx.bezierCurveTo(X(-0.008), Y(-0.078), X(0.008), Y(-0.078), X(0.02), Y(-0.08))
      ctx.stroke()
      ctx.strokeStyle = 'rgba(123,53,40,0.4)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(X(-0.008), Y(-0.093))
      ctx.quadraticCurveTo(X(0), Y(-0.095), X(0.008), Y(-0.093))
      ctx.stroke()
      break
    case 'lips': {
      // coloured lips: cupid's-bow upper lip, fuller lower lip, a highlight
      const g = ctx.createLinearGradient(0, Y(-0.072), 0, Y(-0.094))
      g.addColorStop(0, '#b8323f')
      g.addColorStop(1, '#d9545c')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(X(-0.021), Y(-0.08))
      ctx.quadraticCurveTo(X(-0.012), Y(-0.072), X(-0.004), Y(-0.074))
      ctx.quadraticCurveTo(X(0), Y(-0.076), X(0.004), Y(-0.074))
      ctx.quadraticCurveTo(X(0.012), Y(-0.072), X(0.021), Y(-0.08))
      ctx.quadraticCurveTo(X(0.012), Y(-0.096), X(0), Y(-0.096))
      ctx.quadraticCurveTo(X(-0.012), Y(-0.096), X(-0.021), Y(-0.08))
      ctx.fill()
      ctx.strokeStyle = '#7a1f27'
      ctx.lineWidth = 2.6
      ctx.beginPath()
      ctx.moveTo(X(-0.021), Y(-0.08))
      ctx.bezierCurveTo(X(-0.008), Y(-0.083), X(0.008), Y(-0.083), X(0.021), Y(-0.08))
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,220,220,0.55)'
      ctx.beginPath()
      ctx.ellipse(X(0.004), Y(-0.089), 6, 2.2, 0, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'snarl':
      // wide, the corners pulled down: contempt
      shade(0.55, 40)
      ctx.strokeStyle = '#5a2018'
      ctx.lineWidth = 4.2
      ctx.beginPath()
      ctx.moveTo(X(-0.03), Y(-0.088))
      ctx.bezierCurveTo(X(-0.015), Y(-0.077), X(0.015), Y(-0.077), X(0.03), Y(-0.088))
      ctx.stroke()
      ctx.strokeStyle = 'rgba(90,32,24,0.5)'
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(X(-0.012), Y(-0.097))
      ctx.quadraticCurveTo(X(0), Y(-0.1), X(0.012), Y(-0.097))
      ctx.stroke()
      break
  }
  ctx.restore()
}

/** moustache: curled handlebar for a snarl (Ravan), full and drooping otherwise */
function moustache(ctx: CanvasRenderingContext2D, colour: string, curled: boolean) {
  ctx.save()
  ctx.fillStyle = colour
  ctx.strokeStyle = colour
  ctx.lineCap = 'round'
  for (const s of [-1, 1]) {
    ctx.beginPath()
    ctx.moveTo(X(s * 0.002), Y(-0.062))
    if (curled) {
      ctx.quadraticCurveTo(X(s * 0.02), Y(-0.058), X(s * 0.036), Y(-0.07))
      ctx.quadraticCurveTo(X(s * 0.05), Y(-0.078), X(s * 0.055), Y(-0.06))
      ctx.quadraticCurveTo(X(s * 0.058), Y(-0.05), X(s * 0.05), Y(-0.048))
      ctx.quadraticCurveTo(X(s * 0.052), Y(-0.062), X(s * 0.04), Y(-0.064))
      ctx.quadraticCurveTo(X(s * 0.02), Y(-0.07), X(s * 0.002), Y(-0.072))
    } else {
      ctx.quadraticCurveTo(X(s * 0.02), Y(-0.058), X(s * 0.032), Y(-0.07))
      ctx.quadraticCurveTo(X(s * 0.036), Y(-0.086), X(s * 0.03), Y(-0.096))
      ctx.quadraticCurveTo(X(s * 0.024), Y(-0.08), X(s * 0.012), Y(-0.074))
      ctx.quadraticCurveTo(X(s * 0.006), Y(-0.072), X(s * 0.002), Y(-0.072))
    }
    ctx.closePath()
    ctx.fill()
  }
  // strand marks
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'
  ctx.lineWidth = 1.4
  for (let k = 0; k < 8; k++) {
    const s = k < 4 ? -1 : 1
    const t = (k % 4) / 4
    ctx.beginPath()
    ctx.moveTo(X(s * (0.006 + t * 0.022)), Y(-0.062 - t * 0.004))
    ctx.lineTo(X(s * (0.01 + t * 0.024)), Y(-0.07 - t * 0.006))
    ctx.stroke()
  }
  ctx.restore()
}

function wrinkles(ctx: CanvasRenderingContext2D) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.strokeStyle = 'rgba(120,64,42,0.45)'
  ctx.lineWidth = 2.2
  // forehead
  for (const y of [0.066, 0.078]) {
    ctx.beginPath()
    ctx.moveTo(X(-0.045), Y(y))
    ctx.quadraticCurveTo(X(0), Y(y + 0.005), X(0.045), Y(y))
    ctx.stroke()
  }
  for (const s of [-1, 1]) {
    // smile lines from the nose to the mouth corners
    ctx.beginPath()
    ctx.moveTo(X(s * 0.02), Y(-0.045))
    ctx.quadraticCurveTo(X(s * 0.034), Y(-0.065), X(s * 0.031), Y(-0.085))
    ctx.stroke()
    // crow's feet
    for (const d of [-0.006, 0, 0.006]) {
      ctx.beginPath()
      ctx.moveTo(X(s * 0.068), Y(0.004 + d))
      ctx.lineTo(X(s * 0.08), Y(0.004 + d * 2))
      ctx.stroke()
    }
    // under the eye
    ctx.beginPath()
    ctx.moveTo(X(s * 0.024), Y(-0.026))
    ctx.quadraticCurveTo(X(s * 0.04), Y(-0.032), X(s * 0.056), Y(-0.022))
    ctx.stroke()
  }
  ctx.restore()
}

/** the lighter face around a vanara's eyes, running down to the muzzle */
function vanaraMask(ctx: CanvasRenderingContext2D, colour: string) {
  ctx.save()
  ctx.fillStyle = colour
  ctx.beginPath()
  ctx.ellipse(X(-0.036), Y(0.006), (0.043 / DECAL_SIZE) * S, (0.04 / DECAL_SIZE) * S, 0.2, 0, Math.PI * 2)
  ctx.ellipse(X(0.036), Y(0.006), (0.043 / DECAL_SIZE) * S, (0.04 / DECAL_SIZE) * S, -0.2, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(X(0), Y(-0.045), (0.05 / DECAL_SIZE) * S, (0.06 / DECAL_SIZE) * S, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** nose stud + ring and a maang tikka, for brides and queens */
function bridal(ctx: CanvasRenderingContext2D) {
  ctx.save()
  // maang tikka: chain from the parting, a gold drop with a red stone
  ctx.strokeStyle = '#d8a73a'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(X(0), Y(0.11))
  ctx.lineTo(X(0), Y(0.082))
  ctx.stroke()
  ctx.fillStyle = '#e3b23c'
  ctx.beginPath()
  ctx.moveTo(X(0), Y(0.084))
  ctx.quadraticCurveTo(X(0.008), Y(0.074), X(0), Y(0.066))
  ctx.quadraticCurveTo(X(-0.008), Y(0.074), X(0), Y(0.084))
  ctx.fill()
  ctx.fillStyle = '#b3172a'
  ctx.beginPath()
  ctx.arc(X(0), Y(0.075), 4, 0, Math.PI * 2)
  ctx.fill()
  // nath on her left nostril
  ctx.strokeStyle = '#e3b23c'
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.arc(X(0.013), Y(-0.058), 9, -0.6, Math.PI * 1.2)
  ctx.stroke()
  ctx.fillStyle = '#fff2c4'
  ctx.beginPath()
  ctx.arc(X(0.011), Y(-0.05), 2.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** brows follow the hair colour once it greys; dark hair keeps the inked brown */
function browColour(hair: string) {
  const c = new THREE.Color(hair)
  return c.r + c.g + c.b > 1.2 ? hex(c.multiplyScalar(0.82)) : '#24160e'
}

export function drawFace(spec: FullSpec, closed = false, expression: Expression = 'neutral'): HTMLCanvasElement {
  const mood = MOODS[expression]
  const f = spec.face
  const vanara = spec.body.form === 'vanara'
  const female = spec.body.form === 'female'
  const c = document.createElement('canvas')
  c.width = c.height = S
  const ctx = c.getContext('2d')!

  if (vanara) vanaraMask(ctx, spec.body.faceSkin)

  // warm cheek shading (a little stronger blush for women)
  for (const side of [-1, 1]) {
    const g = ctx.createRadialGradient(X(side * 0.055), Y(-0.04), 0, X(side * 0.055), Y(-0.04), 46)
    g.addColorStop(0, `rgba(214,120,96,${(female ? 0.28 : 0.16) + (mood.blush ?? 0)})`)
    g.addColorStop(1, 'rgba(214,120,96,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, S, S)
  }
  if (f.wrinkles) wrinkles(ctx)

  const iris = irisStops(f.iris)
  const bc = browColour(spec.hair.color)
  for (const side of [-1, 1] as const) {
    brow(ctx, side, f.browWeight, f.eyes, bc, mood)
    eye(ctx, side, closed, iris, f.eyes, mood)
  }
  if (mood.tears) tears(ctx)

  // a vanara's nose and mouth are on the 3D muzzle instead
  if (!vanara) {
    nose(ctx, f.nose)
    if (f.stubble) stubble(ctx)
    const want = mood.mouth ?? f.mouth
    if (want === 'sad' || want === 'open' || want === 'grin') moodMouth(ctx, want, female)
    // painted lips already smile; keep them rather than swapping to a man's mouth
    else mouth(ctx, female && want === 'smile' ? 'lips' : want)
    if (f.moustache) moustache(ctx, f.moustache, f.mouth === 'snarl')
  }

  tilak(ctx, f.tilak, f.tilakColor)
  if (spec.accessories.bridal) bridal(ctx)

  return c
}

export function faceTextures(spec: FullSpec, expression: Expression = 'neutral') {
  const make = (closed: boolean) => {
    const t = new THREE.CanvasTexture(drawFace(spec, closed, expression))
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  return { open: make(false), closed: make(true) }
}

/** nose and mouth for a vanara's muzzle (a sphere: u = 0.25 faces +z) */
export function muzzleTexture(skin: string) {
  const W = 256
  const H = 128
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = skin
  ctx.fillRect(0, 0, W, H)
  const cx = W * 0.25
  ctx.fillStyle = '#3a1e12'
  // nostrils
  for (const s of [-1, 1]) {
    ctx.beginPath()
    ctx.ellipse(cx + s * 6, H * 0.4, 3.4, 2.4, s * 0.5, 0, Math.PI * 2)
    ctx.fill()
  }
  // a wide, kind smile
  ctx.strokeStyle = '#5a2a1a'
  ctx.lineWidth = 2.6
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(cx - 20, H * 0.56)
  ctx.quadraticCurveTo(cx, H * 0.66, cx + 20, H * 0.56)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(cx, H * 0.45)
  ctx.lineTo(cx, H * 0.6)
  ctx.stroke()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** forehead marks; all sit between the brows and the hairline (y ≈ 0.04 … 0.093) */
function tilak(ctx: CanvasRenderingContext2D, kind: Tilak, colour: string) {
  ctx.save()
  ctx.lineCap = 'round'
  switch (kind) {
    case 'flame': {
      const tg = ctx.createLinearGradient(0, Y(0.092), 0, Y(0.042))
      tg.addColorStop(0, '#ff8a3a')
      tg.addColorStop(1, colour)
      ctx.fillStyle = tg
      ctx.beginPath()
      ctx.moveTo(X(0), Y(0.093))
      ctx.bezierCurveTo(X(0.008), Y(0.078), X(0.007), Y(0.056), X(0), Y(0.04))
      ctx.bezierCurveTo(X(-0.007), Y(0.056), X(-0.008), Y(0.078), X(0), Y(0.093))
      ctx.fill()
      ctx.fillStyle = 'rgba(255,214,150,0.7)'
      ctx.beginPath()
      ctx.ellipse(X(0), Y(0.072), 2.2, 12, 0, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'urdhva': {
      // white/cream "U" rising from the nose bridge, red line in the middle
      ctx.strokeStyle = '#f4ead2'
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.moveTo(X(-0.012), Y(0.092))
      ctx.lineTo(X(-0.01), Y(0.05))
      ctx.quadraticCurveTo(X(0), Y(0.036), X(0.01), Y(0.05))
      ctx.lineTo(X(0.012), Y(0.092))
      ctx.stroke()
      ctx.strokeStyle = colour
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.moveTo(X(0), Y(0.09))
      ctx.lineTo(X(0), Y(0.05))
      ctx.stroke()
      break
    }
    case 'tripundra': {
      // three horizontal ash lines, often with a red dot
      ctx.strokeStyle = 'rgba(240,236,228,0.95)'
      ctx.lineWidth = 5
      for (const y of [0.088, 0.074, 0.06]) {
        ctx.beginPath()
        ctx.moveTo(X(-0.05), Y(y))
        ctx.quadraticCurveTo(X(0), Y(y + 0.004), X(0.05), Y(y))
        ctx.stroke()
      }
      ctx.fillStyle = colour
      ctx.beginPath()
      ctx.arc(X(0), Y(0.074), 6, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'bindi': {
      ctx.fillStyle = colour
      ctx.beginPath()
      ctx.arc(X(0), Y(0.052), 7, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'none':
      break
  }
  ctx.restore()
}
