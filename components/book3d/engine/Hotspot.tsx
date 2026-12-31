import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import type { Interaction } from '../story/types'
import { runtime } from './runtime'

/** a pulsing, tappable glow that follows a character's hand */
export function Hotspot({ interaction, onTap }: { interaction: Interaction; onTap: () => void }) {
  const group = useRef<THREE.Group>(null!)
  const ring = useRef<THREE.Mesh>(null!)
  const core = useRef<THREE.Mesh>(null!)
  const [hover, setHover] = useState(false)
  const tmp = useRef(new THREE.Vector3())

  useFrame((state) => {
    const { char, offset } = interaction.anchor
    const at = runtime.positions[char]
    if (!at) return
    const yaw = runtime.yaw[char] ?? 0
    const o = tmp.current.set(...offset).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw)
    group.current.position.copy(at).add(o)
    // same size on screen in close-ups as in wide shots
    group.current.scale.setScalar(THREE.MathUtils.clamp(state.camera.position.distanceTo(group.current.position) / 6, 0.4, 1))
    const t = state.clock.elapsedTime
    const pulse = (t * 0.9) % 1
    ring.current.scale.setScalar(0.12 + pulse * 0.28)
    ;(ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - pulse) * 0.9
    ring.current.quaternion.copy(state.camera.quaternion)
    core.current.scale.setScalar((hover ? 1.35 : 1) * (1 + Math.sin(t * 5) * 0.12))
  })

  const tap = (e?: { stopPropagation?: () => void }) => {
    e?.stopPropagation?.()
    onTap()
  }

  return (
    <group ref={group}>
      <mesh ref={core}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshBasicMaterial color={[3, 2.4, 1.2]} toneMapped={false} />
      </mesh>
      <mesh ref={ring}>
        <ringGeometry args={[0.8, 1, 32]} />
        <meshBasicMaterial color={[2.5, 2.1, 1.4]} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {/* bigger invisible hit area — fingers are not mouse pointers */}
      <mesh
        onClick={tap}
        onPointerOver={(e) => {
          e.stopPropagation()
          setHover(true)
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          setHover(false)
          document.body.style.cursor = ''
        }}
      >
        <sphereGeometry args={[0.42, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Html center position={[0, 0.32, 0]} zIndexRange={[20, 10]} wrapperClass="hotspot-wrap">
        <button className="hotspot-label" onClick={() => tap()}>
          {interaction.hint}
        </button>
      </Html>
    </group>
  )
}
