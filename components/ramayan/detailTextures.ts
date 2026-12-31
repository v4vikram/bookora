import * as THREE from 'three'
import { createNoise3D } from 'simplex-noise'
import { rand } from './hairTexture'

/**
 * Procedural detail textures (no image files):
 *  - fabric: woven saffron cloth with hanging folds (+ a matching bump map)
 *  - zari: the gold border woven into the edges of dhoti and angavastram
 *  - muscle lines for the back, arms, shins and neck, drawn in each mesh's UV space
 *
 * Noise comes from `simplex-noise` (MIT). Everything is seeded, so the
 * character looks identical on every load.
 */

type RGB = [number, number, number]

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

function toTex(c: HTMLCanvasElement, srgb: boolean, repeat: [number, number] = [1, 1]) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(...repeat)
  t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

// ------------------------------------------------------------------ zari (gold border)

/** a band of gold brocade: edge stripes, a row of motifs, tiny red accents */
function zari(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, vertical: boolean) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  const g = vertical ? ctx.createLinearGradient(x, 0, x + w, 0) : ctx.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, '#b98420')
  g.addColorStop(0.5, '#f0c75a')
  g.addColorStop(1, '#b98420')
  ctx.fillStyle = g
  ctx.fillRect(x, y, w, h)

  const across = vertical ? w : h
  const along = vertical ? h : w
  const line = (a: number, colour: string, width: number) => {
    ctx.strokeStyle = colour
    ctx.lineWidth = width
    ctx.beginPath()
    if (vertical) {
      ctx.moveTo(x + a, y)
      ctx.lineTo(x + a, y + h)
    } else {
      ctx.moveTo(x, y + a)
      ctx.lineTo(x + w, y + a)
    }
    ctx.stroke()
  }
  line(across * 0.12, '#8a1d12', across * 0.05)
  line(across * 0.88, '#8a1d12', across * 0.05)
  line(across * 0.2, 'rgba(255,240,190,0.8)', 1)
  line(across * 0.8, 'rgba(255,240,190,0.8)', 1)

  // motifs: a small diamond flower every `step` along the band
  const step = across * 0.75
  for (let a = step / 2; a < along; a += step) {
    const cx = vertical ? x + w / 2 : x + a
    const cy = vertical ? y + a : y + h / 2
    const r = across * 0.2
    ctx.fillStyle = '#7d4a0e'
    ctx.beginPath()
    ctx.moveTo(cx, cy - r)
    ctx.lineTo(cx + r, cy)
    ctx.lineTo(cx, cy + r)
    ctx.lineTo(cx - r, cy)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#fff1c2'
    ctx.beginPath()
    ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#a3241a'
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      ctx.beginPath()
      ctx.arc(cx + dx * r * 0.62, cy + dy * r * 0.62, r * 0.14, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

// ------------------------------------------------------------------ fabric

interface FabricOpts {
  w: number
  h: number
  base: RGB
  seed: number
  /** fold frequency around (u) and along (v) the cloth */
  folds: [number, number]
  foldDepth: number
  border?: { bottom?: number; top?: number; left?: number; right?: number }
  butis?: boolean
  /** number of pleat faces across u: alternating light/dark bands */
  pleatBands?: number
  repeat?: [number, number]
}

/** woven cloth: tileable folds (noise sampled on a cylinder so u wraps), weave, zari edges */
// weaving a cloth takes a lot of per-pixel noise; the same character comes back
// page after page, so keep the finished canvases (textures are made per use)
const woven = new Map<string, [HTMLCanvasElement, HTMLCanvasElement]>()
const MAX_WOVEN = 48

export function fabric(o: FabricOpts) {
  const key = JSON.stringify(o)
  let pair = woven.get(key)
  if (!pair) {
    if (woven.size >= MAX_WOVEN) woven.delete(woven.keys().next().value!)
    pair = weave(o)
    woven.set(key, pair)
  }
  return { map: toTex(pair[0], true, o.repeat), bump: toTex(pair[1], false, o.repeat) }
}

function weave(o: FabricOpts): [HTMLCanvasElement, HTMLCanvasElement] {
  const noise = createNoise3D(rand(o.seed))
  const [c, ctx] = canvas(o.w, o.h)
  const [bc, bctx] = canvas(o.w, o.h)
  const img = ctx.createImageData(o.w, o.h)
  const bump = bctx.createImageData(o.w, o.h)
  const R = o.folds[0] / (Math.PI * 2)
  for (let y = 0; y < o.h; y++) {
    const v = y / o.h
    for (let x = 0; x < o.w; x++) {
      const a = (x / o.w) * Math.PI * 2
      const fold = noise(Math.cos(a) * R, Math.sin(a) * R, v * o.folds[1]) * 0.75 + noise(Math.cos(a) * R * 2.3, Math.sin(a) * R * 2.3, v * o.folds[1] * 2 + 9) * 0.25
      const thread = ((x & 1) ^ (y & 1)) * 2 - 1
      let band = 0
      if (o.pleatBands) {
        const f = (x / o.w) * o.pleatBands
        band = (Math.floor(f) % 2 ? -0.13 : 0.06) + (f % 1) * (Math.floor(f) % 2 ? 0.1 : -0.06)
      }
      const shade = 1 + fold * o.foldDepth + thread * 0.025 + band
      const i = (y * o.w + x) * 4
      img.data[i] = Math.min(255, o.base[0] * shade)
      img.data[i + 1] = Math.min(255, o.base[1] * shade)
      img.data[i + 2] = Math.min(255, o.base[2] * shade)
      img.data[i + 3] = 255
      const b = 128 + fold * 95 + thread * 8
      bump.data[i] = bump.data[i + 1] = bump.data[i + 2] = b
      bump.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  bctx.putImageData(bump, 0, 0)

  if (o.butis) {
    // small gold flowers scattered on a loose grid
    const rnd = rand(o.seed + 1)
    for (let gy = 40; gy < o.h; gy += 80) {
      for (let gx = 40; gx < o.w; gx += 70) {
        const cx = gx + (rnd() - 0.5) * 16
        const cy = gy + (rnd() - 0.5) * 16
        ctx.fillStyle = 'rgba(240,196,84,0.9)'
        for (let k = 0; k < 4; k++) {
          const an = (k * Math.PI) / 2
          ctx.beginPath()
          ctx.ellipse(cx + Math.cos(an) * 4, cy + Math.sin(an) * 4, 3.4, 2, an, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = '#9b2318'
        ctx.beginPath()
        ctx.arc(cx, cy, 1.8, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  const bd = o.border ?? {}
  // the zari is raised a little in the bump map too
  const raise = (x: number, y: number, w: number, h: number) => {
    bctx.fillStyle = 'rgba(200,200,200,0.6)'
    bctx.fillRect(x, y, w, h)
  }
  if (bd.bottom) {
    zari(ctx, 0, o.h - bd.bottom, o.w, bd.bottom, false)
    raise(0, o.h - bd.bottom, o.w, bd.bottom)
  }
  if (bd.top) {
    zari(ctx, 0, 0, o.w, bd.top, false)
    raise(0, 0, o.w, bd.top)
  }
  if (bd.left) {
    zari(ctx, 0, 0, bd.left, o.h, true)
    raise(0, 0, bd.left, o.h)
  }
  if (bd.right) {
    zari(ctx, o.w - bd.right, 0, bd.right, o.h, true)
    raise(o.w - bd.right, 0, bd.right, o.h)
  }

  return [c, bc]
}

// ------------------------------------------------------------------ muscle lines

const INK = 'rgba(165,92,62,0.5)'
const SOFT = 'rgba(165,92,62,0.2)'

/** draws smooth curves in (u, y) coordinates of a lathe-built limb */
function limbPainter(ctx: CanvasRenderingContext2D, W: number, H: number, ys: number[]) {
  // lathe v is the profile *index* (bottom → top), not the height
  const vOf = (y: number) => {
    if (y <= ys[0]) return 0
    for (let j = 0; j < ys.length - 1; j++) {
      if (y <= ys[j + 1]) return (j + (y - ys[j]) / (ys[j + 1] - ys[j])) / (ys.length - 1)
    }
    return 1
  }
  const P = (u: number, y: number): [number, number] => [u * W, (1 - vOf(y)) * H]
  return (pts: [number, number][], width: number, colour = INK, shadow = 0) => {
    // draw at u−1, u, u+1 so lines crossing the seam wrap around
    for (const off of [-1, 0, 1]) {
      const p = pts.map(([u, y]) => P(u + off, y))
      if (shadow) {
        ctx.save()
        ctx.filter = 'blur(4px)'
        ctx.strokeStyle = SOFT
        ctx.lineWidth = shadow
        ctx.beginPath()
        ctx.moveTo(p[0][0], p[0][1] + shadow / 3)
        for (const [x, y] of p.slice(1)) ctx.lineTo(x, y + shadow / 3)
        ctx.stroke()
        ctx.restore()
      }
      ctx.strokeStyle = colour
      ctx.lineWidth = width
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(...p[0])
      for (let i = 1; i < p.length - 1; i++) {
        const m: [number, number] = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]
        ctx.quadraticCurveTo(p[i][0], p[i][1], ...m)
      }
      ctx.lineTo(...p[p.length - 1])
      ctx.stroke()
    }
  }
}

function skinCanvas(W: number, H: number, seed: number) {
  const [c, ctx] = canvas(W, H)
  // white = no change; the skin colour comes from the material
  const noise = createNoise3D(rand(seed))
  const img = ctx.createImageData(W, H)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const a = (x / W) * Math.PI * 2
      const n = noise(Math.cos(a) * 1.5, Math.sin(a) * 1.5, (y / H) * 3) * 6
      const i = (y * W + x) * 4
      img.data[i] = 255
      img.data[i + 1] = 250 + n * 0.6
      img.data[i + 2] = 246 + n
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return [c, ctx] as const
}

/** u of the limb surface facing a direction (lathe with phiStart = π) */
const FRONT = 0.5
const outerU = (side: 1 | -1) => (side === 1 ? 0.75 : 0.25)
const backU = (side: 1 | -1) => (side === 1 ? 1 : 0)
const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function upperArmLines(side: 1 | -1, ys: number[]) {
  const [c, ctx] = skinCanvas(256, 512, 21 + side)
  const draw = limbPainter(ctx, 256, 512, ys)
  const out = outerU(side)
  const back = backU(side)
  // deltoid: a V from front to back, pointing down the outer arm
  draw([[FRONT - 0.02, -0.01], [mix(FRONT, out, 0.5), -0.07], [out, -0.125], [mix(out, back, 0.5), -0.07], [back, -0.01]], 2.2, INK, 14)
  // biceps: the rounded lower edge on the front
  draw([[FRONT - 0.08, -0.2], [FRONT - 0.04, -0.228], [FRONT, -0.235], [FRONT + 0.04, -0.228], [FRONT + 0.08, -0.2]], 2.2, INK, 16)
    // triceps horseshoe on the back
  draw([[back - 0.07, -0.12], [back - 0.05, -0.19], [back, -0.215], [back + 0.05, -0.19], [back + 0.07, -0.12]], 1.8, SOFT, 12)
  // elbow crease
  draw([[FRONT - 0.05, -0.283], [FRONT, -0.29], [FRONT + 0.05, -0.283]], 2.6)
  return toTex(c, true)
}

export function forearmLines(side: 1 | -1, ys: number[]) {
  const [c, ctx] = skinCanvas(256, 512, 31 + side)
  const draw = limbPainter(ctx, 256, 512, ys)
  const out = outerU(side)
  const inner = 1 - out
  // brachioradialis down the thumb side, flexors on the inner side
  draw([[mix(FRONT, out, 0.6), -0.02], [mix(FRONT, out, 0.45), -0.07], [mix(FRONT, out, 0.28), -0.12]], 1.8, INK, 12)
  draw([[mix(FRONT, inner, 0.55), -0.02], [mix(FRONT, inner, 0.35), -0.09], [mix(FRONT, inner, 0.15), -0.15]], 1.6, SOFT, 8)
  // a subtle vein
  draw([[FRONT + 0.02, -0.03], [FRONT - 0.03, -0.11], [FRONT + 0.01, -0.2]], 1.6, 'rgba(120,128,170,0.22)')
  // wrist creases
  draw([[FRONT - 0.07, -0.247], [FRONT + 0.07, -0.247]], 2)
  draw([[FRONT - 0.06, -0.256], [FRONT + 0.06, -0.256]], 1.6, SOFT)
  return toTex(c, true)
}

export function shinLines(side: 1 | -1, ys: number[]) {
  const [c, ctx] = skinCanvas(256, 512, 41 + side)
  const draw = limbPainter(ctx, 256, 512, ys)
  const out = outerU(side)
  const inner = 1 - out
  const back = backU(side)
  // calf: lower edge of the muscle belly on the back of the leg
  draw([[back - 0.16, 0.25], [back - 0.12, 0.16], [back, 0.13], [back + 0.12, 0.16], [back + 0.16, 0.25]], 2, INK, 14)
  // shin bone and the Achilles tendon
  draw([[FRONT + 0.03, 0.28], [FRONT + 0.02, 0.15], [FRONT + 0.03, 0.08]], 2, SOFT)
  draw([[back - 0.04, 0.12], [back - 0.03, 0.05]], 2.4)
  draw([[back + 0.04, 0.12], [back + 0.03, 0.05]], 2.4)
  // ankle bones
  for (const u of [out, inner]) draw([[u - 0.03, 0.068], [u, 0.058], [u + 0.03, 0.068]], 2.6)
  return toTex(c, true)
}

export function neckLines() {
  const [c, ctx] = skinCanvas(256, 256, 51)
  const P = (u: number, v: number): [number, number] => [u * 256, (1 - v) * 256]
  ctx.lineCap = 'round'
  // sternocleidomastoid: from behind each ear down to the notch
  for (const s of [-1, 1]) {
    ctx.save()
    ctx.filter = 'blur(3px)'
    ctx.strokeStyle = SOFT
    ctx.lineWidth = 9
    ctx.beginPath()
    ctx.moveTo(...P(0.5 + s * 0.24, 0.95))
    ctx.quadraticCurveTo(...P(0.5 + s * 0.12, 0.5), ...P(0.5 + s * 0.04, 0.05))
    ctx.stroke()
    ctx.restore()
    ctx.strokeStyle = INK
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(...P(0.5 + s * 0.24, 0.95))
    ctx.quadraticCurveTo(...P(0.5 + s * 0.12, 0.5), ...P(0.5 + s * 0.04, 0.05))
    ctx.stroke()
  }
  // Adam's apple
  ctx.strokeStyle = 'rgba(150,72,46,0.5)'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(...P(0.47, 0.52))
  ctx.quadraticCurveTo(...P(0.5, 0.46), ...P(0.53, 0.52))
  ctx.stroke()
  return toTex(c, true)
}

// ------------------------------------------------------------------ back (decal)

export const BACK_W = 0.44
export const BACK_H = 0.66
export const BACK_TOP = 1.62

export function backLines() {
  const W = 512
  const H = 768
  const [c, ctx] = canvas(W, H)
  const X = (x: number) => W / 2 + (x / BACK_W) * W
  const Y = (y: number) => (H * (BACK_TOP - y)) / BACK_H
  const curve = (pts: [number, number][], width: number, colour = INK, shadow = 0) => {
    const p = pts.map(([x, y]) => [X(x), Y(y)] as [number, number])
    if (shadow) {
      ctx.save()
      ctx.filter = 'blur(4px)'
      ctx.strokeStyle = SOFT
      ctx.lineWidth = shadow
      ctx.beginPath()
      ctx.moveTo(...p[0])
      for (const q of p.slice(1)) ctx.lineTo(...q)
      ctx.stroke()
      ctx.restore()
    }
    ctx.strokeStyle = colour
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(...p[0])
    for (let i = 1; i < p.length - 1; i++) {
      ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2)
    }
    ctx.lineTo(...p[p.length - 1])
    ctx.stroke()
  }

  // spine groove
  const g = ctx.createLinearGradient(X(-0.03), 0, X(0.03), 0)
  g.addColorStop(0, 'rgba(150,72,46,0)')
  g.addColorStop(0.5, 'rgba(150,72,46,0.32)')
  g.addColorStop(1, 'rgba(150,72,46,0)')
  ctx.fillStyle = g
  ctx.fillRect(X(-0.03), Y(1.5), X(0.03) - X(-0.03), Y(1.03) - Y(1.5))
  curve([[0, 1.5], [0, 1.3], [0, 1.04]], 2.6)

  for (const s of [-1, 1]) {
    // trapezius: neck → shoulder, and its lower point toward mid-back
    curve([[s * 0.045, 1.53], [s * 0.11, 1.5], [s * 0.17, 1.47]], 2.6, SOFT)
    curve([[s * 0.165, 1.45], [s * 0.09, 1.37], [s * 0.02, 1.26]], 2, INK, 10)
    // shoulder blade outline
    curve([[s * 0.055, 1.46], [s * 0.065, 1.38], [s * 0.1, 1.315], [s * 0.145, 1.36], [s * 0.16, 1.43]], 2.4, INK, 14)
    // lats sweeping in to the waist
    curve([[s * 0.18, 1.37], [s * 0.172, 1.25], [s * 0.13, 1.13], [s * 0.085, 1.05]], 2.2, INK, 12)
    // spinal erectors either side of the groove
    curve([[s * 0.032, 1.23], [s * 0.038, 1.12], [s * 0.03, 1.03]], 2, INK, 10)
  }
  return toTex(c, true)
}

/** geometry to match: shoulder blades stand out, the spine sits in a groove */
export function backShape(x: number, y: number) {
  const scap = 0.014 * Math.exp(-((Math.abs(x) - 0.105) ** 2 / 0.0022 + (y - 1.385) ** 2 / 0.0035))
  const lat = 0.008 * Math.exp(-((Math.abs(x) - 0.15) ** 2 / 0.0012 + (y - 1.24) ** 2 / 0.006))
  const erector = 0.006 * Math.exp(-((Math.abs(x) - 0.035) ** 2 / 0.0003 + (y - 1.12) ** 2 / 0.008))
  const groove = 0.007 * Math.exp(-(x * x) / 0.00025) * (y > 1.03 && y < 1.5 ? 1 : 0)
  return scap + lat + erector - groove
}
