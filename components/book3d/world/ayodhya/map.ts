import type { Block, WorldMap } from '../../explore/map'
import { RATH, RIDE_TO } from './Nagar'
import { forestTrees } from './trees'

/**
 * Ayodhya as one place you can walk through, in the city's coordinates:
 *
 *   z = −56 … −34   palace: the court, Kaikeyi's chamber to its right
 *   z = −34 … −13   the palace street with its bazaar
 *   z = −12         city gate
 *   z = −10 … 60    the road through the forest
 *   z =  62         the river Tamasa
 *
 * World.tsx files build each place around its own origin; `places` says where
 * that origin lies here.
 */
export const PLACES = { nagar: [0, 0, 0], sabha: [0, 0.5, -44], kaksh: [17, 0.4, -47] } as const
export const RIVER_Z = 62

export interface House { x: number; z: number; w: number; h: number; d: number }
export const HOUSES: House[] = [
  // just inside the gate, as in the story
  { x: -9.5, z: -16, w: 5, h: 5.5, d: 5 }, { x: 9.5, z: -16, w: 5, h: 6.5, d: 5 }, { x: -16, z: -19, w: 6, h: 8, d: 6 }, { x: 16, z: -19, w: 6, h: 7, d: 6 },
  { x: -23, z: -17, w: 6, h: 6, d: 6 }, { x: 24, z: -17, w: 6, h: 6, d: 6 },
  // along the bazaar
  { x: -10, z: -22.4, w: 5.6, h: 7, d: 6 }, { x: 10, z: -22.4, w: 5.6, h: 5.8, d: 6 }, { x: -10.4, z: -29, w: 6, h: 6.2, d: 5.6 }, { x: 10.6, z: -29, w: 5.6, h: 7.6, d: 5.6 },
  { x: -18, z: -28, w: 6, h: 6, d: 7 }, { x: 19, z: -28, w: 6, h: 8.4, d: 6 }, { x: -25, z: -27, w: 5, h: 7, d: 7 }, { x: 25.5, z: -26, w: 5, h: 6, d: 6 },
  // around the palace
  { x: -15.5, z: -40, w: 6, h: 7, d: 7 }, { x: -16, z: -50, w: 7, h: 9, d: 7 }, { x: -24, z: -38, w: 6, h: 6, d: 7 }, { x: -24.5, z: -48, w: 6, h: 8, d: 8 },
  { x: 26, z: -46, w: 4.5, h: 7, d: 9 }, { x: -9, z: -60, w: 7, h: 9, d: 6 }, { x: 1, z: -61, w: 8, h: 11, d: 6 }, { x: 11, z: -60, w: 7, h: 8, d: 6 }, { x: 20, z: -59, w: 7, h: 9.5, d: 6 },
]

/** stalls of the bazaar: both sides of the street, facing it */
export const STALLS = [-1, 1].flatMap((s) => [-17, -20.6, -24.2, -27.8].map((z) => ({ x: s * 5.4, z: z + (s > 0 ? 0.8 : 0) })))
export const WELL = { x: 8.6, z: -37.2, r: 0.95 }
export const GARDEN: [number, number, number][] = [[9, -45.5, 1], [9.3, -50.5, 1.2], [-9.6, -37.4, 1.1], [-9.4, -46, 1.2], [-9.8, -52, 1], [13, -37, 0.9], [22.5, -38.5, 1.2]]
/** street lamps */
export const LAMPS: [number, number][] = [[-3.7, -15.2], [3.7, -15.2], [-3.7, -22.4], [3.7, -22.4], [-3.7, -30.6], [3.7, -30.6], [13.4, -40.8], [20.6, -40.8]]

/** steps up from the street: x, z and size of the whole flight, and which way it rises */
export const STEPS = [
  { x: 0, z: -33.8, w: 7, d: 1.2, top: 0.5, along: 'z', dir: -1 },
  { x: 7.2, z: -43.1, w: 1.2, d: 2.4, top: 0.5, along: 'x', dir: -1 },
  { x: 17, z: -41.5, w: 5, d: 1.2, top: 0.4, along: 'z', dir: -1 },
] as const
/** how many treads each flight has */
export const TREADS = 3

const [, SY, SZ] = PLACES.sabha
const [KX, KY, KZ] = PLACES.kaksh
const inside = (x: number, z: number, x0: number, x1: number, z0: number, z1: number) => x >= x0 && x <= x1 && z >= z0 && z <= z1

function height(x: number, z: number) {
  if (inside(x, z, -6.6, 6.6, SZ - 9.6, SZ + 9.6)) {
    const lz = z - SZ
    const ax = Math.abs(x)
    const dais = lz > -8.3 ? (ax < 2.7 && lz < -4.6 ? 0.45 : ax < 3 && lz < -4.2 ? 0.3 : ax < 3.3 && lz < -3.8 ? 0.15 : 0) : 0
    return SY + dais
  }
  if (inside(x, z, KX - 5.75, KX + 5.75, KZ - 5.1, KZ + 5.1)) return KY
  for (const s of STEPS) {
    if (!inside(x, z, s.x - s.w / 2, s.x + s.w / 2, s.z - s.d / 2, s.z + s.d / 2)) continue
    const run = s.along === 'z' ? s.d : s.w
    const from = (s.along === 'z' ? z - s.z : x - s.x) * s.dir + run / 2
    return (s.top * Math.min(TREADS, Math.floor((from / run) * TREADS) + 1)) / (TREADS + 1)
  }
  return 0
}

function blocks(): Block[] {
  const out: Block[] = [
    // gate and city wall
    { x: -4.5, z: -12, r: 1.65, h: 6.4 }, { x: 4.5, z: -12, r: 1.65, h: 6.4 },
    { x: -15.5, z: -12.4, w: 20.4, d: 1.2, h: 4 }, { x: 15.5, z: -12.4, w: 20.4, d: 1.2, h: 4 },
    // court: back wall, throne, lamps
    { x: 0, z: SZ - 8.5, w: 13, d: 0.4, h: 5.9 }, { x: 0, z: SZ - 6.75, w: 1.4, d: 1, h: 2 },
    { x: -2.95, z: SZ - 3.4, r: 0.2 }, { x: 2.95, z: SZ - 3.4, r: 0.2 }, { x: -3.4, z: SZ + 1, r: 0.2 }, { x: 3.4, z: SZ + 1, r: 0.2 },
    // chamber: walls, bed, pillars, lamps
    { x: KX, z: KZ - 4, w: 11.4, d: 0.5, h: 4.6 }, { x: KX - 5.5, z: KZ - 1, w: 0.5, d: 6.3, h: 4.6 }, { x: KX + 5.5, z: KZ - 1, w: 0.5, d: 6.3, h: 4.6 },
    { x: KX - 3.4, z: KZ - 2.2, w: 2.3, d: 2.8, h: 0.7 }, { x: KX - 5, z: KZ + 2.2, r: 0.46 }, { x: KX + 5, z: KZ + 2.2, r: 0.46 },
    { x: KX + 2.7, z: KZ - 2.6, r: 0.2 }, { x: KX - 1.5, z: KZ - 3.1, r: 0.2 }, { x: KX + 4.4, z: KZ - 0.4, r: 0.2 },
    { x: WELL.x, z: WELL.z, r: WELL.r + 0.1 },
  ]
  for (const s of [-1, 1]) for (const z of [-7.6, -4.2, -0.8, 2.6, 6]) out.push({ x: s * 4.6, z: SZ + z, r: 0.46 })
  for (const h of HOUSES) out.push(h)
  for (const s of STALLS) out.push({ x: s.x, z: s.z, w: 1.5, d: 2.3, h: 1 })
  for (const [x, z] of LAMPS) out.push({ x, z, r: 0.2 })
  for (const [x, z, s] of [...forestTrees(), ...GARDEN]) out.push({ x, z, r: 0.24 * s })
  return out
}

export const AYODHYA: Omit<WorldMap, 'View'> = {
  places: PLACES,
  spawn: {
    sabha: { at: [1.6, 3.4], look: [0, -4] },
    kaksh: { at: [2.3, 2.7], look: [0, -1.2] },
    // in line with the gate's opening: the towers would push the camera forward
    nagar: { at: [0.9, -8.3], look: [0, -4.4] },
  },
  bounds: { x0: -25.5, x1: 25.5, z0: -56.5, z1: RIVER_Z - 0.6 },
  height,
  blocks: blocks(),
  // Kaikeyi's chamber has a roof: the camera stays under it
  ceiling: (x, z) => (inside(x, z, KX - 5.6, KX + 5.6, KZ - 4.2, KZ + 2.8) ? KY + 3.9 : Infinity),
  chariot: {
    // the car and its two horses
    blocks: (gone) => [
      { x: 0, z: RATH.from + gone, w: 2.4, d: 2.1 },
      { x: 0, z: RATH.from + gone + 2.6, w: 1.5, d: 2.7 },
    ],
    // the free spot beside Ram
    seat: (gone) => [-0.56, RATH.floor, RATH.from + gone + 0.58],
    exit: (gone) => [-1.75, 0, RATH.from + gone - 0.3],
    length: RIDE_TO - RATH.from,
  },
}
