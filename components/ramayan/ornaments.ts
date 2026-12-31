import * as THREE from 'three'

/**
 * Painted gold for crowns and armour. Drawn on canvases so the pieces get
 * tiers, gems and filigree without extra geometry.
 */

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')!] as const
}

function tex(c: HTMLCanvasElement, repeat: [number, number] = [1, 1]) {
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(...repeat)
  t.anisotropy = 8
  return t
}

const GEMS = ['#b3172a', '#1f7a4a', '#b3172a', '#2a4fae']

function gem(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string) {
  ctx.fillStyle = '#7d4a0e'
  ctx.beginPath()
  ctx.arc(x, y, r * 1.35, 0, Math.PI * 2)
  ctx.fill()
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.25, colour)
  g.addColorStop(1, '#2a0a08')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

function goldFill(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#f6d77a')
  g.addColorStop(0.5, '#d9a636')
  g.addColorStop(1, '#a8741c')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

/**
 * mukut: lathe v runs bottom → top of the crown profile.
 * Tiers of gems and a ring of upward petals.
 */
export function crownTexture() {
  const W = 512
  const H = 512
  const [c, ctx] = canvas(W, H)
  goldFill(ctx, W, H)
  // tier lines (v from the bottom)
  const tier = (v: number, colour: string, width: number) => {
    ctx.strokeStyle = colour
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(0, H * (1 - v))
    ctx.lineTo(W, H * (1 - v))
    ctx.stroke()
  }
  for (const v of [0.06, 0.22, 0.3, 0.52, 0.72]) {
    tier(v, '#7d4a0e', 5)
    tier(v + 0.012, 'rgba(255,244,200,0.8)', 2)
  }
  // gem rows
  const row = (v: number, n: number, r: number, offset = 0) => {
    for (let i = 0; i < n; i++) gem(ctx, ((i + 0.5 + offset) / n) * W, H * (1 - v), r, GEMS[i % GEMS.length])
  }
  row(0.14, 16, 9)
  row(0.41, 12, 8, 0.5)
  row(0.62, 10, 7)
  // petals pointing up between the tiers
  ctx.strokeStyle = '#8a5612'
  ctx.lineWidth = 3
  for (let i = 0; i < 12; i++) {
    const x = ((i + 0.5) / 12) * W
    ctx.beginPath()
    ctx.moveTo(x - 18, H * (1 - 0.22))
    ctx.quadraticCurveTo(x - 14, H * (1 - 0.3), x, H * (1 - 0.34))
    ctx.quadraticCurveTo(x + 14, H * (1 - 0.3), x + 18, H * (1 - 0.22))
    ctx.stroke()
  }
  // fine filigree dots
  ctx.fillStyle = 'rgba(255,240,190,0.85)'
  for (let i = 0; i < 64; i++) {
    for (const v of [0.8, 0.88]) {
      ctx.beginPath()
      ctx.arc(((i + (v > 0.85 ? 0.5 : 0)) / 64) * W, H * (1 - v), 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  return tex(c)
}

/** the front crest of a mukut: an ornate pointed arch (alpha cut-out) */
export function crestTexture() {
  const W = 256
  const H = 256
  const [c, ctx] = canvas(W, H)
  const arch = new Path2D()
  arch.moveTo(W * 0.08, H)
  arch.quadraticCurveTo(W * 0.04, H * 0.45, W * 0.5, H * 0.02)
  arch.quadraticCurveTo(W * 0.96, H * 0.45, W * 0.92, H)
  arch.closePath()
  ctx.save()
  ctx.clip(arch)
  goldFill(ctx, W, H)
  ctx.strokeStyle = '#7d4a0e'
  ctx.lineWidth = 6
  ctx.stroke(arch)
  // inner arch and a big centre stone
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(W * 0.22, H)
  ctx.quadraticCurveTo(W * 0.2, H * 0.55, W * 0.5, H * 0.2)
  ctx.quadraticCurveTo(W * 0.8, H * 0.55, W * 0.78, H)
  ctx.stroke()
  gem(ctx, W * 0.5, H * 0.62, 26, '#b3172a')
  for (const [x, y] of [[0.5, 0.32], [0.3, 0.8], [0.7, 0.8]]) gem(ctx, W * x, H * y, 11, '#1f7a4a')
  ctx.restore()
  return tex(c)
}

/** kavach: overlapping gold scales with a dark-red lining between them */
export function armourTexture() {
  const W = 512
  const H = 256
  const [c, ctx] = canvas(W, H)
  ctx.fillStyle = '#4a1410'
  ctx.fillRect(0, 0, W, H)
  const sw = 32
  const sh = 22
  for (let row = 0; row < H / sh + 1; row++) {
    for (let col = -1; col < W / sw + 1; col++) {
      const x = col * sw + (row % 2 ? sw / 2 : 0)
      const y = row * sh
      const g = ctx.createLinearGradient(0, y, 0, y + sh * 1.3)
      g.addColorStop(0, '#f2cf6c')
      g.addColorStop(1, '#9c6a1a')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + sw, y)
      ctx.quadraticCurveTo(x + sw, y + sh * 1.2, x + sw / 2, y + sh * 1.35)
      ctx.quadraticCurveTo(x, y + sh * 1.2, x, y)
      ctx.fill()
      ctx.strokeStyle = 'rgba(70,30,6,0.7)'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }
  }
  // a broad band of gems along the top and bottom edges
  for (const y of [10, H - 10]) {
    ctx.fillStyle = '#d9a636'
    ctx.fillRect(0, y - 10, W, 20)
    for (let i = 0; i < 16; i++) gem(ctx, ((i + 0.5) / 16) * W, y, 6, GEMS[i % GEMS.length])
  }
  return tex(c, [3, 1])
}
