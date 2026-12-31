import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { toon } from '../book3d/engine/toon'
import { HEAD_PROFILE, HEAD_X, HEAD_Z, lerpProfile, shapeHead, type Profile } from './bodyForms'
import type { FaceShape } from './spec'
import { muzzleTexture } from './faceTexture'
import { hairTextures, repeated } from './hairTexture'
import { Inked, latheUp } from './ink'
import { crestTexture, crownTexture } from './ornaments'

/** Pieces worn on the head. All in head-local space (origin at eye level, facing +z). */

const disposeAll = (mats: THREE.Material[]) => {
  for (const m of mats) {
    const t = m as THREE.MeshToonMaterial
    t.map?.dispose()
    t.bumpMap?.dispose()
    m.dispose()
  }
}

// ------------------------------------------------------------------ mukut

const CROWN: Profile = [
  [0.13, 0.062], [0.132, 0.1], [0.122, 0.118], [0.108, 0.14], [0.094, 0.18],
  [0.078, 0.225], [0.058, 0.27], [0.036, 0.305], [0.016, 0.328], [0.001, 0.334],
]

/** a tall tapering gold crown with gem tiers, a front crest and a finial */
export function Mukut() {
  const r = useMemo(() => {
    const glow = { emissive: new THREE.Color('#3a2400'), emissiveIntensity: 0.35 }
    return {
      body: latheUp(CROWN, 48, HEAD_X, HEAD_Z),
      crest: new THREE.PlaneGeometry(0.12, 0.12),
      mat: toon('#ffffff', { map: crownTexture(), ...glow }),
      crestMat: toon('#ffffff', { map: crestTexture(), alphaTest: 0.5, side: THREE.DoubleSide, ...glow }),
      gold: toon('#e3b23c', { emissive: new THREE.Color('#5a3a00'), emissiveIntensity: 0.5 }),
    }
  }, [])
  useEffect(() => () => disposeAll([r.mat, r.crestMat, r.gold]), [r])
  return (
    <group>
      <Inked geometry={r.body} material={r.mat} />
      <mesh geometry={r.crest} material={r.crestMat} position={[0, 0.128, 0.133]} rotation={[-0.46, 0, 0]} />
      <mesh material={r.gold} position={[0, 0.345, 0]}>
        <sphereGeometry args={[0.019, 14, 10]} />
      </mesh>
      <mesh material={r.gold} position={[0, 0.382, 0]}>
        <coneGeometry args={[0.011, 0.05, 10]} />
      </mesh>
      {/* side ornaments over the ears */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={r.gold} position={[s * 0.118, 0.085, 0.02]} rotation={[0, 0, -s * 0.5]} scale={[0.5, 1, 0.5]}>
          <coneGeometry args={[0.02, 0.06, 8]} />
        </mesh>
      ))}
    </group>
  )
}

// ------------------------------------------------------------------ beard

/** jaw-hugging profile from `top` down to a point `len` below the chin */
function beardProfile(top: number, len: number): Profile {
  const chin = -0.13
  const tip = chin - 0.24 * len
  const bulk = (y: number) => 0.03 * Math.min(1, (top - y) / 0.035)
  const jaw = (y: number) => lerpProfile(HEAD_PROFILE, y) * 1.04 + 0.004 + bulk(y)
  const pts: Profile = []
  const rChin = jaw(chin)
  for (let i = 0; i <= 8; i++) {
    const s = i / 8 // 0 at the tip → 1 at the chin
    pts.push([0.006 + (rChin - 0.006) * Math.pow(s, 0.6), tip + (chin - tip) * s])
  }
  for (let y = chin + 0.01; y < top; y += 0.01) pts.push([jaw(y), y])
  pts.push([jaw(top), top])
  return pts
}

function beardSector(top: number, len: number, phiStart: number, phiLength: number) {
  const g = new THREE.LatheGeometry(beardProfile(top, len).map(([r, y]) => new THREE.Vector2(r, y)), 18, phiStart, phiLength)
  g.scale(HEAD_X, 1, HEAD_Z)
  // below the chin the beard rests on the chest, so lean it forward
  const p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    if (y < -0.12) p.setZ(i, p.getZ(i) + 0.75 * (-0.12 - y))
  }
  g.computeVertexNormals()
  return g
}

/** a full beard: cheeks from the sideburns, chin below the lower lip, hanging `length` */
export function Beard({ color, length, shape = 'oval' }: { color: string; length: number; shape?: FaceShape }) {
  const r = useMemo(() => {
    const t = hairTextures(color)
    return {
      // front sector starts below the mouth, the sides start at the sideburns
      front: shapeHead(beardSector(-0.1, length, -0.6, 1.2), shape, 0.35),
      left: shapeHead(beardSector(-0.03, length, 0.6, 1.1), shape, 0.35),
      right: shapeHead(beardSector(-0.03, length, -1.7, 1.1), shape, 0.35),
      mat: toon('#ffffff', { side: THREE.DoubleSide, map: repeated(t.strands, 2, 1), bumpMap: repeated(t.bump, 2, 1), bumpScale: 1.6 }),
      t,
    }
  }, [color, length, shape])
  useEffect(
    () => () => {
      disposeAll([r.mat])
      r.t.crown.dispose()
      r.t.strands.dispose()
      r.t.bump.dispose()
    },
    [r],
  )
  return (
    <group>
      <mesh geometry={r.front} material={r.mat} />
      <mesh geometry={r.left} material={r.mat} />
      <mesh geometry={r.right} material={r.mat} />
    </group>
  )
}

// ------------------------------------------------------------------ braid

const BRAID_PATH = [
  new THREE.Vector3(0, -0.02, -0.112),
  new THREE.Vector3(0, -0.12, -0.13),
  new THREE.Vector3(0, -0.26, -0.15),
  new THREE.Vector3(0.004, -0.42, -0.158),
  new THREE.Vector3(0.012, -0.56, -0.156),
  new THREE.Vector3(0.02, -0.7, -0.146),
]

/** choti: plaited knots down the back, a jasmine gajra at the top and a gold jhabba */
export function Braid({ hair }: { hair: THREE.Material }) {
  const r = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(BRAID_PATH, false, 'centripetal')
    const knots: { pos: THREE.Vector3; rot: THREE.Euler; s: number }[] = []
    const n = 28
    for (let i = 0; i < n; i++) {
      const u = 0.04 + (i / n) * 0.9
      const pos = curve.getPointAt(u)
      const side = i % 2 ? 1 : -1
      pos.x += side * 0.008
      knots.push({ pos, rot: new THREE.Euler(0.2, 0, side * 0.55), s: 1 - u * 0.45 })
    }
    const flowers: THREE.Vector3[] = []
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2
      flowers.push(new THREE.Vector3(Math.sin(a) * 0.04, -0.02 + Math.cos(a) * 0.012, -0.112 + Math.cos(a) * 0.03))
    }
    return {
      knots,
      flowers,
      end: curve.getPointAt(1),
      knot: new THREE.SphereGeometry(1, 12, 8),
      jasmine: toon('#fbf6ea'),
      gold: toon('#e3b23c', { emissive: new THREE.Color('#5a3a00'), emissiveIntensity: 0.5 }),
    }
  }, [])
  useEffect(() => () => disposeAll([r.jasmine, r.gold]), [r])
  return (
    <group>
      {r.knots.map((k, i) => (
        <mesh key={i} geometry={r.knot} material={hair} position={k.pos} rotation={k.rot} scale={[0.03 * k.s, 0.036 * k.s, 0.023 * k.s]} />
      ))}
      {r.flowers.map((p, i) => (
        <mesh key={i} material={r.jasmine} position={p}>
          <sphereGeometry args={[0.009, 8, 6]} />
        </mesh>
      ))}
      <group position={r.end}>
        <mesh material={r.gold} position={[0, -0.015, 0]}>
          <sphereGeometry args={[0.014, 10, 8]} />
        </mesh>
        <mesh material={r.gold} position={[0, -0.05, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.014, 0.05, 10]} />
        </mesh>
      </group>
    </group>
  )
}

// ------------------------------------------------------------------ vanara muzzle

/** the lighter snout of a vanara, with nose and smile painted on */
export function Muzzle({ skin }: { skin: string }) {
  const mat = useMemo(() => toon('#ffffff', { map: muzzleTexture(skin) }), [skin])
  useEffect(() => () => disposeAll([mat]), [mat])
  return (
    <group position={[0, -0.074, 0.075]}>
      <mesh material={mat} scale={[0.064, 0.05, 0.052]}>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>
    </group>
  )
}
