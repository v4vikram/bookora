import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { toon } from '../book3d/engine/toon'
import { tube } from './clothGeo'
import { Inked } from './ink'

/**
 * Weapons held in a closed fist. Local space: the grip is at the origin and
 * the weapon's long axis is +y (up when the arm is in the 'bow' pose).
 */

const gold = () => toon('#e3b23c', { emissive: new THREE.Color('#5a3a00'), emissiveIntensity: 0.5 })

function useDisposed<T extends Record<string, THREE.Material | THREE.BufferGeometry>>(make: () => T) {
  const r = useMemo(make, [])
  useEffect(() => () => Object.values(r).forEach((x) => x.dispose()), [r])
  return r
}

/** dhanush: a long recurve bulging forward, with a gold grip and a string */
export function Bow() {
  const r = useDisposed(() => {
    const pts = [
      new THREE.Vector3(0, -0.8, -0.16), new THREE.Vector3(0, -0.72, -0.1), new THREE.Vector3(0, -0.4, -0.02),
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.4, -0.02), new THREE.Vector3(0, 0.72, -0.1), new THREE.Vector3(0, 0.8, -0.16),
    ]
    return {
      bow: tube(pts, 0.013, 48),
      string: new THREE.BufferGeometry().setFromPoints([pts[0], pts[pts.length - 1]]),
      wood: toon('#6d4220'),
      gold: gold(),
      stringMat: new THREE.LineBasicMaterial({ color: '#e9dcc0' }),
    }
  })
  return (
    <group>
      <mesh geometry={r.bow} material={r.wood} />
      <mesh material={r.gold}>
        <cylinderGeometry args={[0.017, 0.017, 0.11, 10]} />
      </mesh>
      <lineSegments geometry={r.string} material={r.stringMat} />
    </group>
  )
}

/** gada: a ribbed gold mace head on a long handle, held upright */
export function Gada() {
  const r = useDisposed(() => ({
    head: new THREE.SphereGeometry(0.11, 24, 18),
    handle: new THREE.CylinderGeometry(0.018, 0.022, 0.62, 12),
    gold: gold(),
    dark: toon('#8a5a16', { emissive: new THREE.Color('#2a1800'), emissiveIntensity: 0.4 }),
  }))
  return (
    <group>
      <Inked geometry={r.handle} material={r.gold} position={[0, 0.16, 0]} />
      {/* bands on the handle */}
      {[-0.1, 0.05, 0.3].map((y) => (
        <mesh key={y} material={r.dark} position={[0, y, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.022, 12]} />
        </mesh>
      ))}
      <group position={[0, 0.56, 0]}>
        <Inked geometry={r.head} material={r.gold} />
        {/* ribs round the head */}
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} material={r.dark} rotation={[0, (i * Math.PI) / 8, 0]} scale={[1, 1, 0.12]}>
            <sphereGeometry args={[0.114, 18, 12]} />
          </mesh>
        ))}
        <mesh material={r.dark} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.11, 0.012, 8, 32]} />
        </mesh>
        <mesh material={r.gold} position={[0, 0.13, 0]}>
          <coneGeometry args={[0.03, 0.07, 12]} />
        </mesh>
      </group>
    </group>
  )
}

/** khadga: a broad, slightly curved blade with a gold hilt and guard */
export function Sword() {
  const r = useDisposed(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-0.022, 0)
    shape.lineTo(0.022, 0)
    shape.quadraticCurveTo(0.034, 0.4, 0.016, 0.66)
    shape.lineTo(0, 0.72)
    shape.quadraticCurveTo(-0.01, 0.4, -0.022, 0)
    const blade = new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 })
    blade.translate(0, 0, -0.003)
    return {
      blade,
      steel: toon('#cfd6dc', { emissive: new THREE.Color('#1a2430'), emissiveIntensity: 0.3 }),
      gold: gold(),
    }
  })
  return (
    <group>
      <mesh material={r.gold}>
        <cylinderGeometry args={[0.014, 0.014, 0.12, 10]} />
      </mesh>
      <mesh material={r.gold} position={[0, -0.07, 0]}>
        <sphereGeometry args={[0.02, 10, 8]} />
      </mesh>
      <mesh material={r.gold} position={[0, 0.07, 0]}>
        <boxGeometry args={[0.12, 0.018, 0.03]} />
      </mesh>
      <Inked geometry={r.blade} material={r.steel} position={[0, 0.08, 0]} />
    </group>
  )
}
