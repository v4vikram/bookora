import * as THREE from 'three'
import type { CharacterId } from '../story/types'
import { createMoodState } from './moods'

export interface Visitor {
  /** in the same coordinates as `positions` */
  position: THREE.Vector3
  /** did namaste: people nearby answer until this clock time */
  greetUntil: number
  /** people in the way add to this; the visitor steps aside by it */
  push: THREE.Vector2
  /** standing on the chariot */
  aboard: boolean
}

/**
 * Per-frame mutable state shared between 3D components.
 *
 * Values that change every frame (positions, the blended mood, page clock)
 * live here instead of React state, so they never trigger re-renders.
 * React state is only used for things the UI reacts to (page index, taps).
 */
export const runtime = {
  /** clock time when the current page started */
  pageStart: 0,
  /** where each character on stage is standing; they add and remove themselves */
  positions: { aarav: new THREE.Vector3(), meera: new THREE.Vector3() } as Record<CharacterId, THREE.Vector3 | undefined>,
  yaw: { aarav: 0, meera: 0 } as Record<CharacterId, number>,
  /** smoothly blended lighting/weather values */
  mood: createMoodState(),
  /** reader's camera drag offset (limited) */
  look: { yaw: 0, pitch: 0, zoom: 1, targetYaw: 0, targetPitch: 0, targetZoom: 1, dragging: false },
  /** the reader's own avatar while they walk around in the story; null in story mode */
  visitor: null as Visitor | null,
  /** the chariot: metres driven and seconds since it set off on this page */
  rath: { gone: 0, since: 0 },
  /** lower particle counts and effects on small/weak devices */
  lowPower: typeof window !== 'undefined' && (window.matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency ?? 8) <= 4),
}

/** explore mode: is someone standing at this spot so close to the camera that they would fill the picture? Then they are not drawn. */
export function inFrontOfLens(camera: THREE.Camera, x: number, y: number, z: number) {
  if (!runtime.visitor) return false
  const c = camera.position
  return Math.hypot(c.x - x, Math.max(0, c.y - y - 1.8), c.z - z) < 1.15
}

/**
 * Quality switches. Can be forced from the URL for testing, e.g.
 *   ?q=noshadows,nopost,lowres
 */
const flags = new Set((typeof location !== 'undefined' ? new URLSearchParams(location.search).get('q') ?? '' : '').split(','))
export const quality = {
  shadows: !flags.has('noshadows'),
  post: !flags.has('nopost'),
  msaa: !flags.has('nomsaa') && !runtime.lowPower,
  lowres: flags.has('lowres'),
  pointLights: !flags.has('nolights'),
}

// handy for debugging in the browser console (dev builds only)
if (process.env.NODE_ENV !== 'production') (window as unknown as { __runtime: typeof runtime }).__runtime = runtime
