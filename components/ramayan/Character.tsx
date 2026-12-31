import { useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js'
import { toon } from '../book3d/engine/toon'
import { DECAL_SIZE, DECAL_Y, faceTextures } from './faceTexture'
import { Hand } from './Hand'
import { Inked, latheUp } from './ink'
import { Dhoti } from './Dhoti'
import { Pallu, Saree } from './Saree'
import { Beard, Braid, Mukut, Muzzle } from './Headgear'
import { Bow, Gada, Sword } from './Weapons'
import { BACK_H, BACK_TOP, BACK_W, backLines, fabric, forearmLines, neckLines, shinLines, upperArmLines } from './detailTextures'
import { hairTextures, repeated } from './hairTexture'
import { BODY_H, BODY_TOP, BODY_W, bodyTexture } from './bodyTexture'
import { armourTexture } from './ornaments'
import { HEAD_PROFILE, HEAD_X, HEAD_Z, PLANS, shapeHead, surface, type Profile, type Surf } from './bodyForms'
import { bandEdges, ribbon, taperedTube, tube, wrapBand } from './clothGeo'
import { FORE_LEN, SHOULDER_Y, UPPER_LEN, restPose, type Hands, type Rig, type Side } from './rig'
import { withDefaults, type CharacterSpec, type RightHand } from './spec'
import type { Expression } from '../book3d/story/types'

/**
 * A Ramayan character, fully procedural (no model file), built from a
 * CharacterSpec (see ./spec.ts and ./characters). Faces +z, feet at y = 0.
 * The base model is 1.85 m with "heroic anime" proportions (~7 heads); other
 * heights scale uniformly. Shri Ram was the first; see README.md.
 */

// ---------------------------------------------------------------- palette
// shared materials that don't change per character
const C = {
  gold: '#e3b23c',
  wood: '#6d4220',
  bead: '#5a2f18',
  strap: '#3f2414',
  feather: '#efe4cc',
  janeu: '#f4ecd8',
}

const ramps = new Map<string, THREE.DataTexture>()
/** a toon light ramp; fewer steps = crisper anime cel shading */
function ramp(steps: number[]) {
  const key = steps.join(',')
  let t = ramps.get(key)
  if (!t) {
    t = new THREE.DataTexture(new Uint8Array(steps), steps.length, 1, THREE.RedFormat)
    t.minFilter = t.magFilter = THREE.NearestFilter
    t.generateMipmaps = false
    t.needsUpdate = true
    ramps.set(key, t)
  }
  return t
}
// anime faces are lit almost flat; bodies get a hard two-tone shadow
const FACE_RAMP = [205, 238, 255]
const BODY_RAMP = [150, 255]
// warm tint so shadows on skin read orange-brown, not grey
const SKIN_WARM = { emissive: new THREE.Color('#3a1206'), emissiveIntensity: 0.55 }
const GOLD_GLOW = { emissive: new THREE.Color('#5a3a00'), emissiveIntensity: 0.5 }

// ---------------------------------------------------------------- limb profiles (top → bottom)
const UPPER_ARM: Profile = [[0.001, 0.035], [0.045, 0.025], [0.057, -0.04], [0.06, -0.12], [0.051, -0.2], [0.043, -0.27], [0.039, -0.3], [0.001, -0.315]]
const FOREARM: Profile = [[0.001, 0.03], [0.041, 0.015], [0.047, -0.05], [0.042, -0.15], [0.033, -0.245], [0.03, -0.275], [0.001, -0.285]]
// shin in body space: knee (hidden in the dhoti) down to the ankle, calf bulging
const SHIN: Profile = [[0.001, 0.33], [0.045, 0.32], [0.052, 0.25], [0.053, 0.19], [0.043, 0.12], [0.033, 0.075], [0.034, 0.045], [0.001, 0.035]]
/** heights in the order the lathe sees them (bottom → top), for texture painting */
const ysOf = (p: Profile) => p.map(([, y]) => y).reverse()

function lathe(profile: Profile, zScale: number, segments = 40, xScale = 1) {
  // phiStart = π puts the UV seam at the back, where nobody looks
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments, Math.PI)
  g.scale(xScale, 1, zScale)
  g.computeVertexNormals()
  return g
}

function lerpProfileY(p: Profile, y: number) {
  for (let i = 1; i < p.length; i++) {
    if (y <= p[i][1]) {
      const [r0, y0] = p[i - 1]
      const [r1, y1] = p[i]
      return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)
    }
  }
  return p[p.length - 1][0]
}

/** a shell that hugs the head: the head profile above `minY`, pushed outward */
function hairShell(minY: number, phiStart: number, phiLength: number) {
  const pts: THREE.Vector2[] = [new THREE.Vector2(lerpProfileY(HEAD_PROFILE, minY) * 1.09 + 0.004, minY)]
  for (const [r, y] of HEAD_PROFILE) if (y > minY) pts.push(new THREE.Vector2(r * 1.09 + 0.004, y + (y > 0.12 ? 0.006 : 0.002)))
  const g = new THREE.LatheGeometry(pts, 48, phiStart, phiLength)
  g.scale(HEAD_X, 1, HEAD_Z)
  g.computeVertexNormals()
  return g
}

/** where long hair hangs from, in the head's coordinates */
const HAIR_ROOT = [0, -0.02, -0.1] as const

/**
 * Loose hair in one piece: it leaves the back of the head, lies down on the
 * shoulders and ends in points. `length` is measured from the middle of the head.
 */
function mane(S: Surf, length: number) {
  const g = new THREE.PlaneGeometry(1, 1, 64, 26)
  const p = g.attributes.position as THREE.BufferAttribute
  const mix = THREE.MathUtils.lerp
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * -2 // across: −1 … 1
    const v = 0.5 - p.getY(i) // down: 0 … 1
    const down = v * length
    const body = S(1.722 - Math.max(down, 0.28), Math.PI - u * (1.02 - v * 0.3), 0.036)
    const k = THREE.MathUtils.smoothstep(down, 0.05, 0.27)
    const a = u * 1.5
    // strands: shallow furrows, and points of different length at the end
    const furrow = Math.cos(u * 26) * 0.004 * Math.min(1, v * 3)
    const point = Math.abs(((u * 4.3 + Math.sin(u * 5) * 0.35 + 8.25) % 1) - 0.5) * (1.5 + Math.sin(u * 11))
    const lift = THREE.MathUtils.smoothstep(v, 0.78, 1) * length * (point * 0.11 + u * u * 0.09)
    p.setXYZ(
      i,
      mix(Math.sin(a) * 0.106, body.x, k) + Math.sin(v * 7 + u * 2) * 0.006 * v - HAIR_ROOT[0],
      0.03 - down + lift - HAIR_ROOT[1],
      mix(-Math.cos(a) * 0.112, body.z - 0.008, k) - furrow - HAIR_ROOT[2],
    )
  }
  g.computeVertexNormals()
  return g
}

/** a limb with a little muscle shape, hanging down from y = 0 */
function limb(profile: Profile) {
  // lathe needs the profile bottom → top, or the normals point inward
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 20, Math.PI)
  g.computeVertexNormals()
  return g
}

type Mat = THREE.Material & { map?: THREE.Texture | null; bumpMap?: THREE.Texture | null }
const disposeMats = (ms: Mat[]) => {
  for (const m of ms) {
    m.map?.dispose()
    m.bumpMap?.dispose()
    m.dispose()
  }
}

/** forehead hair for the other hairlines: x, y, z, tilt x, tilt z, size */
const LOCKS: Record<'back' | 'parted' | 'curls', [number, number, number, number, number, number][]> = {
  // combed back: only short sideburns
  back: [[-0.102, 0.03, 0.02, 0.05, 0.1, 0.8], [0.102, 0.03, 0.02, 0.05, -0.1, 0.8]],
  // long strands sweeping from a centre parting to both temples
  parted: [
    [-0.012, 0.118, 0.094, 0.75, -1.05, 0.95], [-0.04, 0.11, 0.095, 0.5, -0.8, 1], [-0.07, 0.096, 0.08, 0.25, -0.3, 1.05], [-0.094, 0.066, 0.05, 0.1, 0.06, 1.1],
    [0.012, 0.118, 0.094, 0.75, 1.05, 0.95], [0.04, 0.11, 0.095, 0.5, 0.8, 1], [0.07, 0.096, 0.08, 0.25, 0.3, 1.05], [0.094, 0.066, 0.05, 0.1, -0.06, 1.1],
  ],
  // many short, plump locks pointing every way
  curls: [
    [-0.09, 0.09, 0.062, 0.3, 0.9, 0.6], [-0.066, 0.1, 0.086, 0.5, -0.5, 0.6], [-0.04, 0.108, 0.098, 0.7, 0.7, 0.6], [-0.014, 0.112, 0.102, 0.7, -0.6, 0.6],
    [0.014, 0.112, 0.102, 0.7, 0.6, 0.6], [0.04, 0.108, 0.098, 0.7, -0.7, 0.6], [0.066, 0.1, 0.086, 0.5, 0.5, 0.6], [0.09, 0.09, 0.062, 0.3, -0.9, 0.6],
    [-0.104, 0.05, 0.03, 0.1, 0.5, 0.7], [0.104, 0.05, 0.03, 0.1, -0.5, 0.7], [-0.106, 0.015, 0.02, 0, 0.3, 0.6], [0.106, 0.015, 0.02, 0, -0.3, 0.6],
  ],
}

// ---------------------------------------------------------------- the character
interface CharacterProps {
  spec: CharacterSpec
  /** driven by a story (see Actor.tsx); without it the character stands and breathes */
  rig?: Rig
  /** finger curl per hand; default from the resting pose */
  hands?: Hands
  /** what the right fist holds; default from the spec */
  weapon?: RightHand | null
}

export function Character({ spec: raw, rig, hands, weapon }: CharacterProps) {
  const spec = useMemo(() => withDefaults(raw), [raw])
  const form = spec.body.form
  const plan = PLANS[form]
  const female = form === 'female'
  const vanara = form === 'vanara'
  const B = spec.body.build
  const acc = spec.accessories
  const upper = spec.outfit.upper
  const crown = spec.hair.crown === 'mukut'
  const S = useCallback<Surf>((y, a, lift = 0) => surface(plan, B, y, a, lift), [plan, B])

  const mats = useMemo(
    () => ({
      skin: toon(spec.body.skin, { gradientMap: ramp(BODY_RAMP), ...SKIN_WARM }),
      face: toon(spec.body.skin, { gradientMap: ramp(FACE_RAMP), ...SKIN_WARM }),
      ribbon: toon(spec.hair.ribbon ?? '#ffffff', { side: THREE.DoubleSide }),
      bunBand: toon(spec.hair.bunBand ?? C.gold, GOLD_GLOW),
      beads: toon(spec.hair.headband ?? '#ffffff', { emissive: new THREE.Color('#3a2a18'), emissiveIntensity: 0.4 }),
      gold: toon(C.gold, GOLD_GLOW),
      wood: toon(C.wood),
      nail: toon('#f4c9b0', { gradientMap: ramp(FACE_RAMP) }),
      bead: toon(C.bead),
      strap: toon(C.strap, { side: THREE.DoubleSide }),
      feather: toon(C.feather, { side: THREE.DoubleSide }),
      janeu: toon(C.janeu),
      gem: toon('#b3172a', { emissive: new THREE.Color('#3a0006'), emissiveIntensity: 0.4 }),
    }),
    [spec],
  )
  useEffect(() => () => disposeMats(Object.values(mats)), [mats])
  const bandMat = acc.armbands === 'gold' ? mats.gold : mats.bead

  // ---- hair: strand textures (colour + bump), tiled to suit each piece --
  const hair = useMemo(() => {
    const tex = hairTextures(spec.hair.color)
    const mat = (map: THREE.Texture, u: number, v: number) =>
      toon('#ffffff', {
        side: THREE.DoubleSide,
        map: repeated(map, u, v),
        bumpMap: repeated(tex.bump, u, v),
        bumpScale: 1.6,
      })
    return {
      crown: mat(tex.crown, 3, 1), // top cap, with the anime highlight ring
      shell: mat(tex.strands, 3, 1), // sides and back
      lock: mat(tex.strands, 1, 1), // single locks
      bun: mat(tex.strands, 2, 1),
    }
  }, [spec])
  useEffect(() => () => disposeMats(Object.values(hair)), [hair])

  // ---- skin, with painted muscle lines where the body plan has them -------
  const skinMats = useMemo(() => {
    const skin = (map?: THREE.Texture) => toon(spec.body.skin, { gradientMap: ramp(BODY_RAMP), ...SKIN_WARM, map: map ?? null })
    if (!plan.lines) {
      const s = skin()
      return { upper: { [-1]: s, [1]: s }, fore: { [-1]: s, [1]: s }, shin: { [-1]: s, [1]: s }, neck: s } as const
    }
    return {
      upper: { [-1]: skin(upperArmLines(-1, ysOf(UPPER_ARM))), [1]: skin(upperArmLines(1, ysOf(UPPER_ARM))) },
      fore: { [-1]: skin(forearmLines(-1, ysOf(FOREARM))), [1]: skin(forearmLines(1, ysOf(FOREARM))) },
      shin: { [-1]: skin(shinLines(-1, ysOf(SHIN))), [1]: skin(shinLines(1, ysOf(SHIN))) },
      neck: skin(neckLines()),
    } as const
  }, [spec, plan])
  useEffect(
    () => () =>
      disposeMats([...Object.values(skinMats.upper), ...Object.values(skinMats.fore), ...Object.values(skinMats.shin), skinMats.neck]),
    [skinMats],
  )

  // ---- cloth --------------------------------------------------------------
  const plain = spec.outfit.plain
  const trim = plain ? mats.wood : mats.gold
  const angaMat = useMemo(() => {
    if (!spec.outfit.angavastram || female) return null
    const t = fabric({ w: 256, h: 512, base: spec.outfit.angavastram, seed: 13, folds: [3, 3], foldDepth: 0.18, border: plain ? undefined : { left: 42, right: 42 }, butis: !plain, repeat: [1, 5] })
    return toon('#ffffff', { map: t.map, bumpMap: t.bump, bumpScale: 2, side: THREE.DoubleSide })
  }, [spec, female, plain])
  const upperMat = useMemo(() => {
    if (upper === 'bare') return null
    if (upper === 'armour') return toon('#ffffff', { map: armourTexture(), emissive: new THREE.Color('#2a1600'), emissiveIntensity: 0.35, side: THREE.DoubleSide })
    const t = fabric({
      w: 512,
      h: 256,
      base: spec.outfit.upperColor,
      seed: upper === 'robe' ? 31 : 33,
      folds: [10, 1],
      foldDepth: 0.16,
      border: { top: 28, bottom: 28 },
      butis: upper === 'choli',
      repeat: [3, 1],
    })
    return toon('#ffffff', { map: t.map, bumpMap: t.bump, bumpScale: 2, side: THREE.DoubleSide })
  }, [spec, upper])
  const backMat = useMemo(
    () =>
      plan.lines
        ? toon('#ffffff', {
            gradientMap: ramp(BODY_RAMP),
            ...SKIN_WARM,
            map: backLines(),
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -4,
          })
        : null,
    [plan],
  )
  useEffect(
    () => () => disposeMats([angaMat, upperMat, backMat].filter((m): m is THREE.MeshToonMaterial => !!m)),
    [angaMat, upperMat, backMat],
  )

  // ---- geometry built once ------------------------------------------------
  const geo = useMemo(() => {
    const shape = spec.face.shape
    const back = spec.hair.hairline === 'back'
    const head = shapeHead(lathe(HEAD_PROFILE, HEAD_Z, 48, HEAD_X), shape)
    // front sector left open for the face: |phi| < 1.05 rad
    const hairCap = hairShell(back ? 0.1 : 0.088, 0, Math.PI * 2)
    const hairSides = shapeHead(hairShell(-0.035, back ? 1.2 : 1.05, Math.PI * 2 - (back ? 2.4 : 2.1)), shape)
    const hairBack = shapeHead(hairShell(-0.12, 1.9, Math.PI * 2 - 3.8), shape)
    const probe = new THREE.Mesh(head)
    probe.updateMatrixWorld()
    const face = new DecalGeometry(probe, new THREE.Vector3(0, DECAL_Y, 0.12), new THREE.Euler(0, 0, 0), new THREE.Vector3(DECAL_SIZE, DECAL_SIZE, 0.16))
    // beads strung round the head just under the hairline, dipping at the forehead
    // (every fifth one is a red stone)
    const bead = (red: boolean) =>
      mergeGeometries(
        Array.from({ length: 31 }, (_, i) => i).filter((i) => (i % 5 === 0) === red).map((i) => {
          const a = ((i - 15) / 15) * 1.8
          const y = 0.094 - 0.012 * Math.cos(a)
          const r = lerpProfileY(HEAD_PROFILE, y) * 1.05 + 0.006
          return new THREE.SphereGeometry(red ? 0.0078 : 0.0059, 10, 8).translate(Math.sin(a) * r * HEAD_X, y, Math.cos(a) * r * HEAD_Z)
        }),
      )
    const beads = [bead(false), bead(true)]

    // torso: lathe, then push the front out (pecs and abs, or bust) and shape the back
    const torso = lathe(plan.torso, plan.torsoZ, 64)
    const tp = torso.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < tp.count; i++) {
      const z = tp.getZ(i)
      if (z > 0) tp.setZ(i, z + plan.front(tp.getX(i), tp.getY(i), B))
      else tp.setZ(i, z - plan.back(tp.getX(i), tp.getY(i), B))
    }
    torso.computeVertexNormals()
    const torsoProbe = new THREE.Mesh(torso)
    torsoProbe.updateMatrixWorld()

    // cloth that drapes over the body
    const L = 0.028 // angavastram sits on top of everything else
    const angavastram = ribbon(
      [
        // up the back, over the left shoulder, then straight down the left side (keeps the abs clear)
        S(1.02, 2.3, L), S(1.2, 2.0, L), S(1.38, 1.75, L),
        new THREE.Vector3(0.2, 1.528, -0.03), new THREE.Vector3(0.17, 1.508, 0.07),
        S(1.38, 1.02, L), S(1.25, 1.12, L), S(1.12, 1.18, L), S(1.0, 1.2, L), S(0.85, 1.2, L),
      ],
      upper === 'robe' ? 0.22 : 0.16,
    )
    const strap = ribbon(
      [
        new THREE.Vector3(-0.2, 1.545, -0.04), new THREE.Vector3(-0.17, 1.52, 0.06),
        S(1.4, -0.75, 0.02), S(1.32, -0.25, 0.02), S(1.25, 0.4, 0.02), S(1.2, 1.0, 0.02), S(1.18, 1.8, 0.02),
      ],
      0.034,
    )
    const neckBack = (dz: number, w: number) => [new THREE.Vector3(w, 1.545 + dz, -0.05 - dz), new THREE.Vector3(-w, 1.545 + dz, -0.05 - dz)]
    const neck1 = [
      S(1.48, -1.15, 0.012), S(1.41, -0.65, 0.012), S(1.34, -0.3, 0.012), S(1.31, 0, 0.012),
      S(1.34, 0.3, 0.012), S(1.41, 0.65, 0.012), S(1.48, 1.15, 0.012), ...neckBack(0, 0.06),
    ]
    const neck2 = [
      S(1.47, -1.2, 0.014), S(1.37, -0.75, 0.014), S(1.27, -0.42, 0.014), S(1.2, 0, 0.014),
      S(1.27, 0.42, 0.014), S(1.37, 0.75, 0.014), S(1.47, 1.2, 0.014), ...neckBack(0.005, 0.065),
    ]
    const nl = upper === 'bare' ? 0.012 : 0.026
    const choker = [
      S(1.5, -1.1, nl), S(1.46, -0.6, nl), S(1.43, -0.25, nl), S(1.42, 0, nl),
      S(1.43, 0.25, nl), S(1.46, 0.6, nl), S(1.5, 1.1, nl), ...neckBack(0.004, 0.058),
    ]
    // janeu: a thin loop from the left shoulder, across the chest to the right hip, round the back
    const jl = 0.008
    const janeu = tube(
      [
        new THREE.Vector3(plan.shoulderX - 0.03, 1.535, -0.02), new THREE.Vector3(plan.shoulderX - 0.05, 1.51, 0.07),
        S(1.38, 0.6, jl), S(1.26, 0.2, jl), S(1.14, -0.3, jl), S(1.07, -0.9, jl), S(1.08, -1.7, jl),
        S(1.2, -2.5, jl), S(1.36, 2.6, jl), new THREE.Vector3(plan.shoulderX - 0.05, 1.51, -0.1),
      ],
      0.0035,
      160,
      true,
    )

    // upper garment: a band that follows the body surface
    let band: { centre: (a: number) => number; half: (a: number) => number; lift: number } | null = null
    if (upper === 'robe') band = { centre: (a) => 1.265 + 0.095 * Math.sin(a), half: () => 0.13, lift: 0.014 }
    if (upper === 'armour') band = { centre: () => 1.27, half: () => 0.19, lift: 0.016 }
    if (upper === 'choli') band = { centre: () => 1.345, half: () => 0.105, lift: 0.01 }
    const upperBand = band && wrapBand(S, band.centre, band.half, band.lift)
    const upperEdges = band && bandEdges(S, band.centre, band.half, band.lift)

    // a single hair lock: a curved, flattened cone
    const lock = new THREE.ConeGeometry(0.026, 0.11, 6, 1)
    lock.translate(0, -0.055, 0)
    lock.scale(1, 1, 0.55)

    // a long lock that curves away from the back and waves a little
    const backLock = new THREE.ConeGeometry(0.04, 0.46, 8, 10, true)
    backLock.translate(0, -0.23, 0)
    backLock.scale(1, 1, 0.38)
    const bp = backLock.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < bp.count; i++) {
      const t = -bp.getY(i) / 0.46
      bp.setZ(i, bp.getZ(i) - 0.07 * t * t)
      bp.setX(i, bp.getX(i) + Math.sin(t * Math.PI * 1.5) * 0.012)
    }
    backLock.computeVertexNormals()

    return {
      head,
      face,
      hairCap,
      hairSides,
      hairBack,
      beads,
      torso,
      bodyLines: plan.lines
        ? new DecalGeometry(torsoProbe, new THREE.Vector3(0, BODY_TOP - BODY_H / 2, 0.12), new THREE.Euler(0, 0, 0), new THREE.Vector3(BODY_W, BODY_H, 0.24))
        : null,
      backLines: plan.lines
        ? new DecalGeometry(torsoProbe, new THREE.Vector3(0, BACK_TOP - BACK_H / 2, -0.12), new THREE.Euler(0, Math.PI, 0), new THREE.Vector3(BACK_W, BACK_H, 0.24))
        : null,
      angavastram,
      angaBorderA: tube(angavastram.edgeA, 0.006),
      angaBorderB: tube(angavastram.edgeB, 0.006),
      strap,
      mala1: new THREE.CatmullRomCurve3(neck1, true, 'centripetal'),
      mala2: new THREE.CatmullRomCurve3(neck2, true, 'centripetal'),
      choker: new THREE.CatmullRomCurve3(choker, true, 'centripetal'),
      chokerPendant: S(1.42, 0, nl + 0.004).add(new THREE.Vector3(0, -0.024, 0)),
      janeu,
      upperBand,
      upperTop: upperEdges && tube(upperEdges.top, 0.005, 96, true),
      upperBottom: upperEdges && tube(upperEdges.bottom, 0.005, 96, true),
      lock,
      backLock,
      mane: spec.hair.loose ? mane(S, spec.hair.backLength * 0.6) : null,
      upperArm: limb(UPPER_ARM),
      forearm: limb(FOREARM),
      shin: limb(SHIN),
      // choli sleeve: the top of the upper arm, a touch wider
      sleeve: latheUp([[0.066, -0.13], [0.064, -0.04], [0.052, 0.028], [0.006, 0.042]], 24),
      neck: new THREE.CylinderGeometry(0.048, 0.056, 0.1, 24, 1, true, Math.PI),
      toe: new THREE.SphereGeometry(1, 10, 8),
      foot: new THREE.SphereGeometry(1, 20, 12),
      shoulder: new THREE.SphereGeometry(plan.shoulderR, 18, 12),
      shoulderPad: new THREE.SphereGeometry(plan.shoulderR * 1.12, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      sideLock: (() => {
        const g = new THREE.ConeGeometry(0.03, 0.26, 6, 3)
        g.translate(0, -0.13, 0)
        g.scale(1, 1, 0.5)
        return g
      })(),
      ribbonCloth: new THREE.PlaneGeometry(0.05, 0.34, 1, 12),
      // vanara tail: from the small of the back, out and up into a curl
      tail: vanara
        ? taperedTube(
            [
              new THREE.Vector3(0, 0.98, -0.14), new THREE.Vector3(0.02, 0.86, -0.27), new THREE.Vector3(0.06, 0.72, -0.4),
              new THREE.Vector3(0.11, 0.74, -0.54), new THREE.Vector3(0.14, 0.92, -0.6), new THREE.Vector3(0.13, 1.12, -0.57),
              new THREE.Vector3(0.09, 1.24, -0.49), new THREE.Vector3(0.06, 1.22, -0.43),
            ],
            0.032,
            0.011,
            72,
          )
        : null,
    }
  }, [spec, S, plan, B, upper, vanara])

  // beads along the malas, gold beads for the necklace
  const beads = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0115, 8, 6), mats.bead, 96)
    const d = new THREE.Object3D()
    let i = 0
    const strings = ([[geo.mala1, 44], [geo.mala2, 52]] as const).slice(0, acc.malas)
    for (const [curve, n] of strings) {
      for (let k = 0; k < n; k++) {
        d.position.copy(curve.getPointAt(k / n))
        d.updateMatrix()
        m.setMatrixAt(i++, d.matrix)
      }
    }
    m.count = i
    m.instanceMatrix.needsUpdate = true
    return m
  }, [geo, mats, acc.malas])
  const goldBeads = useMemo(() => {
    if (!acc.necklace) return null
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0085, 8, 6), mats.gold, 120)
    const d = new THREE.Object3D()
    let i = 0
    // a choker, plus a long haar where there are no malas in the way
    const strings: [THREE.CatmullRomCurve3, number][] = [[geo.choker, 50]]
    if (acc.malas === 0) strings.push([geo.mala2, 64])
    for (const [curve, n] of strings) {
      for (let k = 0; k < n; k++) {
        d.position.copy(curve.getPointAt(k / n))
        d.updateMatrix()
        m.setMatrixAt(i++, d.matrix)
      }
    }
    m.count = i
    m.instanceMatrix.needsUpdate = true
    return m
  }, [geo, mats, acc.necklace, acc.malas])
  const [angaEnd, angaSide] = useMemo(() => {
    const c = geo.angavastram.curve
    const end = c.getPointAt(1).add(new THREE.Vector3(0, -0.012, 0))
    const t = c.getTangentAt(1)
    const out = new THREE.Vector3(end.x, 0, end.z).normalize()
    return [end, new THREE.Vector3().crossVectors(t, out).normalize()] as const
  }, [geo])
  const pendant = useMemo(
    () => (acc.malas === 2 ? geo.mala2 : geo.mala1).getPointAt(0.5).add(new THREE.Vector3(0, -0.022, 0.012)),
    [geo, acc.malas],
  )

  // one pair of textures (open, blink) per expression, drawn when first needed
  const faces = useMemo(() => new Map<Expression, ReturnType<typeof faceTextures>>(), [spec]) // eslint-disable-line react-hooks/exhaustive-deps
  const faceFor = useCallback(
    (e: Expression) => {
      let f = faces.get(e)
      if (!f) faces.set(e, (f = faceTextures(spec, e)))
      return f
    },
    [faces, spec],
  )
  const faceMat = useMemo(
    () =>
      toon('#ffffff', {
        gradientMap: ramp(FACE_RAMP),
        ...SKIN_WARM,
        map: faceFor(rig?.expression ?? 'neutral').open,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
      }),
    [faceFor, rig],
  )
  const bodyMat = useMemo(
    () =>
      plan.lines
        ? toon('#ffffff', {
            gradientMap: ramp(BODY_RAMP),
            ...SKIN_WARM,
            map: bodyTexture(),
            // softer builds show fainter muscle lines
            opacity: 0.15 + 0.85 * B,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -4,
          })
        : null,
    [B, plan],
  )
  useEffect(
    () => () => {
      if (bodyMat) disposeMats([bodyMat])
      for (const f of faces.values()) {
        f.open.dispose()
        f.closed.dispose()
      }
      faces.clear()
      faceMat.dispose()
    },
    [faces, faceMat, bodyMat],
  )

  // ---- animation -----------------------------------------------------------
  const rest = useMemo(() => restPose(spec.pose.rightHand, plan), [spec, plan])
  const curl = hands ?? rest.hands
  const hips = useRef<THREE.Group>(null!)
  const skirt = useRef<THREE.Group>(null)
  const feet = useRef<THREE.Group>(null)
  const legs = {
    hipL: useRef<THREE.Group>(null),
    hipR: useRef<THREE.Group>(null),
    kneeL: useRef<THREE.Group>(null),
    kneeR: useRef<THREE.Group>(null),
    ankleL: useRef<THREE.Group>(null),
    ankleR: useRef<THREE.Group>(null),
    pleat: useRef<THREE.Group>(null),
  }
  const arms = {
    l: [useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null)],
    r: [useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null)],
  }
  const root = useRef<THREE.Group>(null!)
  const chest = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Group>(null!)
  const backHair = useRef<THREE.Group>(null)
  const ribbonMesh = useRef<THREE.Mesh>(null)
  const tail = useRef<THREE.Group>(null)
  const braid = useRef<THREE.Group>(null)
  const blink = useRef({ next: 2.5, until: 0 })
  const ribbonBase = useMemo(() => Float32Array.from(geo.ribbonCloth.attributes.position.array), [geo])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const breath = Math.sin(t * 1.5)
    chest.current.scale.set(1 + breath * 0.006, 1 + breath * 0.004, 1 + breath * 0.012)
    const b = rig?.body
    const sway = Math.sin(t * 0.45) * 0.07
    const nod = Math.sin(t * 0.6 + 1) * 0.025
    root.current.rotation.y = rig ? 0 : Math.sin(t * 0.25) * 0.04
    head.current.rotation.set((b?.headX ?? 0) + nod * (b ? 0.6 : 1), (b?.headY ?? 0) + sway * (b ? 0.4 : 1), b?.headZ ?? 0)
    for (const side of ['l', 'r'] as const) {
      const q = (rig ?? rest)[side]
      arms[side][0].current!.quaternion.copy(q.shoulder)
      arms[side][1].current!.quaternion.copy(q.elbow)
      arms[side][2].current!.quaternion.copy(q.wrist)
    }
    if (!rig) arms.l[0].current!.rotateX(Math.sin(t * 0.9) * 0.02)
    if (b) {
      hips.current.position.y = -b.drop
      chest.current.rotation.set(b.spineX, 0, b.spineZ)
      if (legs.hipL.current) {
        legs.hipL.current.rotation.x = b.hipL
        legs.hipR.current!.rotation.x = b.hipR
        legs.kneeL.current!.rotation.x = b.kneeL
        legs.kneeR.current!.rotation.x = b.kneeR
        legs.ankleL.current!.rotation.x = b.ankleL
        legs.ankleR.current!.rotation.x = b.ankleR
        legs.pleat.current!.rotation.x = b.pleatX
        legs.pleat.current!.scale.y = b.pleatY
      }
      if (skirt.current && feet.current) {
        // a saree has no legs to bend: the skirt itself folds down to the floor and spreads
        const down = THREE.MathUtils.clamp(b.drop, 0, 0.5)
        skirt.current.position.y = down
        skirt.current.scale.set(1 + down * 0.55, 1 - down, 1 + down * 0.9)
        skirt.current.rotation.set(rig!.sway * 0.05, 0, rig!.sway * 0.025)
        feet.current.visible = down < 0.1
        feet.current.children[0].position.z = b.hipR * -0.45
        feet.current.children[1].position.z = b.hipL * -0.45
      }
    }
    // hair hangs straight down however the head is bent
    const hang = b ? (b.headX + b.spineX) * 0.9 : 0
    if (backHair.current) {
      const wave = Math.sin(t * 1.1)
      // loose hair lies on the back: it goes with the back, whatever the head does
      if (geo.mane) backHair.current.rotation.set(0.03 + wave * 0.012 - (b ? b.headX + Math.min(0, b.spineX) : 0), -head.current.rotation.y * 0.6, 0)
      else backHair.current.rotation.x = 0.12 + wave * 0.025 - hang
    }
    if (braid.current) braid.current.rotation.x = -hang
    if (tail.current) {
      tail.current.rotation.y = Math.sin(t * 0.8) * 0.12
      tail.current.rotation.x = Math.sin(t * 1.3) * 0.04
    }

    // blink
    const lids = blink.current
    if (t > lids.next) {
      lids.until = t + 0.13
      lids.next = t + 2.4 + Math.random() * 3
    }
    const face = faceFor(rig?.expression ?? 'neutral')
    const want = t < lids.until ? face.closed : face.open
    if (faceMat.map !== want) {
      faceMat.map = want
      faceMat.needsUpdate = true
    }

    // the cloth ribbon tied to the hair bun flutters
    if (!ribbonMesh.current) return
    const pos = geo.ribbonCloth.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const y0 = ribbonBase[i * 3 + 1]
      const along = 0.17 - y0 // 0 at the knot → 0.34 at the tail
      pos.setZ(i, Math.sin(t * 3.2 - along * 14) * 0.03 * along * 3)
      pos.setX(i, ribbonBase[i * 3] + Math.sin(t * 2.1 - along * 9) * 0.012 * along * 3)
    }
    pos.needsUpdate = true
    ribbonMesh.current.geometry.computeVertexNormals()
  })

  // ---- small pieces used in several places ---------------------------------
  /** one band at the wrist, or three bangles for a woman */
  const wristBands = (y: number) => {
    if (!acc.armbands) return null
    if (female)
      return [0, -0.012, -0.024].map((d) => (
        <mesh key={d} material={bandMat} position={[0, y + 0.01 + d, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.044, 0.0055, 6, 22]} />
        </mesh>
      ))
    return (
      <mesh material={bandMat} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.046, 0.011, 6, 22]} />
      </mesh>
    )
  }
  const sleeve = upper === 'choli' && upperMat && (
    <>
      <mesh geometry={geo.sleeve} material={upperMat} />
      <mesh material={mats.gold} position={[0, -0.122, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.066, 0.005, 6, 24]} />
      </mesh>
    </>
  )

  const bun = (main: boolean) =>
    spec.hair.bun && (
      <group position={[0, 0.14, -0.025]}>
        <mesh material={hair.bun} position={[0, 0.045 * spec.hair.bunHeight, 0]} scale={[1, spec.hair.bunHeight, 1]}>
          <sphereGeometry args={[0.058, 20, 14]} />
        </mesh>
        <mesh material={hair.bun} position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.046, 0.024, 10, 24]} />
        </mesh>
        {/* a tall jata is wound round in coils */}
        {spec.hair.bunHeight > 1.4 &&
          [0.07, 0.12].map((y, i) => (
            <mesh key={y} material={hair.bun} position={[0, y * spec.hair.bunHeight * 0.7, 0]} rotation={[Math.PI / 2 + (i ? 0.15 : -0.1), 0, 0]}>
              <torusGeometry args={[0.05 - i * 0.008, 0.016, 8, 24]} />
            </mesh>
          ))}
        {spec.hair.bunBand && (
          <>
            <mesh material={mats.bunBand} position={[0, 0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.062, 0.011, 8, 28]} />
            </mesh>
            <mesh material={mats.bunBand} position={[0, 0.03, 0.062]} rotation={[0.2, 0, Math.PI / 4]}>
              <boxGeometry args={[0.022, 0.022, 0.008]} />
            </mesh>
          </>
        )}
        {main && spec.hair.ribbon && (
          <mesh ref={ribbonMesh} geometry={geo.ribbonCloth} material={mats.ribbon} position={[0.05, -0.12, -0.03]} rotation={[0.5, 0.4, 0.5]} />
        )}
      </group>
    )

  const earring = (s: number) => {
    if (!acc.earrings) return null
    if (female)
      // jhumka: a stud and a little gold bell with a bead fringe
      return (
        <>
          <mesh material={mats.gold} position={[s * 0.006, -0.036, 0]}>
            <sphereGeometry args={[0.009, 10, 8]} />
          </mesh>
          <mesh material={mats.gold} position={[s * 0.006, -0.058, 0]}>
            <coneGeometry args={[0.016, 0.026, 12, 1, true]} />
          </mesh>
          <mesh material={mats.gem} position={[s * 0.006, -0.074, 0]}>
            <sphereGeometry args={[0.005, 8, 6]} />
          </mesh>
        </>
      )
    if (crown)
      // kundal: a big gold ring, as kings and gods wear
      return (
        <mesh material={mats.gold} position={[s * 0.006, -0.056, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.02, 0.005, 8, 24]} />
        </mesh>
      )
    return (
      <>
        <mesh material={mats.gold} position={[s * 0.006, -0.04, 0]}>
          <sphereGeometry args={[0.011, 10, 8]} />
        </mesh>
        <mesh material={mats.gold} position={[s * 0.006, -0.058, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.008, 0.02, 8]} />
        </mesh>
      </>
    )
  }

  /** what every head has: skull, face, ears, hair, crown or bun */
  const headCore = (main: boolean) => (
    <>
      <Inked geometry={geo.head} material={mats.face} />
      <mesh geometry={geo.face} material={faceMat} renderOrder={2} />
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (vanara ? 0.112 : 0.108), vanara ? 0.005 : -0.005, -0.005]}>
          <mesh material={mats.skin} scale={vanara ? [0.02, 0.034, 0.03] : [0.014, 0.03, 0.02]}>
            <sphereGeometry args={[1, 10, 8]} />
          </mesh>
          {earring(s)}
        </group>
      ))}
      {vanara && <Muzzle skin={spec.body.faceSkin} />}

      {/* hair: shells that hug the head, then locks */}
      <Inked geometry={geo.hairCap} material={hair.crown} />
      <Inked geometry={geo.hairSides} material={hair.shell} />
      <mesh geometry={geo.hairBack} material={hair.shell} />
      {spec.hair.headband && (
        <>
          <mesh geometry={geo.beads[0]} material={mats.beads} />
          <mesh geometry={geo.beads[1]} material={mats.gem} />
        </>
      )}
      {/* front locks framing the forehead */}
      {spec.hair.hairline !== 'locks' && LOCKS[spec.hair.hairline].map(([x, y, z, rx, rz, sc], i) => (
        <mesh key={i} geometry={geo.lock} material={hair.lock} position={[x, y, z]} rotation={[rx, 0, rz]} scale={sc} />
      ))}
      {spec.hair.hairline === 'locks' && [
        [-0.072, 0.098, 0.084, 0.35, 0.5],
        [-0.096, 0.07, 0.06, 0.25, 0.75],
        [0.072, 0.098, 0.084, 0.35, -0.5],
        [0.096, 0.07, 0.06, 0.25, -0.75],
        [-0.1, 0.035, 0.03, 0.05, 0.22],
        [0.1, 0.035, 0.03, 0.05, -0.22],
        [-0.03, 0.118, 0.092, 0.9, 0.25],
        [0.03, 0.118, 0.092, 0.9, -0.25],
      ].map(([x, y, z, rx, rz], i) => (
        <mesh key={i} geometry={geo.lock} material={hair.lock} position={[x, y, z]} rotation={[rx, 0, rz]} />
      ))}
      {crown ? <Mukut /> : bun(main)}
    </>
  )

  // Ravan's other heads: 5 to his left, 4 to his right, each a little smaller and further back
  const extraHeads = useMemo(
    () =>
      Array.from({ length: Math.max(0, spec.body.heads - 1) }, (_, i) => {
        const k = Math.floor(i / 2) + 1
        const s = i % 2 ? -1 : 1
        return { key: i, pos: [s * 0.15 * k, -0.01 * k, -0.05 * k] as [number, number, number], rotY: s * 0.14 * k, scale: 1 - 0.055 * k }
      }),
    [spec.body.heads],
  )

  const held = weapon === undefined ? spec.pose.rightHand : weapon
  const [ax, ay, az] = plan.armScale

  /** shoulder → elbow → wrist; the thickness scale sits on the meshes so a bent arm isn't sheared */
  const arm = (side: Side) => {
    const refs = side === 1 ? arms.l : arms.r
    return (
      <group key={side} ref={refs[0]} position={[side * plan.armX, SHOULDER_Y, 0]}>
        <group scale={plan.armScale}>
          <Inked geometry={geo.upperArm} material={skinMats.upper[side]} />
          {sleeve}
          {acc.armbands && side === -1 && !female && (
            <mesh material={bandMat} position={[0, -0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.054, 0.011, 6, 22]} />
            </mesh>
          )}
        </group>
        <group ref={refs[1]} position={[0, -UPPER_LEN * ay, 0]}>
          <group scale={plan.armScale}>
            <Inked geometry={geo.forearm} material={skinMats.fore[side]} />
            {wristBands(-0.215)}
          </group>
          <group ref={refs[2]} position={[0, -FORE_LEN * ay, 0]}>
            <group scale={female ? [(ax + ay) / 2, ay, (az + ay) / 2] : 1}>
              <Hand side={side} curl={side === 1 ? curl.l : curl.r} skin={mats.skin} nail={mats.nail} />
            </group>
            {side === -1 && (held === 'bow' || held === 'gada' || held === 'sword') && (
              // the weapon runs through the fist (along the hand's z)
              <group position={[0.017, -0.098, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <group rotation={[0, 0, 0.14]}>{held === 'bow' ? <Bow /> : held === 'gada' ? <Gada /> : <Sword />}</group>
              </group>
            )}
          </group>
        </group>
      </group>
    )
  }

  const shin = (s: -1 | 1): ReactNode => <Inked geometry={geo.shin} material={skinMats.shin[s]} />
  const foot = (s: -1 | 1): ReactNode => (
    <group scale={female ? 0.88 : 1}>
      {/* foot: sole, instep, heel */}
      <mesh geometry={geo.foot} material={mats.skin} position={[s * 0.004, 0.022, 0.04]} scale={[0.044, 0.022, 0.09]} />
      <mesh geometry={geo.foot} material={mats.skin} position={[0, 0.045, 0.005]} scale={[0.036, 0.03, 0.05]} />
      {/* toes, big toe on the inside, each with a nail (tucked into the front of the foot) */}
      {[
        [-s * 0.024, 0.016, 0.122, 0.0125],
        [-s * 0.007, 0.0145, 0.12, 0.0092],
        [s * 0.007, 0.0135, 0.115, 0.0086],
        [s * 0.019, 0.0128, 0.107, 0.008],
        [s * 0.029, 0.012, 0.097, 0.0072],
      ].map(([x, y, z, r], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh geometry={geo.toe} material={mats.skin} scale={[r, r * 0.85, r * 1.25]} />
          <mesh geometry={geo.toe} material={mats.nail} position={[0, r * 0.55, r * 0.55]} scale={[r * 0.62, r * 0.22, r * 0.55]} />
        </group>
      ))}
    </group>
  )

  return (
    <group ref={root} scale={spec.body.height / 1.85}>
      {/* a saree hides the legs; the feet stay on the floor */}
      {female && (
        <group ref={feet}>
          {([-1, 1] as const).map((s) => (
            <group key={s} position={[s * 0.09, 0, 0]}>
              {foot(s)}
            </group>
          ))}
        </group>
      )}

      <group ref={hips}>
      {/* ---------------- dhoti or saree ---------------- */}
      {female ? (
        <group ref={skirt}>
          <Saree cloth={spec.outfit.dhoti} />
        </group>
      ) : (
        <Dhoti cloth={spec.outfit.dhoti} sash={spec.outfit.sash} plain={plain} joints={legs} shin={shin} foot={foot} />
      )}

      {/* vanara tail */}
      {geo.tail && (
        <group ref={tail} position={[0, 0.98, -0.14]}>
          <Inked geometry={geo.tail} material={mats.skin} position={[0, -0.98, 0.14]} />
        </group>
      )}

      {/* ---------------- torso ---------------- */}
      <group ref={chest} position={[0, 1.0, 0]}>
        <group position={[0, -1.0, 0]}>
          <Inked geometry={geo.torso} material={mats.skin} />
          {geo.bodyLines && bodyMat && <mesh geometry={geo.bodyLines} material={bodyMat} renderOrder={2} />}
          {geo.backLines && backMat && <mesh geometry={geo.backLines} material={backMat} renderOrder={2} />}
          {/* shoulders */}
          {[-1, 1].map((s) => (
            <Inked key={s} geometry={geo.shoulder} material={mats.skin} position={[s * plan.shoulderX, 1.455, 0]} />
          ))}

          {/* upper garment: robe, armour or choli */}
          {geo.upperBand && upperMat && (
            <>
              <mesh geometry={geo.upperBand} material={upperMat} />
              {geo.upperTop && <mesh geometry={geo.upperTop} material={mats.gold} />}
              {geo.upperBottom && <mesh geometry={geo.upperBottom} material={mats.gold} />}
            </>
          )}
          {upper === 'armour' &&
            upperMat &&
            [-1, 1].map((s) => (
              <Inked key={s} geometry={geo.shoulderPad} material={upperMat} position={[s * plan.shoulderX, 1.448, 0]} scale={[1.15, 0.9, 1.15]} />
            ))}

          {/* cloth, strap, threads, malas */}
          {female && <Pallu cloth={spec.outfit.dhoti} S={S} />}
          {angaMat && (
            <>
              <mesh geometry={geo.angavastram.geometry} material={angaMat} />
              {/* gold tassels where the angavastram ends at the hip */}
              {[-0.05, -0.025, 0, 0.025, 0.05].map((t) => (
                <mesh key={t} material={trim} position={angaEnd.clone().addScaledVector(angaSide, t)} rotation={[Math.PI, 0, 0]}>
                  <coneGeometry args={[0.006, 0.03, 6]} />
                </mesh>
              ))}
              <mesh geometry={geo.angaBorderA} material={trim} />
              <mesh geometry={geo.angaBorderB} material={trim} />
            </>
          )}
          {acc.quiver && <mesh geometry={geo.strap.geometry} material={mats.strap} />}
          {acc.janeu && <mesh geometry={geo.janeu} material={mats.janeu} />}
          {acc.malas > 0 && <primitive object={beads} />}
          {acc.malas > 0 && (
            <mesh material={mats.gold} position={pendant} scale={[1, 1.3, 0.6]}>
              <octahedronGeometry args={[0.016, 0]} />
            </mesh>
          )}
          {goldBeads && (
            <>
              <primitive object={goldBeads} />
              <mesh material={mats.gold} position={geo.chokerPendant} scale={[1, 1.4, 0.5]}>
                <octahedronGeometry args={[0.018, 0]} />
              </mesh>
              <mesh material={mats.gem} position={geo.chokerPendant.clone().add(new THREE.Vector3(0, 0, 0.008))}>
                <sphereGeometry args={[0.007, 10, 8]} />
              </mesh>
            </>
          )}

          {/* neck */}
          <mesh geometry={geo.neck} material={skinMats.neck} position={[0, 1.565, -0.005]} scale={female ? [0.86, 1, 0.86] : 1} />

          {/* ---------------- quiver on the back ---------------- */}
          {acc.quiver && (
            <group position={[-0.08, 1.3, -0.17]} rotation={[-0.12, 0, 0.42]}>
              <mesh material={mats.wood}>
                <cylinderGeometry args={[0.052, 0.042, 0.52, 16]} />
              </mesh>
              {[0.22, -0.2].map((y) => (
                <mesh key={y} material={mats.gold} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.052, 0.008, 6, 20]} />
                </mesh>
              ))}
              {[-0.022, 0, 0.022, -0.01, 0.012].map((x, i) => (
                <group key={i} position={[x, 0.3 + (i % 2) * 0.03, (i % 3) * 0.012 - 0.012]} rotation={[0, 0, x * 2]}>
                  <mesh material={mats.wood} position={[0, 0.02, 0]}>
                    <cylinderGeometry args={[0.004, 0.004, 0.16, 5]} />
                  </mesh>
                  {[0, Math.PI / 2].map((r) => (
                    <mesh key={r} material={mats.feather} position={[0, 0.08, 0]} rotation={[0, r, 0]}>
                      <planeGeometry args={[0.028, 0.08]} />
                    </mesh>
                  ))}
                </group>
              ))}
            </group>
          )}

          {/* ---------------- arms ---------------- */}
          {arm(-1)}
          {arm(1)}

          {/* ---------------- head(s) ---------------- */}
          <group ref={head} position={[0, 1.722, 0.008]}>
            {headCore(true)}
            {/* side strands falling in front of the shoulders (not on a vanara) */}
            {!vanara && spec.hair.sideLocks && [-1, 1].map((sd) => (
              <mesh key={sd} geometry={geo.sideLock} material={hair.lock} position={[sd * 0.105, 0.03, -0.03]} rotation={[0.12, 0, sd * 0.1]} />
            ))}
            {spec.hair.beard && <Beard color={spec.hair.beard.color} length={spec.hair.beard.length} shape={spec.face.shape} />}
            {spec.hair.braid && (
              <group ref={braid} position={[0, -0.04, -0.1]}>
                <group position={[0, 0.04, 0.1]}>
                  <Braid hair={hair.lock} />
                </group>
              </group>
            )}
            {/* long hair falling down the back */}
            {spec.hair.backLength > 0 && (
              <group ref={backHair} position={HAIR_ROOT}>
                {geo.mane ? <mesh geometry={geo.mane} material={hair.shell} castShadow /> : [
                  [-0.09, 0.85, 0.22], [-0.06, 1.05, 0.1], [-0.03, 1.15, 0.04], [0, 1.1, 0],
                  [0.03, 1.2, -0.05], [0.06, 1.0, -0.1], [0.09, 0.9, -0.2], [-0.045, 0.95, 0.06], [0.045, 0.98, -0.07],
                ].map(([x, len, rz], i) => (
                  <mesh
                    key={i}
                    geometry={geo.backLock}
                    material={hair.lock}
                    position={[x, 0, -0.012 * (i % 3)]}
                    rotation={[0.04 * (i % 2), 0, rz]}
                    scale={[0.85 + (i % 3) * 0.12, len * spec.hair.backLength, 1]}
                  />
                ))}
              </group>
            )}
            {extraHeads.map((h) => (
              <group key={h.key} position={h.pos} rotation={[0, h.rotY, 0]} scale={h.scale}>
                {headCore(false)}
              </group>
            ))}
          </group>
        </group>
      </group>
      </group>
    </group>
  )
}
