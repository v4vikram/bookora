import { useMemo } from 'react'
import * as THREE from 'three'
import { runtime } from '../../engine/runtime'
import { toon } from '../../engine/toon'
import { Crowd, type Act, type Person } from './Crowd'
import { Arch, City, Deepak, Drape, Earth, M, paint, Pillars, type PlaceProps } from './parts'

/**
 * The royal hall of Ayodhya, open to the city on both sides.
 *   z = −8.4 back wall with the sun of the Suryavansh
 *   z = −7.8 … −4.6 dais (0.45 m high) with the throne at z = −6.6
 *   x = ±4.6 rows of pillars; the red carpet runs down the middle
 */
export const DAIS_Y = 0.45

const ROWS = [-7.6, -4.2, -0.8, 2.6, 6]
const PILLARS = [-1, 1].flatMap((s) => ROWS.map((z): [number, number, number] => [s * 4.6, 0, z]))
const HOUSES = [
  { x: -16, z: -14, w: 5, h: 5, d: 5 }, { x: -23, z: -7, w: 6, h: 7, d: 6 }, { x: -17, z: 1, w: 4, h: 4.5, d: 5 }, { x: -26, z: 6, w: 6, h: 6, d: 6 },
  { x: -11, z: 24, w: 6, h: 6, d: 5 }, { x: -3, z: 30, w: 6, h: 9, d: 6 }, { x: 6, z: 27, w: 5, h: 6.5, d: 5 }, { x: 14, z: 22, w: 6, h: 5.5, d: 5 },
  { x: 16, z: -14, w: 5, h: 6, d: 5 }, { x: 24, z: -8, w: 6, h: 5, d: 6 }, { x: 17, z: 0, w: 4.5, h: 5, d: 5 }, { x: 26, z: 7, w: 6, h: 7.5, d: 6 },
]

/** courtiers down both sides of the hall. Stages: 'darbar' = a celebration, 'sannata' = the court in shock, default = empty */
function courtiers(stage?: string): Person[] {
  if (stage !== 'darbar' && stage !== 'sannata') return []
  const joy = stage === 'darbar'
  return [-1, 1].flatMap((s) =>
    Array.from({ length: runtime.lowPower ? 7 : 10 }, (_, i): Person => {
      const back = i % 2
      const acts: [Act, Act] = joy ? (i % 3 === 0 ? ['namaste', 'cheer'] : i % 3 === 1 ? ['cheer', 'still'] : ['still', 'namaste']) : i % 3 === 0 ? ['bow', 'weep'] : i % 3 === 1 ? ['bow', 'still'] : ['still', 'bow']
      // two loose rows between the lamp stands at z = -3.4 and z = 1
      return { x: s * (3.5 + back * 0.62), z: -2.7 + i * 0.32, kind: i % 4 === 2 ? 'woman' : 'man', acts }
    }),
  )
}

export function Sabha({ stage, joined = false, active = true }: PlaceProps) {
  const people = useMemo(() => courtiers(stage), [stage])
  const mats = useMemo(() => {
    const floor = paint(
      'sabha-floor', 256, 256,
      (g) => {
        g.fillStyle = '#efe0c6'
        g.fillRect(0, 0, 256, 256)
        g.fillStyle = '#e2cba6'
        g.fillRect(0, 0, 128, 128)
        g.fillRect(128, 128, 128, 128)
        g.strokeStyle = 'rgba(140,90,50,0.35)'
        g.lineWidth = 3
        for (const p of [0, 128]) {
          g.strokeRect(p, 0, 128, 256)
          g.strokeRect(0, p, 256, 128)
        }
        // inlaid lotus where the tiles meet
        for (const [x, y] of [[64, 64], [192, 192]]) {
          g.fillStyle = 'rgba(176,84,44,0.55)'
          for (let k = 0; k < 8; k++) {
            g.beginPath()
            g.ellipse(x + Math.cos((k * Math.PI) / 4) * 17, y + Math.sin((k * Math.PI) / 4) * 17, 15, 6, (k * Math.PI) / 4, 0, 7)
            g.fill()
          }
        }
      },
      [7, 9],
    )
    const carpet = paint(
      'carpet', 128, 256,
      (g) => {
        g.fillStyle = '#9c1c2a'
        g.fillRect(0, 0, 128, 256)
        g.fillStyle = '#dba53a'
        for (const x of [6, 112]) g.fillRect(x, 0, 10, 256)
        for (const y of [64, 192]) {
          g.beginPath()
          g.moveTo(64, y - 34)
          g.lineTo(88, y)
          g.lineTo(64, y + 34)
          g.lineTo(40, y)
          g.fill()
        }
      },
      [1, 6],
    )
    const wall = paint('sabha-wall', 1024, 512, (g) => {
      g.fillStyle = '#c9744e'
      g.fillRect(0, 0, 1024, 512)
      g.fillStyle = '#e0ac58'
      g.fillRect(0, 0, 1024, 26)
      g.fillRect(0, 470, 1024, 42)
      // painted niches
      for (const x of [60, 210, 700, 850]) {
        g.fillStyle = '#a9553a'
        g.beginPath()
        g.moveTo(x, 440)
        g.lineTo(x, 190)
        g.quadraticCurveTo(x + 6, 120, x + 57, 90)
        g.quadraticCurveTo(x + 108, 120, x + 114, 190)
        g.lineTo(x + 114, 440)
        g.fill()
        g.strokeStyle = '#efc76c'
        g.lineWidth = 6
        g.stroke()
      }
      // the sun of the Raghu line
      g.translate(512, 210)
      g.fillStyle = '#f3c14e'
      for (let k = 0; k < 24; k++) {
        g.rotate(Math.PI / 12)
        g.beginPath()
        g.moveTo(-13, -92)
        g.quadraticCurveTo(k % 2 ? 12 : -12, -125, 0, k % 2 ? -138 : -168)
        g.quadraticCurveTo(6, -125, 13, -92)
        g.fill()
      }
      g.beginPath()
      g.arc(0, 0, 90, 0, 7)
      g.fill()
      g.fillStyle = '#f9dc88'
      g.beginPath()
      g.arc(0, 0, 72, 0, 7)
      g.fill()
    })
    return {
      floor: new THREE.MeshStandardMaterial({ map: floor, roughness: 0.55 }),
      carpet: toon('#ffffff', { map: carpet }),
      wall: toon('#ffffff', { map: wall }),
    }
  }, [])

  return (
    <group>
      {!joined && <Earth y={-0.5} />}
      <mesh material={mats.floor} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[13, 19]} />
      </mesh>
      <mesh material={M.stoneDark} position={[0, -0.27, 0]}>
        <boxGeometry args={[13.2, 0.5, 19.2]} />
      </mesh>
      <mesh material={mats.carpet} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 2]} receiveShadow>
        <planeGeometry args={[2.2, 12.4]} />
      </mesh>

      {/* dais: two steps and a platform */}
      {[[0.15, 6.6, 4.4], [0.3, 6, 4.0], [0.45, 5.4, 3.6]].map(([h, w, d], i) => (
        <mesh key={h} material={i % 2 ? M.stoneDark : M.stone} position={[0, h / 2, -8.2 + d / 2]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
        </mesh>
      ))}
      <mesh material={M.cushion} position={[0, DAIS_Y + 0.008, -6.3]}>
        <boxGeometry args={[3, 0.012, 2.6]} />
      </mesh>
      <Throne position={[0, DAIS_Y, -6.65]} />

      {/* back wall */}
      <mesh material={mats.wall} position={[0, 2.7, -8.5]} receiveShadow>
        <boxGeometry args={[13, 5.4, 0.3]} />
      </mesh>

      {/* colonnades, with arches and a beam on top */}
      <Pillars at={PILLARS} />
      {[-1, 1].map((s) => (
        <group key={s}>
          {ROWS.slice(1).map((z) => (
            <Arch key={z} position={[s * 4.6, 2.9, z - 1.7]} rotation={Math.PI / 2} span={3} />
          ))}
          <mesh material={M.stone} position={[s * 4.6, 4.45, -1]} castShadow>
            <boxGeometry args={[1, 0.5, 15.6]} />
          </mesh>
          <mesh material={M.gold} position={[s * 4.6, 4.22, -1]}>
            <boxGeometry args={[1.06, 0.06, 15.6]} />
          </mesh>
          {ROWS.slice(0, 4).map((z) => (
            <Drape key={z} position={[s * 4.35, 4.1, z + 0.3]} rotation={-Math.PI / 2} side={1} width={1.2} height={3.2} />
          ))}
          <Deepak position={[s * 2.95, 0, -3.4]} light={active} />
          <Deepak position={[s * 3.4, 0, 1]} />
        </group>
      ))}
      <Drape position={[-2.6, 4.6, -8.25]} side={-1} width={1.5} height={4} />
      <Drape position={[2.6, 4.6, -8.25]} side={1} width={1.5} height={4} />
      {people.length > 0 && <Crowd people={people} watch={['ram', 'ramVan']} />}
      {!joined && <City houses={HOUSES} />}
    </group>
  )
}

/** a broad gold seat with lion-paw feet and a fan-shaped back; the seat is 0.41 m high */
function Throne({ position }: { position: [number, number, number] }) {
  const back = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-0.52, 0)
    s.lineTo(0.52, 0)
    s.lineTo(0.6, 0.75)
    s.quadraticCurveTo(0.62, 1.2, 0.3, 1.32)
    s.quadraticCurveTo(0.12, 1.38, 0, 1.6)
    s.quadraticCurveTo(-0.12, 1.38, -0.3, 1.32)
    s.quadraticCurveTo(-0.62, 1.2, -0.6, 0.75)
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 })
    const inner = new THREE.ShapeGeometry(s)
    inner.scale(0.78, 0.8, 1)
    return { g, inner }
  }, [])
  return (
    <group position={position}>
      <mesh material={M.gold} position={[0, 0.27, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.2, 0.14, 0.85]} />
      </mesh>
      <mesh material={M.cushion} position={[0, 0.37, 0.02]}>
        <boxGeometry args={[1.05, 0.09, 0.76]} />
      </mesh>
      {[[-0.5, 0.33], [0.5, 0.33], [-0.5, -0.33], [0.5, -0.33]].map(([x, z]) => (
        <mesh key={`${x}${z}`} material={M.gold} position={[x, 0.1, z]} castShadow>
          <sphereGeometry args={[0.12, 14, 10]} />
        </mesh>
      ))}
      <mesh geometry={back.g} material={M.gold} position={[0, 0.32, -0.5]} castShadow />
      <mesh geometry={back.inner} material={M.cushion} position={[0, 0.45, -0.362]} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.56, 0, 0]}>
          <mesh material={M.gold} position={[0, 0.62, -0.02]} castShadow>
            <boxGeometry args={[0.12, 0.08, 0.72]} />
          </mesh>
          <mesh material={M.gold} position={[0, 0.62, 0.36]}>
            <sphereGeometry args={[0.09, 14, 10]} />
          </mesh>
          <mesh material={M.gold} position={[0, 0.48, 0.28]}>
            <cylinderGeometry args={[0.035, 0.05, 0.26, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
