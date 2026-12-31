import type { CharacterSpec, RGB } from '../../ramayan/spec'

/** the reader's own character: a citizen of Ayodhya. Every field is an index into the lists below. */
export interface Avatar {
  form: 'male' | 'female'
  skin: number
  hair: number
  cloth: number
}

export const SKINS = ['#f3cba8', '#e3ac82', '#c98a5e', '#9c6440']
export const HAIR = { male: ['Chhote', 'Lambe', 'Jooda'], female: ['Choti', 'Khule baal', 'Jooda'] }
/** main cloth, second cloth */
export const CLOTHS: [RGB, RGB][] = [
  [[52, 120, 168], [238, 196, 92]],
  [[196, 62, 52], [244, 206, 120]],
  [[44, 128, 98], [240, 224, 184]],
  [[128, 70, 150], [238, 190, 110]],
  [[232, 140, 40], [150, 40, 44]],
  [[206, 84, 122], [248, 226, 196]],
]
export const css = ([r, g, b]: RGB) => `rgb(${r} ${g} ${b})`

const CREAM: RGB = [240, 230, 206]
/** a dark brown: the avatar is mostly seen from behind, and pure black hides every strand */
const HAIR_COLOR = '#6b4630'

export function avatarSpec({ form, skin, hair, cloth }: Avatar): CharacterSpec {
  const [main, second] = CLOTHS[cloth]
  const base = { id: 'visitor', name: 'Tum' }
  if (form === 'female') {
    return {
      ...base,
      body: { height: 1.63, build: 0, skin: SKINS[skin], form },
      face: { iris: '#4a2a16', browWeight: 0.95, tilak: 'bindi', tilakColor: '#b3172a', eyes: 'gentle', mouth: 'lips' },
      hair: { color: HAIR_COLOR, bun: hair === 2, bunBand: null, ribbon: null, backLength: hair === 1 ? 1 : 0, loose: true, braid: hair === 0, sideLocks: false },
      outfit: { dhoti: main, sash: second, angavastram: null, upper: 'choli', upperColor: second },
      accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false },
      pose: { rightHand: 'relaxed' },
    }
  }
  return {
    ...base,
    body: { height: 1.74, build: 0.35, skin: SKINS[skin], form },
    face: { iris: '#4a2a16', browWeight: 1.1, tilak: 'urdhva', tilakColor: '#d8261a', eyes: 'bright', shape: 'oval', nose: 'straight' },
    hair: { color: HAIR_COLOR, hairline: hair === 1 ? 'parted' : 'back', bun: hair === 2, bunBand: null, ribbon: null, backLength: hair === 1 ? 0.55 : 0, loose: true, sideLocks: false },
    outfit: { dhoti: CREAM, sash: second, angavastram: main, upper: 'robe', upperColor: main },
    accessories: { malas: 0, earrings: true, armbands: null, quiver: false },
    pose: { rightHand: 'relaxed' },
  }
}

const KEY = 'kathalok:avatar:v1'
export const DEFAULT_AVATAR: Avatar = { form: 'male', skin: 1, hair: 0, cloth: 0 }

/** the avatar chosen earlier in this browser, or null on the first visit */
export function loadAvatar(): Avatar | null {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Avatar | null
    const ok = a && (a.form === 'male' || a.form === 'female') && SKINS[a.skin] && HAIR[a.form][a.hair] && CLOTHS[a.cloth]
    return ok ? a : null
  } catch {
    return null
  }
}
export function saveAvatar(a: Avatar) {
  try {
    localStorage.setItem(KEY, JSON.stringify(a))
  } catch {
    /* storage blocked: it lasts for this visit */
  }
}
