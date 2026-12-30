import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { runtime } from '../engine/runtime'

export function Weather() {
  return (
    <>
      <Rain />
      <Petals />
      <Fireflies />
    </>
  )
}

/** rain streaks in a box that follows the camera */
function Rain() {
  const count = runtime.lowPower ? 1200 : 2600
  const group = useRef<THREE.Group>(null!)
  const { geo, drops } = useMemo(() => {
    const drops = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      drops[i * 3] = (Math.random() - 0.5) * 32
      drops[i * 3 + 1] = Math.random() * 14
      drops[i * 3 + 2] = (Math.random() - 0.5) * 32
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 6), 3))
    return { geo, drops }
  }, [count])
  const mat = useMemo(() => new THREE.LineBasicMaterial({ color: '#d6e1ee', transparent: true, opacity: 0, depthWrite: false }), [])

  useFrame((state, rawDt) => {
    const amount = runtime.mood.rain
    group.current.visible = amount > 0.02
    if (!group.current.visible) return
    const dt = Math.min(rawDt, 0.05)
    mat.opacity = amount * 0.5
    const cam = state.camera.position
    group.current.position.set(cam.x, 0, cam.z)
    const pos = geo.attributes.position.array as Float32Array
    const fall = 16 * dt
    const windX = 0.06
    for (let i = 0; i < count; i++) {
      const j = i * 3
      drops[j + 1] -= fall
      drops[j] += windX * fall * 0.3
      if (drops[j + 1] < 0) {
        drops[j + 1] += 14
        drops[j] = (Math.random() - 0.5) * 32
      }
      const k = i * 6
      pos[k] = drops[j]
      pos[k + 1] = drops[j + 1]
      pos[k + 2] = drops[j + 2]
      pos[k + 3] = drops[j] - windX
      pos[k + 4] = drops[j + 1] + 0.38
      pos[k + 5] = drops[j + 2]
    }
    geo.attributes.position.needsUpdate = true
  })

  return (
    <group ref={group}>
      <lineSegments geometry={geo} material={mat} frustumCulled={false} />
    </group>
  )
}

/** cherry blossom petals drifting down around the cherry tree */
function Petals() {
  const n = runtime.lowPower ? 160 : 320
  const ref = useRef<THREE.InstancedMesh>(null!)
  const parts = useMemo(
    () =>
      Array.from({ length: n }, () => ({
        x: (Math.random() - 0.5) * 12,
        y: Math.random() * 6,
        z: (Math.random() - 0.5) * 12,
        spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(3),
        rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        speed: 0.35 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
      })),
    [n],
  )
  const tmp = useMemo(() => new THREE.Object3D(), [])
  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const amt = runtime.mood.petals
    const m = ref.current
    m.count = Math.floor(n * amt)
    m.visible = m.count > 0
    if (!m.visible) return
    const t = state.clock.elapsedTime
    for (let i = 0; i < m.count; i++) {
      const p = parts[i]
      p.y -= p.speed * dt
      if (p.y < 0.02) {
        p.y = 5.5 + Math.random()
        p.x = (Math.random() - 0.5) * 12
        p.z = (Math.random() - 0.5) * 12
      }
      p.rot.x += p.spin.x * dt
      p.rot.y += p.spin.y * dt
      tmp.position.set(-5 + p.x + Math.sin(t * 0.9 + p.phase) * 0.5, p.y, -7.2 + p.z + Math.cos(t * 0.7 + p.phase) * 0.3)
      tmp.rotation.copy(p.rot)
      tmp.updateMatrix()
      m.setMatrixAt(i, tmp.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>
      <planeGeometry args={[0.07, 0.05]} />
      <meshStandardMaterial color="#ffb7cf" emissive="#ff8fb4" emissiveIntensity={0.25} side={THREE.DoubleSide} />
    </instancedMesh>
  )
}

/** glowing fireflies with individual flicker (tiny custom shader) */
function Fireflies() {
  const n = runtime.lowPower ? 60 : 110
  const geo = useMemo(() => {
    const pos = new Float32Array(n * 3)
    const seed = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      // most around the cherry tree, some over the lake
      const nearTree = i % 3 !== 0
      const cx = nearTree ? -5 : 6
      const cz = nearTree ? -7 : -9
      const r = nearTree ? 6 : 6.5
      pos.set([cx + (Math.random() - 0.5) * r * 2, 0.3 + Math.random() * 2.6, cz + (Math.random() - 0.5) * r * 2], i * 3)
      seed[i] = Math.random() * 100
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1))
    return g
  }, [n])
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { time: { value: 0 }, opacity: { value: 0 }, pixelRatio: { value: 1 } },
        vertexShader: /* glsl */ `
          attribute float seed;
          uniform float time; uniform float pixelRatio;
          varying float vFlicker;
          void main() {
            vec3 p = position;
            p.x += sin(time * 0.6 + seed) * 0.45;
            p.y += sin(time * 0.9 + seed * 1.7) * 0.3;
            p.z += cos(time * 0.5 + seed * 0.8) * 0.45;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            vFlicker = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(time * 2.4 + seed * 3.0), 2.0);
            gl_PointSize = 26.0 * pixelRatio / -mv.z;
          }`,
        fragmentShader: /* glsl */ `
          uniform float opacity;
          varying float vFlicker;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.0, d);
            a = a * a;
            gl_FragColor = vec4(vec3(2.6, 2.3, 0.9) * a * vFlicker * opacity, a * opacity);
          }`,
      }),
    [],
  )
  const pts = useRef<THREE.Points>(null!)
  useFrame((state) => {
    const amt = runtime.mood.fireflies
    pts.current.visible = amt > 0.02
    mat.uniforms.time.value = state.clock.elapsedTime
    mat.uniforms.opacity.value = amt
    mat.uniforms.pixelRatio.value = state.gl.getPixelRatio()
  })
  return <points ref={pts} geometry={geo} material={mat} frustumCulled={false} />
}
