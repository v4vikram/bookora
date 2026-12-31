import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { CharacterCue, Vec2 } from '../story/types'
import { runtime } from '../engine/runtime'
import { damp, dampAngle, toon } from '../engine/toon'
import { JOINT_KEYS, faceFor, poseJoints, walkJoints, zeroJoints, type Face, type Joints } from './poses'
import { Flower, Letter, Umbrella } from './Props'

/**
 * A stylized, fully procedural character (no model files).
 *
 * In a production version you would swap this for a rigged GLB/VRM model
 * (e.g. made in VRoid Studio) — the cue → pose → joints logic stays the same,
 * only the bones being rotated change.
 */

interface Look {
  skin: string
  hair: string
  top: string
  bottom: string
  shoes: string
  female: boolean
  scale: number
}

type SimpleId = 'aarav' | 'meera'

const LOOKS: Record<SimpleId, Look> = {
  aarav: { skin: '#e2ad86', hair: '#22160f', top: '#35548c', bottom: '#2c2f3d', shoes: '#4a3426', female: false, scale: 1 },
  meera: { skin: '#f0c3a0', hair: '#1c110b', top: '#e0607e', bottom: '#e0607e', shoes: '#f4efe6', female: true, scale: 0.93 },
}

const PARTNER: Record<SimpleId, SimpleId> = { aarav: 'meera', meera: 'aarav' }

export interface NavState {
  nonce: number
  cut: boolean
}

interface Props {
  id: SimpleId
  cue: CharacterCue
  nav: NavState
}

const tmpV = new THREE.Vector3()
const tmpV2 = new THREE.Vector3()

export function Character({ id, cue, nav }: Props) {
  const look = LOOKS[id]

  // ---- scene graph refs ---------------------------------------------------
  const root = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const spine = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const legL = useRef<THREE.Group>(null!)
  const legR = useRef<THREE.Group>(null!)
  const kneeL = useRef<THREE.Group>(null!)
  const kneeR = useRef<THREE.Group>(null!)
  const armL = useRef<THREE.Group>(null!)
  const armR = useRef<THREE.Group>(null!)
  const handL = useRef<THREE.Group>(null!)
  const handR = useRef<THREE.Group>(null!)
  const dress = useRef<THREE.Mesh>(null!)
  const eyes = useRef<THREE.Group[]>([])
  const brows = useRef<THREE.Mesh[]>([])
  const mouths = useRef<Partial<Record<Face['mouth'], THREE.Mesh>>>({})
  const propAnchor = useRef<THREE.Group>(null!)
  const umbrella = useRef<THREE.Group>(null!)
  const flower = useRef<THREE.Group>(null!)
  const letter = useRef<THREE.Group>(null!)

  // ---- animation state (mutable, not React state) -------------------------
  const sim = useRef({
    joints: zeroJoints(),
    target: zeroJoints(),
    walkTarget: zeroJoints(),
    walkWeight: 0,
    walkPhase: 0,
    yaw: 0,
    waypoints: [] as Vec2[],
    delay: 0,
    cueStartedAt: -1,
    teleport: false,
    snapFrames: 0,
    nextBlink: 2 + Math.random() * 3,
    blink: 0,
    face: faceFor(cue.expression),
    eyeOpen: 1,
    blushV: 0,
    browY: 0,
    browTilt: 0,
    umbrellaOpen: 0,
    propScale: { umbrella: 0, flower: 0, letter: 0 },
  })

  // ---- materials ----------------------------------------------------------
  const m = useMemo(
    () => ({
      skin: toon(look.skin),
      hair: toon(look.hair),
      top: toon(look.top),
      bottom: toon(look.bottom),
      shoes: toon(look.shoes),
      eye: new THREE.MeshBasicMaterial({ color: '#1a1412' }),
      eyeShine: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
      mouth: new THREE.MeshBasicMaterial({ color: '#6b2a2a', side: THREE.DoubleSide }),
      accent: toon('#f7d6e0'),
      blush: new THREE.MeshBasicMaterial({ color: '#ff6b8a', transparent: true, opacity: 0, depthWrite: false }),
    }),
    [look],
  )

  // a new page arrived: snap if it's a cut (or we're far away), always rebuild the path
  useEffect(() => {
    const s = sim.current
    const here = root.current.position
    const far = Math.hypot(here.x - cue.from[0], here.z - cue.from[1]) > 2.5
    if (nav.cut || far) s.teleport = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav.nonce])

  // cue changed (new page or an interaction): restart movement from where we stand
  const cueKey = JSON.stringify(cue)
  useEffect(() => {
    const s = sim.current
    s.waypoints = cue.path ? cue.path.map((p) => [...p] as Vec2) : []
    s.delay = cue.delay ?? 0
    s.cueStartedAt = -1
    s.face = faceFor(cue.expression)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cueKey])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = state.clock.elapsedTime
    const s = sim.current
    const r = root.current

    // ---------- teleport on cuts ----------
    if (s.teleport) {
      r.position.set(cue.from[0], 0, cue.from[1])
      s.waypoints = cue.path ? cue.path.map((p) => [...p] as Vec2) : []
      s.walkWeight = 0
      s.teleport = false
      s.snapFrames = 4
      s.joints = poseJoints(cue.pose, t, zeroJoints())
      s.umbrellaOpen = cue.prop === 'umbrellaOpen' ? 1 : 0
    }
    if (s.cueStartedAt < 0) s.cueStartedAt = t

    // ---------- movement along waypoints ----------
    let moving = false
    let moveYaw = s.yaw
    if (s.waypoints.length && t - s.cueStartedAt >= s.delay) {
      const [wx, wz] = s.waypoints[0]
      const dx = wx - r.position.x
      const dz = wz - r.position.z
      const dist = Math.hypot(dx, dz)
      const step = (cue.speed ?? 1) * dt
      if (dist <= step || dist < 0.02) {
        r.position.x = wx
        r.position.z = wz
        s.waypoints.shift()
      } else {
        r.position.x += (dx / dist) * step
        r.position.z += (dz / dist) * step
        s.walkPhase += step * 4.6
        moving = true
        moveYaw = Math.atan2(dx, dz)
      }
    }

    // ---------- facing ----------
    const partnerPos = runtime.positions[PARTNER[id]]!
    let targetYaw = s.yaw
    if (moving) targetYaw = moveYaw
    else if (cue.face === 'partner') targetYaw = Math.atan2(partnerPos.x - r.position.x, partnerPos.z - r.position.z)
    else if (typeof cue.face === 'number') targetYaw = cue.face
    else if (Array.isArray(cue.face)) targetYaw = Math.atan2(cue.face[0] - r.position.x, cue.face[1] - r.position.z)
    s.yaw = s.snapFrames > 0 ? targetYaw : dampAngle(s.yaw, targetYaw, moving ? 8 : 4, dt)
    r.rotation.y = s.yaw

    // ---------- pose blending ----------
    s.walkWeight = damp(s.walkWeight, moving ? 1 : 0, 7, dt)
    poseJoints(cue.pose, t, s.target)
    walkJoints(s.walkPhase, s.walkTarget)
    const w = s.walkWeight
    for (const k of JOINT_KEYS) s.target[k] = s.target[k] * (1 - w) + s.walkTarget[k] * w

    // props that need a specific arm, even while walking
    if (cue.prop === 'umbrellaOpen') {
      s.target.armRx = -2.5
      s.target.armRz = -0.06
    } else if (cue.prop === 'umbrella' && w > 0.5) {
      s.target.armRx *= 0.4
    }

    // head look (on top of the pose)
    if (cue.look === 'partner' && !moving) {
      let rel = Math.atan2(partnerPos.x - r.position.x, partnerPos.z - r.position.z) - s.yaw
      rel = Math.atan2(Math.sin(rel), Math.cos(rel))
      s.target.headY += THREE.MathUtils.clamp(rel, -1.1, 1.1)
      s.target.headX += 0.06
    } else if (cue.look === 'up') s.target.headX -= 0.35
    else if (cue.look === 'down') s.target.headX += 0.3
    else if (cue.look === 'partner' && moving) {
      // glance at partner now and then while walking
      s.target.headY += Math.sin(t * 0.8 + (id === 'aarav' ? 0 : 2)) > 0.3 ? (id === 'aarav' ? -0.5 : 0.5) : 0
    }

    const lambda = s.snapFrames > 0 ? 1000 : 9
    const j = s.joints
    for (const k of JOINT_KEYS) j[k] = damp(j[k], s.target[k], k === 'bodyY' ? 6 : lambda, dt)
    applyJoints(j)

    // dress follows the legs a little when sitting
    if (dress.current) {
      const sitAmt = THREE.MathUtils.clamp(-j.legL / 1.55, 0, 1) * (1 - w)
      dress.current.rotation.x = -sitAmt * 0.9
      dress.current.position.z = sitAmt * 0.12
      dress.current.scale.y = 1 - sitAmt * 0.25
    }

    // ---------- face ----------
    const f = s.face
    s.nextBlink -= dt
    if (s.nextBlink <= 0) {
      s.blink = 0.13
      s.nextBlink = 2.5 + Math.random() * 3.5
    }
    s.blink = Math.max(0, s.blink - dt)
    s.eyeOpen = damp(s.eyeOpen, f.eyeOpen, 10, dt)
    const eyeY = s.blink > 0 ? 0.1 : s.eyeOpen
    for (const e of eyes.current) if (e) e.scale.y = eyeY
    s.blushV = damp(s.blushV, f.blush, 3, dt)
    m.blush.opacity = s.blushV * 0.75
    s.browY = damp(s.browY, f.browY, 8, dt)
    s.browTilt = damp(s.browTilt, f.browTilt, 8, dt)
    brows.current.forEach((b, i) => {
      if (!b) return
      const side = i === 0 ? 1 : -1
      b.position.y = 0.088 + s.browY
      b.rotation.z = side * s.browTilt
    })
    for (const [name, mesh] of Object.entries(mouths.current)) {
      if (!mesh) continue
      mesh.visible = name === f.mouth
      if (mesh.visible) mesh.scale.setScalar(f.mouthScale * (name === 'laugh' ? 1 + Math.sin(t * 14) * 0.08 : 1))
    }

    // ---------- props ----------
    updateProps(dt, w)

    // publish for camera / hotspots / partner
    runtime.positions[id]!.copy(r.position)
    runtime.yaw[id] = s.yaw
    if (s.snapFrames > 0) s.snapFrames--
  })

  function applyJoints(j: Joints) {
    legL.current.rotation.x = j.legL
    legR.current.rotation.x = j.legR
    kneeL.current.rotation.x = j.kneeL
    kneeR.current.rotation.x = j.kneeR
    armL.current.rotation.set(j.armLx, 0, j.armLz)
    armR.current.rotation.set(j.armRx, 0, j.armRz)
    spine.current.rotation.set(j.spineX, 0, j.spineZ)
    head.current.rotation.set(j.headX, j.headY, j.headZ)
    body.current.position.y = j.bodyY
  }

  function updateProps(dt: number, walkW: number) {
    const s = sim.current
    const r = root.current
    const p = cue.prop
    const twoHanded = p === 'letter' && (cue.pose === 'give' || cue.pose === 'read')

    // place the anchor at the (right or both) hand(s), in root space, upright
    handR.current.getWorldPosition(tmpV)
    if (twoHanded) {
      handL.current.getWorldPosition(tmpV2)
      tmpV.add(tmpV2).multiplyScalar(0.5)
    }
    r.worldToLocal(tmpV)
    propAnchor.current.position.copy(tmpV)

    const sc = s.propScale
    sc.umbrella = damp(sc.umbrella, p === 'umbrella' || p === 'umbrellaOpen' ? 1 : 0, 8, dt)
    sc.flower = damp(sc.flower, p === 'flower' ? 1 : 0, 8, dt)
    sc.letter = damp(sc.letter, p === 'letter' ? 1 : 0, 8, dt)

    // umbrella: closed = pointing down like a walking stick; open = overhead, tilted toward partner
    s.umbrellaOpen = damp(s.umbrellaOpen, p === 'umbrellaOpen' ? 1 : 0, 3.2, dt)
    const k = s.umbrellaOpen
    const u = umbrella.current
    u.visible = sc.umbrella > 0.02
    u.scale.setScalar(Math.max(0.001, sc.umbrella))
    u.rotation.set(0, 0, (1 - k) * Math.PI + k * 0.22 + (1 - k) * walkW * Math.sin(s.walkPhase) * 0.15)
    const canopy = u.getObjectByName('canopy')!
    canopy.scale.set(THREE.MathUtils.lerp(0.06, 0.95, k), THREE.MathUtils.lerp(1.3, 1, k), THREE.MathUtils.lerp(0.06, 0.95, k))
    canopy.position.y = THREE.MathUtils.lerp(0.42, 0.6, k)

    const fl = flower.current
    fl.visible = sc.flower > 0.02
    fl.scale.setScalar(Math.max(0.001, sc.flower))
    fl.rotation.set(-0.35, 0, -0.15)

    const le = letter.current
    le.visible = sc.letter > 0.02
    le.scale.setScalar(Math.max(0.001, sc.letter))
    le.position.set(0, 0.03, 0.04)
    le.rotation.set(cue.pose === 'read' ? -0.55 : -0.2, 0, 0)
  }

  // ---- geometry -----------------------------------------------------------
  const isF = look.female
  return (
    <group ref={root} scale={look.scale}>
      <group ref={body}>
        {/* legs */}
        {([1, -1] as const).map((side) => (
          <group key={side} ref={side === 1 ? legL : legR} position={[0.1 * side, 0.86, 0]}>
            <mesh material={isF ? m.skin : m.bottom} position={[0, -0.21, 0]} castShadow>
              <capsuleGeometry args={[isF ? 0.07 : 0.085, 0.3, 4, 10]} />
            </mesh>
            <group ref={side === 1 ? kneeL : kneeR} position={[0, -0.42, 0]}>
              <mesh material={isF ? m.skin : m.bottom} position={[0, -0.19, 0]} castShadow>
                <capsuleGeometry args={[isF ? 0.06 : 0.075, 0.3, 4, 10]} />
              </mesh>
              <mesh material={m.shoes} position={[0, -0.4, 0.05]} castShadow>
                <boxGeometry args={[0.12, 0.07, 0.24]} />
              </mesh>
            </group>
          </group>
        ))}

        {/* dress (Meera) */}
        {isF && (
          <mesh ref={dress} material={m.top} position={[0, 0.66, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.36, 0.56, 16, 1]} />
          </mesh>
        )}

        <group ref={spine} position={[0, 0.86, 0]}>
          {/* torso */}
          <mesh material={m.top} position={[0, 0.27, 0]} castShadow>
            <capsuleGeometry args={[isF ? 0.16 : 0.19, isF ? 0.26 : 0.3, 6, 14]} />
          </mesh>
          {!isF && (
            // collar
            <mesh material={m.accent} position={[0, 0.5, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.1, 0.025, 6, 16]} />
            </mesh>
          )}

          {/* arms */}
          {([1, -1] as const).map((side) => (
            <group key={side} ref={side === 1 ? armL : armR} position={[(isF ? 0.22 : 0.26) * side, 0.47, 0]}>
              <mesh material={isF ? m.skin : m.top} position={[0, -0.27, 0]} castShadow>
                <capsuleGeometry args={[isF ? 0.05 : 0.063, 0.44, 4, 8]} />
              </mesh>
              <group ref={side === 1 ? handL : handR} position={[0, -0.57, 0]}>
                <mesh material={m.skin}>
                  <sphereGeometry args={[0.058, 10, 10]} />
                </mesh>
              </group>
            </group>
          ))}

          {/* neck + head */}
          <mesh material={m.skin} position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.06, 0.07, 0.12, 10]} />
          </mesh>
          <group ref={head} position={[0, 0.66, 0]}>
            <group position={[0, 0.2, 0]}>
              <mesh material={m.skin} castShadow>
                <sphereGeometry args={[0.22, 28, 22]} />
              </mesh>
              {/* ears */}
              {[1, -1].map((s) => (
                <mesh key={s} material={m.skin} position={[0.215 * s, -0.01, 0]} scale={[0.5, 1, 0.8]}>
                  <sphereGeometry args={[0.05, 10, 10]} />
                </mesh>
              ))}

              {/* hair cap */}
              <mesh material={m.hair} rotation={[-0.5, 0, 0]} castShadow>
                <sphereGeometry args={[0.235, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
              </mesh>
              {isF ? (
                <>
                  {/* long hair behind */}
                  <mesh material={m.hair} position={[0, -0.2, -0.1]} scale={[1.05, 1, 0.62]} castShadow>
                    <capsuleGeometry args={[0.2, 0.32, 6, 14]} />
                  </mesh>
                  {[1, -1].map((s) => (
                    <mesh key={s} material={m.hair} position={[0.19 * s, -0.14, 0.04]} scale={[0.6, 1, 0.7]}>
                      <capsuleGeometry args={[0.06, 0.24, 4, 8]} />
                    </mesh>
                  ))}
                  {/* hair clip */}
                  <mesh material={m.accent} position={[0.15, 0.15, 0.11]}>
                    <sphereGeometry args={[0.035, 10, 10]} />
                  </mesh>
                </>
              ) : (
                // quiff
                <mesh material={m.hair} position={[0.05, 0.17, 0.1]} rotation={[0.4, 0, -0.3]} scale={[1.3, 0.6, 1]}>
                  <sphereGeometry args={[0.09, 12, 10]} />
                </mesh>
              )}

              {/* eyes */}
              {[1, -1].map((s, i) => (
                <group key={s} ref={(el) => { if (el) eyes.current[i] = el }} position={[0.08 * s, 0.015, 0.198]}>
                  <mesh material={m.eye} scale={[1, 1.3, 0.45]}>
                    <sphereGeometry args={[0.03, 12, 12]} />
                  </mesh>
                  <mesh material={m.eyeShine} position={[0.01, 0.014, 0.014]}>
                    <sphereGeometry args={[0.008, 6, 6]} />
                  </mesh>
                </group>
              ))}
              {/* brows */}
              {[1, -1].map((s, i) => (
                <mesh key={s} ref={(el) => { if (el) brows.current[i] = el }} material={m.hair} position={[0.08 * s, 0.088, 0.205]}>
                  <boxGeometry args={[0.07, 0.014, 0.01]} />
                </mesh>
              ))}
              {/* blush */}
              <group position={[0, -0.05, 0.19]}>
                {[1, -1].map((s) => (
                  <mesh key={s} position={[0.12 * s, 0, -0.02]} rotation={[0, 0.5 * s, 0]} material={m.blush}>
                    <circleGeometry args={[0.04, 16]} />
                  </mesh>
                ))}
              </group>
              {/* mouths (one visible at a time) */}
              <group position={[0, -0.085, 0.208]}>
                <mesh ref={(el) => { if (el) mouths.current.smile = el }} material={m.mouth} rotation={[0, 0, Math.PI]}>
                  <torusGeometry args={[0.04, 0.009, 6, 16, Math.PI]} />
                </mesh>
                <mesh ref={(el) => { if (el) mouths.current.sad = el }} material={m.mouth} position={[0, -0.03, 0]}>
                  <torusGeometry args={[0.032, 0.009, 6, 16, Math.PI]} />
                </mesh>
                <mesh ref={(el) => { if (el) mouths.current.o = el }} material={m.mouth} scale={[0.8, 1, 0.4]}>
                  <sphereGeometry args={[0.025, 12, 12]} />
                </mesh>
                <mesh ref={(el) => { if (el) mouths.current.laugh = el }} material={m.mouth}>
                  <circleGeometry args={[0.045, 16, Math.PI, Math.PI]} />
                </mesh>
                <mesh ref={(el) => { if (el) mouths.current.neutral = el }} material={m.mouth}>
                  <boxGeometry args={[0.05, 0.01, 0.005]} />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </group>

      {/* props live in root space so they stay upright */}
      <group ref={propAnchor}>
        <Umbrella ref={umbrella} />
        <Flower ref={flower} />
        <Letter ref={letter} />
      </group>
    </group>
  )
}
