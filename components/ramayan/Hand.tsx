import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * A hand with a palm, four 3-joint fingers, a 2-joint thumb and nails.
 * Local space: wrist at the origin, hand hanging down −y, palm facing the
 * body (−side · x), thumb toward the front (+z).
 *
 * `curl` 0 = open/relaxed, ~1.4 = a closed fist (e.g. gripping the bow).
 *
 * The parts are merged into one skin mesh and one nail mesh: a character has
 * two hands, and twenty-five draw calls for each of them is a lot on a phone.
 */

const FINGERS = [
  // z offset, length, radius, splay
  { z: 0.024, len: 0.08, r: 0.0084, splay: -0.07 }, // index
  { z: 0.008, len: 0.088, r: 0.0087, splay: -0.015 }, // middle
  { z: -0.008, len: 0.083, r: 0.0082, splay: 0.04 }, // ring
  { z: -0.023, len: 0.067, r: 0.0072, splay: 0.1 }, // little
]
// share of the length per joint, and how much of the curl each joint takes
const SEG = [0.43, 0.31, 0.26]
const CURL = [0.9, 1.15, 0.8]

interface Props {
  side: 1 | -1
  curl: number
  skin: THREE.Material
  nail: THREE.Material
}

function capsule(r: number, len: number) {
  return new THREE.CapsuleGeometry(r, Math.max(0.001, len - r * 2), 4, 10).translate(0, -len / 2, 0)
}
type V3 = [number, number, number]
/** a joint: everything built inside it moves with it */
const joint = (parent: THREE.Matrix4, at: V3, turn: V3) =>
  parent.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(1, 1, 1)))

function buildHand(side: 1 | -1, curl: number) {
  const skin: THREE.BufferGeometry[] = []
  const nails: THREE.BufferGeometry[] = []
  const ball = (w: number, h: number, scale: V3, at: V3) => new THREE.SphereGeometry(1, w, h).scale(...scale).translate(...at)
  // fingers fold toward the palm: −side around z
  const fold = (k: number) => -side * curl * k

  // palm, slightly cupped: a flattened block plus the thumb's muscle pad
  skin.push(new RoundedBoxGeometry(0.028, 0.078, 0.068, 5, 0.0135).translate(0, -0.043, 0), ball(16, 12, [0.012, 0.024, 0.015], [-side * 0.008, -0.034, 0.02]))
  const root = new THREE.Matrix4()
  for (const f of FINGERS) {
    let m = joint(root, [0, -0.08, f.z], [f.splay, 0, fold(CURL[0])])
    // knuckle bump on the back of the hand
    skin.push(ball(10, 8, [f.r * 1.05, f.r * 1.05, f.r * 1.05], [side * 0.006, 0.002, 0]).applyMatrix4(m))
    SEG.forEach((k, i) => {
      if (i) m = joint(m, [0, -f.len * SEG[i - 1], 0], [0, 0, fold(CURL[i])])
      skin.push(capsule(f.r * (1 - i * 0.1), f.len * k + f.r).applyMatrix4(m))
    })
    // nail on the back of the fingertip
    nails.push(ball(10, 6, [f.r * 0.45, f.r * 1.25, f.r * 0.78], [side * f.r * 0.62, -f.len * SEG[2] * 0.62, 0]).applyMatrix4(m))
  }
  // thumb: comes off the front of the palm and wraps in as the hand closes
  let m = joint(root, [-side * 0.008, -0.03, 0.03], [-0.3 - curl * 0.45, 0, -side * (0.12 + curl * 0.5)])
  skin.push(capsule(0.0105, 0.04).applyMatrix4(m))
  m = joint(m, [0, -0.036, 0], [-curl * 0.2, 0, -side * curl * 0.55])
  skin.push(capsule(0.0095, 0.032).applyMatrix4(m))
  nails.push(ball(10, 6, [0.0045, 0.012, 0.0075], [side * 0.006, -0.02, 0.002]).applyMatrix4(m))

  // the palm comes without an index, the round parts with one
  const merge = (list: THREE.BufferGeometry[]) => {
    const flat = list.map((g) => (g.index ? g.toNonIndexed() : g))
    const g = mergeGeometries(flat)
    for (const x of [...list, ...flat]) x.dispose()
    return g
  }
  return { skin: merge(skin), nails: merge(nails) }
}

export function Hand({ side, curl, skin, nail }: Props) {
  const geo = useMemo(() => buildHand(side, curl), [side, curl])
  useEffect(
    () => () => {
      geo.skin.dispose()
      geo.nails.dispose()
    },
    [geo],
  )
  return (
    <group>
      <mesh geometry={geo.skin} material={skin} />
      <mesh geometry={geo.nails} material={nail} />
    </group>
  )
}
