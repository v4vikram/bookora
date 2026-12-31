import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { toon } from '../book3d/engine/toon'

/**
 * A light, cheap "forest with a waterfall" backdrop: gradient sky, a few
 * low-poly trees, a cliff with an animated waterfall, sun shafts and pollen.
 * Kept deliberately simple — it is a stage for the character, not a level.
 */

function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color('#86c2d6') },
      mid: { value: new THREE.Color('#e8e6c4') },
      bottom: { value: new THREE.Color('#9dbd84') },
    },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vP;
      void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.55, h)) : mix(mid, bottom, smoothstep(0.0, 0.2, -h)); gl_FragColor = vec4(c,1.0); }`,
  })
}

function stripeTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 256
  const ctx = c.getContext('2d')!
  ctx.fillStyle = 'rgba(200,235,245,0.75)'
  ctx.fillRect(0, 0, 64, 256)
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.5})`
    ctx.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 3, 20 + Math.random() * 60)
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function shaftTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 256
  const ctx = c.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 64, 0)
  g.addColorStop(0, 'rgba(255,240,200,0)')
  g.addColorStop(0.5, 'rgba(255,240,200,1)')
  g.addColorStop(1, 'rgba(255,240,200,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 256)
  const fade = ctx.createLinearGradient(0, 0, 0, 256)
  fade.addColorStop(0, 'rgba(0,0,0,0)')
  fade.addColorStop(1, 'rgba(0,0,0,1)')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 64, 256)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const TREES: [number, number, number][] = [
  [-3.2, -4.5, 1.2], [2.6, -5.5, 1.4], [4.4, -3.2, 1.1], [-5.6, -2.6, 1.3], [0.4, -8.5, 1.6],
  [-1.8, -9.5, 1.5], [5.8, -8, 1.7], [-7.5, -6.5, 1.5], [7.5, -4.6, 1.2], [3.4, -11, 1.8],
]

export function ForestBackdrop() {
  const m = useMemo(
    () => ({
      sky: skyMaterial(),
      ground: toon('#6f9a49'),
      trunk: toon('#6b4a2e'),
      leafA: new THREE.MeshLambertMaterial({ color: '#5b8c37', flatShading: true }),
      leafB: new THREE.MeshLambertMaterial({ color: '#83b04a', flatShading: true }),
      rock: new THREE.MeshLambertMaterial({ color: '#66705c', flatShading: true }),
      pool: new THREE.MeshLambertMaterial({ color: '#9fd0d8' }),
      water: new THREE.MeshBasicMaterial({ map: stripeTexture(), transparent: true, opacity: 0.9, depthWrite: false }),
      shaft: new THREE.MeshBasicMaterial({
        map: shaftTexture(),
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
      pollen: new THREE.PointsMaterial({ color: '#fff3c4', size: 0.035, transparent: true, opacity: 0.8, depthWrite: false }),
    }),
    [],
  )

  const pollen = useMemo(() => {
    const n = 140
    const a = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      a[i * 3] = (Math.random() - 0.5) * 6
      a[i * 3 + 1] = Math.random() * 3.2
      a[i * 3 + 2] = (Math.random() - 0.5) * 5 - 1
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(a, 3))
    return g
  }, [])

  const shafts = useRef<THREE.Group>(null!)
  const pollenRef = useRef<THREE.Points>(null!)
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime
    m.water.map!.offset.y -= dt * 1.4
    m.shaft.opacity = 0.13 + Math.sin(t * 0.6) * 0.04
    pollenRef.current.rotation.y = t * 0.02
    pollenRef.current.position.y = Math.sin(t * 0.3) * 0.08
    shafts.current.rotation.z = -0.55 + Math.sin(t * 0.2) * 0.02
  })

  return (
    <>
      <fog attach="fog" args={['#d3e2c4', 9, 28]} />
      <mesh material={m.sky} scale={60}>
        <sphereGeometry args={[1, 32, 16]} />
      </mesh>
      <mesh material={m.ground} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[30, 48]} />
      </mesh>

      {TREES.map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s}>
          <mesh material={m.trunk} position={[0, 1, 0]}>
            <cylinderGeometry args={[0.1, 0.16, 2, 7]} />
          </mesh>
          <mesh material={i % 2 ? m.leafA : m.leafB} position={[0, 2.3, 0]}>
            <icosahedronGeometry args={[0.95, 0]} />
          </mesh>
          <mesh material={i % 2 ? m.leafB : m.leafA} position={[0.35, 2.9, 0.1]}>
            <icosahedronGeometry args={[0.65, 0]} />
          </mesh>
        </group>
      ))}

      {/* cliff + waterfall, back left */}
      <group position={[-3.6, 0, -7.5]}>
        {[
          [-1.3, 2.2, 0, 2.0], [1.3, 2.0, 0.2, 1.9], [0, 4.6, -0.4, 1.8], [-2.4, 1.2, 0.5, 1.4], [2.4, 1.1, 0.6, 1.3],
        ].map(([x, y, z, r], i) => (
          <mesh key={i} material={m.rock} position={[x, y, z]} rotation={[i, i * 0.7, 0]}>
            <dodecahedronGeometry args={[r, 0]} />
          </mesh>
        ))}
        <mesh material={m.water} position={[0, 2.6, 1.25]}>
          <planeGeometry args={[1.0, 5.2]} />
        </mesh>
        <mesh material={m.pool} position={[0, 0.02, 1.9]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.6, 1, 1]}>
          <circleGeometry args={[1.1, 32]} />
        </mesh>
      </group>

      {/* stones near the feet so he stands somewhere */}
      {[
        [0.9, 0.35, 0.18], [-1.1, -0.2, 0.22], [1.6, -1.0, 0.3], [-0.6, 0.9, 0.12],
      ].map(([x, z, r], i) => (
        <mesh key={i} material={m.rock} position={[x, r * 0.4, z]} rotation={[i, i, 0]}>
          <dodecahedronGeometry args={[r, 0]} />
        </mesh>
      ))}

      {/* sun shafts from the upper right */}
      <group ref={shafts} position={[2.2, 4.2, -2.5]} rotation={[0, -0.3, -0.55]}>
        {[0, 0.8, 1.7].map((x, i) => (
          <mesh key={i} material={m.shaft} position={[x, -2.5, i * 0.4]}>
            <planeGeometry args={[0.6 + i * 0.25, 7]} />
          </mesh>
        ))}
      </group>

      <points ref={pollenRef} geometry={pollen} material={m.pollen} />
    </>
  )
}
