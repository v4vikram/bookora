import { rng } from '../World'

type Spot = [x: number, z: number, size: number]

function scatter(seed: number, count: number, near: number, wide: number, z0: number, z1: number) {
  const r = rng(seed)
  const out: Spot[] = []
  while (out.length < count) {
    const x = (r() - 0.5) * wide
    const z = z0 + r() * (z1 - z0)
    if (Math.abs(x) < near + r() * 5) continue
    out.push([x, z, 1.1 + r() * 0.9])
  }
  return out
}

/** the forest on both sides of the road out of the city, as the story's camera sees it */
export const nagarTrees = () => scatter(17, 90, 8, 100, -8, 77)

/** the same forest for visitors on foot: denser along the road, and open at the river bank */
export const forestTrees = () => [...nagarTrees().filter(([, z]) => z < 58), ...scatter(41, 70, 6.5, 56, 9, 57)]
