import type { Expression, Pose } from '../story/types'

/**
 * Joint angles in radians.
 * Conventions (character faces local +z):
 *  - legs/arms: negative X swings the limb FORWARD, positive X swings it back
 *  - arm Z: left arm +Z = outward, right arm -Z = outward
 *  - knee: positive X bends the shin backward
 */
export interface Joints {
  legL: number
  legR: number
  kneeL: number
  kneeR: number
  armLx: number
  armLz: number
  armRx: number
  armRz: number
  spineX: number
  spineZ: number
  headX: number
  headY: number
  headZ: number
  bodyY: number
}

export const JOINT_KEYS = [
  'legL', 'legR', 'kneeL', 'kneeR', 'armLx', 'armLz', 'armRx', 'armRz',
  'spineX', 'spineZ', 'headX', 'headY', 'headZ', 'bodyY',
] as const satisfies readonly (keyof Joints)[]

export function zeroJoints(): Joints {
  return { legL: 0, legR: 0, kneeL: 0, kneeR: 0, armLx: 0, armLz: 0.08, armRx: 0, armRz: -0.08, spineX: 0, spineZ: 0, headX: 0, headY: 0, headZ: 0, bodyY: 0 }
}

const SIT: Partial<Joints> = { legL: -1.55, legR: -1.55, kneeL: 1.55, kneeR: 1.55, bodyY: -0.4, spineX: -0.04, armLx: -0.55, armRx: -0.55, armLz: 0.05, armRz: -0.05 }

/** target joints for a pose at time t (seconds) */
export function poseJoints(pose: Pose, t: number, out: Joints): Joints {
  Object.assign(out, zeroJoints())
  const breathe = Math.sin(t * 1.6) * 0.02
  out.spineX = breathe

  switch (pose) {
    case 'idle':
      out.armLz = 0.1 + Math.sin(t * 1.6) * 0.015
      out.armRz = -0.1 - Math.sin(t * 1.6) * 0.015
      out.headZ = Math.sin(t * 0.7) * 0.03
      break
    case 'sit':
      Object.assign(out, SIT)
      out.spineX += breathe
      break
    case 'sitHold':
      Object.assign(out, SIT)
      out.armRx = -1.05
      out.armRz = 0.12
      break
    case 'cold':
      out.armLx = -0.95
      out.armLz = -0.75
      out.armRx = -0.95
      out.armRz = 0.75
      out.spineX = 0.14
      out.headX = 0.18
      out.spineZ = Math.sin(t * 34) * 0.012 // shivering
      break
    case 'umbrella':
      out.armRx = -2.5
      out.armRz = -0.06
      out.armLz = 0.1
      break
    case 'give':
      out.armLx = -1.15
      out.armLz = -0.28
      out.armRx = -1.15
      out.armRz = 0.28
      out.spineX = 0.08
      out.headX = 0.12
      break
    case 'read':
      out.armLx = -1.5
      out.armLz = -0.32
      out.armRx = -1.5
      out.armRz = 0.32
      out.headX = 0.3
      break
    case 'shy':
      out.armLx = 0.38
      out.armLz = -0.12
      out.armRx = 0.38
      out.armRz = 0.12
      out.headX = 0.3
      out.headY = Math.sin(t * 0.9) * 0.08
      out.spineZ = Math.sin(t * 0.9) * 0.03
      break
    case 'hug':
      out.armLx = -1.5
      out.armLz = -0.32
      out.armRx = -1.45
      out.armRz = 0.32
      out.spineX = 0.12
      out.headZ = 0.22
      out.headX = 0.08
      break
    case 'wave':
      out.armRz = -2.5 + Math.sin(t * 8) * 0.25
      break
  }
  return out
}

/** walk cycle, `phase` advances with distance travelled */
export function walkJoints(phase: number, out: Joints): Joints {
  const s = Math.sin(phase)
  out.legL = s * 0.55
  out.legR = -s * 0.55
  out.kneeL = Math.max(0, -Math.sin(phase - 0.6)) * 0.75
  out.kneeR = Math.max(0, Math.sin(phase - 0.6)) * 0.75
  out.armLx = -s * 0.42
  out.armRx = s * 0.42
  out.armLz = 0.1
  out.armRz = -0.1
  out.spineX = 0.05
  out.spineZ = 0
  out.headX = 0
  out.headY = 0
  out.headZ = 0
  out.bodyY = Math.abs(Math.cos(phase)) * 0.045 - 0.02
  return out
}

export interface Face {
  eyeOpen: number // 1 open, ~0.2 = happy closed eyes (^ ^)
  blush: number
  mouth: 'neutral' | 'smile' | 'sad' | 'o' | 'laugh'
  mouthScale: number
  browY: number
  browTilt: number // + = worried / sad
}

export function faceFor(expr: Expression): Face {
  switch (expr) {
    case 'smile':
      return { eyeOpen: 1, blush: 0.15, mouth: 'smile', mouthScale: 1, browY: 0.005, browTilt: 0 }
    case 'shy':
      return { eyeOpen: 0.7, blush: 0.75, mouth: 'smile', mouthScale: 0.65, browY: 0, browTilt: 0.18 }
    case 'sad':
      return { eyeOpen: 0.8, blush: 0, mouth: 'sad', mouthScale: 0.8, browY: 0, browTilt: 0.35 }
    case 'surprised':
      return { eyeOpen: 1.25, blush: 0.2, mouth: 'o', mouthScale: 1, browY: 0.025, browTilt: -0.05 }
    case 'laugh':
      return { eyeOpen: 0.22, blush: 0.35, mouth: 'laugh', mouthScale: 1, browY: 0.015, browTilt: 0 }
    case 'love':
      return { eyeOpen: 0.25, blush: 0.9, mouth: 'smile', mouthScale: 1.05, browY: 0.012, browTilt: 0.05 }
    default:
      return { eyeOpen: 1, blush: 0, mouth: 'neutral', mouthScale: 1, browY: 0, browTilt: 0 }
  }
}
