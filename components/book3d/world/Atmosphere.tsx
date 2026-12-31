import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { MoodName } from '../story/types'
import { runtime } from '../engine/runtime'
import { blendMood, snapMood } from '../engine/moods'
import { smoothstep } from '../engine/toon'

/**
 * Sky dome, sun/moon, fog, lights, stars and clouds.
 * All of it reads `runtime.mood`, which this component blends every frame
 * toward the page's mood.
 */
export function Atmosphere({ mood, cutNonce, cut }: { mood: MoodName; cutNonce: number; cut: boolean }) {
  const scene = useThree((s) => s.scene)
  const sun = useRef<THREE.DirectionalLight>(null!)
  const hemi = useRef<THREE.HemisphereLight>(null!)
  const ambient = useRef<THREE.AmbientLight>(null!)

  const fog = useMemo(() => new THREE.Fog('#f2c39a', 28, 95), [])
  useEffect(() => {
    scene.fog = fog
    return () => {
      scene.fog = null
    }
  }, [scene, fog])

  // jump to the new mood behind the fade on cuts
  useEffect(() => {
    if (cut) snapMood(runtime.mood, mood)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cutNonce])

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color() },
          bottom: { value: new THREE.Color() },
          sunColor: { value: new THREE.Color() },
          sunDir: { value: new THREE.Vector3(0, 1, 0) },
          night: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position = p.xyww; // always at the far plane
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 top; uniform vec3 bottom; uniform vec3 sunColor; uniform vec3 sunDir; uniform float night;
          varying vec3 vDir;
          void main() {
            vec3 d = normalize(vDir);
            float h = clamp(d.y * 1.5 + 0.12, 0.0, 1.0);
            vec3 col = mix(bottom, top, pow(h, 0.75));
            float s = max(dot(d, normalize(sunDir)), 0.0);
            float disc = smoothstep(0.9985, 0.9993, s);          // sun / moon disc
            float glow = pow(s, 10.0) * mix(0.55, 0.25, night);  // halo
            col += sunColor * (disc * mix(3.0, 1.6, night) + glow);
            gl_FragColor = vec4(col, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    [],
  )

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const mo = runtime.mood
    blendMood(mo, mood, 1 - Math.exp(-0.9 * dt))

    fog.color.copy(mo.fog)
    fog.near = mo.fogNear
    fog.far = mo.fogFar

    const u = skyMat.uniforms
    u.top.value.copy(mo.skyTop)
    u.bottom.value.copy(mo.skyBottom)
    u.sunColor.value.copy(mo.sun)
    u.sunDir.value.copy(mo.sunDir)
    u.night.value = mo.stars

    // directional light follows the sun direction, centred on the story area, or on the visitor who walks out of it
    const at = runtime.visitor?.position
    const middle = sun.current.target
    middle.position.set(at ? Math.round(at.x / 4) * 4 : 0, 0, at ? Math.round(at.z / 4) * 4 : 0)
    middle.updateMatrixWorld()
    sun.current.color.copy(mo.sun)
    sun.current.intensity = mo.sunIntensity
    sun.current.position.copy(mo.sunDir).multiplyScalar(40).add(sun.current.target.position)
    sun.current.position.y = Math.max(sun.current.position.y, 6)
    hemi.current.color.copy(mo.skyTop).lerp(mo.ambient, 0.6)
    hemi.current.groundColor.copy(mo.ground).multiplyScalar(0.6)
    // away from the lamps of the scene the eye gets used to the night
    const dark = at ? mo.stars * smoothstep((Math.hypot(at.x, at.z) - 7) / 10) : 0
    hemi.current.intensity = mo.ambientIntensity * (1.3 + dark * 1.5)
    ambient.current.color.copy(mo.ambient)
    ambient.current.intensity = mo.ambientIntensity * 0.45
  })

  const shadowSize = runtime.lowPower ? 1024 : 2048
  return (
    <>
      <mesh material={skyMat} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[400, 32, 16]} />
      </mesh>
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-26}
        shadow-camera-right={26}
        shadow-camera-top={26}
        shadow-camera-bottom={-26}
        shadow-camera-far={120}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
      <hemisphereLight ref={hemi} />
      <ambientLight ref={ambient} />
      <Stars />
      <Clouds />
    </>
  )
}

function Stars() {
  const mat = useRef<THREE.PointsMaterial>(null!)
  const geo = useMemo(() => {
    const n = 1400
    const pos = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      // upper hemisphere only
      const u = Math.random() * Math.PI * 2
      const v = Math.random() * 0.95 + 0.05
      const r = 300
      const y = v
      const rr = Math.sqrt(1 - y * y)
      pos.set([Math.cos(u) * rr * r, y * r, Math.sin(u) * rr * r], i * 3)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [])
  useFrame((state) => {
    const s = runtime.mood.stars
    mat.current.opacity = s * (0.85 + Math.sin(state.clock.elapsedTime * 2) * 0.05)
    mat.current.visible = s > 0.01
  })
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial ref={mat} size={1.6} sizeAttenuation={false} color="#ffffff" transparent fog={false} depthWrite={false} />
    </points>
  )
}

const CLOUDS: { pos: [number, number, number]; scale: number }[] = [
  { pos: [-40, 38, -90], scale: 9 },
  { pos: [15, 44, -110], scale: 12 },
  { pos: [60, 36, -70], scale: 8 },
  { pos: [-80, 40, -20], scale: 10 },
  { pos: [80, 42, 10], scale: 9 },
  { pos: [-20, 46, 90], scale: 11 },
  { pos: [40, 40, 80], scale: 8 },
]

function Clouds() {
  const mat = useMemo(() => new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, fog: false }), [])
  const group = useRef<THREE.Group>(null!)
  const puffs = useMemo(
    () => [
      [0, 0, 0, 1],
      [1.1, -0.2, 0.2, 0.75],
      [-1.1, -0.25, 0.1, 0.7],
      [0.5, 0.45, -0.1, 0.65],
      [-0.5, 0.35, 0.3, 0.6],
    ] as const,
    [],
  )
  useFrame((state, dt) => {
    mat.color.copy(runtime.mood.cloud)
    mat.emissive.copy(runtime.mood.cloud).multiplyScalar(0.45)
    mat.opacity = runtime.mood.cloudOpacity
    group.current.rotation.y += dt * 0.004
    // rain clouds come lower
    group.current.position.y = -runtime.mood.rain * 12 + Math.sin(state.clock.elapsedTime * 0.1) * 0.5
  })
  return (
    <group ref={group}>
      {CLOUDS.map((c, i) => (
        <group key={i} position={c.pos} scale={c.scale}>
          {puffs.map(([x, y, z, s], j) => (
            <mesh key={j} material={mat} position={[x, y, z]} scale={[s, s * 0.6, s]}>
              <icosahedronGeometry args={[1, 1]} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}
