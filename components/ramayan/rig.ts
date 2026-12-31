import * as THREE from 'three'
import type { Expression, Pose } from '../book3d/story/types'
import type { BodyPlan } from './bodyForms'
import type { RightHand } from './spec'

/**
 * The skeleton of a Ramayan character and the poses it can take.
 *
 * Arms are three rotations each (shoulder, elbow, wrist). A pose gives them
 * either directly (`fk`) or as "put the wrist here, fingers pointing there"
 * (`reach`), which is solved with two-bone IK. That way one pose definition
 * lands correctly on every body plan. Everything else is plain numbers, so
 * going from one pose to the next is a blend of numbers and quaternions.
 *
 * Units and axes: the 1.85 m base model, feet at y = 0, facing +z.
 */

export const UPPER_LEN = 0.29
export const FORE_LEN = 0.272
export const SHOULDER_Y = 1.44
export const HIP_Y = 0.86
export const KNEE_Y = 0.5
export const ANKLE_Y = 0.05

export type Side = 1 | -1 // 1 = the character's left (+x)
export interface ArmQ {
  shoulder: THREE.Quaternion
  elbow: THREE.Quaternion
  wrist: THREE.Quaternion
}

type V3 = [number, number, number]
type Arm =
  | { fk: [V3, V3, V3]; curl: number }
  /** x is "outward from the body" for both sides, so a pose can be mirrored */
  | { reach: V3; elbow: V3; fingers: V3; palm: V3; curl: number }

/** joints that are just numbers */
export interface Body {
  spineX: number
  spineZ: number
  headX: number
  headY: number
  headZ: number
  /** how far the hips sink */
  drop: number
  hipL: number
  hipR: number
  kneeL: number
  kneeR: number
  ankleL: number
  ankleR: number
  /** the pleats hanging in front of a dhoti */
  pleatX: number
  pleatY: number
}
export const BODY_KEYS = [
  'spineX', 'spineZ', 'headX', 'headY', 'headZ', 'drop', 'hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR', 'pleatX', 'pleatY',
] as const satisfies readonly (keyof Body)[]

export const standing = (): Body => ({
  spineX: 0, spineZ: 0, headX: 0, headY: 0, headZ: 0, drop: 0, hipL: 0, hipR: 0, kneeL: 0, kneeR: 0, ankleL: 0, ankleR: 0, pleatX: 0, pleatY: 1,
})
const SIT: Partial<Body> = { drop: 0.36, hipL: -1.5, hipR: -1.5, kneeL: 1.5, kneeR: 1.5, pleatX: -1.32, pleatY: 0.52 }
const KNEEL: Partial<Body> = { drop: 0.43, hipL: -0.06, hipR: -0.06, kneeL: 1.6, kneeR: 1.6, ankleL: 1.35, ankleR: 1.35, pleatY: 0.74 }

// ---------------------------------------------------------------- arms
const RELAXED: Arm = { fk: [[0.04, 0, 0.13], [-0.22, 0, -0.04], [0.05, 0, 0.02]], curl: 0.38 }
/** upper arm slightly forward, forearm up, wrist turned so the fist's knuckle line is vertical */
const WEAPON: Arm = { fk: [[0.18, 0, 0.14], [-0.75, 0, 0], [-0.95, 0, 0]], curl: 1.4 }
/** abhaya mudra */
const ABHAYA: Arm = { fk: [[-0.45, 0, 0.3], [-2.2, 0, -0.1], [0.1, -Math.PI / 2, 0]], curl: 0.06 }
const JOINED: Arm = { reach: [0.02, 1.21, 0.235], elbow: [1, -0.7, -0.3], fingers: [0, 1, 0.22], palm: [-1, 0, 0], curl: 0.02 }
const FOLDED: Arm = { reach: [0.075, 1.06, 0.2], elbow: [1, -0.2, -0.6], fingers: [-0.9, -0.3, 0.2], palm: [0, -0.2, -1], curl: 0.3 }
const LAP: Arm = { reach: [0.14, 1.06, 0.3], elbow: [1, -0.1, -0.5], fingers: [0, -0.18, 1], palm: [0, -1, -0.1], curl: 0.25 }
const HIP: Arm = { reach: [0.2, 1.07, 0.05], elbow: [1, 0, -0.35], fingers: [-0.6, -0.6, 0.55], palm: [-0.7, 0.1, -0.7], curl: 0.35 }
const HEART: Arm = { reach: [0.09, 1.3, 0.205], elbow: [1, -0.8, -0.1], fingers: [-1, 0.22, 0.05], palm: [0, 0, -1], curl: 0.15 }
const BROW: Arm = { reach: [0.12, 1.555, 0.24], elbow: [0.7, -1, 0.3], fingers: [-0.62, 0.78, -0.12], palm: [-0.25, 0, -1], curl: 0.3 }
const CHEEK: Arm = { reach: [0.1, 1.5, 0.215], elbow: [0.8, -1, 0.1], fingers: [-0.45, 0.9, -0.2], palm: [-0.35, 0, -1], curl: 0.45 }

interface PoseSpec {
  r: Arm
  l: Arm
  body?: Partial<Body>
}
const POSES: Partial<Record<Pose, PoseSpec>> = {
  poise: { r: FOLDED, l: { ...FOLDED, reach: [0.075, 1.04, 0.225] } },
  namaste: { r: JOINED, l: JOINED, body: { spineX: 0.1, headX: 0.2 } },
  kneel: { r: JOINED, l: JOINED, body: { ...KNEEL, spineX: 0.2, headX: 0.32 } },
  bless: {
    r: { reach: [0.06, 1.3, 0.4], elbow: [1, -0.6, 0], fingers: [0, -0.1, 1], palm: [0, -1, -0.1], curl: 0.08 },
    l: RELAXED,
    body: { spineX: 0.1, headX: 0.26 },
  },
  throne: { r: LAP, l: LAP, body: SIT },
  slump: { r: BROW, l: LAP, body: { ...SIT, spineX: 0.24, headX: 0.36, headZ: -0.08 } },
  grieve: { r: HEART, l: RELAXED, body: { spineX: 0.12, headX: 0.3 } },
  weep: { r: CHEEK, l: { ...FOLDED, reach: [0.05, 1.08, 0.2] }, body: { spineX: 0.12, headX: 0.24, headZ: -0.1 } },
  demand: {
    r: { reach: [0.16, 1.3, 0.44], elbow: [0.7, -1, 0], fingers: [0.05, 0.12, 1], palm: [-0.15, 1, -0.1], curl: 0.12 },
    l: HIP,
    body: { headX: -0.06 },
  },
  aloof: {
    r: { reach: [-0.06, 1.2, 0.215], elbow: [1, -0.5, 0.1], fingers: [-1, 0.12, -0.1], palm: [0, 0, -1], curl: 0.3 },
    l: { reach: [-0.05, 1.16, 0.25], elbow: [1, -0.5, 0.1], fingers: [-1, 0.2, -0.15], palm: [0, 0, -1], curl: 0.3 },
    body: { headX: -0.08, spineX: -0.03 },
  },
  anger: {
    r: { reach: [0.25, 1.36, 0.3], elbow: [0.6, -1, -0.1], fingers: [-0.1, 1, 0.1], palm: [-1, 0, -0.3], curl: 1.4 },
    l: { fk: [[0.1, 0, 0.26], [-0.35, 0, -0.04], [0.05, 0, 0.02]], curl: 1.35 },
    body: { spineX: 0.06, headX: 0.04 },
  },
  comfort: {
    r: { reach: [0.12, 1.4, 0.42], elbow: [0.8, -1, 0], fingers: [0, 0.02, 1], palm: [-0.2, -1, 0], curl: 0.18 },
    l: RELAXED,
  },
  plead: {
    r: { reach: [0.13, 1.2, 0.36], elbow: [0.8, -0.8, -0.2], fingers: [0, 0.2, 1], palm: [-0.35, 1, 0], curl: 0.15 },
    l: { reach: [0.13, 1.2, 0.36], elbow: [0.8, -0.8, -0.2], fingers: [0, 0.2, 1], palm: [-0.35, 1, 0], curl: 0.15 },
    body: { spineX: 0.08, headX: 0.02 },
  },
  hug: {
    r: { reach: [0.1, 1.34, 0.36], elbow: [1, -0.4, 0], fingers: [-0.75, 0.15, 0.55], palm: [-0.4, 0, -1], curl: 0.2 },
    l: { reach: [0.1, 1.26, 0.36], elbow: [1, -0.4, 0], fingers: [-0.75, 0.15, 0.55], palm: [-0.4, 0, -1], curl: 0.2 },
    body: { spineX: 0.1, headX: 0.18, headZ: 0.14 },
  },
  wave: {
    r: { reach: [0.28, 1.68, 0.2], elbow: [1, -0.6, 0], fingers: [0.1, 1, 0.05], palm: [0, 0, 1], curl: 0.08 },
    l: RELAXED,
  },
}
const IDLE: PoseSpec = { r: RELAXED, l: RELAXED }

// ---------------------------------------------------------------- solving
const e = new THREE.Euler()
const m4 = new THREE.Matrix4()
const basis = (x: THREE.Vector3, y: THREE.Vector3, z: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(x, y, z))

function solveArm(arm: Arm, side: Side, plan: BodyPlan): ArmQ {
  if ('fk' in arm) {
    // written for the left side; mirror y and z rotations for the right
    const q = ([x, y, z]: V3) => new THREE.Quaternion().setFromEuler(e.set(x, y * side, z * side))
    return { shoulder: q(arm.fk[0]), elbow: q(arm.fk[1]), wrist: q(arm.fk[2]) }
  }
  const v = ([x, y, z]: V3) => new THREE.Vector3(x * side, y, z)
  const L1 = UPPER_LEN * plan.armScale[1]
  const L2 = FORE_LEN * plan.armScale[1]
  const S = new THREE.Vector3(side * plan.armX, SHOULDER_Y, 0)
  const to = v(arm.reach).sub(S)
  const d = THREE.MathUtils.clamp(to.length(), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.004)
  const n = to.normalize()
  const along = (L1 * L1 - L2 * L2 + d * d) / (2 * d)
  const out = Math.sqrt(Math.max(0, L1 * L1 - along * along))
  const pole = v(arm.elbow)
  pole.addScaledVector(n, -pole.dot(n)).normalize()
  const E = n.clone().multiplyScalar(along).addScaledVector(pole, out) // elbow, from the shoulder
  const u = E.clone().normalize()
  const f = n.clone().multiplyScalar(d).sub(E).normalize()
  // the limb hangs down −y and the elbow folds it toward +z
  const z = f.clone().addScaledVector(u, -f.dot(u)).normalize()
  const y = u.clone().negate()
  const shoulder = basis(y.clone().cross(z), y, z)
  const elbow = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -u.angleTo(f))
  // hand: fingers down −y, palm facing −side·x (see Hand.tsx)
  const hy = v(arm.fingers).normalize().negate()
  const palm = v(arm.palm)
  palm.addScaledVector(hy, -palm.dot(hy)).normalize()
  const hx = palm.multiplyScalar(-side)
  const hand = basis(hx, hy, hx.clone().cross(hy))
  return { shoulder, elbow, wrist: shoulder.clone().multiply(elbow).invert().multiply(hand) }
}

export interface Hands {
  r: number
  l: number
}
export interface SolvedPose {
  r: ArmQ
  l: ArmQ
  hands: Hands
  body: Body
}

/** `holds`: a weapon in the right fist overrides the pose's right arm */
export function solvePose(pose: Pose, plan: BodyPlan, holds = false): SolvedPose {
  const p = POSES[pose] ?? IDLE
  const r = holds ? WEAPON : p.r
  return {
    r: solveArm(r, -1, plan),
    l: solveArm(p.l, 1, plan),
    hands: { r: r.curl, l: p.l.curl },
    body: { ...standing(), ...p.body },
  }
}

/** the lab's standing pose: what the spec says the right hand does */
export function restPose(rightHand: RightHand, plan: BodyPlan): SolvedPose {
  const holds = rightHand === 'bow' || rightHand === 'gada' || rightHand === 'sword'
  const s = solvePose('idle', plan, holds)
  if (rightHand === 'blessing') {
    s.r = solveArm(ABHAYA, -1, plan)
    s.hands.r = ABHAYA.curl
  }
  return s
}

/** legs for walking; `phase` advances with distance. Arms swing separately. */
export function walkBody(phase: number, out: Body, female: boolean): Body {
  const s = Math.sin(phase)
  const k = female ? 0.45 : 1
  Object.assign(out, standing())
  out.hipL = -s * 0.42 * k
  out.hipR = s * 0.42 * k
  out.kneeL = Math.max(0, Math.cos(phase)) * 0.62 * k
  out.kneeR = Math.max(0, -Math.cos(phase)) * 0.62 * k
  out.drop = 0.012 + (1 - Math.abs(Math.cos(phase))) * 0.022 * k
  out.spineX = 0.04
  out.spineZ = Math.sin(phase) * 0.015
  // the front pleats are pushed out by whichever leg is forward
  out.pleatX = -Math.abs(s) * 0.26
  return out
}

/** what the frame needs to know to move a body on: see stepRig */
export interface Gait {
  pose: SolvedPose
  /** arms hang like this while walking */
  relaxed: SolvedPose
  female: boolean
  /** the right fist holds a bow, so that arm hardly swings */
  holds?: boolean
  moving: boolean
  /** 0 = standing in the pose … 1 = walking */
  walk: number
  phase: number
  /** head turn and nod, radians */
  look: number
  tilt: number
}
const X = new THREE.Vector3(1, 0, 0)
const swing = new THREE.Quaternion()
const step = standing()

/** eases the rig one frame toward the pose, mixed with the walk cycle; `snap` jumps there */
export function stepRig(rig: Rig, g: Gait, dt: number, snap = false) {
  const w = g.walk
  walkBody(g.phase, step, g.female)
  const k = snap ? 1 : 1 - Math.exp(-5.5 * dt)
  const legK = snap ? 1 : 1 - Math.exp(-14 * dt)
  for (const key of BODY_KEYS) {
    const add = key === 'headY' ? g.look : key === 'headX' ? g.tilt : 0
    const goal = g.pose.body[key] * (1 - w) + step[key] * w + add
    rig.body[key] += (goal - rig.body[key]) * (w > 0.3 && !key.startsWith('head') && !key.startsWith('spine') ? legK : k)
  }
  for (const side of ['l', 'r'] as const) {
    const from = g.moving ? g.relaxed[side] : g.pose[side]
    const dir = side === 'l' ? 1 : -1
    const amount = g.holds && side === 'r' ? 0.06 : g.female ? 0.16 : 0.34
    swing.setFromAxisAngle(X, dir * Math.sin(g.phase) * amount * w)
    swing.multiply(from.shoulder)
    rig[side].shoulder.slerp(swing, w > 0.3 ? legK : k)
    rig[side].elbow.slerp(from.elbow, k)
    rig[side].wrist.slerp(from.wrist, k)
  }
  rig.sway = Math.sin(g.phase) * w
}

/** what the Character component reads every frame */
export interface Rig {
  body: Body
  r: ArmQ
  l: ArmQ
  expression: Expression
  /** extra sway of a saree's skirt while walking */
  sway: number
}
export function makeRig(p: SolvedPose, expression: Expression): Rig {
  const c = (a: ArmQ): ArmQ => ({ shoulder: a.shoulder.clone(), elbow: a.elbow.clone(), wrist: a.wrist.clone() })
  return { body: { ...p.body }, r: c(p.r), l: c(p.l), expression, sway: 0 }
}
