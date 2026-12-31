'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, OrbitControls } from '@react-three/drei'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { ForestBackdrop } from './ForestBackdrop'
import { Character } from './Character'
import { getCharacter } from './characters'
import type { CharacterSpec } from './spec'
import './lab.css'

type Shot = 'full' | 'face'
type Shots = Record<Shot, { pos: [number, number, number]; target: [number, number, number] }>
/** camera presets, scaled to the character's height (and pulled back for many heads) */
function shotsFor(spec: CharacterSpec): Shots {
  const h = spec.body.height / 1.85
  const wide = (spec.body.heads ?? 1) > 1 ? 1.45 : 1
  return {
    full: { pos: [0.55 * wide, 1.35 * h, 3.5 * wide], target: [0, 1.0 * h, 0] },
    face: { pos: [0.12, 1.76 * h, 0.78 * wide], target: [0, 1.72 * h, 0] },
  }
}

/** glides the camera to a preset; the reader can orbit freely afterwards */
function Director({ shots, shot, nonce, controls }: { shots: Shots; shot: Shot; nonce: number; controls: React.RefObject<OrbitControlsImpl | null> }) {
  const camera = useThree((s) => s.camera)
  const moving = useRef(true)
  const goal = useRef({ pos: new THREE.Vector3(), target: new THREE.Vector3() })
  useEffect(() => {
    goal.current.pos.set(...shots[shot].pos)
    goal.current.target.set(...shots[shot].target)
    moving.current = true
    // nonce: pressing the active button again still recentres the camera
  }, [shots, shot, nonce])
  useFrame((_, dt) => {
    const c = controls.current
    if (!moving.current || !c) return
    const k = 1 - Math.exp(-4 * dt)
    camera.position.lerp(goal.current.pos, k)
    c.target.lerp(goal.current.target, k)
    c.update()
    if (camera.position.distanceTo(goal.current.pos) < 0.005) moving.current = false
  })
  // dev only: lets automated checks point the camera anywhere
  useEffect(() => {
    if (process.env.NODE_ENV === 'production') return
    ;(window as unknown as { __ramCam: unknown }).__ramCam = (pos: [number, number, number], target: [number, number, number]) => {
      goal.current.pos.set(...pos)
      goal.current.target.set(...target)
      camera.position.set(...pos)
      controls.current?.target.set(...target)
      controls.current?.update()
      moving.current = false
    }
  }, [camera, controls])
  useEffect(() => {
    const c = controls.current
    if (!c) return
    const stop = () => (moving.current = false)
    c.addEventListener('start', stop)
    return () => c.removeEventListener('start', stop)
  }, [controls])
  return null
}

export default function CharacterViewer({ id }: { id: string }) {
  const spec = getCharacter(id)!
  const shots = useMemo(() => shotsFor(spec), [spec])
  const [{ shot, nonce }, setView] = useState<{ shot: Shot; nonce: number }>({ shot: 'full', nonce: 0 })
  const setShot = (s: Shot) => setView((v) => ({ shot: s, nonce: v.nonce + 1 }))
  const controls = useRef<OrbitControlsImpl>(null)

  return (
    <div className="ram-lab">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: shots.full.pos, fov: 35, near: 0.05, far: 120 }}
        gl={{ antialias: true }}
      >
        <hemisphereLight args={['#e4f3ff', '#5f7a3e', 1.1]} />
        <directionalLight position={[1.2, 3.5, 5]} intensity={2.0} color="#fff0d2" />
        <directionalLight position={[-3, 3.5, -4]} intensity={1.6} color="#ffd59a" />
        <ForestBackdrop />
        <Character spec={spec} />
        <ContactShadows position={[0, 0.005, 0]} opacity={0.45} scale={3} blur={2.4} far={2} />
        <OrbitControls
          ref={controls}
          makeDefault
          enableDamping
          enablePan={false}
          minDistance={0.5}
          maxDistance={8}
          minPolarAngle={0.35}
          maxPolarAngle={1.62}
          target={shots.full.target}
        />
        <Director shots={shots} shot={shot} nonce={nonce} controls={controls} />
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur luminanceThreshold={0.85} luminanceSmoothing={0.2} intensity={0.45} radius={0.7} />
          <Vignette eskil={false} offset={0.25} darkness={0.5} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>

      <header className="ram-top">
        <Link href="/lab">‹ Characters</Link>
        <span>{spec.name} · character test</span>
      </header>
      <div className="ram-shots" role="group" aria-label="Camera">
        <button aria-pressed={shot === 'full'} onClick={() => setShot('full')}>Poora</button>
        <button aria-pressed={shot === 'face'} onClick={() => setShot('face')}>Chehra</button>
      </div>
      <p className="ram-hint">Ungli se ghumao · pinch se zoom</p>
    </div>
  )
}
