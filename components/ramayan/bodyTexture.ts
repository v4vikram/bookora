import * as THREE from 'three'

/**
 * Anime-style muscle lines for the chest and stomach, projected onto the
 * torso as a decal (same idea as the face). The torso geometry carries the
 * matching bumps, so lines and cel shading agree.
 *
 * Canvas covers x ∈ [-W/2, W/2] and y ∈ [TOP - H, TOP] in torso space.
 */
export const BODY_W = 0.44
export const BODY_H = 0.66
export const BODY_TOP = 1.62
const PW = 512
const PH = 768
const X = (x: number) => PW / 2 + (x / BODY_W) * PW
const Y = (y: number) => (PH * (BODY_TOP - y)) / BODY_H

const LINE = 'rgba(118,50,24,0.78)'
const SHADE = 'rgba(150,66,36,0.4)'

function curve(ctx: CanvasRenderingContext2D, pts: [number, number][], width: number, color = LINE) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(X(pts[0][0]), Y(pts[0][1]))
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (X(pts[i][0]) + X(pts[i + 1][0])) / 2
    const my = (Y(pts[i][1]) + Y(pts[i + 1][1])) / 2
    ctx.quadraticCurveTo(X(pts[i][0]), Y(pts[i][1]), mx, my)
  }
  const last = pts[pts.length - 1]
  ctx.lineTo(X(last[0]), Y(last[1]))
  ctx.stroke()
}

/** a soft shadow band just under a muscle edge */
function shadeUnder(ctx: CanvasRenderingContext2D, pts: [number, number][], depth: number) {
  ctx.save()
  ctx.fillStyle = SHADE
  ctx.filter = 'blur(3px)'
  ctx.beginPath()
  ctx.moveTo(X(pts[0][0]), Y(pts[0][1]))
  for (const [x, y] of pts.slice(1)) ctx.lineTo(X(x), Y(y))
  for (const [x, y] of [...pts].reverse()) ctx.lineTo(X(x), Y(y - depth))
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawBody(): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = PW
  c.height = PH
  const ctx = c.getContext('2d')!

  for (const s of [-1, 1]) {
    // collarbones
    curve(ctx, [[s * 0.025, 1.505], [s * 0.08, 1.49], [s * 0.13, 1.5], [s * 0.165, 1.488]], 3)

    // pectoral: lower edge + shadow beneath it
    const pec: [number, number][] = [[s * 0.008, 1.37], [s * 0.03, 1.31], [s * 0.08, 1.288], [s * 0.13, 1.302], [s * 0.168, 1.34], [s * 0.18, 1.385]]
    shadeUnder(ctx, pec, 0.022)
    curve(ctx, pec, 5)

    // serratus ticks on the ribs
    for (let i = 0; i < 3; i++) {
      const y = 1.29 - i * 0.032
      curve(ctx, [[s * 0.165, y], [s * 0.14, y - 0.016]], 2.6)
    }

    // the outer edge of the six-pack
    curve(ctx, [[s * 0.062, 1.272], [s * 0.068, 1.2], [s * 0.066, 1.12], [s * 0.058, 1.04]], 4)

    // obliques → V-line toward the dhoti
    const vline: [number, number][] = [[s * 0.135, 1.2], [s * 0.115, 1.13], [s * 0.088, 1.07], [s * 0.07, 1.03]]
    shadeUnder(ctx, vline.map(([x, y]) => [x + s * 0.012, y] as [number, number]), 0.006)
    curve(ctx, vline, 3.2)

    // six-pack rows (three lines → three blocks per side)
    for (const y of [1.238, 1.17, 1.1]) {
      const row: [number, number][] = [[s * 0.011, y + 0.004], [s * 0.035, y - 0.003], [s * 0.062, y + 0.004]]
      shadeUnder(ctx, row, 0.012)
      curve(ctx, row, 4.2)
    }
  }

  // sternum + linea alba down the centre
  curve(ctx, [[0, 1.43], [0, 1.37]], 2.4, 'rgba(128,58,30,0.4)')
  curve(ctx, [[0, 1.275], [0, 1.2], [0, 1.12], [0, 1.08]], 3.4)
  // navel
  curve(ctx, [[-0.008, 1.06], [0, 1.052], [0.008, 1.06]], 3)

  return c
}

export function bodyTexture() {
  const t = new THREE.CanvasTexture(drawBody())
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** matching geometry: pecs + six-pack bumps on the front of the torso */
export function muscleBulge(x: number, y: number) {
  const pec = 0.032 * Math.exp(-((Math.abs(x) - 0.078) ** 2 / 0.0026 + (y - 1.335) ** 2 / 0.0035))
  let abs = 0
  if (Math.abs(x) < 0.075) {
    for (const cy of [1.205, 1.135, 1.07]) {
      abs += 0.0065 * Math.exp(-((Math.abs(x) - 0.035) ** 2 / 0.00045 + (y - cy) ** 2 / 0.0005))
    }
  }
  return pec + abs
}
