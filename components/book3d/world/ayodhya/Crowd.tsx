import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { inFrontOfLens, runtime } from '../../engine/runtime'
import { smoothstep, toon } from '../../engine/toon'

/**
 * Background people with a face, clothes and jointed arms. Every body part is
 * one instanced mesh for the whole crowd, so eighty people cost about as many
 * draw calls as one main character.
 */
export type Act = 'still' | 'namaste' | 'wave' | 'cheer' | 'weep' | 'bow'

export interface Person {
  x: number
  z: number
  y?: number
  kind: 'man' | 'woman' | 'child'
  /** they drift between these two */
  acts: [Act, Act]
  /** follows the chariot: walks along +z from z to this z, at `speed` m/s */
  walkTo?: number
  /** strolls along z between z and this z, back and forth */
  stroll?: number
  speed?: number
}

/** arm: shoulder forward, shoulder out, turn inward, elbow. Radians, for one side */
type ArmPose = [number, number, number, number]
interface Stance { l: ArmPose; r: ArmPose; lean: number; head: number }
const REST: ArmPose = [0.04, 0.1, 0, -0.18]
const STANCES: Record<Act, Stance> = {
  still: { l: REST, r: REST, lean: 0, head: 0 },
  bow: { l: [-0.12, 0.05, 0.5, -0.75], r: [-0.12, 0.05, 0.5, -0.75], lean: 0.05, head: 0.42 },
  namaste: { l: [-0.65, 0, 0.56, -1.9], r: [-0.65, 0, 0.56, -1.9], lean: 0.06, head: 0.14 },
  wave: { l: REST, r: [-2.55, 0.3, 0, -0.45], lean: 0, head: -0.06 },
  cheer: { l: [-2.7, 0.3, 0, -0.3], r: [-2.7, 0.3, 0, -0.3], lean: -0.04, head: -0.12 },
  weep: { l: [-0.3, 0, 0.5, -1.2], r: [-1.2, 0, 0.55, -1.95], lean: 0.12, head: 0.4 },
}

const CLOTH = ['#d98a2b', '#b23a3a', '#e8dcc0', '#7d4a8c', '#3f7f6a', '#d2b04a', '#c4617a', '#3d5f94', '#a9552f']
const PALE = ['#efe6d2', '#e8d6ae', '#f1e9dc', '#dfc79a']
const SHOULDER = 1.33

/** outline for instanced parts; ink.tsx's version doesn't know about instances */
const inkMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  vertexShader: `void main(){ vec4 p = vec4(position + normal * 0.0065, 1.0);
    #ifdef USE_INSTANCING
      p = instanceMatrix * p;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * p; }`,
  fragmentShader: `void main(){ gl_FragColor = vec4(0.13, 0.08, 0.05, 1.0); }`,
})

/** eyes, brows and mouth on a sphere map; the face looks along +z (u = 0.25) */
function faceTexture(woman: boolean) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const g = c.getContext('2d')!
  g.fillStyle = '#e2ab84'
  g.fillRect(0, 0, 1024, 512)
  g.lineCap = 'round'
  const cx = 256
  for (const s of [-1, 1]) {
    const x = cx + s * 62
    const blush = g.createRadialGradient(x + s * 14, 318, 2, x + s * 14, 318, 38)
    blush.addColorStop(0, 'rgba(214,110,86,0.4)')
    blush.addColorStop(1, 'rgba(214,110,86,0)')
    g.fillStyle = blush
    g.fillRect(x - 60, 270, 120, 100)
    g.fillStyle = '#fbf4ec'
    g.beginPath()
    g.ellipse(x, 262, 30, woman ? 19 : 15, 0, 0, 7)
    g.fill()
    g.fillStyle = '#3a1f10'
    g.beginPath()
    g.ellipse(x, 263, 14, woman ? 18 : 15, 0, 0, 7)
    g.fill()
    g.fillStyle = '#fff'
    g.beginPath()
    g.arc(x + 5, 256, 4.5, 0, 7)
    g.fill()
    g.strokeStyle = '#1d120c'
    g.lineWidth = woman ? 8 : 6.5
    g.beginPath()
    g.moveTo(x - s * 30, 263)
    g.quadraticCurveTo(x, woman ? 230 : 236, x + s * 34, 256)
    g.stroke()
    g.lineWidth = woman ? 6 : 11
    g.beginPath()
    g.moveTo(x - s * 28, 218)
    g.quadraticCurveTo(x + s * 6, 200, x + s * 36, 216)
    g.stroke()
  }
  g.strokeStyle = 'rgba(130,64,40,0.8)'
  g.lineWidth = 5
  g.beginPath()
  g.moveTo(cx + 3, 300)
  g.quadraticCurveTo(cx + 14, 312, cx + 2, 318)
  g.stroke()
  if (woman) {
    g.fillStyle = '#b8323f'
    g.beginPath()
    g.ellipse(cx, 352, 24, 9, 0, 0, 7)
    g.fill()
    g.fillStyle = '#c21f2a'
    g.beginPath()
    g.arc(cx, 206, 9, 0, 7)
    g.fill()
  } else {
    g.strokeStyle = '#7b3528'
    g.lineWidth = 6
    g.beginPath()
    g.moveTo(cx - 24, 356)
    g.quadraticCurveTo(cx, 362, cx + 24, 356)
    g.stroke()
    g.strokeStyle = '#1d120c'
    g.lineWidth = 11
    g.beginPath()
    g.moveTo(cx - 36, 342)
    g.quadraticCurveTo(cx - 14, 328, cx, 334)
    g.quadraticCurveTo(cx + 14, 328, cx + 36, 342)
    g.stroke()
    g.fillStyle = '#e8b13c'
    g.fillRect(cx - 4, 178, 8, 34)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

const lathe = (p: [number, number][], z: number, seg = 18) => {
  const g = new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg)
  g.scale(1, 1, z)
  g.computeVertexNormals()
  return g
}
/** soft folds: push the hem in and out around the circle */
const folds = (g: THREE.BufferGeometry, top: number, n: number, depth: number) => {
  const p = g.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const k = 1 + Math.sin(Math.atan2(p.getX(i), p.getZ(i)) * n) * depth * Math.max(0, 1 - p.getY(i) / top)
    p.setX(i, p.getX(i) * k)
    p.setZ(i, p.getZ(i) * k)
  }
  g.computeVertexNormals()
  return g
}

function buildGeometry() {
  // the draped end of a saree or a man's shoulder cloth: right hip → left shoulder → down the back
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.16, 0.95, 0.06), new THREE.Vector3(-0.05, 1.08, 0.135), new THREE.Vector3(0.07, 1.24, 0.14),
    new THREE.Vector3(0.135, 1.385, 0.03), new THREE.Vector3(0.13, 1.25, -0.125), new THREE.Vector3(0.12, 0.9, -0.16), new THREE.Vector3(0.12, 0.62, -0.2),
  ])
  const pos: number[] = []
  const idx: number[] = []
  const N = 26
  for (let i = 0; i <= N; i++) {
    const p = path.getPoint(i / N)
    const w = 0.055 + (i / N) * 0.03
    const front = p.z > 0 ? 1 : -1
    pos.push(p.x - w, p.y + w * 0.55 * front, p.z, p.x + w, p.y - w * 0.55 * front, p.z)
    if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2)
  }
  const drape = new THREE.BufferGeometry()
  drape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  drape.setIndex(idx)
  drape.computeVertexNormals()

  const ball = (r: number, x: number, y: number, z: number, s: [number, number, number] = [1, 1, 1]) => new THREE.SphereGeometry(r, 14, 10).scale(...s).translate(x, y, z)
  // plain skin on the sphere map, for ears and nose
  const plainUv = (g: THREE.BufferGeometry) => {
    const uv = g.attributes.uv as THREE.BufferAttribute
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.75, 0.5)
    return g
  }
  const skull = new THREE.SphereGeometry(1, 26, 18)
  const sp = skull.attributes.position as THREE.BufferAttribute
  for (let i = 0; i < sp.count; i++) {
    const y = sp.getY(i)
    sp.setX(i, sp.getX(i) * (y < 0 ? 1 + y * 0.28 : 1)) // narrower chin
  }
  skull.scale(0.108, 0.137, 0.116).translate(0, 0.13, 0.012)
  skull.computeVertexNormals()
  const head = mergeGeometries([
    skull, plainUv(ball(0.022, -0.106, 0.125, 0, [0.5, 1.3, 0.8])), plainUv(ball(0.022, 0.106, 0.125, 0, [0.5, 1.3, 0.8])),
    plainUv(ball(0.013, 0, 0.108, 0.126, [0.8, 1, 0.9])),
  ])
  // tipped back before it is stretched over the skull, so the hairline sits above the brows
  const cap = () => new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.62).rotateX(-0.98).scale(0.12, 0.15, 0.13).translate(0, 0.136, 0.004)
  const limb = (a: number, b: number, len: number) => new THREE.CylinderGeometry(a, b, len, 10).translate(0, -len / 2, 0)
  return {
    skirt: folds(lathe([[0.265, 0.015], [0.225, 0.35], [0.185, 0.7], [0.165, 0.88], [0.128, 1.0]], 0.85, 40), 1, 11, 0.07),
    hem: folds(lathe([[0.272, 0.01], [0.262, 0.075]], 0.85, 40), 1, 11, 0.07),
    dhoti: folds(lathe([[0.2, 0.2], [0.19, 0.5], [0.175, 0.8], [0.14, 1.0]], 0.85, 40), 1, 9, 0.1),
    blouse: lathe([[0.126, 0.97], [0.128, 1.06], [0.163, 1.2], [0.168, 1.29], [0.12, 1.37], [0.05, 1.41], [0.046, 1.5]], 0.78, 22),
    chest: lathe([[0.14, 0.97], [0.15, 1.06], [0.182, 1.22], [0.195, 1.31], [0.14, 1.385], [0.056, 1.42], [0.052, 1.5]], 0.72, 22),
    drape,
    head,
    hairWoman: mergeGeometries([cap(), ball(0.066, 0, 0.12, -0.145), ball(0.03, 0, 0.075, -0.18)]),
    // hangs from the back, not the head, so it stays down when she bows
    braid: limb(0.032, 0.013, 0.5).translate(0, 1.5, -0.165),
    hairMan: mergeGeometries([cap(), ball(0.075, 0, 0.07, -0.075, [1.25, 1, 0.8])]),
    turban: mergeGeometries([
      new THREE.TorusGeometry(0.098, 0.042, 10, 26).rotateX(Math.PI / 2 - 0.22).translate(0, 0.215, -0.004),
      new THREE.TorusGeometry(0.07, 0.042, 10, 24).rotateX(Math.PI / 2 + 0.12).translate(0, 0.255, -0.01),
      ball(0.075, 0, 0.27, -0.01, [1, 0.6, 1]),
    ]),
    upperArm: mergeGeometries([limb(0.043, 0.034, 0.27), ball(0.046, 0, 0, 0)]),
    foreArm: mergeGeometries([limb(0.034, 0.025, 0.225), ball(0.034, 0, 0, 0),
      // an open hand: palm, four fingers and a thumb
      ball(0.034, 0, -0.25, 0, [0.95, 1.2, 0.45]),
      ...[-0.021, -0.007, 0.007, 0.021].map((x, i) => limb(0.0085, 0.006, i === 0 || i === 3 ? 0.052 : 0.062).rotateZ(x * 3).translate(x, -0.278, 0)),
      limb(0.01, 0.007, 0.05).rotateZ(0.7).translate(0.024, -0.236, 0.004),
    ]),
    bangle: new THREE.TorusGeometry(0.03, 0.009, 6, 16).rotateX(Math.PI / 2).translate(0, -0.205, 0),
    shin: mergeGeometries([limb(0.043, 0.034, 0.27).translate(0, 0.3, 0), ball(0.045, 0, 0.03, 0.05, [0.8, 0.6, 1.9])]),
  }
}

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

/** which of a person's joints a part hangs from */
type Joint = 'hips' | 'chest' | 'head' | 'upperL' | 'upperR' | 'foreL' | 'foreR' | 'shinL' | 'shinR'
const JOINTS: Joint[] = ['hips', 'chest', 'head', 'upperL', 'upperR', 'foreL', 'foreR', 'shinL', 'shinR']

interface Props {
  people: Person[]
  /** they turn toward the first of these that is on stage */
  watch: string[]
}

/** how close the visitor has to come for people to look at them (explore mode) */
const NOTICE = 3.6
const GREET = 5

export function Crowd({ people, watch }: Props) {
  const built = useMemo(() => {
    const geo = buildGeometry()
    const r = seeded(4242)
    const folk = people.map((p) => ({
      ...p,
      size: p.kind === 'child' ? 0.6 + r() * 0.12 : (p.kind === 'woman' ? 0.95 : 1.01) + r() * 0.09,
      phase: r() * 20,
      pace: 0.28 + r() * 0.25,
      yaw: NaN,
      greet: 0,
      cloth: new THREE.Color(CLOTH[Math.floor(r() * CLOTH.length)]),
      second: new THREE.Color(CLOTH[Math.floor(r() * CLOTH.length)]),
      pale: new THREE.Color(PALE[Math.floor(r() * PALE.length)]),
      skin: new THREE.Color().setScalar(0.74 + r() * 0.26),
      bare: r() < 0.45,
      turban: p.kind === 'man' && r() < 0.55,
      grey: p.kind !== 'child' && r() < 0.2,
    }))
    type Folk = (typeof folk)[number]
    const textures = [faceTexture(false), faceTexture(true)]
    const white = toon('#ffffff')
    const cloth = toon('#ffffff', { side: THREE.DoubleSide })
    const faces = textures.map((map) => toon('#ffffff', { map }))
    const skinBase = new THREE.Color('#e2ab84')
    const limbSkin = (f: Folk) => skinBase.clone().multiply(f.skin)
    const gold = new THREE.Color('#e3b23c')
    const hair = (f: Folk) => new THREE.Color(f.grey ? '#b9b2a8' : '#1d130d')
    const woman = (f: Folk) => f.kind === 'woman'
    const man = (f: Folk) => f.kind !== 'woman'

    const group = new THREE.Group()
    const parts: { mesh: THREE.InstancedMesh; owners: number[]; joints: Joint[] }[] = []
    const add = (g: THREE.BufferGeometry, m: THREE.Material, joints: Joint[], who: (f: Folk) => boolean, colour: (f: Folk) => THREE.Color, o: { ink?: boolean; shadow?: boolean } = {}) => {
      const owners = folk.flatMap((f, i) => (who(f) ? [i] : []))
      if (!owners.length) return
      const mesh = new THREE.InstancedMesh(g, m, owners.length * joints.length)
      owners.forEach((i, k) => joints.forEach((_, j) => mesh.setColorAt(k * joints.length + j, colour(folk[i]))))
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      mesh.frustumCulled = false
      mesh.castShadow = !!o.shadow
      group.add(mesh)
      parts.push({ mesh, owners, joints })
      if (o.ink) {
        const line = new THREE.InstancedMesh(g, inkMat, mesh.count)
        line.instanceMatrix = mesh.instanceMatrix // same buffer: nothing extra to update
        line.frustumCulled = false
        group.add(line)
      }
    }
    const both = { ink: true, shadow: true }
    add(geo.skirt, white, ['hips'], woman, (f) => f.cloth, both)
    add(geo.hem, cloth, ['hips'], woman, () => gold)
    add(geo.dhoti, white, ['hips'], man, (f) => f.pale, both)
    add(geo.shin, white, ['shinL', 'shinR'], man, limbSkin)
    add(geo.blouse, white, ['chest'], woman, (f) => f.second, both)
    add(geo.chest, white, ['chest'], man, (f) => (f.bare ? limbSkin(f) : f.cloth), both)
    add(geo.drape, cloth, ['chest'], (f) => f.kind !== 'child', (f) => (f.kind === 'woman' ? f.cloth : f.second))
    add(geo.head, faces[0], ['head'], man, (f) => f.skin, { ink: true })
    add(geo.head, faces[1], ['head'], woman, (f) => f.skin, { ink: true })
    add(geo.hairWoman, white, ['head'], woman, hair)
    add(geo.braid, white, ['chest'], woman, hair)
    add(geo.hairMan, white, ['head'], man, hair)
    add(geo.turban, white, ['head'], (f) => f.turban, (f) => f.second, { ink: true })
    add(geo.upperArm, white, ['upperL', 'upperR'], () => true, (f) => (woman(f) ? f.second : f.bare || f.kind === 'child' ? limbSkin(f) : f.cloth), { ink: true })
    add(geo.foreArm, white, ['foreL', 'foreR'], () => true, limbSkin, { ink: true })
    add(geo.bangle, white, ['foreL', 'foreR'], woman, () => gold)

    const joints = folk.map(() => Object.fromEntries(JOINTS.map((j) => [j, new THREE.Matrix4()])) as Record<Joint, THREE.Matrix4>)
    const dispose = () => {
      for (const c of group.children) (c as THREE.InstancedMesh).dispose()
      for (const g of Object.values(geo)) g.dispose()
      for (const m of [white, cloth, ...faces]) m.dispose()
      for (const t of textures) t.dispose()
    }
    return { group, parts, folk, joints, dispose }
  }, [people])
  useEffect(() => () => built.dispose(), [built])

  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), e: new THREE.Euler(), q: new THREE.Quaternion(), p: new THREE.Vector3(), one: new THREE.Vector3(1, 1, 1), s: new THREE.Vector3() }), [])

  useFrame(({ clock, camera }, rawDt) => {
    const t = clock.elapsedTime
    const since = runtime.rath.since
    const target = watch.map((id) => runtime.positions[id]).find(Boolean)
    const visitor = runtime.visitor
    // where this crowd's own coordinates start, in the scene's
    const ox = built.group.matrixWorld.elements[12]
    const oy = built.group.matrixWorld.elements[13]
    const oz = built.group.matrixWorld.elements[14]
    const turn = 1 - Math.exp(-3 * Math.min(rawDt, 0.05))
    const { m, e, q, p, one, s } = tmp
    /** out = parent · translate · rotate */
    const joint = (out: THREE.Matrix4, parent: THREE.Matrix4, x: number, y: number, z: number, rx: number, ry: number, rz: number) => {
      m.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YXZ')), one)
      out.multiplyMatrices(parent, m)
    }

    built.folk.forEach((f, i) => {
      const J = built.joints[i]
      let dist = 0
      let walking = false
      let way = 0
      if (f.walkTo !== undefined) {
        dist = Math.min(since * (f.speed ?? 0.6), f.walkTo - f.z)
        walking = since > 0 && f.z + dist < f.walkTo
      } else if (f.stroll !== undefined) {
        const length = f.stroll - f.z
        const along = (t * (f.speed ?? 0.6) + f.phase * 3) % (2 * length)
        dist = along < length ? along : 2 * length - along
        walking = true
        way = along < length ? 0 : Math.PI
      }
      const z = f.z + dist
      let yaw = target ? Math.atan2(target.x - ox - f.x, target.z - oz - z) : f.x > 0 ? -Math.PI / 2 : Math.PI / 2
      if (walking) yaw = way

      let greeting = false
      if (visitor) {
        const vx = visitor.position.x - ox - f.x
        const vz = visitor.position.z - oz - z
        const away = Math.hypot(vx, vz)
        if (away < NOTICE && !walking) yaw = Math.atan2(vx, vz)
        greeting = away < GREET && t < visitor.greetUntil
        if (greeting) yaw = Math.atan2(vx, vz)
        const room = f.size * 0.62
        if (away < room && away > 0.001 && !visitor.aboard) {
          visitor.push.x += (vx / away) * (room - away)
          visitor.push.y += (vz / away) * (room - away)
        }
      }
      f.greet += ((greeting ? 1 : 0) - f.greet) * turn
      if (Number.isNaN(f.yaw)) f.yaw = yaw
      f.yaw += Math.atan2(Math.sin(yaw - f.yaw), Math.cos(yaw - f.yaw)) * turn

      // ease from one gesture to the other and back, everyone in their own time
      const w = smoothstep(0.5 + Math.sin(t * f.pace + f.phase) * 1.4)
      const A = STANCES[f.acts[0]]
      const Z = STANCES[f.acts[1]]
      const share = (act: Act) => ((f.acts[0] === act ? 1 - w : 0) + (f.acts[1] === act ? w : 0)) * (1 - f.greet)
      // the third value is the same part of the answer to a greeting
      const mix = (a: number, b: number, g: number) => {
        const own = a + (b - a) * w
        return own + (g - own) * f.greet
      }
      const G = STANCES.namaste
      const waving = share('wave')
      const cheering = share('cheer')
      const sob = share('weep') * Math.max(0, Math.sin(t * 1.3 + f.phase)) * Math.sin(t * 9 + f.phase)
      const step = walking ? Math.sin(t * 5.2 + f.phase) : 0
      const breath = Math.sin(t * 1.7 + f.phase)
      const bounce = cheering * Math.abs(Math.sin(t * 4.5 + f.phase)) * 0.035 + (walking ? Math.abs(step) * 0.02 : 0)

      m.compose(p.set(f.x, (f.y ?? 0) + bounce, z), q.setFromEuler(e.set(0, f.yaw + step * 0.06, Math.sin(t * 0.7 + f.phase) * 0.018, 'YXZ')), s.setScalar(inFrontOfLens(camera, f.x + ox, (f.y ?? 0) + oy, z + oz) ? 0 : f.size))
      J.hips.copy(m)
      joint(J.chest, J.hips, 0, 0.95, 0, mix(A.lean, Z.lean, G.lean) + breath * 0.008 + sob * 0.02, -step * 0.1, 0)
      J.chest.multiply(m.makeTranslation(0, -0.95, 0))
      joint(J.head, J.chest, 0, 1.45, 0, mix(A.head, Z.head, G.head) + sob * 0.05, Math.sin(t * 0.43 + f.phase * 3) * 0.16, Math.sin(t * 0.6 + f.phase) * 0.04)
      for (const side of [1, -1] as const) {
        const a = side === 1 ? A.l : A.r
        const b = side === 1 ? Z.l : Z.r
        const n = G.l
        const lift = cheering * Math.sin(t * 6 + f.phase + side) * 0.22
        const swing = step * side * 0.35
        const flap = side === -1 ? waving * Math.sin(t * 7 + f.phase) * 0.42 : 0
        const up = side === 1 ? J.upperL : J.upperR
        joint(up, J.chest, side * (f.kind === 'woman' ? 0.168 : 0.195), SHOULDER, 0, mix(a[0], b[0], n[0]) + swing + lift + breath * 0.01, -side * mix(a[2], b[2], n[2]), side * mix(a[1], b[1], n[1]))
        joint(side === 1 ? J.foreL : J.foreR, up, 0, -0.27, 0, mix(a[3], b[3], n[3]) - lift * 0.5, 0, flap)
        joint(side === 1 ? J.shinL : J.shinR, J.hips, side * 0.075, Math.max(0, -step * side) * 0.05, step * side * 0.12, 0, 0, 0)
      }
    })
    for (const { mesh, owners, joints } of built.parts) {
      owners.forEach((i, k) => joints.forEach((j, n) => mesh.setMatrixAt(k * joints.length + n, built.joints[i][j])))
      mesh.instanceMatrix.needsUpdate = true
    }
  })
  return <primitive object={built.group} />
}
