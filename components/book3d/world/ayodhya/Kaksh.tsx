import { useMemo } from 'react'
import * as THREE from 'three'
import { toon } from '../../engine/toon'
import { rng } from '../World'
import { Arch, box, Deepak, DOME, Drape, Earth, M, merged, paint, Pillars, type PlaceProps } from './parts'

const PILLARS: [number, number, number][] = [[-5, 0, 2.2], [5, 0, 2.2]]

/**
 * Kaikeyi's chamber (the kop-bhavan), open toward the reader.
 * Back wall at z = −4 with a window on the night sky, bed on the left,
 * her thrown-off jewellery on the floor.
 */
export function Kaksh({ joined = false, active = true }: PlaceProps) {
  const mats = useMemo(() => {
    const floor = paint(
      'kaksh-floor', 128, 128,
      (g) => {
        g.fillStyle = '#b98a66'
        g.fillRect(0, 0, 128, 128)
        g.fillStyle = '#a87754'
        g.beginPath()
        g.moveTo(64, 0)
        g.lineTo(128, 64)
        g.lineTo(64, 128)
        g.lineTo(0, 64)
        g.fill()
      },
      [8, 7],
    )
    const wall = paint(
      'kaksh-wall', 256, 256,
      (g) => {
        g.fillStyle = '#4a3c6e'
        g.fillRect(0, 0, 256, 256)
        g.fillStyle = 'rgba(232,180,90,0.35)'
        for (const [x, y] of [[64, 64], [192, 192]]) {
          for (let k = 0; k < 6; k++) {
            g.beginPath()
            g.ellipse(x + Math.cos((k * Math.PI) / 3) * 20, y + Math.sin((k * Math.PI) / 3) * 20, 16, 7, (k * Math.PI) / 3, 0, 7)
            g.fill()
          }
        }
      },
      [1, 1],
    )
    return { floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.6 }), wall: toon('#ffffff', { map: wall }) }
  }, [])
  /** walls are built of slabs so the window is a real hole */
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const g = new THREE.BoxGeometry(w, h, d)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * Math.max(w, d)) / 1.4, (uv.getY(i) * h) / 1.4)
    return { g, p: [x, y, z] as [number, number, number] }
  }
  const walls = useMemo(
    () => [
      slab(-3.35, 2.1, -4, 4.3, 4.2, 0.3), slab(3.35, 2.1, -4, 4.3, 4.2, 0.3), slab(0, 0.45, -4, 2.4, 0.9, 0.3), slab(0, 3.75, -4, 2.4, 0.9, 0.3),
      slab(-5.5, 2.1, -1, 0.3, 4.2, 6.2), slab(5.5, 2.1, -1, 0.3, 4.2, 6.2),
    ],
    [],
  )
  const jewels = useMemo(() => {
    const r = rng(4)
    const o = new THREE.Object3D()
    return merged(
      Array.from({ length: 22 }, (_, i) => {
        o.position.set(1.5 + (r() - 0.5) * 1.9, 0.02, 0.35 + (r() - 0.5) * 1.3)
        o.scale.setScalar(0.6 + r() * 0.7)
        const ring = i < 7
        o.rotation.set(ring ? Math.PI / 2 : i, 0, i)
        o.updateMatrix()
        const g = ring ? new THREE.TorusGeometry(0.055, 0.009, 8, 22).toNonIndexed() : new THREE.OctahedronGeometry(0.024, 0)
        return g.applyMatrix4(o.matrix)
      }),
    )
  }, [])

  const jali = useMemo(() => merged([...[-0.8, -0.4, 0, 0.4, 0.8].map((x) => box(0.05, 2.4, 0.06, x, 2.1, -4)), ...[1.3, 1.9, 2.5].map((y) => box(2.4, 0.05, 0.06, 0, y, -4))]), [])

  return (
    <group>
      {joined ? <Shell walls={walls} /> : <Earth y={-0.4} />}
      <mesh material={mats.floor} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[11.3, 10]} />
      </mesh>
      {walls.map((w, i) => (
        <mesh key={i} geometry={w.g} material={mats.wall} position={w.p} castShadow receiveShadow />
      ))}
      {/* skirting and cornice */}
      {[0.12, 4.1].map((y) => (
        <group key={y}>
          <mesh material={M.gold} position={[0, y, -3.8]}>
            <boxGeometry args={[11, 0.14, 0.14]} />
          </mesh>
          {[-5.3, 5.3].map((x) => (
            <mesh key={x} material={M.gold} position={[x, y, -1]}>
              <boxGeometry args={[0.14, 0.14, 6.2]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* window: jali bars and drapes */}
      <mesh geometry={jali} material={M.woodDark} />
      <Drape position={[-1.5, 3.6, -3.75]} side={1} width={1.1} height={3} />
      <Drape position={[1.5, 3.6, -3.75]} side={-1} width={1.1} height={3} />

      <Bed position={[-3.4, 0, -2.2]} />
      <Pillars at={PILLARS} />
      <Deepak position={[2.7, 0, -2.6]} light={active} />
      <Deepak position={[-1.5, 0, -3.1]} light={active} />
      <Deepak position={[4.4, 0, -0.4]} />

      {/* jewellery thrown on the floor */}
      <mesh geometry={jewels} material={M.gold} />
    </group>
  )
}

/** what makes the open stage set a building, for visitors who see it from outside */
function Shell({ walls }: { walls: { g: THREE.BoxGeometry; p: [number, number, number] }[] }) {
  return (
    <group>
      <mesh material={M.stoneDark} position={[0, -0.21, 0]} receiveShadow>
        <boxGeometry args={[11.5, 0.4, 10.2]} />
      </mesh>
      {walls.map((w, i) => (
        <mesh key={i} geometry={w.g} material={M.sandstone} position={[w.p[0] * (i < 4 ? 1 : 1.045), w.p[1], w.p[2] - (i < 4 ? 0.25 : 0)]} />
      ))}
      <mesh material={M.stone} position={[0, 4.36, -0.75]} castShadow>
        <boxGeometry args={[11.9, 0.32, 7.2]} />
      </mesh>
      <mesh material={M.gold} position={[0, 4.56, -0.75]}>
        <boxGeometry args={[12.1, 0.1, 7.4]} />
      </mesh>
      <Arch position={[0, 2.9, 2.2]} span={9.1} height={1.3} />
      <mesh geometry={DOME} material={M.gold} position={[0, 4.6, -0.9]} scale={2.4} castShadow />
      {[-4.6, 4.6].map((x) => (
        <mesh key={x} geometry={DOME} material={M.white} position={[x, 4.6, 1.6]} scale={0.8} castShadow />
      ))}
    </group>
  )
}

function Bed({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh material={M.wood} position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.3, 0.2, 2.8]} />
      </mesh>
      <mesh material={M.white} position={[0, 0.48, 0]} receiveShadow>
        <boxGeometry args={[2.15, 0.2, 2.65]} />
      </mesh>
      <mesh material={M.cushion} position={[0, 0.6, 0.5]}>
        <boxGeometry args={[2.18, 0.06, 1.6]} />
      </mesh>
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} material={M.saffron} position={[x, 0.68, -1]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.15, 0.5, 6, 14]} />
        </mesh>
      ))}
      {[[-1.1, -1.35], [1.1, -1.35], [-1.1, 1.35], [1.1, 1.35]].map(([x, z]) => (
        <mesh key={`${x}${z}`} material={M.gold} position={[x, 1.4, z]} castShadow>
          <cylinderGeometry args={[0.045, 0.06, 2.8, 10]} />
        </mesh>
      ))}
      <mesh material={M.red} position={[0, 2.84, 0]} castShadow>
        <boxGeometry args={[2.4, 0.1, 2.9]} />
      </mesh>
      <mesh material={M.gold} position={[0, 2.76, 1.43]}>
        <boxGeometry args={[2.42, 0.1, 0.05]} />
      </mesh>
      <Drape position={[1.12, 2.78, 1.36]} side={-1} width={0.75} height={2.2} />
      <Drape position={[-1.12, 2.78, 1.36]} side={1} width={0.75} height={2.2} />
    </group>
  )
}
