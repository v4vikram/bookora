import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { PLANS } from '../../ramayan/bodyForms'
import { Character } from '../../ramayan/Character'
import { ContactShadow } from '../../ramayan/ContactShadow'
import { makeRig, solvePose, stepRig } from '../../ramayan/rig'
import type { CharacterSpec } from '../../ramayan/spec'
import { runtime } from '../engine/runtime'
import { damp, dampAngle, smoothstep } from '../engine/toon'
import type { Expression, MoodName, WorldId } from '../story/types'
import { direction, input, scene } from './input'
import { clearWay, walk, type WorldMap } from './map'

/** what the visitor can do with the chariot right now */
export type Ride = 'near' | 'aboard' | 'arrived' | null

interface Props {
  map: WorldMap
  at: WorldId
  mood: MoodName
  spec: CharacterSpec
  /** changes when a page opens: the visitor is put at the start of its scene */
  nonce: number
  /** who is on stage: nobody walks through them */
  people: string[]
  /** someone in this scene rides the chariot, so the visitor may too */
  canRide: boolean
  /** choosing the avatar: the camera looks at their face and they stand still */
  picking: boolean
  onRide: (r: Ride) => void
}

const WALK = 1.75
const RUN = 4
const GREET_SECONDS = 2.8
/** how long stepping on or off the chariot takes */
const CLIMB_SECONDS = 0.8
/** when a page opens the camera looks a little past the avatar, so that the scene shows beside them */
const OPENING = 0.24
const FACE: Partial<Record<MoodName, Expression>> = { utsav: 'smile', udaas: 'sad', godhuli: 'sad' }

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/** the reader's avatar: walks where the stick points, and the camera follows behind */
export function Visitor({ map, at, mood, spec, nonce, people, canRide, picking, onRide }: Props) {
  const root = useRef<THREE.Group>(null!)
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const female = spec.body.form === 'female'
  const plan = PLANS[spec.body.form ?? 'male']
  const poses = useMemo(() => ({ idle: solvePose('idle', plan), namaste: solvePose('namaste', plan) }), [plan])
  const rig = useMemo(() => makeRig(poses.idle, 'smile'), [poses])
  const [greeting, setGreeting] = useState(false)

  const sim = useRef({
    spawn: true, yaw: 0, heading: 0, speed: 0, walk: 0, phase: 0, look: 0,
    /** camera: where it looks along the ground, how far down, how far back; the `To` values are wished for */
    view: 0, viewTo: 0, pitch: 0.2, pitchTo: 0.2, zoom: 3.6, zoomTo: 3.6, clear: 1, frame: 0,
    /** metres the camera stands to the right, so that the avatar doesn't hide what is ahead */
    side: 0,
    head: new THREE.Vector3(), dragged: -10,
    /** a step up to or down from the chariot; 1 = done */
    climb: 1, from: new THREE.Vector3(), ride: null as Ride,
  })

  // others look at the visitor, step aside for them and answer their greeting
  useLayoutEffect(() => {
    runtime.visitor = { position: new THREE.Vector3(), greetUntil: -1, push: new THREE.Vector2(), aboard: false }
    camera.clearViewOffset()
    return () => {
      runtime.visitor = null
    }
  }, [camera])

  useLayoutEffect(() => {
    sim.current.spawn = true
  }, [nonce])
  // handy for jumping around the map from the browser console (dev builds only)
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __visit: unknown }).__visit = { sim: sim.current, root: root.current, origin: map.places[at] }
  }, [map, at])
  useEffect(() => {
    const s = sim.current
    s.viewTo = s.yaw + (picking ? Math.PI : OPENING)
    s.pitchTo = picking ? 0.04 : 0.2
  }, [picking, nonce])

  // drag anywhere on the picture = look around; two fingers or the wheel = nearer, farther
  useEffect(() => {
    const el = gl.domElement
    const s = sim.current
    const fingers = new Map<number, { x: number; y: number }>()
    const spread = () => {
      const [a, b] = [...fingers.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    const zoom = (k: number) => {
      s.zoomTo = THREE.MathUtils.clamp(s.zoomTo * k, 1.7, 7)
    }
    const down = (e: PointerEvent) => fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const move = (e: PointerEvent) => {
      const f = fingers.get(e.pointerId)
      if (!f) return
      const before = fingers.size === 2 ? spread() : 0
      const dx = e.clientX - f.x
      const dy = e.clientY - f.y
      f.x = e.clientX
      f.y = e.clientY
      if (before) return zoom(before / Math.max(20, spread()))
      s.dragged = performance.now()
      s.viewTo -= dx * 0.0055
      s.pitchTo = THREE.MathUtils.clamp(s.pitchTo + dy * 0.004, -0.3, 1.1)
    }
    const up = (e: PointerEvent) => fingers.delete(e.pointerId)
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      zoom(1 + e.deltaY * 0.0012)
    }
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
    }
  }, [gl])

  const tmp = useMemo(() => ({ want: new THREE.Vector3(), to: new THREE.Vector3(), middle: new THREE.Vector3(), aim: new THREE.Vector3() }), [])

  useFrame((state, rawDt) => {
    const visitor = runtime.visitor
    if (!visitor) return
    const dt = Math.min(rawDt, 0.05)
    const t = state.clock.elapsedTime
    const s = sim.current
    const p = root.current.position
    const [ox, oy, oz] = map.places[at]! // scene = map − origin
    const rath = map.chariot
    const gone = runtime.rath.gone
    const back = input.home
    input.home = false
    const snap = s.spawn || back
    const upright = size.width < size.height

    if (snap) {
      let { at: here, look } = map.spawn[at]!
      if (back && rath && canRide && gone > 4) {
        // the scene has driven away: start behind the chariot
        const [ex, , ez] = rath.exit(gone)
        const [sx, , sz] = rath.seat(gone)
        here = [ex - ox - 0.9, ez - oz - 1.9]
        look = [sx - ox, sz - oz]
      }
      p.set(here[0], map.height(here[0] + ox, here[1] + oz) - oy, here[1])
      s.yaw = s.heading = Math.atan2(look[0] - here[0], look[1] - here[1])
      s.view = s.viewTo = s.yaw + (picking ? Math.PI : upright ? OPENING * 0.6 : OPENING)
      s.speed = s.walk = 0
      s.climb = 1
      s.clear = 1
      visitor.aboard = false
      visitor.greetUntil = -1
      visitor.push.set(0, 0)
      s.head.set(p.x, p.y + 1.45, p.z)
      s.spawn = false
    }

    // ---- wishes from the buttons
    if (input.greet) {
      input.greet = false
      visitor.greetUntil = t + GREET_SECONDS
    }
    if (input.ride) {
      input.ride = false
      if (visitor.aboard || s.ride === 'near') {
        visitor.aboard = !visitor.aboard
        s.climb = 0
        s.from.copy(p)
        if (visitor.aboard) {
          // from the front, so that Ram's face and one's own are in the picture
          s.viewTo = 2.6
          s.pitchTo = 0.1
          s.zoomTo = Math.max(s.zoomTo, 4.2)
        }
      }
    }

    // ---- moving
    const go = picking ? { x: 0, y: 0, run: false } : direction()
    const push = Math.min(1, Math.hypot(go.x, go.y))
    const x0 = p.x
    const z0 = p.z
    if (visitor.aboard || s.climb < 1) {
      s.climb = Math.min(1, s.climb + dt / CLIMB_SECONDS)
      const [x, y, z] = visitor.aboard ? rath!.seat(gone) : rath!.exit(gone)
      const k = smoothstep(s.climb)
      p.lerpVectors(s.from, tmp.to.set(x - ox, y - oy, z - oz), k)
      p.y += Math.sin(k * Math.PI) * 0.25
      s.speed = 0
      s.heading = 0
      s.yaw = dampAngle(s.yaw, 0, 6, dt)
    } else {
      if (push > 0.08) s.heading = Math.atan2(Math.sin(s.view) * go.y - Math.cos(s.view) * go.x, Math.cos(s.view) * go.y + Math.sin(s.view) * go.x)
      s.speed = damp(s.speed, push > 0.08 ? push * (go.run ? RUN : WALK) : 0, 9, dt)
      const extra = rath?.blocks(gone) ?? []
      for (const id of people) {
        const q = runtime.positions[id]
        // those up on the chariot are not in the way
        if (q && q.y < p.y + 0.6) extra.push({ x: q.x + ox, z: q.z + oz, r: 0.3 })
      }
      const step = s.speed * dt
      const [mx, mz] = walk(
        map, extra, p.x + ox, p.z + oz,
        p.x + ox + Math.sin(s.heading) * step + visitor.push.x * 0.4,
        p.z + oz + Math.cos(s.heading) * step + visitor.push.y * 0.4,
      )
      p.x = mx - ox
      p.z = mz - oz
      p.y = damp(p.y, map.height(mx, mz) - oy, 14, dt)
      if (push > 0.08) s.yaw = dampAngle(s.yaw, s.heading, 11, dt)
    }
    visitor.push.set(0, 0)
    visitor.position.copy(p)
    root.current.rotation.y = s.yaw

    // ---- body
    const moved = s.climb < 1 || visitor.aboard ? 0 : Math.hypot(p.x - x0, p.z - z0)
    const moving = moved > 0.25 * dt
    const quick = THREE.MathUtils.clamp((s.speed - WALK) / (RUN - WALK), 0, 1)
    // longer steps when running, so the legs don't spin
    s.phase += moved * (female ? 6.4 : 4.4) * (1 - quick * 0.42)
    s.walk = damp(s.walk, moving ? 1 + quick * 0.4 : 0, 8, dt)
    const greets = t < visitor.greetUntil && !moving
    if (greets !== greeting) setGreeting(greets)
    // standing still, they look where the camera looks
    const turn = moving || greets || picking ? 0 : wrap(s.view - s.yaw)
    s.look = damp(s.look, Math.abs(turn) < 2 ? THREE.MathUtils.clamp(turn, -0.8, 0.8) : 0, 4, dt)
    rig.expression = greets || picking ? 'smile' : (FACE[mood] ?? 'neutral')
    stepRig(rig, { pose: greets ? poses.namaste : poses.idle, relaxed: poses.idle, female, moving, walk: s.walk, phase: s.phase, look: s.look, tilt: 0 }, dt, snap)

    // ---- the chariot's button
    let ride: Ride = null
    if (rath && visitor.aboard) ride = gone > rath.length - 1.2 ? 'arrived' : 'aboard'
    else if (rath && canRide && s.climb === 1) {
      const [ex, , ez] = rath.exit(gone)
      if (Math.hypot(Math.abs(p.x + ox) - Math.abs(ex), p.z + oz - ez) < 2.3) ride = 'near'
    }
    if (ride !== s.ride) {
      s.ride = ride
      onRide(ride)
    }

    // ---- where the scene is, for the compass
    let here = 0
    tmp.middle.set(0, 0, 0)
    for (const id of people) {
      const q = runtime.positions[id]
      if (q && ++here) tmp.middle.add(q)
    }
    tmp.middle.divideScalar(here || 1).sub(p)
    scene.metres = Math.hypot(tmp.middle.x, tmp.middle.z)
    scene.left = wrap(Math.atan2(tmp.middle.x, tmp.middle.z) - s.view)

    // ---- camera: turns slowly to the walking direction unless the reader is steering it
    if (moving && performance.now() - s.dragged > 900) {
      const diff = wrap(s.heading - s.viewTo)
      if (Math.abs(diff) < 2.3) s.viewTo += diff * 0.75 * dt
    }
    // at once under the reader's finger, softly when it turns by itself
    const follow = performance.now() - s.dragged < 400 ? 18 : 4
    s.view = snap ? s.viewTo : dampAngle(s.view, s.viewTo, follow, dt)
    s.pitch = damp(s.pitch, s.pitchTo, follow, dt)
    s.zoom = damp(s.zoom, s.zoomTo, 8, dt)
    s.head.x = damp(s.head.x, p.x, 16, dt)
    s.head.y = damp(s.head.y, p.y + (!picking ? 1.5 : upright ? 1.3 : 1.12), 9, dt)
    s.head.z = damp(s.head.z, p.z, 16, dt)
    if (visitor.aboard) s.head.set(p.x, s.head.y, p.z)
    const far = (picking ? 2.7 : s.zoom) * (upright ? 1.2 : 1)
    const { want, aim } = tmp
    // over the shoulder; an upright screen has less room for it
    const side = picking || visitor.aboard ? 0 : upright ? 0.24 : 0.62
    s.side = snap ? side : damp(s.side, side, 4, dt)
    aim.set(s.head.x - Math.cos(s.view) * s.side, s.head.y, s.head.z + Math.sin(s.view) * s.side)
    if (s.side > 0.05) aim.lerpVectors(s.head, aim, clearWay(map, s.head.x + ox, s.head.y + oy, s.head.z + oz, aim.x + ox, aim.y + oy, aim.z + oz))
    want.set(
      aim.x - Math.sin(s.view) * Math.cos(s.pitch) * far,
      aim.y + Math.sin(s.pitch) * far,
      aim.z - Math.cos(s.view) * Math.cos(s.pitch) * far,
    )
    const free = clearWay(map, aim.x + ox, aim.y + oy, aim.z + oz, want.x + ox, want.y + oy, want.z + oz)
    s.clear = snap || free < s.clear ? free : damp(s.clear, free, 4, dt)
    camera.position.lerpVectors(aim, want, s.clear)
    const cx = camera.position.x + ox
    const cz = camera.position.z + oz
    camera.position.y = Math.min(Math.max(camera.position.y, map.height(cx, cz) - oy + 0.25), map.ceiling(cx, cz) - oy)
    camera.lookAt(aim)
    // too close to a wall to see past our own back
    root.current.visible = camera.position.distanceTo(s.head) > 0.75

    // the avatar panel covers the lower part of an upright screen, the right side of a wide one
    s.frame = snap ? (picking ? 1 : 0) : damp(s.frame, picking ? 1 : 0, 6, dt)
    const { width: w, height: h } = size
    if (s.frame > 0.01) camera.setViewOffset(w, h, w > h ? w * 0.13 * s.frame : 0, w > h ? 0 : h * 0.2 * s.frame, w, h)
    else if (camera.view?.enabled) camera.clearViewOffset()
  })

  return (
    <group ref={root}>
      <ContactShadow />
      {/* a new look = a new character: the old one's shapes and pictures are thrown away */}
      <Character key={JSON.stringify(spec)} spec={spec} rig={rig} hands={(greeting ? poses.namaste : poses.idle).hands} weapon={null} />
    </group>
  )
}
