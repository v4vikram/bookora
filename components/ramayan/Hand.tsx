import { useMemo } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/**
 * A hand with a palm, four 3-joint fingers, a 2-joint thumb and nails.
 * Local space: wrist at the origin, hand hanging down −y, palm facing the
 * body (−side · x), thumb toward the front (+z).
 *
 * `curl` 0 = open/relaxed, ~1.4 = a closed fist (e.g. gripping the bow).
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
  const g = new THREE.CapsuleGeometry(r, Math.max(0.001, len - r * 2), 4, 10)
  g.translate(0, -len / 2, 0)
  return g
}

export function Hand({ side, curl, skin, nail }: Props) {
  const geo = useMemo(
    () => ({
      fingers: FINGERS.map((f) => SEG.map((k, i) => capsule(f.r * (1 - i * 0.1), f.len * k + f.r))),
      thumb: [capsule(0.0105, 0.04), capsule(0.0095, 0.032)],
      palm: new RoundedBoxGeometry(0.028, 0.078, 0.068, 5, 0.0135),
      pad: new THREE.SphereGeometry(1, 16, 12),
      nail: new THREE.SphereGeometry(1, 10, 6),
      knuckle: new THREE.SphereGeometry(1, 10, 8),
    }),
    [],
  )

  // fingers fold toward the palm: −side around z
  const fold = (k: number) => -side * curl * k

  return (
    <group>
      {/* palm, slightly cupped: a flattened ellipsoid plus the thumb's muscle pad */}
      <mesh geometry={geo.palm} material={skin} position={[0, -0.043, 0]} />
      <mesh geometry={geo.pad} material={skin} position={[-side * 0.008, -0.034, 0.02]} scale={[0.012, 0.024, 0.015]} />

      {FINGERS.map((f, fi) => {
        const lens = SEG.map((k) => f.len * k)
        return (
          <group key={fi} position={[0, -0.08, f.z]} rotation={[f.splay, 0, fold(CURL[0])]}>
            {/* knuckle bump on the back of the hand */}
            <mesh geometry={geo.knuckle} material={skin} position={[side * 0.006, 0.002, 0]} scale={f.r * 1.05} />
            <mesh geometry={geo.fingers[fi][0]} material={skin} />
            <group position={[0, -lens[0], 0]} rotation={[0, 0, fold(CURL[1])]}>
              <mesh geometry={geo.fingers[fi][1]} material={skin} />
              <group position={[0, -lens[1], 0]} rotation={[0, 0, fold(CURL[2])]}>
                <mesh geometry={geo.fingers[fi][2]} material={skin} />
                {/* nail on the back of the fingertip */}
                <mesh
                  geometry={geo.nail}
                  material={nail}
                  position={[side * f.r * 0.62, -lens[2] * 0.62, 0]}
                  scale={[f.r * 0.45, f.r * 1.25, f.r * 0.78]}
                />
              </group>
            </group>
          </group>
        )
      })}

      {/* thumb: comes off the front of the palm and wraps in as the hand closes */}
      <group position={[-side * 0.008, -0.03, 0.03]} rotation={[-0.3 - curl * 0.45, 0, -side * (0.12 + curl * 0.5)]}>
        <mesh geometry={geo.thumb[0]} material={skin} />
        <group position={[0, -0.036, 0]} rotation={[-curl * 0.2, 0, -side * curl * 0.55]}>
          <mesh geometry={geo.thumb[1]} material={skin} />
          <mesh geometry={geo.nail} material={nail} position={[side * 0.006, -0.02, 0.002]} scale={[0.0045, 0.012, 0.0075]} />
        </group>
      </group>
    </group>
  )
}
