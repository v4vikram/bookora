import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { NavState } from '../book3d/characters/Character'
import { inFrontOfLens, runtime } from '../book3d/engine/runtime'
import { damp, dampAngle } from '../book3d/engine/toon'
import type { CharacterCue, Vec2 } from '../book3d/story/types'
import { Character } from './Character'
import { PLANS } from './bodyForms'
import { makeRig, solvePose, stepRig } from './rig'
import { ContactShadow } from './ContactShadow'
import type { CharacterSpec } from './spec'

/**
 * Puts a Ramayan character into a story: walks it along the cue's path,
 * turns it, blends between poses and changes its face. The counterpart of
 * book3d/characters/Character for characters built from a CharacterSpec.
 */

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/**
 * Stage "cheating": two people talking stand turned a little toward the
 * audience, or all we'd see is the side of a head. Never past the camera.
 */
function cheat(yaw: number, toCamera: number, most: number) {
  const d = wrap(toCamera - yaw)
  return Math.abs(d) > 2.4 ? yaw : yaw + THREE.MathUtils.clamp(d, -most, most)
}
/** poses that touch the other person can't turn away as far */
const TOUCHING = new Set(['bless', 'comfort', 'hug'])

/** standing poses that can be left for a moment to return a greeting */
const CAN_GREET = new Set(['idle', 'poise', 'namaste'])
/** the visitor is close enough to be looked at */
const NEAR = 4.5

export function Actor({ id, spec, cue, nav }: { id: string; spec: CharacterSpec; cue: CharacterCue; nav: NavState }) {
  const root = useRef<THREE.Group>(null!)
  const plan = PLANS[spec.body.form ?? 'male']
  const female = spec.body.form === 'female'
  const holds = cue.prop === 'bow'
  // the visitor did namaste next to us (explore mode)
  const [greeted, setGreeted] = useState(false)
  const pose = greeted && !holds && CAN_GREET.has(cue.pose) ? 'namaste' : cue.pose
  const target = useMemo(() => solvePose(pose, plan, holds), [pose, plan, holds])
  const relaxed = useMemo(() => solvePose('idle', plan, holds), [plan, holds])
  const sim = useRef({ yaw: 0, waypoints: [] as Vec2[], startedAt: -1, teleport: true, snap: 0, walk: 0, phase: 0, look: 0, tilt: 0 })
  // the first pose is where it starts; after that the frame loop owns the rig
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const rig = useMemo(() => makeRig(target, cue.expression), [spec])

  // on stage: others can look at us, the camera can follow
  useEffect(() => {
    runtime.positions[id] = new THREE.Vector3(cue.from[0], cue.y ?? 0, cue.from[1])
    return () => {
      delete runtime.positions[id]
      delete runtime.yaw[id]
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    const s = sim.current
    const here = root.current.position
    if (nav.cut || Math.hypot(here.x - cue.from[0], here.z - cue.from[1]) > 2.5) s.teleport = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nav.nonce])

  const cueKey = JSON.stringify(cue)
  useEffect(() => {
    const s = sim.current
    s.waypoints = cue.path ? cue.path.map((p) => [...p] as Vec2) : []
    s.startedAt = -1
    rig.expression = cue.expression
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cueKey])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const t = state.clock.elapsedTime
    const s = sim.current
    const r = root.current

    if (s.teleport) {
      r.position.set(cue.from[0], cue.y ?? 0, cue.from[1])
      s.teleport = false
      s.waypoints = cue.path ? cue.path.map((p) => [...p] as Vec2) : []
      s.startedAt = t
      s.walk = 0
      s.snap = 3
    }
    if (s.startedAt < 0) s.startedAt = t
    const since = t - s.startedAt - (cue.delay ?? 0)

    // ---- movement
    let moving = false
    let moveYaw = s.yaw
    if (cue.ride) r.position.z = cue.from[1] + runtime.rath.gone
    else if (s.waypoints.length && since >= 0) {
      const [wx, wz] = s.waypoints[0]
      const dx = wx - r.position.x
      const dz = wz - r.position.z
      const dist = Math.hypot(dx, dz)
      const step = (cue.speed ?? 1) * dt
      if (dist <= step) {
        r.position.x = wx
        r.position.z = wz
        s.waypoints.shift()
      } else {
        r.position.x += (dx / dist) * step
        r.position.z += (dz / dist) * step
        if (!cue.glide) {
          s.phase += step * (female ? 6.4 : 4.4)
          moving = true
          moveYaw = Math.atan2(dx, dz)
        }
      }
    }
    r.position.y = damp(r.position.y, cue.y ?? 0, 6, dt)

    // ---- facing
    const bearing = (who: string) => {
      const p = runtime.positions[who]
      return p ? Math.atan2(p.x - r.position.x, p.z - r.position.z) : null
    }
    // with a visitor walking around there is no fixed audience to turn to
    const visitor = runtime.visitor
    const stage = visitor ? 0 : 1
    const camYaw = Math.atan2(state.camera.position.x - r.position.x, state.camera.position.z - r.position.z)
    let yaw = s.yaw
    if (moving) yaw = moveYaw
    else if (typeof cue.face === 'number') yaw = cue.face
    else if (typeof cue.face === 'string') {
      const b = bearing(cue.face)
      if (b !== null) yaw = cheat(b, camYaw, (TOUCHING.has(cue.pose) ? 0.3 : 0.62) * stage)
    }
    else if (cue.face) yaw = Math.atan2(cue.face[0] - r.position.x, cue.face[1] - r.position.z)
    s.yaw = s.snap > 0 ? yaw : dampAngle(s.yaw, yaw, moving ? 7 : 3.5, dt)
    r.rotation.y = s.yaw

    // ---- head
    let look = 0
    let tilt = 0
    if (cue.look === 'up') tilt = -0.32
    else if (cue.look === 'down') tilt = 0.26
    else if (cue.look) {
      const b = bearing(cue.look)
      if (b !== null) look = THREE.MathUtils.clamp(wrap(cheat(b, camYaw, 0.4 * stage) - s.yaw), -0.9, 0.9) * (moving ? 0.6 : 1)
    }
    if (visitor) {
      const dx = visitor.position.x - r.position.x
      const dz = visitor.position.z - r.position.z
      const greeting = t < visitor.greetUntil && Math.hypot(dx, dz) < NEAR
      if (greeting !== greeted) setGreeted(greeting)
      if (greeting) {
        look = THREE.MathUtils.clamp(wrap(Math.atan2(dx, dz) - s.yaw), -0.9, 0.9)
        tilt = 0.12
      }
    }
    const kHead = s.snap > 0 ? 1 : 1 - Math.exp(-4 * dt)
    s.look += (look - s.look) * kHead
    s.tilt += (tilt - s.tilt) * kHead

    // ---- body: pose ↔ walk cycle
    s.walk = damp(s.walk, moving ? 1 : 0, 7, dt)
    stepRig(rig, { pose: target, relaxed, female, holds, moving, walk: s.walk, phase: s.phase, look: s.look, tilt: s.tilt }, dt, s.snap > 0)
    // sobbing: a small shake of the shoulders
    if (cue.expression === 'cry') rig.body.spineX += Math.sin(t * 9) * Math.max(0, Math.sin(t * 1.1)) * 0.0025

    const pos = runtime.positions[id]
    if (pos) pos.copy(r.position)
    r.visible = !inFrontOfLens(state.camera, r.position.x, r.position.y, r.position.z)
    runtime.yaw[id] = s.yaw
    if (s.snap > 0) s.snap--
  })

  return (
    <group ref={root}>
      <ContactShadow />
      <Character spec={spec} rig={rig} hands={target.hands} weapon={holds ? 'bow' : null} />
    </group>
  )
}
