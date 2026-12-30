import { forwardRef, useMemo } from 'react'
import * as THREE from 'three'
import { toon } from '../engine/toon'

/**
 * Hand-held props. Each one is modelled "upright" with its handle at the
 * origin; the Character positions the origin at the hand every frame.
 */

export const Umbrella = forwardRef<THREE.Group>(function Umbrella(_, ref) {
  const mats = useMemo(
    () => ({
      canopy: toon('#b8323f', { side: THREE.DoubleSide }),
      stick: toon('#3b2a20'),
      tip: toon('#d9c39a'),
    }),
    [],
  )
  return (
    <group ref={ref}>
      {/* stick */}
      <mesh material={mats.stick} position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, 0.72, 6]} />
      </mesh>
      {/* J handle */}
      <mesh material={mats.stick} position={[0.04, -0.06, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.04, 0.012, 6, 10, Math.PI]} />
      </mesh>
      {/* canopy: scaled/moved by Character when opening */}
      <mesh name="canopy" material={mats.canopy} position={[0, 0.56, 0]} castShadow>
        <coneGeometry args={[1, 0.34, 12, 1, true]} />
      </mesh>
      <mesh material={mats.tip} position={[0, 0.7, 0]}>
        <sphereGeometry args={[0.02, 6, 6]} />
      </mesh>
    </group>
  )
})

export const Flower = forwardRef<THREE.Group>(function Flower(_, ref) {
  const mats = useMemo(() => ({ stem: toon('#3f7d3a'), petal: toon('#d7263d'), center: toon('#ffcf4a') }), [])
  const petals = useMemo(
    () => Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2
      return [Math.cos(a) * 0.035, 0.27, Math.sin(a) * 0.035] as [number, number, number]
    }),
    [],
  )
  return (
    <group ref={ref}>
      <mesh material={mats.stem} position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.006, 0.006, 0.28, 5]} />
      </mesh>
      <mesh material={mats.stem} position={[0.025, 0.12, 0]} rotation={[0, 0, -0.8]} scale={[1, 0.4, 0.5]}>
        <sphereGeometry args={[0.03, 6, 6]} />
      </mesh>
      {petals.map((p, i) => (
        <mesh key={i} material={mats.petal} position={p} scale={[1, 0.8, 1]}>
          <sphereGeometry args={[0.032, 8, 8]} />
        </mesh>
      ))}
      <mesh material={mats.center} position={[0, 0.285, 0]}>
        <sphereGeometry args={[0.022, 8, 8]} />
      </mesh>
    </group>
  )
})

export const Letter = forwardRef<THREE.Group>(function Letter(_, ref) {
  const mats = useMemo(() => ({ paper: toon('#f6ead2'), seal: toon('#c0283b') }), [])
  return (
    <group ref={ref}>
      <mesh material={mats.paper} castShadow>
        <boxGeometry args={[0.24, 0.16, 0.008]} />
      </mesh>
      {/* envelope flap */}
      <mesh material={mats.paper} position={[0, 0.03, 0.006]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 0.3]}>
        <boxGeometry args={[0.12, 0.12, 0.004]} />
      </mesh>
      <mesh material={mats.seal} position={[0, -0.005, 0.012]}>
        <sphereGeometry args={[0.018, 10, 10]} />
      </mesh>
    </group>
  )
})
