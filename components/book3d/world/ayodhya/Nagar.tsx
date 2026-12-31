import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { runtime } from '../../engine/runtime'
import { toon } from '../../engine/toon'
import { rng } from '../World'
import { Arch, City, Earth, Flag, M, Trees } from './parts'

/**
 * The road out of Ayodhya. The city gate stands at z = −12, the road runs
 * toward +z (the forest). Citizens line both sides.
 *
 * Stages: default = the chariot waits; 'chalo' = it drives off along +z.
 * Characters riding it use the same numbers in their cues (see RATH).
 */
export const RATH = { from: -5, to: 26, speed: 1.05, delay: 1.2, floor: 0.78 }

const HOUSES = [
  { x: -9.5, z: -16, w: 5, h: 5.5, d: 5 }, { x: 9.5, z: -16, w: 5, h: 6.5, d: 5 }, { x: -16, z: -19, w: 6, h: 8, d: 6 }, { x: 16, z: -19, w: 6, h: 7, d: 6 },
  { x: -3.6, z: -24, w: 5, h: 8.5, d: 5 }, { x: 4, z: -26, w: 6, h: 11, d: 6 }, { x: -23, z: -17, w: 6, h: 6, d: 6 }, { x: 24, z: -17, w: 6, h: 6, d: 6 },
]

export function Nagar({ stage }: { stage?: string }) {
  const dust = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c9a271', roughness: 1 }), [])
  const trees = useMemo(() => {
    const r = rng(17)
    const out: [number, number, number][] = []
    while (out.length < 90) {
      const x = (r() - 0.5) * 100
      const z = -8 + r() * 85
      if (Math.abs(x) < 8 + r() * 5) continue
      out.push([x, z, 1.1 + r() * 0.9])
    }
    return out
  }, [])
  return (
    <group>
      <Earth />
      <mesh material={dust} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 40]} receiveShadow>
        <planeGeometry args={[6.4, 150]} />
      </mesh>
      <Gate />
      <City houses={HOUSES} seed={5} />
      {[-1, 1].map((s) => [-9, -3, 3].map((z) => <Flag key={`${s}${z}`} position={[s * 6.2, 0, z]} height={5.2} material={z === -3 ? M.red : M.saffron} />))}
      <Crowd />
      <Trees spots={trees} />
      <Rath moving={stage === 'chalo'} />
    </group>
  )
}

function Gate() {
  return (
    <group position={[0, 0, -12]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 4.5, 0, 0]}>
          <mesh material={M.sandstone} position={[0, 3.2, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.35, 1.6, 6.4, 20]} />
          </mesh>
          {[1.6, 4.6, 6.3].map((y) => (
            <mesh key={y} material={M.gold} position={[0, y, 0]}>
              <cylinderGeometry args={[1.56 - y * 0.02, 1.58 - y * 0.02, 0.14, 20]} />
            </mesh>
          ))}
          <mesh material={M.gold} position={[0, 6.4, 0]} scale={[1.45, 1.3, 1.45]} castShadow>
            <sphereGeometry args={[1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh material={M.gold} position={[0, 7.95, 0]}>
            <coneGeometry args={[0.12, 0.8, 10]} />
          </mesh>
          {/* city wall */}
          <mesh material={M.sandstone} position={[s * 11, 2, -0.4]} castShadow receiveShadow>
            <boxGeometry args={[20, 4, 1]} />
          </mesh>
          <mesh material={M.stoneDark} position={[s * 11, 4.1, -0.4]}>
            <boxGeometry args={[20, 0.25, 1.3]} />
          </mesh>
        </group>
      ))}
      <Arch position={[0, 3.3, 0]} span={6.4} height={2.6} />
      <mesh material={M.stone} position={[0, 6.1, 0]} castShadow>
        <boxGeometry args={[6.8, 0.5, 1]} />
      </mesh>
      {[-2, 0, 2].map((x) => (
        <mesh key={x} material={M.gold} position={[x, 6.35, 0]} scale={x ? 0.5 : 0.75}>
          <sphereGeometry args={[1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      ))}
    </group>
  )
}

/** simple background people: body, head and hair as three instanced meshes */
function Crowd() {
  const n = runtime.lowPower ? 44 : 80
  const people = useMemo(() => {
    const r = rng(33)
    return Array.from({ length: n }, (_, i) => {
      const s = i % 2 ? 1 : -1
      return { x: s * (3.9 + r() * 1.9), z: -10 + (i / n) * 20 + r() * 0.5, h: 0.88 + r() * 0.16, hue: Math.floor(r() * 7), phase: r() * 6, tilt: r() * 0.12 }
    })
  }, [n])
  const body = useRef<THREE.InstancedMesh>(null!)
  const head = useRef<THREE.InstancedMesh>(null!)
  const hair = useRef<THREE.InstancedMesh>(null!)
  const g = useMemo(() => {
    const profile: [number, number][] = [[0.24, 0], [0.22, 0.4], [0.17, 0.85], [0.21, 1.15], [0.2, 1.3], [0.08, 1.42], [0.055, 1.5]]
    const b = new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 14)
    b.scale(1, 1, 0.72)
    return { body: b, head: new THREE.SphereGeometry(0.125, 14, 12), hair: new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6) }
  }, [])
  const white = useMemo(() => toon('#ffffff'), [])
  const o = useMemo(() => new THREE.Object3D(), [])

  useLayoutEffect(() => {
    const cloth = ['#d98a2b', '#b23a3a', '#e8dcc0', '#7d4a8c', '#3f7f6a', '#d2b04a', '#c4617a'].map((c) => new THREE.Color(c))
    const skin = new THREE.Color('#dba27c')
    const dark = new THREE.Color('#1d130d')
    people.forEach((p, i) => {
      body.current.setColorAt(i, cloth[p.hue])
      head.current.setColorAt(i, skin)
      hair.current.setColorAt(i, dark)
    })
  }, [people])

  // they turn to follow Ram, and sway a little
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const ram = runtime.positions.ramVan
    people.forEach((p, i) => {
      const yaw = ram ? Math.atan2(ram.x - p.x, ram.z - p.z) : p.x > 0 ? -Math.PI / 2 : Math.PI / 2
      o.rotation.set(p.tilt, yaw, Math.sin(t * 0.8 + p.phase) * 0.02, 'YXZ')
      o.scale.setScalar(p.h)
      o.position.set(p.x, 0, p.z)
      o.updateMatrix()
      body.current.setMatrixAt(i, o.matrix)
      o.translateY(1.6 * p.h)
      o.translateZ(0.02)
      o.updateMatrix()
      head.current.setMatrixAt(i, o.matrix)
      o.translateY(0.02 * p.h)
      o.translateZ(-0.025)
      o.updateMatrix()
      hair.current.setMatrixAt(i, o.matrix)
    })
    for (const m of [body, head, hair]) m.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group>
      <instancedMesh ref={body} args={[g.body, white, n]} castShadow frustumCulled={false} />
      <instancedMesh ref={head} args={[g.head, white, n]} frustumCulled={false} />
      <instancedMesh ref={hair} args={[g.hair, white, n]} frustumCulled={false} />
    </group>
  )
}

/** the royal chariot and its two white horses, facing +z */
function Rath({ moving }: { moving: boolean }) {
  const root = useRef<THREE.Group>(null!)
  const wheels = useRef<THREE.Group>(null!)
  const horses = useRef<THREE.Group>(null!)
  const start = useRef({ page: -1, at: 0 })
  useFrame(({ clock }) => {
    // count from the first frame drawn on this page, exactly like the riders do
    if (start.current.page !== runtime.pageStart) start.current = { page: runtime.pageStart, at: clock.elapsedTime }
    const t = Math.max(0, clock.elapsedTime - start.current.at - RATH.delay)
    const gone = moving ? Math.min(t * RATH.speed, RATH.to - RATH.from) : 0
    root.current.position.z = RATH.from + gone
    for (const w of wheels.current.children) w.rotation.x = gone / 0.62
    horses.current.children.forEach((h, i) => {
      const p = gone * 3.4 + i * 1.3
      const go = moving && t > 0 ? 1 : 0
      h.position.y = Math.abs(Math.sin(p)) * 0.035 * go
      const legs = h.getObjectByName('legs')!
      legs.children.forEach((l, k) => (l.rotation.x = Math.sin(p + (k === 0 || k === 3 ? 0 : Math.PI)) * 0.42 * go))
      h.getObjectByName('neck')!.rotation.x = Math.sin(go ? p * 2 : clock.elapsedTime * 1.2 + i) * 0.04
    })
  })
  const rail = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(
      [new THREE.Vector3(-0.85, 1.45, -0.75), new THREE.Vector3(-0.88, 1.5, 0.3), new THREE.Vector3(-0.55, 1.6, 0.95), new THREE.Vector3(0, 1.66, 1.1), new THREE.Vector3(0.55, 1.6, 0.95), new THREE.Vector3(0.88, 1.5, 0.3), new THREE.Vector3(0.85, 1.45, -0.75)],
    )
    // the front panel under the rail
    const pts = c.getPoints(40)
    const pos: number[] = []
    const idx: number[] = []
    pts.forEach((p, i) => {
      pos.push(p.x, p.y, p.z, p.x * 0.96, RATH.floor, p.z * 0.94)
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    return { tube: new THREE.TubeGeometry(c, 48, 0.035, 8), panel: g }
  }, [])
  return (
    <group ref={root}>
      <mesh material={M.wood} position={[0, RATH.floor - 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.12, 1.9]} />
      </mesh>
      <mesh geometry={rail.panel} material={M.red} castShadow />
      <mesh geometry={rail.tube} material={M.gold} />
      {/* canopy on four posts */}
      {[[-0.78, -0.8], [0.78, -0.8], [-0.78, 0.6], [0.78, 0.6]].map(([x, z]) => (
        <mesh key={`${x}${z}`} material={M.gold} position={[x, 1.98, z]} castShadow>
          <cylinderGeometry args={[0.032, 0.04, 2.4, 10]} />
        </mesh>
      ))}
      <mesh material={M.saffron} position={[0, 3.45, -0.1]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.45, 0.65, 4]} />
      </mesh>
      <mesh material={M.gold} position={[0, 3.13, -0.1]}>
        <boxGeometry args={[2.06, 0.08, 2.06]} />
      </mesh>
      <Flag position={[0, 3.6, -0.1]} height={1.5} />
      <mesh material={M.woodDark} position={[0, 0.62, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.05, 0.05, 2.1, 10]} />
      </mesh>
      <group ref={wheels}>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 1.02, 0.62, 0]}>
            <mesh material={M.woodDark} rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.57, 0.055, 10, 36]} />
            </mesh>
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <mesh key={k} material={M.gold} rotation={[(k * Math.PI) / 6, 0, 0]}>
                <boxGeometry args={[0.04, 1.12, 0.05]} />
              </mesh>
            ))}
            <mesh material={M.gold} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.12, 0.12, 0.16, 14]} />
            </mesh>
          </group>
        ))}
      </group>
      {/* pole and yoke */}
      <mesh material={M.wood} position={[0, 0.82, 2]} rotation={[Math.PI / 2 - 0.09, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.06, 2.5, 8]} />
      </mesh>
      <mesh material={M.gold} position={[0, 1.28, 2.85]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.035, 1.5, 8]} />
      </mesh>
      <group ref={horses}>
        <Horse x={-0.5} />
        <Horse x={0.5} />
      </group>
    </group>
  )
}

const HORSE = (() => {
  const v = (y: number, z: number) => new THREE.Vector3(0, y, z)
  const tubeOf = (pts: THREE.Vector3[], radii: number[], flat = 1) => {
    // a tube whose thickness follows `radii` along its length
    const c = new THREE.CatmullRomCurve3(pts)
    const seg = 24
    const g = new THREE.TubeGeometry(c, seg, 1, 14)
    const a = g.attributes.position
    const p = new THREE.Vector3()
    for (let i = 0; i <= seg; i++) {
      const t = (i / seg) * (radii.length - 1)
      const k = Math.min(radii.length - 2, Math.floor(t))
      const r = radii[k] + (radii[k + 1] - radii[k]) * (t - k)
      const o = c.getPointAt(i / seg)
      for (let j = 0; j <= 14; j++) {
        const n = i * 15 + j
        p.fromBufferAttribute(a, n).sub(o).multiplyScalar(r)
        a.setXYZ(n, p.x * flat, o.y + p.y, o.z + p.z)
      }
    }
    g.computeVertexNormals()
    return g
  }
  return {
    body: tubeOf([v(1.12, -0.78), v(1.13, -0.6), v(1.07, -0.1), v(1.08, 0.4), v(1.14, 0.62)], [0.06, 0.27, 0.25, 0.27, 0.05], 0.92),
    neck: tubeOf([v(0, 0), v(0.28, 0.2), v(0.56, 0.32)], [0.2, 0.14, 0.1], 0.75),
    head: tubeOf([v(0.62, 0.22), v(0.6, 0.34), v(0.47, 0.52), v(0.36, 0.64), v(0.34, 0.67)], [0.03, 0.115, 0.085, 0.065, 0.02], 0.8),
    mane: tubeOf([v(0.02, -0.14), v(0.32, 0.04), v(0.6, 0.18), v(0.72, 0.3)], [0.05, 0.09, 0.08, 0.02], 0.35),
    tail: tubeOf([v(1.2, -0.8), v(1.1, -0.98), v(0.75, -1.06), v(0.48, -1.04)], [0.03, 0.07, 0.08, 0.01]),
    leg: tubeOf([v(0.02, 0), v(-0.4, 0.015), v(-0.85, 0)], [0.1, 0.055, 0.04]),
  }
})()
function Horse({ x }: { x: number }) {
  return (
    <group position={[x, 0, 0]}>
      <group position={[0, 0, 2.5]}>
        <mesh geometry={HORSE.body} material={M.white} castShadow />
        <mesh geometry={HORSE.tail} material={M.stoneDark} />
        <group name="neck" position={[0, 1.17, 0.5]}>
          <mesh geometry={HORSE.neck} material={M.white} castShadow />
          <mesh geometry={HORSE.head} material={M.white} castShadow />
          <mesh geometry={HORSE.mane} material={M.stoneDark} />
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh material={M.white} position={[s * 0.055, 0.75, 0.27]} rotation={[-0.2, 0, -s * 0.15]}>
                <coneGeometry args={[0.032, 0.13, 8]} />
              </mesh>
              <mesh material={M.woodDark} position={[s * 0.083, 0.58, 0.4]}>
                <sphereGeometry args={[0.02, 10, 8]} />
              </mesh>
            </group>
          ))}
          {/* plume and bridle */}
          <mesh material={M.red} position={[0, 0.86, 0.3]}>
            <coneGeometry args={[0.05, 0.24, 8]} />
          </mesh>
          <mesh material={M.gold} position={[0, 0.45, 0.545]} rotation={[0.75, 0, 0]} scale={[0.95, 1.1, 1]}>
            <torusGeometry args={[0.075, 0.012, 8, 20]} />
          </mesh>
        </group>
        {/* saddle cloth */}
        <mesh material={M.red} position={[0, 1.1, 0.1]} rotation={[Math.PI / 2, 0, 0]} scale={[0.93, 1, 1.02]}>
          <cylinderGeometry args={[0.275, 0.275, 0.55, 20, 1, true, Math.PI / 2, Math.PI]} />
        </mesh>
        <group name="legs">
          {[[-0.13, 0.42], [0.13, 0.42], [-0.13, -0.58], [0.13, -0.58]].map(([lx, z]) => (
            <group key={`${lx}${z}`} position={[lx, 0.95, z]}>
              <mesh geometry={HORSE.leg} material={M.white} castShadow />
              <mesh material={M.woodDark} position={[0, -0.9, 0.01]}>
                <cylinderGeometry args={[0.045, 0.06, 0.09, 10]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  )
}
