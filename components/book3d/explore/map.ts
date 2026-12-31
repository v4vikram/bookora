import type { ComponentType } from 'react'
import type { MoodName, Vec2, Vec3, WorldId } from '../story/types'

/** something you can't walk through: round, or a box along the axes */
export type Block = { x: number; z: number; /** metres; default: too low or thin to block the camera */ h?: number } & ({ r: number } | { w: number; d: number })

/** the places of a story joined into one world the reader can walk through */
export interface WorldMap {
  /** draws everything; the page's own place is at the origin, so story coordinates keep working */
  View: ComponentType<{ at: WorldId; stage?: string; mood: MoodName }>
  /** where each place's origin is on the map */
  places: Partial<Record<WorldId, readonly [number, number, number]>>
  /** where the visitor stands when a page opens and what they face, in the place's own coordinates */
  spawn: Partial<Record<WorldId, { at: Vec2; look: Vec2 }>>
  bounds: { x0: number; x1: number; z0: number; z1: number }
  /** floor height; map coordinates, like everything below */
  height: (x: number, z: number) => number
  blocks: Block[]
  ceiling: (x: number, z: number) => number
  /** after driving `gone` metres: the space it takes, the visitor's place on it, and where they step down */
  chariot?: { blocks: (gone: number) => Block[]; seat: (gone: number) => Vec3; exit: (gone: number) => Vec3; length: number }
}

/** half the width of a person */
const BODY = 0.27
/** the highest step anyone can take */
const STEP = 0.3

/** moves (x, z) out of the block; returns null when it is not touching */
function pushOut(b: Block, x: number, z: number): Vec2 | null {
  const dx = x - b.x
  const dz = z - b.z
  if ('r' in b) {
    const d = Math.hypot(dx, dz)
    const min = b.r + BODY
    if (d >= min || d < 1e-4) return null
    return [b.x + (dx / d) * min, b.z + (dz / d) * min]
  }
  const ex = b.w / 2 + BODY - Math.abs(dx)
  const ez = b.d / 2 + BODY - Math.abs(dz)
  if (ex <= 0 || ez <= 0) return null
  return ex < ez ? [x + Math.sign(dx || 1) * ex, z] : [x, z + Math.sign(dz || 1) * ez]
}

/** one step from (x, z) to (nx, nz): slides along walls, refuses ledges */
export function walk(map: WorldMap, extra: Block[], x: number, z: number, nx: number, nz: number): Vec2 {
  const floor = map.height(x, z)
  const free = (px: number, pz: number) => map.height(px, pz) - floor <= STEP
  if (!free(nx, nz)) {
    if (free(nx, z)) nz = z
    else if (free(x, nz)) nx = x
    else return [x, z]
  }
  // twice, so that a push out of one block doesn't end inside its neighbour
  for (let pass = 0; pass < 2; pass++) {
    for (const list of [map.blocks, extra]) {
      for (const b of list) {
        const p = pushOut(b, nx, nz)
        if (p) [nx, nz] = p
      }
    }
  }
  const { x0, x1, z0, z1 } = map.bounds
  nx = Math.min(x1, Math.max(x0, nx))
  nz = Math.min(z1, Math.max(z0, nz))
  return free(nx, nz) ? [nx, nz] : [x, z]
}

/** how much of the way (0…1) from a to b the camera can go before it hits a wall */
export function clearWay(map: WorldMap, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  const N = 14
  for (let i = 1; i <= N; i++) {
    const f = i / N
    const x = ax + (bx - ax) * f
    const y = ay + (by - ay) * f
    const z = az + (bz - az) * f
    for (const b of map.blocks) {
      if (!b.h || y > b.h + 0.2) continue
      const m = 0.18
      const hit = 'r' in b ? Math.hypot(x - b.x, z - b.z) < b.r + m : Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m
      if (hit) return Math.max(0.12, (i - 1) / N)
    }
  }
  return 1
}
