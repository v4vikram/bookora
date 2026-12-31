import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { toon } from '../book3d/engine/toon'
import { SAREE, SAREE_Z, type Surf } from './bodyForms'
import { ribbon, tube } from './clothGeo'
import { fabric } from './detailTextures'
import { pleats } from './Dhoti'
import { Inked, latheUp } from './ink'
import type { RGB } from './spec'

/**
 * A nivi-style saree: the cloth wrapped round as a long skirt, a fan of
 * pleats tucked in at the navel, and the pallu brought from the right hip
 * across the chest, over the left shoulder and down the back.
 * Zari on every edge, butis on the body. Feet at y = 0, faces +z.
 */
export function Saree({ cloth }: { cloth: RGB }) {
  const mats = useMemo(() => {
    const mk = (t: ReturnType<typeof fabric>) => toon('#ffffff', { map: t.map, bumpMap: t.bump, bumpScale: 2, side: THREE.DoubleSide })
    return {
      skirt: mk(fabric({ w: 512, h: 512, base: cloth, seed: 21, folds: [12, 1.2], foldDepth: 0.16, border: { bottom: 70 }, butis: true, repeat: [3, 1] })),
      pleat: mk(fabric({ w: 256, h: 512, base: cloth, seed: 23, folds: [3, 2], foldDepth: 0.1, border: { bottom: 64 }, pleatBands: 16, butis: true })),
      gold: toon('#e3b23c', { emissive: new THREE.Color('#5a3a00'), emissiveIntensity: 0.5 }),
    }
    // colours are plain arrays; compare by value
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloth.join()])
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
      skirt: latheUp(SAREE, 64, 1, SAREE_Z),
      // pleats fan out from the navel to the floor
      front: pleats({ top: 0.98, bottom: 0.05, wTop: 0.09, wBottom: 0.24, folds: 8, depth: 0.022, zTop: 0.138, zBottom: 0.18, dir: 1, rows: 20 }),
      belt: latheUp([[0.157, 0.995], [0.159, 1.015], [0.155, 1.035]], 56, 1, SAREE_Z + 0.01),
    }),
    [],
  )
  return (
    <group>
      <Inked geometry={geo.skirt} material={mats.skirt} />
      <mesh geometry={geo.front} material={mats.pleat} />
      <mesh geometry={geo.belt} material={mats.gold} />
    </group>
  )
}

/** the free end of the saree; it hangs from the shoulder, so it moves with the chest */
export function Pallu({ cloth, S }: { cloth: RGB; S: Surf }) {
  const mats = useMemo(() => {
    const t = fabric({ w: 256, h: 1024, base: cloth, seed: 25, folds: [3, 4], foldDepth: 0.16, border: { left: 36, right: 36, top: 120 }, butis: true })
    return {
      pallu: toon('#ffffff', { map: t.map, bumpMap: t.bump, bumpScale: 2, side: THREE.DoubleSide }),
      gold: toon('#e3b23c', { emissive: new THREE.Color('#5a3a00'), emissiveIntensity: 0.5 }),
    }
    // colours are plain arrays; compare by value
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cloth.join()])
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

  const geo = useMemo(() => {
    const L = 0.03
    const pallu = ribbon(
      [
        // tucked at the right hip, across the chest, over the left shoulder…
        S(0.99, -0.4, L), S(1.1, -0.18, L), S(1.22, 0.18, L), S(1.33, 0.5, L), S(1.42, 0.8, L),
        new THREE.Vector3(0.15, 1.525, 0.055), new THREE.Vector3(0.15, 1.53, -0.055),
        // …and down the back to the knees
        S(1.38, 2.25, L), S(1.2, 2.45, L), S(1.0, 2.6, L), S(0.8, 2.7, L), S(0.58, 2.76, L),
      ],
      0.2,
      96,
    )
    const end = pallu.curve.getPointAt(1)
    const t = pallu.curve.getTangentAt(1)
    const side = new THREE.Vector3().crossVectors(t, new THREE.Vector3(end.x, 0, end.z).normalize()).normalize()
    return {
      pallu,
      edgeA: tube(pallu.edgeA, 0.005, 96),
      edgeB: tube(pallu.edgeB, 0.005, 96),
      tassels: Array.from({ length: 7 }, (_, i) => end.clone().addScaledVector(side, (i / 6 - 0.5) * 0.18).add(new THREE.Vector3(0, -0.012, 0))),
    }
  }, [S])

  return (
    <group>
      <mesh castShadow geometry={geo.pallu.geometry} material={mats.pallu} />
      <mesh geometry={geo.edgeA} material={mats.gold} />
      <mesh geometry={geo.edgeB} material={mats.gold} />
      {geo.tassels.map((p, i) => (
        <mesh key={i} material={mats.gold} position={p} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.006, 0.03, 6]} />
        </mesh>
      ))}
    </group>
  )
}
