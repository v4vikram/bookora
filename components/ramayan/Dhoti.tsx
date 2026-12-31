import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { toon } from '../book3d/engine/toon'
import { fabric } from './detailTextures'
import { Inked, latheUp } from './ink'
import { ANKLE_Y, HIP_Y, KNEE_Y } from './rig'
import type { RGB } from './spec'

/**
 * A dhoti worn the traditional way (not a skirt):
 *  - wrapped round the hips, then split into two loose legs by the kaccha
 *  - the chunnat: a fan of pleats tucked at the navel, hanging in front
 *  - the kaccha tuck gathered at the centre back
 *  - zari (gold brocade) along every hem
 *  - a kamarbandh (waist sash) knotted at his left hip, ends hanging with tassels
 * Feet at y = 0, faces +z.
 */

/** an accordion of pleats: a grid whose columns alternate in and out */
export function pleats(o: {
  top: number
  bottom: number
  wTop: number
  wBottom: number
  folds: number
  depth: number
  zTop: number
  zBottom: number
  dir: 1 | -1
  rows?: number
}) {
  const rows = o.rows ?? 14
  const cols = o.folds * 2
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (let r = 0; r <= rows; r++) {
    const t = r / rows
    const y = o.top + (o.bottom - o.top) * t
    const w = o.wTop + (o.wBottom - o.wTop) * t
    const z0 = o.zTop + (o.zBottom - o.zTop) * t
    for (let c = 0; c <= cols; c++) {
      const u = c / cols
      const out = c % 2 ? o.depth * (0.35 + 0.65 * t) : 0
      pos.push((u - 0.5) * w, y, z0 + o.dir * out)
      uv.push(u, 1 - t)
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c
      const b = a + cols + 1
      idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function hangingEnd(len: number, width: number) {
  const g = new THREE.PlaneGeometry(width, len, 2, 10)
  g.translate(0, -len / 2, 0)
  return g
}

const LEG: [number, number][] = [[0.074, 0.25], [0.08, 0.33], [0.09, 0.5], [0.096, 0.66], [0.1, 0.84]]
/** part of a trouser leg, with texture coordinates taken from the whole leg so the cloth runs on */
function legPart(profile: [number, number][]) {
  const g = latheUp(profile, 32)
  const pos = g.attributes.position
  const uv = g.attributes.uv
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i)
    let j = 0
    while (j < LEG.length - 2 && y > LEG[j + 1][1]) j++
    const t = (y - LEG[j][1]) / (LEG[j + 1][1] - LEG[j][1])
    uv.setY(i, (j + t) / (LEG.length - 1))
  }
  return g
}

type Joint = RefObject<THREE.Group | null>
export interface LegJoints {
  hipL: Joint
  hipR: Joint
  kneeL: Joint
  kneeR: Joint
  ankleL: Joint
  ankleR: Joint
  pleat: Joint
}

const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k]

interface Props {
  cloth: RGB
  sash: RGB
  /** bark cloth: no gold */
  plain?: boolean
  joints: LegJoints
  /** the bare shin and foot, in body space (feet at y = 0) */
  shin: (s: -1 | 1) => ReactNode
  foot: (s: -1 | 1) => ReactNode
}

export function Dhoti({ cloth, sash, plain = false, joints, shin, foot }: Props) {
  const mats = useMemo(() => {
    const mk = (t: ReturnType<typeof fabric>) =>
      toon('#ffffff', { map: t.map, bumpMap: t.bump, bumpScale: 2.2, side: THREE.DoubleSide })
    return {
      hip: mk(fabric({ w: 512, h: 256, base: cloth, seed: 3, folds: [14, 1.4], foldDepth: 0.2, repeat: [3, 1] })),
      leg: mk(fabric({ w: 512, h: 512, base: cloth, seed: 5, folds: [9, 0.9], foldDepth: 0.24, border: plain ? undefined : { bottom: 46 }, repeat: [2, 1] })),
      pleat: mk(fabric({ w: 256, h: 512, base: shade(cloth, 0.97), seed: 7, folds: [3, 2.2], foldDepth: 0.12, border: plain ? undefined : { bottom: 40 }, pleatBands: 12 })),
      sash: mk(fabric({ w: 512, h: 128, base: sash, seed: 9, folds: [10, 0.5], foldDepth: 0.18, border: plain ? undefined : { top: 34, bottom: 34 }, repeat: [6, 1] })),
      sashEnd: mk(fabric({ w: 128, h: 512, base: sash, seed: 10, folds: [2, 2], foldDepth: 0.15, border: plain ? undefined : { bottom: 70 } })),
      gold: plain ? toon('#7a5230') : toon('#e3b23c', { emissive: new THREE.Color('#5a3a00'), emissiveIntensity: 0.5 }),
    }
    // colours are plain arrays; compare by value so a re-render doesn't rebuild textures
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloth.join(), sash.join(), plain])
  useEffect(
    () => () => {
      for (const m of Object.values(mats)) {
        m.map?.dispose()
        m.bumpMap?.dispose()
        m.dispose()
      }
    },
    [mats],
  )

  const geo = useMemo(
    () => ({
      // hips: wrapped cloth from the waist down to where the legs split
      hip: latheUp([[0.19, 0.78], [0.2, 0.86], [0.186, 0.98], [0.172, 1.06]], 56, 1, 0.8),
      // each loose leg of the dhoti, narrowing toward the calf
      thigh: legPart([[0.0893, 0.46], [0.09, 0.5], [0.096, 0.66], [0.1, 0.84]]),
      calf: legPart([[0.074, 0.25], [0.08, 0.33], [0.0885, 0.5], [0.086, 0.55]]),
      knee: new THREE.SphereGeometry(0.0875, 24, 14),
      // chunnat: pleats fanning out from the navel
      front: pleats({ top: 0.99, bottom: 0.3, wTop: 0.07, wBottom: 0.16, folds: 6, depth: 0.026, zTop: 0.17, zBottom: 0.12, dir: 1 }),
      // kaccha tucked at the back
      back: pleats({ top: 1.01, bottom: 0.7, wTop: 0.05, wBottom: 0.08, folds: 4, depth: 0.018, zTop: -0.156, zBottom: -0.17, dir: -1, rows: 8 }),
      sash: latheUp([[0.19, 0.972], [0.192, 1.0], [0.186, 1.036]], 56, 1, 0.8),
      endLong: hangingEnd(0.3, 0.05),
      endShort: hangingEnd(0.23, 0.045),
      tassel: new THREE.ConeGeometry(0.006, 0.028, 6),
    }),
    [],
  )

  // the sash ends sway a little
  const ends = useRef<THREE.Group>(null!)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    ends.current.rotation.x = 0.1 + Math.sin(t * 1.3) * 0.04
    ends.current.rotation.z = Math.sin(t * 0.9) * 0.03
  })

  return (
    <group>
      <Inked geometry={geo.hip} material={mats.hip} />
      {([-1, 1] as const).map((s) => (
        <group key={s} ref={s === 1 ? joints.hipL : joints.hipR} position={[s * 0.09, HIP_Y, 0]}>
          <Inked geometry={geo.thigh} material={mats.leg} position={[s * 0.005, -HIP_Y, 0]} rotation={[0, 0, s * 0.03]} />
          <group ref={s === 1 ? joints.kneeL : joints.kneeR} position={[0, KNEE_Y - HIP_Y, 0]}>
            <mesh geometry={geo.knee} material={mats.hip} position={[-s * 0.01, 0, 0]} />
            <group position={[0, -KNEE_Y, 0]}>
              <Inked geometry={geo.calf} material={mats.leg} position={[s * 0.005, 0, 0]} rotation={[0, 0, s * 0.03]} />
              {shin(s)}
              <group ref={s === 1 ? joints.ankleL : joints.ankleR} position={[0, ANKLE_Y, 0]}>
                <group position={[0, -ANKLE_Y, 0]}>{foot(s)}</group>
              </group>
            </group>
          </group>
        </group>
      ))}
      <group ref={joints.pleat} position={[0, 0.99, 0.15]}>
        <mesh geometry={geo.front} material={mats.pleat} position={[0, -0.99, -0.15]} />
      </group>
      <mesh geometry={geo.back} material={mats.pleat} />

      {/* kamarbandh + knot at his left hip */}
      <mesh geometry={geo.sash} material={mats.sash} />
      <group position={[0.115, 1.0, 0.125]} rotation={[0, 0.65, 0]}>
        <mesh material={mats.sash} scale={[1.1, 0.85, 0.7]}>
          <sphereGeometry args={[0.03, 14, 10]} />
        </mesh>
        <group ref={ends}>
          {[
            [geo.endLong, -0.012, -0.05],
            [geo.endShort, 0.016, 0.12],
          ].map(([g, x, rz], i) => (
            <group key={i} position={[x as number, -0.012, 0.012]} rotation={[0, 0, rz as number]}>
              <mesh geometry={g as THREE.BufferGeometry} material={mats.sashEnd} />
              {/* gold tassels on the end */}
              {[-0.018, -0.006, 0.006, 0.018].map((tx) => (
                <mesh
                  key={tx}
                  geometry={geo.tassel}
                  material={mats.gold}
                  position={[tx * (i ? 0.9 : 1), i ? -0.24 : -0.31, 0]}
                  rotation={[Math.PI, 0, 0]}
                />
              ))}
            </group>
          ))}
        </group>
      </group>
    </group>
  )
}
