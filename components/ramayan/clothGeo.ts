import * as THREE from 'three'
import type { Surf } from './bodyForms'

/** a flat strip of cloth that follows a curve over the body */
export function ribbon(points: THREE.Vector3[], width: number, segs = 64, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal')
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const edgeA: THREE.Vector3[] = []
  const edgeB: THREE.Vector3[] = []
  for (let i = 0; i <= segs; i++) {
    const u = i / segs
    const p = curve.getPointAt(u)
    const t = curve.getTangentAt(u)
    // outward from the body's vertical axis, tipped up near the shoulders
    const out = new THREE.Vector3(p.x, Math.max(0, p.y - 1.42) * 3, p.z / 0.7).normalize()
    const side = new THREE.Vector3().crossVectors(t, out).normalize().multiplyScalar(width / 2)
    const a = p.clone().add(side)
    const b = p.clone().sub(side)
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z)
    uv.push(0, u, 1, u)
    edgeA.push(a)
    edgeB.push(b)
    if (i < segs) {
      const k = i * 2
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return { geometry: g, edgeA, edgeB, curve }
}

export const tube = (pts: THREE.Vector3[], r: number, segs = 64, closed = false) =>
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), segs, r, 6, closed)

/** a tube that thins from r0 at the start to r1 at the end (tails, braids) */
export function taperedTube(pts: THREE.Vector3[], r0: number, r1: number, segs = 48, radial = 10) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
  const g = new THREE.TubeGeometry(curve, segs, 1, radial, false)
  const pos = g.attributes.position as THREE.BufferAttribute
  const v = new THREE.Vector3()
  for (let i = 0; i <= segs; i++) {
    const c = curve.getPointAt(i / segs)
    const r = r0 + (r1 - r0) * (i / segs)
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c)
      pos.setXYZ(k, v.x, v.y, v.z)
    }
  }
  g.computeVertexNormals()
  return g
}

/**
 * cloth wrapped round the body: a band whose centre height and half-height
 * can vary with the angle a (so it can run diagonally, like an uttariya).
 * u runs once round the body (seam at the back), v across the band.
 */
export function wrapBand(S: Surf, centre: (a: number) => number, half: (a: number) => number, lift: number, cols = 72, rows = 10) {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= cols; i++) {
    const a = -Math.PI + (i / cols) * Math.PI * 2
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      const p = S(centre(a) + (v * 2 - 1) * half(a), a, lift)
      pos.push(p.x, p.y, p.z)
      uv.push(i / cols, v)
    }
  }
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const a = i * (rows + 1) + j
      const b = a + rows + 1
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** the top and bottom edges of a wrapBand, for gold piping */
export function bandEdges(S: Surf, centre: (a: number) => number, half: (a: number) => number, lift: number, n = 48) {
  const top: THREE.Vector3[] = []
  const bottom: THREE.Vector3[] = []
  for (let i = 0; i < n; i++) {
    const a = -Math.PI + (i / n) * Math.PI * 2
    top.push(S(centre(a) + half(a), a, lift + 0.002))
    bottom.push(S(centre(a) - half(a), a, lift + 0.002))
  }
  return { top, bottom }
}
