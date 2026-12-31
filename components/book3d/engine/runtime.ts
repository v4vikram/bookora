import * as THREE from 'three'
import type { CharacterId } from '../story/types'
import { createMoodState } from './moods'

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
  /** lower particle counts and effects on small/weak devices */
  lowPower: typeof window !== 'undefined' && (window.matchMedia('(max-width: 760px)').matches || (navigator.hardwareConcurrency ?? 8) <= 4),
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
