import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { quality, runtime } from '../../engine/runtime'
import { toon } from '../../engine/toon'
import { rng } from '../World'

/** Building blocks shared by the palace, the chamber and the city. */

type V3 = [number, number, number]

/** one mesh out of many still ones of the same material */
export function merged(list: THREE.BufferGeometry[]) {
  const g = mergeGeometries(list)
  for (const x of list) x.dispose()
  return g
}
export const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)

/** what every place takes. `joined`: part of the walkable city, which brings the ground and the skyline itself */
export interface PlaceProps {
  stage?: string
  joined?: boolean
  /** false = the story is elsewhere: no real lights here (their number must stay small) */
  active?: boolean
}

// Materials and lathes are shared by every instance and live as long as the tab.
const glow = { emissive: new THREE.Color('#5a3a00'), emissiveIntensity: 0.4 }
export const M = {
  stone: toon('#ecd3ae'),
  stoneDark: toon('#c99f74'),
  sandstone: toon('#d99a6c'),
  gold: toon('#e0ac38', glow),
  red: toon('#a3202c', { side: THREE.DoubleSide }),
  saffron: toon('#ee8a22', { side: THREE.DoubleSide }),
  wood: toon('#6d3f22'),
  woodDark: toon('#4a2915'),
  cushion: toon('#8c1d34'),
  white: toon('#f4ecdc'),
}

/** a repeating canvas texture, made once */
const textures = new Map<string, THREE.CanvasTexture>()
export function paint(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  let t = textures.get(key)
  if (!t) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    draw(c.getContext('2d')!)
    t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    if (repeat) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.repeat.set(...repeat)
    }
    textures.set(key, t)
  }
  return t
}

const lathe = (p: [number, number][], seg = 20) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg)

const PILLAR = lathe([
  [0.46, 0], [0.46, 0.16], [0.36, 0.2], [0.4, 0.34], [0.3, 0.46], [0.25, 0.6], [0.27, 1.6], [0.25, 2.9], [0.22, 3.6],
  [0.31, 3.7], [0.27, 3.8], [0.4, 4.02], [0.44, 4.1], [0.44, 4.2],
])
const RING = new THREE.TorusGeometry(1, 0.12, 8, 28)
/** gold bands round a pillar: height, radius */
const BANDS = [[0.62, 0.26], [1.6, 0.28], [2.9, 0.26], [3.64, 0.24]]
/** carved pillars, 4.2 m to the top of the capital */
export function Pillars({ at }: { at: V3[] }) {
  const stone = useRef<THREE.InstancedMesh>(null!)
  const rings = useRef<THREE.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    at.forEach((p, i) => {
      o.position.set(...p)
      o.rotation.set(0, 0, 0)
      o.scale.setScalar(1)
      o.updateMatrix()
      stone.current.setMatrixAt(i, o.matrix)
      BANDS.forEach(([y, r], k) => {
        o.position.set(p[0], p[1] + y, p[2])
        o.rotation.set(Math.PI / 2, 0, 0)
        o.scale.set(r, r, 0.35)
        o.updateMatrix()
        rings.current.setMatrixAt(i * BANDS.length + k, o.matrix)
      })
    })
    stone.current.instanceMatrix.needsUpdate = rings.current.instanceMatrix.needsUpdate = true
  }, [at])
  return (
    <group>
      <instancedMesh ref={stone} args={[PILLAR, M.stone, at.length]} castShadow receiveShadow />
      <instancedMesh ref={rings} args={[RING, M.gold, at.length * BANDS.length]} />
    </group>
  )
}

/** a cusped (multifoil) arch filling the space between two pillars */
function archGeometry(span: number, height: number, depth: number) {
  const s = new THREE.Shape()
  const w = span / 2
  s.moveTo(-w, height)
  s.lineTo(w, height)
  s.lineTo(w, 0)
  const cusps = 7
  const at = (i: number) => {
    const a = (i / cusps) * Math.PI
    return [Math.cos(a) * (w - 0.18), Math.sin(a) * height * 0.72] as const
  }
  s.lineTo(...at(0))
  for (let i = 0; i < cusps; i++) {
    const [x0, y0] = at(i)
    const [x1, y1] = at(i + 1)
    // each cusp bulges outward from the middle of the arch
    s.quadraticCurveTo(((x0 + x1) / 2) * 1.16, ((y0 + y1) / 2) * 1.2 + 0.04, x1, y1)
  }
  s.lineTo(-w, 0)
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 5 })
  g.translate(0, 0, -depth / 2)
  return g
}
export function Arch({ position, rotation = 0, span, height = 1.3 }: { position: V3; rotation?: number; span: number; height?: number }) {
  const g = useMemo(() => archGeometry(span, height, 0.24), [span, height])
  return <mesh geometry={g} material={M.stoneDark} position={position} rotation={[0, rotation, 0]} castShadow />
}

/** cloth gathered to one side of an opening */
export function Drape({ position, rotation = 0, side, width = 1.3, height = 3, material = M.red }: { position: V3; rotation?: number; side: 1 | -1; width?: number; height?: number; material?: THREE.Material }) {
  const g = useMemo(() => {
    const p = new THREE.PlaneGeometry(1, 1, 24, 18)
    const a = p.attributes.position
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i) + 0.5 // 0 = the fixed edge
      const v = 0.5 - a.getY(i) // 0 = top
      // pinched by a tie at two thirds of the way down
      const pinch = 1 - 0.72 * Math.exp(-((v - 0.62) ** 2) / 0.035) - 0.25 * v
      a.setXYZ(i, side * u * width * pinch, -v * height, Math.sin(u * 26) * 0.05 * (0.5 + v))
    }
    p.computeVertexNormals()
    return p
  }, [side, width, height])
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh geometry={g} material={material} castShadow />
      <mesh material={M.gold} position={[side * width * 0.1, -height * 0.62, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[width * 0.15, 0.09, 0.5]} geometry={RING} />
    </group>
  )
}

const DIYA_STAND = lathe([[0.2, 0], [0.2, 0.03], [0.05, 0.08], [0.03, 0.2], [0.045, 0.45], [0.025, 0.6], [0.03, 0.95], [0.17, 1.05], [0.19, 1.1]], 16)
/** a ring of five flames */
const FLAMES = mergeGeometries([0, 1, 2, 3, 4].map((i) => lathe([[0.001, 0], [0.022, 0.025], [0.02, 0.05], [0.001, 0.12]], 8).translate(Math.cos(i * 1.257) * 0.13, 0, Math.sin(i * 1.257) * 0.13)))
const flameMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, 0.5), toneMapped: false })
/** a tall brass lamp with a ring of flames; `light` adds a real light */
export function Deepak({ position, light = false, scale = 1 }: { position: V3; light?: boolean; scale?: number }) {
  const flames = useRef<THREE.Mesh>(null!)
  const lamp = useRef<THREE.PointLight>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + position[0] * 7
    flames.current.scale.y = 1 + Math.sin(t * 11) * 0.1 + Math.sin(t * 17.3) * 0.06
    if (lamp.current) lamp.current.intensity = runtime.mood.lamps * (7 + Math.sin(t * 9) * 0.5)
  })
  return (
    <group position={position} scale={scale}>
      <mesh geometry={DIYA_STAND} material={M.gold} castShadow />
      <mesh ref={flames} geometry={FLAMES} material={flameMat} position={[0, 1.1, 0]} />
      {light && quality.pointLights && <pointLight ref={lamp} position={[0, 1.45, 0.15]} color="#ffb566" distance={9} decay={1.5} />}
    </group>
  )
}

/** ground that takes the mood's colour, reaching the horizon */
export function Earth({ y = -0.02 }: { y?: number }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.95 }), [])
  useFrame(() => void mat.color.copy(runtime.mood.ground))
  return (
    <mesh material={mat} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
      <circleGeometry args={[220, 48]} />
    </mesh>
  )
}

export const DOME = lathe([[0.62, 0], [0.7, 0.12], [0.66, 0.4], [0.42, 0.72], [0.12, 0.92], [0.05, 1.05], [0.07, 1.12], [0.001, 1.35]], 18)
/** the skyline: blocky houses, some with domes, some with a flag */
export function City({ houses, seed = 11 }: { houses: { x: number; z: number; w: number; h: number; d: number }[]; seed?: number }) {
  const geo = useMemo(() => {
    const r = rng(seed)
    const walls: THREE.BufferGeometry[][] = [[], [], []]
    const domes: THREE.BufferGeometry[][] = [[], []]
    const roofs: THREE.BufferGeometry[] = []
    for (const b of houses) {
      const tone = r()
      walls[Math.floor(tone * 3)].push(box(b.w, b.h, b.d, b.x, b.h / 2, b.z))
      roofs.push(box(b.w + 0.35, 0.2, b.d + 0.35, b.x, b.h + 0.1, b.z))
      if (r() > 0.4) domes[tone > 0.5 ? 0 : 1].push(DOME.clone().scale(b.w * 0.5, b.w * 0.5, b.w * 0.5).translate(b.x, b.h + 0.2, b.z))
    }
    const all = (l: THREE.BufferGeometry[]) => (l.length ? merged(l) : null)
    return { walls: walls.map(all), domes: domes.map(all), roofs: merged(roofs) }
  }, [houses, seed])
  const walls = useMemo(
    () =>
      ['#e9c79c', '#dfae80', '#f0dabb'].map((c) => {
        const map = paint(`house${c}`, 256, 256, (g) => {
          g.fillStyle = c
          g.fillRect(0, 0, 256, 256)
          g.fillStyle = 'rgba(120,64,34,0.28)'
          g.fillRect(0, 118, 256, 9)
          g.fillRect(0, 246, 256, 10)
          for (const y of [36, 158])
            for (const x of [28, 106, 184]) {
              // arched windows with a sill
              g.fillStyle = '#6b3b26'
              g.beginPath()
              g.moveTo(x, y + 62)
              g.lineTo(x, y + 22)
              g.quadraticCurveTo(x + 2, y + 6, x + 22, y)
              g.quadraticCurveTo(x + 42, y + 6, x + 44, y + 22)
              g.lineTo(x + 44, y + 62)
              g.fill()
              g.fillStyle = 'rgba(255,240,210,0.7)'
              g.fillRect(x - 6, y + 62, 56, 7)
            }
        })
        return toon('#ffffff', { map })
      }),
    [],
  )
  return (
    <group>
      {geo.walls.map((g, i) => g && <mesh key={i} geometry={g} material={walls[i]} castShadow receiveShadow />)}
      {geo.domes.map((g, i) => g && <mesh key={i} geometry={g} material={i ? M.white : M.gold} />)}
      <mesh geometry={geo.roofs} material={M.stoneDark} />
    </group>
  )
}

/** long pennants on poles, moving in the wind */
export function Flag({ position, height = 5, material = M.saffron }: { position: V3; height?: number; material?: THREE.Material }) {
  const cloth = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.5, 0.75, 14, 3)
    g.translate(0.75, 0, 0)
    const a = g.attributes.position
    for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) * (1 - (a.getX(i) / 1.5) * 0.85))
    return g
  }, [])
  useFrame(({ clock }) => {
    const a = cloth.attributes.position
    const t = clock.elapsedTime * 4 + position[0]
    for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 4 - t) * 0.13 * a.getX(i))
    a.needsUpdate = true
  })
  return (
    <group position={position}>
      <mesh material={M.woodDark} position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.05, height, 8]} />
      </mesh>
      <mesh geometry={cloth} material={material} position={[0, height - 0.45, 0]} />
    </group>
  )
}

/** round-crowned trees, scattered by the caller */
export function Trees({ spots }: { spots: [number, number, number][] }) {
  const trunk = useRef<THREE.InstancedMesh>(null!)
  const crown = useRef<THREE.InstancedMesh>(null!)
  const leaf = useMemo(() => new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true }), [])
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    const c = new THREE.Color()
    const r = rng(8)
    spots.forEach(([x, z, s], i) => {
      o.rotation.set(0, r() * 6, 0)
      o.scale.setScalar(s)
      o.position.set(x, 0.9 * s, z)
      o.updateMatrix()
      trunk.current.setMatrixAt(i, o.matrix)
      for (let k = 0; k < 3; k++) {
        o.position.set(x + (r() - 0.5) * 1.3 * s, (2.3 + r() * 0.9) * s, z + (r() - 0.5) * 1.3 * s)
        o.scale.setScalar(s * (0.85 + r() * 0.4))
        o.updateMatrix()
        crown.current.setMatrixAt(i * 3 + k, o.matrix)
        crown.current.setColorAt(i * 3 + k, c.setHSL(0.24 + r() * 0.06, 0.4, 0.26 + r() * 0.1))
      }
    })
    trunk.current.instanceMatrix.needsUpdate = crown.current.instanceMatrix.needsUpdate = true
    if (crown.current.instanceColor) crown.current.instanceColor.needsUpdate = true
  }, [spots])
  return (
    <group>
      <instancedMesh ref={trunk} args={[undefined, undefined, spots.length]} material={M.wood} castShadow>
        <cylinderGeometry args={[0.13, 0.22, 1.8, 7]} />
      </instancedMesh>
      <instancedMesh ref={crown} args={[undefined, undefined, spots.length * 3]} material={leaf} castShadow>
        <icosahedronGeometry args={[1, 1]} />
      </instancedMesh>
    </group>
  )
}
