import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { MoodName, WorldId } from '../../story/types'
import { runtime } from '../../engine/runtime'
import { toon } from '../../engine/toon'
import { rng } from '../World'
import { Crowd, type Act, type Person } from './Crowd'
import { Kaksh } from './Kaksh'
import { GARDEN, HOUSES, LAMPS, PLACES, RIVER_Z, STALLS, STEPS, TREADS, WELL } from './map'
import { Nagar } from './Nagar'
import { box, City, Deepak, Earth, M, merged, paint, Trees } from './parts'
import { Sabha } from './Sabha'

/**
 * The whole of Ayodhya for explore mode: the story's three places joined by a
 * bazaar street, with the river at the end of the road. The place where the
 * page happens sits at the origin; everything else is laid out around it.
 */
export function Ayodhya({ at, stage, mood }: { at: WorldId; stage?: string; mood: MoodName }) {
  const [ox, oy, oz] = PLACES[at as keyof typeof PLACES]
  const place = (id: keyof typeof PLACES) => ({ joined: true, active: at === id, stage: at === id ? stage : undefined })
  return (
    <group position={[-ox, -oy, -oz]}>
      <Earth />
      <City houses={HOUSES} seed={5} />
      <group position={PLACES.sabha}>
        <Sabha {...place('sabha')} />
      </group>
      <group position={PLACES.kaksh}>
        <Kaksh {...place('kaksh')} />
      </group>
      <Nagar {...place('nagar')} />
      <Steps />
      <Bazaar mood={mood} />
      <Meadow />
      <River />
    </group>
  )
}

function Steps() {
  const g = useMemo(
    () =>
      merged(
        STEPS.flatMap((s) =>
          Array.from({ length: TREADS }, (_, i) => {
            // tread i reaches from its front edge to the building
            const h = (s.top * (i + 1)) / (TREADS + 1)
            const run = s.along === 'z' ? s.d : s.w
            const deep = run * (1 - i / TREADS)
            const off = (s.dir * (run - deep)) / 2
            return s.along === 'z' ? box(s.w, h, deep, s.x, h / 2, s.z + off) : box(deep, h, s.d, s.x + off, h / 2, s.z)
          }),
        ),
      ),
    [],
  )
  return <mesh geometry={g} material={M.stone} castShadow receiveShadow />
}

const GOODS = ['#d8432f', '#f0a52a', '#6f9e3a', '#e6c65a', '#8c4a8f', '#c96b34']

/** the palace street: stalls, garlands, lamps, a well and the people who shop here */
function Bazaar({ mood }: { mood: MoodName }) {
  const people = useMemo(() => shoppers(mood), [mood])
  const garden = useMemo(() => GARDEN, [])
  const stalls = useMemo(() => {
    const wood: THREE.BufferGeometry[] = []
    const cloth: THREE.BufferGeometry[][] = [[], [], []]
    STALLS.forEach(({ x, z }, i) => {
      const s = Math.sign(x)
      for (const [px, pz] of [[-0.75, -1.15], [0.75, -1.15], [-0.75, 1.15], [0.75, 1.15]]) wood.push(box(0.07, px * s < 0 ? 2.15 : 2.6, 0.07, x + px, (px * s < 0 ? 2.15 : 2.6) / 2, z + pz))
      // a counter and a shelf behind it
      wood.push(box(1, 0.08, 2.2, x - s * 0.2, 0.86, z), box(0.06, 0.82, 2.2, x - s * 0.66, 0.41, z), box(0.4, 0.06, 2.2, x + s * 0.5, 1.35, z))
      // the awning slopes toward the street, with a scalloped edge
      const c = new THREE.PlaneGeometry(1.95, 2.7, 1, 16).rotateX(-Math.PI / 2).rotateZ(s * 0.27).translate(x - s * 0.05, 2.42, z)
      const edge = new THREE.PlaneGeometry(2.7, 0.24, 36, 1)
      const p = edge.attributes.position
      for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) p.setY(k, -0.12 - Math.abs(Math.sin(((p.getX(k) + 1.35) / 2.7) * Math.PI * 6)) * 0.12)
      edge.rotateY(Math.PI / 2).translate(x - s * 1, 2.05, z)
      cloth[i % 3].push(c, edge)
    })
    return { wood: merged(wood), cloth: cloth.map(merged) }
  }, [])
  const awnings = useMemo(
    () =>
      [['#c8382e', '#f3e4c4'], ['#e08a1e', '#f6ecd2'], ['#2f7466', '#efe0bd']].map(([a, b]) =>
        toon('#ffffff', {
          side: THREE.DoubleSide,
          map: paint(`awning${a}`, 256, 16, (g) => {
            for (let i = 0; i < 8; i++) {
              g.fillStyle = i % 2 ? a : b
              g.fillRect(i * 32, 0, 32, 16)
            }
          }, [1, 1]),
        }),
      ),
    [],
  )
  // the awning's stripes run along the street on both of its surfaces
  useMemo(() => {
    for (const g of stalls.cloth) {
      const p = g.attributes.position
      for (let i = 0; i < p.count; i++) g.attributes.uv.setXY(i, p.getZ(i) / 2.7, 0.5)
    }
  }, [stalls])

  const goods = useRef<THREE.InstancedMesh>(null!)
  const pots = useRef<THREE.InstancedMesh>(null!)
  const flowers = useRef<THREE.InstancedMesh>(null!)
  const potShape = useMemo(() => new THREE.LatheGeometry([[0.001, 0], [0.1, 0.01], [0.17, 0.12], [0.15, 0.24], [0.07, 0.31], [0.1, 0.36]].map(([r, y]) => new THREE.Vector2(r, y)), 14), [])
  const clay = useMemo(() => toon('#b8683c'), [])
  const plain = useMemo(() => toon('#ffffff'), [])
  // four stalls sell fruit and spices in heaps, four sell pots; the garlands hang across the street
  const counts = { goods: 4 * 5 * 14, pots: 4 * 12 + 4, flowers: 4 * 46 }
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    const c = new THREE.Color()
    const r = rng(51)
    let n = 0
    let k = 0
    STALLS.forEach(({ x, z }, i) => {
      const s = Math.sign(x)
      if (i % 2) {
        for (let j = 0; j < 12; j++) {
          const shelf = j < 5
          o.position.set(x + s * (shelf ? 0.5 : -0.15 - (j % 2) * 0.3), shelf ? 1.38 : 0.9, z - 0.85 + ((shelf ? j / 4 : (j - 5) / 6) * 1.7))
          o.scale.setScalar(0.75 + r() * 0.35)
          o.rotation.set(0, r() * 6, 0)
          o.updateMatrix()
          pots.current.setMatrixAt(k++, o.matrix)
        }
        return
      }
      for (let h = 0; h < 5; h++) {
        c.set(GOODS[(i + h) % GOODS.length])
        for (let j = 0; j < 14; j++) {
          // a little pyramid: a ring, a smaller ring, one on top
          const ring = j < 8 ? 0.13 : j < 13 ? 0.075 : 0
          const a = j * (j < 8 ? 0.785 : 1.257)
          o.position.set(x - s * 0.25 + Math.cos(a) * ring, 0.95 + (j < 8 ? 0 : j < 13 ? 0.075 : 0.14), z - 0.86 + h * 0.43 + Math.sin(a) * ring)
          o.scale.setScalar(0.052)
          o.updateMatrix()
          goods.current.setMatrixAt(n, o.matrix)
          goods.current.setColorAt(n++, c)
        }
      }
    })
    for (let j = 0; j < 4; j++) {
      o.position.set(WELL.x - 1.5 + j * 0.42, 0, WELL.z + 1.2 + (j % 2) * 0.3)
      o.scale.setScalar(1.15)
      o.updateMatrix()
      pots.current.setMatrixAt(k++, o.matrix)
    }
    let f = 0
    for (const z of [-15.6, -20, -25, -30.4]) {
      for (let j = 0; j < 46; j++) {
        const u = j / 45
        const swag = Math.abs(Math.sin(u * Math.PI * 3)) // three swags from side to side
        o.position.set(-6.6 + u * 13.2, 4.5 - swag * 0.75, z)
        o.scale.setScalar(0.1 + (j % 3 === 0 ? 0.03 : 0))
        o.updateMatrix()
        flowers.current.setMatrixAt(f, o.matrix)
        flowers.current.setColorAt(f++, c.set(j % 5 === 0 ? '#5d8a35' : j % 2 ? '#f2a01c' : '#f6c52e'))
      }
    }
    for (const m of [goods.current, pots.current, flowers.current]) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
      m.computeBoundingSphere()
    }
  }, [])

  const rangoli = useMemo(
    () =>
      new THREE.MeshLambertMaterial({
        transparent: true,
        depthWrite: false,
        map: paint('rangoli', 512, 512, (g) => {
          g.translate(256, 256)
          const petals = (n: number, d: number, w: number, h: number, fill: string) => {
            g.fillStyle = fill
            for (let i = 0; i < n; i++) {
              g.save()
              g.rotate((i * 2 * Math.PI) / n)
              g.beginPath()
              g.ellipse(0, -d, w, h, 0, 0, 7)
              g.fill()
              g.restore()
            }
          }
          petals(16, 200, 26, 46, '#d8432f')
          petals(16, 196, 15, 32, '#f7e3b0')
          petals(12, 135, 27, 52, '#f0a01e')
          petals(12, 128, 13, 34, '#fff4d8')
          petals(8, 66, 23, 42, '#c02c66')
          petals(8, 62, 10, 26, '#ffd9e4')
          g.fillStyle = '#f6c52e'
          g.beginPath()
          g.arc(0, 0, 26, 0, 7)
          g.fill()
          g.fillStyle = '#fff8e8'
          for (let i = 0; i < 32; i++) {
            g.beginPath()
            g.arc(Math.cos((i * Math.PI) / 16) * 246, Math.sin((i * Math.PI) / 16) * 246, 6, 0, 7)
            g.fill()
          }
        }),
      }),
    [],
  )

  return (
    <group>
      <mesh geometry={stalls.wood} material={M.wood} castShadow receiveShadow />
      {stalls.cloth.map((g, i) => (
        <mesh key={i} geometry={g} material={awnings[i]} castShadow />
      ))}
      <instancedMesh ref={goods} args={[undefined, undefined, counts.goods]} material={plain}>
        <icosahedronGeometry args={[1, 1]} />
      </instancedMesh>
      <instancedMesh ref={pots} args={[potShape, clay, counts.pots]} castShadow />
      <instancedMesh ref={flowers} args={[undefined, undefined, counts.flowers]} material={plain}>
        <icosahedronGeometry args={[1, 0]} />
      </instancedMesh>
      <mesh material={rangoli} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -31.3]}>
        <planeGeometry args={[3.4, 3.4]} />
      </mesh>
      {LAMPS.map(([x, z]) => (
        <Deepak key={`${x}${z}`} position={[x, 0, z]} scale={1.25} />
      ))}
      <Trees spots={garden} />
      <Well />
      {people.length > 0 && <Crowd people={people} watch={[]} />}
    </group>
  )
}

function Well() {
  const { x, z, r } = WELL
  return (
    <group position={[x, 0, z]}>
      <mesh material={M.stoneDark} position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r + 0.08, 0.7, 24, 1, true]} />
      </mesh>
      <mesh material={M.stone} position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[r - 0.04, 0.1, 8, 28]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.4, 0]}>
        <circleGeometry args={[r - 0.05, 24]} />
        <meshStandardMaterial color="#22384a" roughness={0.2} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={M.wood} position={[s * (r + 0.02), 1.1, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.06, 2.2, 8]} />
        </mesh>
      ))}
      <mesh material={M.woodDark} position={[0, 2.12, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, r * 2 + 0.4, 8]} />
      </mesh>
      <mesh material={M.white} position={[0.1, 1.55, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 1.1, 5]} />
      </mesh>
      <mesh material={M.gold} position={[0.1, 0.95, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.1, 0.2, 14]} />
      </mesh>
    </group>
  )
}

/** who is out in the street depends on the hour and on the news */
function shoppers(mood: MoodName): Person[] {
  const r = rng(77)
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)]
  const glad: [Act, Act][] = [['still', 'namaste'], ['cheer', 'still'], ['still', 'wave'], ['namaste', 'still']]
  const calm: [Act, Act][] = [['still', 'still'], ['still', 'namaste']]
  const grief: [Act, Act][] = [['still', 'bow'], ['weep', 'bow'], ['bow', 'still']]
  const acts = mood === 'utsav' ? glad : mood === 'udaas' || mood === 'godhuli' ? grief : calm
  // night: a few; the drive: everyone stands along the road outside
  const share = mood === 'diya' ? 0.3 : mood === 'godhuli' ? 0.35 : runtime.lowPower ? 0.6 : 1
  const kind = (): Person['kind'] => pick(['man', 'man', 'woman', 'woman', 'child'])
  const all: Person[] = [
    ...STALLS.map(({ x, z }): Person => ({ x: x + Math.sign(x) * 0.95, z, kind: pick(['man', 'woman']), acts: pick(acts) })),
    ...Array.from({ length: 14 }, (_, i): Person => ({ x: (i % 2 ? 1 : -1) * (3.5 + r() * 0.5), z: -16 - (i / 14) * 14 + r(), kind: kind(), acts: pick(acts) })),
    ...Array.from({ length: 8 }, (_, i): Person => {
      const z = -32 + r() * 6
      return { x: (i % 2 ? 1 : -1) * (0.7 + r() * 1.9), z, kind: kind(), acts: ['still', 'still'], stroll: z + 9 + r() * 7, speed: 0.6 + r() * 0.35 }
    }),
    { x: WELL.x - 1.3, z: WELL.z + 0.2, kind: 'woman', acts: pick(acts) },
    { x: WELL.x + 0.2, z: WELL.z + 1.6, kind: 'woman', acts: pick(acts) },
  ]
  return all.filter(() => r() < share)
}

/** grass, flowers and stones on both sides of the road through the forest */
function Meadow() {
  const grass = useRef<THREE.InstancedMesh>(null!)
  const flowers = useRef<THREE.InstancedMesh>(null!)
  const rocks = useRef<THREE.InstancedMesh>(null!)
  const thin = runtime.lowPower ? 0.5 : 1
  const count = { grass: 900 * thin, flowers: 240 * thin, rocks: 50 }
  const shapes = useMemo(() => {
    // a tuft: seven bent blades around a point
    const blades = Array.from({ length: 7 }, (_, i) => {
      const g = new THREE.BufferGeometry()
      const lean = 0.09 + (i % 3) * 0.03
      const h = 0.24 + (i % 4) * 0.05
      g.setAttribute('position', new THREE.Float32BufferAttribute([-0.02, 0, 0, 0.02, 0, 0, 0.012, h * 0.6, lean * 0.4, -0.012, h * 0.6, lean * 0.4, 0, h, lean], 3))
      g.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4])
      return g.translate(0, 0, 0.02).rotateY(i * 0.9)
    })
    const tuft = merged(blades)
    // all normals up: grass takes the light of the ground it stands on
    tuft.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: tuft.attributes.position.count }, () => [0, 1, 0]).flat(), 3))
    const petals = merged(Array.from({ length: 5 }, (_, i) => new THREE.SphereGeometry(0.035, 6, 5).scale(1, 0.4, 1).translate(0.04, 0.3, 0).rotateY(i * 1.257)))
    return { tuft, petals }
  }, [])
  const mats = useMemo(() => ({ grass: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), petal: toon('#ffffff'), rock: toon('#a59a8c') }), [])
  useLayoutEffect(() => {
    const r = rng(63)
    const o = new THREE.Object3D()
    const c = new THREE.Color()
    const scatter = (m: THREE.InstancedMesh, near: number, wide: number, size: () => number, colour?: () => THREE.Color) => {
      for (let i = 0; i < m.count; i++) {
        // thickest beside the road
        o.position.set((r() < 0.5 ? -1 : 1) * (near + r() ** 1.7 * wide), 0, -9.5 + r() * 68)
        o.rotation.set(0, r() * 7, 0)
        o.scale.setScalar(size())
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
        if (colour) m.setColorAt(i, colour())
      }
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    scatter(grass.current, 3.5, 20, () => 0.8 + r() * 1.1, () => c.setHSL(0.2 + r() * 0.07, 0.45, 0.62 + r() * 0.16))
    scatter(flowers.current, 3.7, 16, () => 0.7 + r() * 0.6, () => c.set(['#f4c53a', '#f3f0e4', '#e2607c', '#c987d8', '#f08a3a'][Math.floor(r() * 5)]))
    scatter(rocks.current, 3.6, 22, () => 0.1 + r() ** 2 * 0.4)
  }, [])
  // grass is a little lighter than the ground of the hour
  useFrame(() => void mats.grass.color.copy(runtime.mood.ground).multiplyScalar(1.5))
  return (
    <group>
      <instancedMesh ref={grass} args={[shapes.tuft, mats.grass, count.grass]} receiveShadow />
      <instancedMesh ref={flowers} args={[shapes.petals, mats.petal, count.flowers]} />
      <instancedMesh ref={rocks} args={[undefined, mats.rock, count.rocks]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
      </instancedMesh>
    </group>
  )
}

/** the Tamasa: where Ram's first night outside Ayodhya was spent */
function River() {
  const water = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.14, metalness: 0.1, transparent: true, opacity: 0.94 }), [])
  const glints = useRef<THREE.InstancedMesh>(null!)
  const spots = useMemo(() => {
    const r = rng(9)
    return Array.from({ length: 70 }, () => ({ x: (r() - 0.5) * 70, z: RIVER_Z + 1.5 + r() * 17, w: 0.5 + r() * 1.6, p: r() * 7 }))
  }, [])
  const o = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ clock }) => {
    const mo = runtime.mood
    water.color.copy(mo.water)
    water.emissive.copy(mo.water).multiplyScalar(0.2)
    const m = glints.current
    ;(m.material as THREE.MeshBasicMaterial).color.copy(mo.sun).lerp(mo.skyBottom, 0.4)
    // streaks of light drifting with the current
    spots.forEach((s, i) => {
      const t = clock.elapsedTime
      o.position.set(((s.x + 35 + t * 0.35) % 70) - 35, 0.05, s.z)
      o.scale.set(s.w * (0.6 + 0.4 * Math.sin(t * 0.8 + s.p)), 1, 0.035)
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
    })
    m.instanceMatrix.needsUpdate = true
  })
  const far = useMemo(() => {
    const r = rng(29)
    return Array.from({ length: 34 }, (_, i): [number, number, number] => [-52 + i * 3.1 + r(), RIVER_Z + 23 + r() * 9, 1.4 + r() * 0.9])
  }, [])
  const sand = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d8bd8c', roughness: 1 }), [])
  return (
    <group>
      <mesh material={sand} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, RIVER_Z - 0.4]} receiveShadow>
        <planeGeometry args={[130, 4.4]} />
      </mesh>
      <mesh material={water} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, RIVER_Z + 10.4]}>
        <planeGeometry args={[200, 20]} />
      </mesh>
      <instancedMesh ref={glints} args={[undefined, undefined, spots.length]} frustumCulled={false}>
        <boxGeometry args={[1, 0.004, 1]} />
        <meshBasicMaterial transparent opacity={0.4} depthWrite={false} />
      </instancedMesh>
      <Trees spots={far} />
      <Boat />
    </group>
  )
}

/** a small wooden boat pulled up at the bank */
function Boat() {
  const hull = useMemo(() => {
    const g = new THREE.PlaneGeometry(1, 1, 24, 10)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) * 2 // −1 bow … 1 stern
      const a = p.getY(i) * Math.PI // around the belly
      const w = (1 - u ** 4) * 0.62
      p.setXYZ(i, u * 2.1, 0.52 - Math.cos(a) * 0.5 * (1 - 0.5 * u * u) + u ** 4 * 0.3, Math.sin(a) * w)
    }
    g.computeVertexNormals()
    return g
  }, [])
  const wood = useMemo(() => toon('#7a4a28', { side: THREE.DoubleSide }), [])
  const root = useRef<THREE.Group>(null!)
  useFrame(({ clock }) => {
    root.current.rotation.z = Math.sin(clock.elapsedTime * 0.9) * 0.02
    root.current.rotation.x = Math.sin(clock.elapsedTime * 1.3) * 0.025
  })
  return (
    <group ref={root} position={[5.2, -0.06, RIVER_Z + 1.5]} rotation={[0, 0.5, 0]}>
      <mesh geometry={hull} material={wood} castShadow />
      {[-0.8, 0.5].map((x) => (
        <mesh key={x} material={M.wood} position={[x, 0.42, 0]}>
          <boxGeometry args={[0.28, 0.05, 1.02]} />
        </mesh>
      ))}
    </group>
  )
}
