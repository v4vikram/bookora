import * as THREE from 'three'

/**
 * Procedural hair: thousands of thin strands running along v (the direction
 * the hair flows on every hair mesh), plus an optional anime-style broken
 * highlight band. The same strands drive a bump map so light catches them.
 */

const S = 512

/** strand palette derived from one hair colour (Ram's '#1b120c' gives the original look) */
function palette(hair: string) {
  const c = new THREE.Color(hair)
  const rgb = (k: number) => {
    const r = Math.min(255, Math.round(c.r * 255 * k))
    const g = Math.min(255, Math.round(c.g * 255 * k))
    const b = Math.min(255, Math.round(c.b * 255 * k))
    return `${r},${g},${b}`
  }
  const silver = c.r + c.g + c.b > 1.2
  const band = c.clone().lerp(new THREE.Color(silver ? '#ffffff' : '#d9a670'), silver ? 0.5 : 0.85)
  return {
    base: `rgb(${rgb(0.85)})`,
    dark: rgb(0.3),
    mid: rgb(1.75),
    light: rgb(3.4),
    band: [band.r * 255, band.g * 255, band.b * 255] as const,
  }
}
type Palette = ReturnType<typeof palette>

export function rand(seed: number) {
  // small deterministic PRNG so the texture is the same on every load
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function strands(ctx: CanvasRenderingContext2D, color: boolean, seed: number, pal: Palette) {
  const rnd = rand(seed)
  ctx.fillStyle = color ? pal.base : '#555'
  ctx.fillRect(0, 0, S, S)

  for (let i = 0; i < 1400; i++) {
    const x = rnd() * S
    const y0 = rnd() * S * 0.4 - S * 0.2
    const len = S * (0.5 + rnd() * 0.8)
    const sway = (rnd() - 0.5) * 18
    const w = 0.6 + rnd() * 1.6
    const tone = rnd()
    if (color) {
      // mostly dark brown strands, some warm lighter ones, some near-black
      ctx.strokeStyle =
        tone < 0.18 ? `rgba(${pal.dark},${0.6 + rnd() * 0.4})` : tone > 0.85 ? `rgba(${pal.light},${0.35 + rnd() * 0.4})` : `rgba(${pal.mid},${0.4 + rnd() * 0.5})`
    } else {
      ctx.strokeStyle = tone < 0.3 ? `rgba(0,0,0,${0.5 + rnd() * 0.5})` : `rgba(255,255,255,${0.3 + rnd() * 0.5})`
    }
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.moveTo(x, y0)
    ctx.bezierCurveTo(x + sway, y0 + len * 0.33, x - sway, y0 + len * 0.66, x + sway * 0.5, y0 + len)
    ctx.stroke()
    // wrap horizontally so the texture tiles around the head without a seam
    if (x < 20 || x > S - 20) {
      const dx = x < 20 ? S : -S
      ctx.beginPath()
      ctx.moveTo(x + dx, y0)
      ctx.bezierCurveTo(x + dx + sway, y0 + len * 0.33, x + dx - sway, y0 + len * 0.66, x + dx + sway * 0.5, y0 + len)
      ctx.stroke()
    }
  }
}

/** anime "angel ring": a zig-zag band of bright strands across the crown */
function highlightBand(ctx: CanvasRenderingContext2D, seed: number, pal: Palette) {
  const rnd = rand(seed)
  const centre = S * 0.6
  for (let i = 0; i < 800; i++) {
    const x = rnd() * S
    const jag = Math.sin((x / S) * Math.PI * 16) * 10 + (rnd() - 0.5) * 14
    const len = 10 + rnd() * 34
    const [br, bg, bb] = pal.band
    ctx.strokeStyle = `rgba(${br + rnd() * 45},${bg + rnd() * 35},${bb + rnd() * 30},${0.5 + rnd() * 0.4})`
    ctx.lineWidth = 0.8 + rnd() * 1.8
    ctx.beginPath()
    ctx.moveTo(x, centre + jag - len / 2)
    ctx.lineTo(x + (rnd() - 0.5) * 3, centre + jag + len / 2)
    ctx.stroke()
  }
}

function toTexture(c: HTMLCanvasElement, srgb: boolean) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function hairTextures(hairColor: string) {
  const pal = palette(hairColor)
  const make = (band: boolean, color: boolean) => {
    const c = document.createElement('canvas')
    c.width = c.height = S
    const ctx = c.getContext('2d')!
    strands(ctx, color, 7, pal)
    if (band && color) highlightBand(ctx, 11, pal)
    return toTexture(c, color)
  }
  return {
    strands: make(false, true),
    crown: make(true, true),
    bump: make(false, false),
  }
}

/** a copy of a texture with its own repeat (shares the same image) */
export function repeated(t: THREE.Texture, u: number, v: number) {
  const c = t.clone()
  c.repeat.set(u, v)
  c.needsUpdate = true
  return c
}
