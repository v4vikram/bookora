import * as THREE from 'three'
import { muscleBulge } from './bodyTexture'
import { backShape } from './detailTextures'
import type { FaceShape, Form } from './spec'

/**
 * Body plans, in the 1.85 m base model's units (the whole character is then
 * scaled to its height). Profiles are [radius, y], bottom → top.
 */

export type Profile = [number, number][]

// head: an egg with a narrower chin (head-local, origin at eye level)
export const HEAD_PROFILE: Profile = [
  [0.001, -0.14], [0.02, -0.137], [0.045, -0.122], [0.07, -0.095], [0.09, -0.056], [0.105, -0.012],
  [0.112, 0.03], [0.11, 0.07], [0.098, 0.102], [0.075, 0.126], [0.04, 0.139], [0.001, 0.143],
]
export const HEAD_X = 0.93
export const HEAD_Z = 1.06

/** how much wider the cheeks and jaw are, and how far the chin drops (metres) */
const SHAPES: Record<FaceShape, { cheek: number; jaw: number; chin: number }> = {
  oval: { cheek: 0, jaw: 0, chin: 0 },
  round: { cheek: 0.08, jaw: 0.21, chin: -0.005 },
  square: { cheek: 0.03, jaw: 0.27, chin: 0.004 },
  long: { cheek: -0.05, jaw: 0.03, chin: 0.015 },
}

/** bend anything that hugs the head (skull, face decal, hair, beard) to a face shape */
export function shapeHead<G extends THREE.BufferGeometry>(g: G, shape: FaceShape, amount = 1): G {
  const s = SHAPES[shape]
  if (shape === 'oval') return g
  const p = g.attributes.position as THREE.BufferAttribute
  const bell = (y: number, at: number, w: number) => Math.exp(-(((y - at) / w) ** 2))
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const wide = 1 + amount * (s.cheek * bell(y, -0.02, 0.05) + s.jaw * bell(y, -0.095, 0.04))
    p.setX(i, p.getX(i) * wide)
    if (y < -0.05) p.setY(i, y - s.chin * Math.min(1, (-0.05 - y) / 0.09))
  }
  g.computeVertexNormals()
  return g
}

const MALE_TORSO: Profile = [
  [0.15, 1.0], [0.148, 1.08], [0.158, 1.18], [0.185, 1.3], [0.2, 1.38], [0.192, 1.45], [0.13, 1.5], [0.06, 1.535], [0.001, 1.54],
]
// narrower waist and shoulders, fuller at the hips
const FEMALE_TORSO: Profile = [
  [0.158, 1.0], [0.136, 1.09], [0.128, 1.17], [0.146, 1.27], [0.16, 1.35], [0.163, 1.42], [0.118, 1.49], [0.056, 1.53], [0.001, 1.54],
]
// what is worn below the waist, as seen from outside
const DHOTI: Profile = [[0.2, 0.74], [0.202, 0.86], [0.186, 0.98], [0.172, 1.06]]
export const SAREE: Profile = [[0.21, 0.04], [0.2, 0.22], [0.186, 0.52], [0.178, 0.76], [0.17, 0.9], [0.16, 1.0], [0.152, 1.06]]
export const SAREE_Z = 0.82

export interface BodyPlan {
  torso: Profile
  torsoZ: number
  lower: Profile
  lowerZ: number
  /** front of the chest pushed out (pecs/abs or bust), metres */
  front: (x: number, y: number, build: number) => number
  /** back pushed out (shoulder blades, spine groove) */
  back: (x: number, y: number, build: number) => number
  shoulderX: number
  shoulderR: number
  armX: number
  /** limb thickness and length multipliers */
  armScale: [number, number, number]
  /** draw painted muscle lines on torso and limbs */
  lines: boolean
}

function bust(x: number, y: number) {
  const dx = Math.abs(x) - 0.066
  const dy = y - 1.335
  return 0.046 * Math.exp(-(dx * dx) / (2 * 0.04 * 0.04) - (dy * dy) / (2 * 0.044 * 0.044))
}

const MALE: BodyPlan = {
  torso: MALE_TORSO,
  torsoZ: 0.68,
  lower: DHOTI,
  lowerZ: 0.8,
  front: (x, y, b) => muscleBulge(x, y) * b,
  back: (x, y, b) => backShape(x, y) * b,
  shoulderX: 0.2,
  shoulderR: 0.072,
  armX: 0.215,
  armScale: [1, 1, 1],
  lines: true,
}

export const PLANS: Record<Form, BodyPlan> = {
  male: MALE,
  vanara: MALE,
  female: {
    torso: FEMALE_TORSO,
    torsoZ: 0.7,
    lower: SAREE,
    lowerZ: SAREE_Z,
    front: (x, y) => bust(x, y),
    back: () => 0,
    shoulderX: 0.165,
    shoulderR: 0.058,
    armX: 0.178,
    armScale: [0.8, 0.96, 0.8],
    lines: false,
  },
}

export function lerpProfile(p: Profile, y: number) {
  if (y <= p[0][1]) return p[0][0]
  for (let i = 1; i < p.length; i++) {
    if (y <= p[i][1]) {
      const [r0, y0] = p[i - 1]
      const [r1, y1] = p[i]
      return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)
    }
  }
  return p[p.length - 1][0]
}

/** a point on the body surface at height y, angle a (0 = front, +π/2 = the character's left) */
export function surface(plan: BodyPlan, build: number, y: number, a: number, lift = 0) {
  const torso = y >= 1.0
  const r = torso ? lerpProfile(plan.torso, y) : lerpProfile(plan.lower, y)
  const zs = torso ? plan.torsoZ : plan.lowerZ
  const x = r * Math.sin(a)
  let z = r * Math.cos(a) * zs
  if (torso) z += Math.cos(a) > 0 ? plan.front(x, y, build) : -plan.back(x, y, build)
  const p = new THREE.Vector3(x, y, z)
  const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)).normalize()
  return p.addScaledVector(out, lift)
}
export type Surf = (y: number, a: number, lift?: number) => THREE.Vector3
