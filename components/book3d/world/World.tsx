import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { quality, runtime } from '../engine/runtime'
import { toon } from '../engine/toon'

/** deterministic random so the world looks the same on every load */
export function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const PATH: [number, number][] = [
  [-10.1, 3.6], [-8, 1.6], [-5, 0.6], [-2, -0.3], [1, -1.6], [3.6, -3.0], [4.6, -3.7],
]
const LAKE = { x: 6, z: -11, r: 5.6 }
const CHERRY = { x: -5, z: -8.4 }

function distToPath(x: number, z: number) {
  let best = Infinity
  for (let i = 0; i < PATH.length - 1; i++) {
    const [ax, az] = PATH[i]
    const [bx, bz] = PATH[i + 1]
    const dx = bx - ax
    const dz = bz - az
    const t = THREE.MathUtils.clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1)
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)))
  }
  return best
}

export function World() {
  return (
    <group>
      <Ground />
      <Road />
      <PathStones />
      <Lake />
      <BusStop />
      <Bench position={[5, 0, -4.48]} rotation={Math.PI} />
      <Lamp position={[-12.2, 0, 4.3]} light />
      <Lamp position={[1.4, 0, -3.2]} light />
      <Lamp position={[-5.6, 0, -1.1]} />
      <Lamp position={[-22, 0, 6]} />
      <Lamp position={[8, 0, 6]} />
      <Trees />
      <CherryTree />
      <Flowers />
      <Hills />
    </group>
  )
}

// ---------------------------------------------------------------------------

function Ground() {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8fae5d', roughness: 0.95 }), [])
  useFrame(() => {
    mat.color.copy(runtime.mood.ground)
    // wet ground reflects a little more light in the rain
    mat.roughness = 0.95 - runtime.mood.rain * 0.35
  })
  return (
    <mesh material={mat} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[220, 48]} />
    </mesh>
  )
}

function Road() {
  const asphalt = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3b3d45', roughness: 0.85 }), [])
  const walk = useMemo(() => new THREE.MeshStandardMaterial({ color: '#b9b2a6', roughness: 0.9 }), [])
  const line = useMemo(() => new THREE.MeshBasicMaterial({ color: '#e9e2c9' }), [])
  const dashes = useRef<THREE.InstancedMesh>(null!)
  useFrame(() => {
    asphalt.roughness = 0.85 - runtime.mood.rain * 0.55
    walk.roughness = 0.9 - runtime.mood.rain * 0.4
  })
  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    for (let i = 0; i < 40; i++) {
      m.makeTranslation(-80 + i * 4, 0.012, 7.7)
      dashes.current.setMatrixAt(i, m)
    }
    dashes.current.instanceMatrix.needsUpdate = true
  }, [])
  return (
    <group>
      <mesh material={asphalt} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 7.7]} receiveShadow>
        <planeGeometry args={[220, 3.6]} />
      </mesh>
      <mesh material={walk} position={[0, 0.012, 4.95]} receiveShadow>
        <boxGeometry args={[220, 0.025, 1.9]} />
      </mesh>
      <mesh material={walk} position={[0, 0.012, 10.4]} receiveShadow>
        <boxGeometry args={[220, 0.025, 1.8]} />
      </mesh>
      <instancedMesh ref={dashes} args={[undefined, undefined, 40]} material={line}>
        <boxGeometry args={[1.6, 0.01, 0.12]} />
      </instancedMesh>
    </group>
  )
}

function PathStones() {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const stones = useMemo(() => {
    const r = rng(7)
    const out: THREE.Matrix4[] = []
    for (let i = 0; i < PATH.length - 1; i++) {
      const [ax, az] = PATH[i]
      const [bx, bz] = PATH[i + 1]
      const len = Math.hypot(bx - ax, bz - az)
      const n = Math.floor(len / 0.5)
      for (let k = 0; k < n; k++) {
        const t = k / n
        for (const side of [-0.38, 0.38]) {
          const px = ax + (bx - ax) * t
          const pz = az + (bz - az) * t
          const nx = -(bz - az) / len
          const nz = (bx - ax) / len
          const m = new THREE.Matrix4().compose(
            new THREE.Vector3(px + nx * (side + (r() - 0.5) * 0.15), 0.02, pz + nz * (side + (r() - 0.5) * 0.15)),
            new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * Math.PI, 0)),
            new THREE.Vector3(0.8 + r() * 0.5, 1, 0.7 + r() * 0.4),
          )
          out.push(m)
        }
      }
    }
    return out
  }, [])
  useLayoutEffect(() => {
    stones.forEach((m, i) => ref.current.setMatrixAt(i, m))
    ref.current.instanceMatrix.needsUpdate = true
  }, [stones])
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#cfc4b0', roughness: 0.8 }), [])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, stones.length]} material={mat} receiveShadow>
      <cylinderGeometry args={[0.22, 0.24, 0.05, 7]} />
    </instancedMesh>
  )
}

function Lake() {
  const water = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#5b9ac4', roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.92 }),
    [],
  )
  const sparkle = useRef<THREE.Mesh>(null!)
  useFrame((state) => {
    const mo = runtime.mood
    water.color.copy(mo.water)
    water.emissive.copy(mo.water).multiplyScalar(0.18 + mo.stars * 0.1)
    const s = sparkle.current
    // a soft band of sun/moon light on the water
    ;(s.material as THREE.MeshBasicMaterial).color.copy(mo.sun).multiplyScalar(0.22 + Math.sin(state.clock.elapsedTime * 1.3) * 0.03)
    s.position.set(LAKE.x + mo.sunDir.x * 3.2, 0.05, LAKE.z + mo.sunDir.z * 3.2)
    s.rotation.z = Math.atan2(mo.sunDir.x, mo.sunDir.z)
  })
  const rocks = useMemo(() => {
    const r = rng(21)
    return Array.from({ length: 14 }, () => {
      const a = r() * Math.PI * 2
      const d = LAKE.r + 0.2 + r() * 0.6
      return { p: [LAKE.x + Math.cos(a) * d, 0.08, LAKE.z + Math.sin(a) * d] as [number, number, number], s: 0.2 + r() * 0.35 }
    })
  }, [])
  const rockMat = useMemo(() => toon('#8d8a85'), [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[LAKE.x, 0.015, LAKE.z]} receiveShadow>
        <circleGeometry args={[LAKE.r + 0.8, 48]} />
        <meshStandardMaterial color="#c9b98f" roughness={1} />
      </mesh>
      <mesh material={water} rotation={[-Math.PI / 2, 0, 0]} position={[LAKE.x, 0.04, LAKE.z]}>
        <circleGeometry args={[LAKE.r, 48]} />
      </mesh>
      <mesh ref={sparkle} rotation={[-Math.PI / 2, 0, 0]} scale={[0.6, 2.4, 1]}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial transparent opacity={0.14} depthWrite={false} />
      </mesh>
      {rocks.map((r, i) => (
        <mesh key={i} material={rockMat} position={r.p} scale={[r.s, r.s * 0.6, r.s]} castShadow>
          <dodecahedronGeometry args={[1, 0]} />
        </mesh>
      ))}
    </group>
  )
}

function BusStop() {
  const metal = useMemo(() => toon('#5d6b7a'), [])
  const sign = useMemo(() => toon('#2f6db5'), [])
  const white = useMemo(() => toon('#f3f1ea'), [])
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#bcd7e8', transparent: true, opacity: 0.25, roughness: 0.1 }), [])
  return (
    <group>
      {/* sign pole */}
      <mesh material={metal} position={[-8.3, 1.3, 4.2]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 2.6, 8]} />
      </mesh>
      <mesh material={sign} position={[-8.3, 2.55, 4.2]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.05, 24]} />
      </mesh>
      <mesh material={white} position={[-8.3, 2.55, 4.23]}>
        <boxGeometry args={[0.32, 0.08, 0.02]} />
      </mesh>
      {/* glass back panel + roof */}
      <mesh material={glass} position={[-10.6, 1.25, 3.55]}>
        <boxGeometry args={[2.6, 2.1, 0.04]} />
      </mesh>
      {[-11.9, -9.3].map((x) => (
        <mesh key={x} material={metal} position={[x, 1.25, 3.55]} castShadow>
          <boxGeometry args={[0.06, 2.5, 0.06]} />
        </mesh>
      ))}
      <mesh material={metal} position={[-10.6, 2.5, 3.85]} rotation={[0.12, 0, 0]} castShadow>
        <boxGeometry args={[2.8, 0.06, 0.8]} />
      </mesh>
      <Bench position={[-10.6, 0, 3.95]} rotation={0} />
    </group>
  )
}

export function Bench({ position, rotation }: { position: [number, number, number]; rotation: number }) {
  const wood = useMemo(() => toon('#9a6a44'), [])
  const iron = useMemo(() => toon('#2f2f35'), [])
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {[-0.13, 0, 0.13].map((z) => (
        <mesh key={z} material={wood} position={[0, 0.44, z]} castShadow receiveShadow>
          <boxGeometry args={[1.7, 0.04, 0.11]} />
        </mesh>
      ))}
      {[0.58, 0.72].map((y) => (
        <mesh key={y} material={wood} position={[0, y, -0.22]} rotation={[-0.15, 0, 0]} castShadow>
          <boxGeometry args={[1.7, 0.1, 0.035]} />
        </mesh>
      ))}
      {[-0.75, 0.75].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh material={iron} position={[0, 0.22, 0.12]}>
            <boxGeometry args={[0.05, 0.44, 0.05]} />
          </mesh>
          <mesh material={iron} position={[0, 0.4, -0.18]} rotation={[-0.15, 0, 0]}>
            <boxGeometry args={[0.05, 0.8, 0.05]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function Lamp({ position, light = false }: { position: [number, number, number]; light?: boolean }) {
  const pole = useMemo(() => toon('#2c2f36'), [])
  const bulb = useMemo(() => new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf7a', emissiveIntensity: 0, toneMapped: false }), [])
  const pl = useRef<THREE.PointLight>(null)
  useFrame((state) => {
    const l = runtime.mood.lamps
    const flicker = 1 + Math.sin(state.clock.elapsedTime * 13 + position[0]) * 0.015
    bulb.emissiveIntensity = l * 4 * flicker
    if (pl.current) {
      pl.current.intensity = l * 9 * flicker
      pl.current.visible = l > 0.02
    }
  })
  return (
    <group position={position}>
      <mesh material={pole} position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.07, 3, 8]} />
      </mesh>
      <mesh material={pole} position={[0, 3.05, 0]}>
        <coneGeometry args={[0.2, 0.18, 8]} />
      </mesh>
      <mesh material={bulb} position={[0, 2.9, 0]}>
        <sphereGeometry args={[0.12, 12, 12]} />
      </mesh>
      {light && quality.pointLights && <pointLight ref={pl} position={[0, 2.7, 0]} color="#ffc979" distance={9} decay={1.6} />}
    </group>
  )
}

function Trees() {
  const trunks = useRef<THREE.InstancedMesh>(null!)
  const leaves = useRef<THREE.InstancedMesh>(null!)
  const pines = useRef<THREE.InstancedMesh>(null!)
  const data = useMemo(() => {
    const r = rng(42)
    const round: { x: number; z: number; s: number; c: THREE.Color }[] = []
    const pine: { x: number; z: number; s: number; c: THREE.Color }[] = []
    let tries = 0
    while (round.length + pine.length < (runtime.lowPower ? 70 : 120) && tries < 4000) {
      tries++
      const a = r() * Math.PI * 2
      const d = 9 + r() * 42
      const x = Math.cos(a) * d - 2
      const z = Math.sin(a) * d - 2
      if (Math.abs(z - 7.4) < 4.2) continue // road + sidewalks
      if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 2) continue
      if (Math.hypot(x - CHERRY.x, z - CHERRY.z) < 4.5) continue
      if (distToPath(x, z) < 2.4) continue
      if (x > -14 && x < 10 && z > -7 && z < 4) continue // keep the walk open
      const s = 0.8 + r() * 0.7
      const c = new THREE.Color().setHSL(0.22 + r() * 0.08, 0.45 + r() * 0.2, 0.32 + r() * 0.12)
      ;(r() < 0.35 ? pine : round).push({ x, z, s, c })
    }
    return { round, pine }
  }, [])

  useLayoutEffect(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const all = [...data.round, ...data.pine]
    all.forEach((t, i) => {
      m.compose(new THREE.Vector3(t.x, 0.6 * t.s, t.z), q, new THREE.Vector3(t.s, t.s, t.s))
      trunks.current.setMatrixAt(i, m)
    })
    data.round.forEach((t, i) => {
      m.compose(new THREE.Vector3(t.x, 1.75 * t.s, t.z), q.setFromEuler(new THREE.Euler(0, t.x, 0)), new THREE.Vector3(t.s, t.s * 0.9, t.s))
      leaves.current.setMatrixAt(i, m)
      leaves.current.setColorAt(i, t.c)
    })
    data.pine.forEach((t, i) => {
      m.compose(new THREE.Vector3(t.x, 2.1 * t.s, t.z), q.identity(), new THREE.Vector3(t.s, t.s * 1.2, t.s))
      pines.current.setMatrixAt(i, m)
      pines.current.setColorAt(i, t.c.clone().offsetHSL(0.04, 0, -0.08))
    })
    for (const im of [trunks.current, leaves.current, pines.current]) {
      im.instanceMatrix.needsUpdate = true
      if (im.instanceColor) im.instanceColor.needsUpdate = true
    }
  }, [data])

  const trunkMat = useMemo(() => toon('#6b4a32'), [])
  const leafMat = useMemo(() => new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), [])
  const total = data.round.length + data.pine.length
  return (
    <group>
      <instancedMesh ref={trunks} args={[undefined, undefined, total]} material={trunkMat} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 1.2, 6]} />
      </instancedMesh>
      <instancedMesh ref={leaves} args={[undefined, undefined, data.round.length]} material={leafMat} castShadow>
        <icosahedronGeometry args={[1.1, 0]} />
      </instancedMesh>
      <instancedMesh ref={pines} args={[undefined, undefined, data.pine.length]} material={leafMat} castShadow>
        <coneGeometry args={[0.95, 2.6, 7]} />
      </instancedMesh>
    </group>
  )
}

function CherryTree() {
  const bark = useMemo(() => toon('#5a3a2a'), [])
  const blossom = useMemo(() => new THREE.MeshLambertMaterial({ color: '#f6a8c4', flatShading: true }), [])
  const blossomLight = useMemo(() => new THREE.MeshLambertMaterial({ color: '#ffd0e0', flatShading: true }), [])
  const lantern = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffb36b', emissive: '#ff9a3c', emissiveIntensity: 0, toneMapped: false }), [])
  const string = useMemo(() => new THREE.MeshBasicMaterial({ color: '#2a2020' }), [])
  const light = useRef<THREE.PointLight>(null)

  const clusters = useMemo(() => {
    const r = rng(9)
    return Array.from({ length: 16 }, () => {
      const a = r() * Math.PI * 2
      const d = r() * 2.2
      return { p: [Math.cos(a) * d, 3.6 + r() * 1.4 - d * 0.25, Math.sin(a) * d] as [number, number, number], s: 0.75 + r() * 0.6, light: r() > 0.6 }
    })
  }, [])
  const lanterns = useMemo(
    () => [
      [1.6, 2.7, 1.0], [-1.4, 2.8, 1.3], [0.3, 2.6, 2.0], [-2.0, 2.9, -0.4], [2.1, 3.0, -0.8], [-0.6, 2.7, -1.8],
    ] as [number, number, number][],
    [],
  )

  useFrame((state) => {
    const l = runtime.mood.lamps
    const t = state.clock.elapsedTime
    lantern.emissiveIntensity = l * (3 + Math.sin(t * 3) * 0.2)
    if (light.current) {
      light.current.intensity = l * 14
      light.current.visible = l > 0.02
    }
  })

  return (
    <group position={[CHERRY.x, 0, CHERRY.z]}>
      <mesh material={bark} position={[0, 1.3, 0]} rotation={[0, 0, 0.06]} castShadow>
        <cylinderGeometry args={[0.2, 0.34, 2.6, 8]} />
      </mesh>
      {[[-0.6, 2.9, 0.3, 0.7], [0.7, 3.0, -0.2, -0.7], [0.1, 3.1, 0.7, 0.2]].map(([x, y, z, rz], i) => (
        <mesh key={i} material={bark} position={[x, y, z]} rotation={[z * 0.6, 0, rz]} castShadow>
          <cylinderGeometry args={[0.07, 0.14, 1.6, 6]} />
        </mesh>
      ))}
      {clusters.map((c, i) => (
        <mesh key={i} material={c.light ? blossomLight : blossom} position={c.p} scale={c.s} castShadow>
          <icosahedronGeometry args={[1, 1]} />
        </mesh>
      ))}
      {lanterns.map((p, i) => (
        <group key={i} position={p}>
          <mesh material={string} position={[0, 0.35, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.7, 3]} />
          </mesh>
          <mesh material={lantern} scale={[1, 1.25, 1]}>
            <sphereGeometry args={[0.12, 12, 12]} />
          </mesh>
        </group>
      ))}
      {quality.pointLights && <pointLight ref={light} position={[0, 2.6, 1.4]} color="#ffb070" distance={12} decay={1.5} />}
      {/* fallen petals on the ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[3.2, 32]} />
        <meshStandardMaterial color="#f1b6c9" transparent opacity={0.55} depthWrite={false} roughness={1} />
      </mesh>
    </group>
  )
}

function Flowers() {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const n = runtime.lowPower ? 220 : 420
  useLayoutEffect(() => {
    const r = rng(5)
    const m = new THREE.Matrix4()
    const palette = ['#ffffff', '#ffd84d', '#ff8fb1', '#b49cff', '#ff6b6b'].map((c) => new THREE.Color(c))
    let i = 0
    while (i < n) {
      const x = (r() - 0.5) * 50 - 2
      const z = (r() - 0.5) * 40 - 4
      if (Math.abs(z - 7.4) < 4) continue
      if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 0.9) continue
      if (distToPath(x, z) < 0.8) continue
      const s = 0.6 + r() * 0.7
      m.compose(new THREE.Vector3(x, 0.06 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s))
      ref.current.setMatrixAt(i, m)
      ref.current.setColorAt(i, palette[Math.floor(r() * palette.length)])
      i++
    }
    ref.current.instanceMatrix.needsUpdate = true
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
  }, [n])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]}>
      <icosahedronGeometry args={[0.06, 0]} />
      <meshToonMaterial color="#ffffff" />
    </instancedMesh>
  )
}

function Hills() {
  const mat = useMemo(() => new THREE.MeshLambertMaterial({ color: '#5f7f4a' }), [])
  useFrame(() => {
    mat.color.copy(runtime.mood.ground).multiplyScalar(0.75)
  })
  const hills = useMemo(() => {
    const r = rng(3)
    return Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2 + r() * 0.3
      const d = 85 + r() * 25
      return { p: [Math.cos(a) * d, -6, Math.sin(a) * d] as [number, number, number], s: [22 + r() * 18, 12 + r() * 12, 18 + r() * 10] as [number, number, number] }
    })
  }, [])
  return (
    <group>
      {hills.map((h, i) => (
        <mesh key={i} material={mat} position={h.p} scale={h.s}>
          <sphereGeometry args={[1, 16, 10]} />
        </mesh>
      ))}
    </group>
  )
}
