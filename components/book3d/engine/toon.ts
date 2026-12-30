import * as THREE from 'three'

let gradient: THREE.DataTexture | null = null

/** 3-step light ramp → the soft "cel-shaded" look used for characters */
export function toonGradient() {
  if (!gradient) {
    const data = new Uint8Array([90, 170, 255])
    gradient = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
    gradient.minFilter = THREE.NearestFilter
    gradient.magFilter = THREE.NearestFilter
    gradient.generateMipmaps = false
    gradient.needsUpdate = true
  }
  return gradient
}

export function toon(color: string, extra: THREE.MeshToonMaterialParameters = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), ...extra })
}

/** frame-rate independent exponential smoothing */
export function damp(current: number, target: number, lambda: number, dt: number) {
  return THREE.MathUtils.damp(current, target, lambda, dt)
}

/** damp an angle the short way around */
export function dampAngle(current: number, target: number, lambda: number, dt: number) {
  let diff = target - current
  diff = Math.atan2(Math.sin(diff), Math.cos(diff))
  return current + diff * (1 - Math.exp(-lambda * dt))
}

export function smoothstep(x: number) {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}
