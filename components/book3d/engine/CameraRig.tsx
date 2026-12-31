import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { CameraShot, CharacterId } from '../story/types'
import { runtime } from './runtime'
import { damp, smoothstep } from './toon'

/**
 * Plays the page's camera shot, then adds the reader's (limited) drag/zoom
 * on top, so the reader can look around without breaking the composition.
 */
export function CameraRig({ shot, cast, cutNonce, cut, frameShift }: { shot: CameraShot; cast: CharacterId[]; cutNonce: number; cut: boolean; frameShift: number }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera
  const gl = useThree((s) => s.gl)
  const size = useThree((s) => s.size)
  const shift = useRef(frameShift)
  const look = useRef(new THREE.Vector3(0, 1, 0))
  const startedAt = useRef(-1)
  const snap = useRef(true)

  const shotKey = JSON.stringify(shot)
  useEffect(() => {
    startedAt.current = -1
    if (shot.type === 'keys' && shot.cut) snap.current = true
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shotKey])

  useEffect(() => {
    if (cut) snap.current = true
    const l = runtime.look
    l.targetYaw = 0
    l.targetPitch = 0
    l.targetZoom = 1
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cutNonce])

  // ---- reader input: drag to look around, wheel/pinch-ish to zoom ----------
  useEffect(() => {
    const el = gl.domElement
    const l = runtime.look
    let lastX = 0
    let lastY = 0
    const down = (e: PointerEvent) => {
      l.dragging = true
      lastX = e.clientX
      lastY = e.clientY
    }
    const move = (e: PointerEvent) => {
      if (!l.dragging) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      l.targetYaw = THREE.MathUtils.clamp(l.targetYaw - dx * 0.0045, -0.75, 0.75)
      // on phones a vertical drag turns the page, so only mouse drags tilt the camera
      if (e.pointerType !== 'touch') l.targetPitch = THREE.MathUtils.clamp(l.targetPitch + dy * 0.003, -0.22, 0.32)
    }
    const up = () => {
      l.dragging = false
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      l.targetZoom = THREE.MathUtils.clamp(l.targetZoom * (1 + e.deltaY * 0.0012), 0.7, 1.35)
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

  const desiredPos = useRef(new THREE.Vector3())
  const desiredLook = useRef(new THREE.Vector3())
  const tmp = useRef({ a: new THREE.Vector3(), b: new THREE.Vector3(), sph: new THREE.Spherical() })

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const now = state.clock.elapsedTime
    if (startedAt.current < 0) startedAt.current = now
    const t = now - startedAt.current
    const P = desiredPos.current
    const L = desiredLook.current

    if (shot.type === 'keys') {
      const keys = shot.keys
      let i = 0
      while (i < keys.length - 1 && t > keys[i + 1].t) i++
      const k0 = keys[i]
      const k1 = keys[Math.min(i + 1, keys.length - 1)]
      const span = k1.t - k0.t
      const f = span > 0 ? smoothstep((t - k0.t) / span) : 1
      P.set(...k0.pos).lerp(tmp.current.a.set(...k1.pos), f)
      L.set(...k0.look).lerp(tmp.current.b.set(...k1.look), f)
    } else if (shot.type === 'follow') {
      const mid = tmp.current.a.set(0, 0, 0)
      let n = 0
      for (const id of shot.targets ?? cast) {
        const p = runtime.positions[id]
        if (p) {
          mid.add(p)
          n++
        }
      }
      if (n) mid.multiplyScalar(1 / n)
      P.copy(mid).add(tmp.current.b.set(...shot.offset))
      L.copy(mid)
      L.y += shot.lookHeight
    } else {
      const a = t * shot.speed
      P.set(shot.center[0] + Math.cos(a) * shot.radius, shot.center[1] + shot.height, shot.center[2] + Math.sin(a) * shot.radius)
      L.set(...shot.center)
    }

    // reader offset, eased
    const l = runtime.look
    l.yaw = damp(l.yaw, l.targetYaw, 5, dt)
    l.pitch = damp(l.pitch, l.targetPitch, 5, dt)
    l.zoom = damp(l.zoom, l.targetZoom, 5, dt)
    const sph = tmp.current.sph.setFromVector3(tmp.current.a.copy(P).sub(L))
    sph.theta += l.yaw
    sph.phi = THREE.MathUtils.clamp(sph.phi - l.pitch, 0.25, 1.53)
    // portrait phones are narrow: step back a bit so both characters stay in frame
    const aspect = size.width / size.height
    sph.radius *= l.zoom * (aspect < 1 ? (1 + (1 - aspect) * 0.5) * (shot.type === 'keys' ? (shot.portrait ?? 1) : 1) : 1)
    P.copy(L).add(tmp.current.a.setFromSpherical(sph))
    P.y = Math.max(P.y, 0.35)

    if (snap.current) {
      camera.position.copy(P)
      look.current.copy(L)
      snap.current = false
    } else {
      const follow = shot.type === 'follow' ? 3.5 : 2.2
      camera.position.x = damp(camera.position.x, P.x, follow, dt)
      camera.position.y = damp(camera.position.y, P.y, follow, dt)
      camera.position.z = damp(camera.position.z, P.z, follow, dt)
      look.current.x = damp(look.current.x, L.x, follow + 0.6, dt)
      look.current.y = damp(look.current.y, L.y, follow + 0.6, dt)
      look.current.z = damp(look.current.z, L.z, follow + 0.6, dt)
    }
    camera.lookAt(look.current)

    // shift the framing up so the subject isn't hidden behind the text panel
    shift.current = damp(shift.current, frameShift, 4, dt)
    const { width: w, height: h } = size
    camera.setViewOffset(w, h, 0, h * shift.current, w, h)
  })

  return null
}
