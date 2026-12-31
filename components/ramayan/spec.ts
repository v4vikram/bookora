/**
 * The character format. One file per character in ./characters fills this in;
 * <Character spec={…} /> builds the whole 3D character from it.
 *
 * Everything here is data (colours, sizes, switches) so a new character is a
 * config file, not new code. Fields marked optional default to Shri Ram's
 * look, so older specs keep working. Parts the format can't express yet are
 * listed in README.md under "Needs new parts".
 */

export type RGB = [number, number, number]

/** forehead mark */
export type Tilak =
  | 'flame' // tall red-orange flame (Shri Ram)
  | 'urdhva' // Vaishnav "U" with a red centre line
  | 'tripundra' // three horizontal ash lines (Shaiva)
  | 'bindi' // a single round dot
  | 'none'

/** body plan: changes the torso, arms, decals and what is worn below the waist */
export type Form = 'male' | 'female' | 'vanara'

export type Eyes =
  | 'calm' // Ram: steady, kind
  | 'sharp' // Lakshman: narrower, outer corner lifted
  | 'gentle' // large, soft, with lashes (Sita)
  | 'fierce' // narrow, small iris, brows pulled down (Ravan)
  | 'old' // heavy lids, lines under the eyes
  | 'vanara' // round, wide-set
  | 'intense' // wide open, the whole iris showing, heavy level brows (Lakshman)
  | 'soft' // long, half-lowered, outer corners down: grieving, gentle (Bharat)
  | 'bright' // big, round and young (Shatrughan)

/** jaw and cheeks: changes the silhouette of the head */
export type FaceShape = 'oval' | 'round' | 'square' | 'long'
export type Nose = 'straight' | 'strong' | 'broad' | 'hooked'
/** locks = loose locks on the forehead, back = combed back, parted = centre parting, curls = short curls */
export type Hairline = 'locks' | 'back' | 'parted' | 'curls'

export type Mouth = 'smile' | 'firm' | 'lips' | 'snarl'

export type RightHand =
  | 'bow' // fist holding the dhanush upright
  | 'gada' // fist holding a mace
  | 'sword' // fist holding a khadga
  | 'blessing' // abhaya mudra: raised open palm
  | 'relaxed'

export interface CharacterSpec {
  /** url slug: /lab/<id> */
  id: string
  /** display name */
  name: string
  /** one line about the look, shown in the lab list */
  note?: string

  body: {
    /** metres; 1.85 is the base model, everything scales from it */
    height: number
    /** muscle definition 0 (soft) … 1 (Ram's heroic build) */
    build: number
    skin: string
    /** default 'male' */
    form?: Form
    /** vanara only: lighter face, muzzle and belly colour */
    faceSkin?: string
    /** Ravan: 10. Default 1 */
    heads?: number
  }

  face: {
    /** iris base colour; the shader darkens the top and warms the bottom */
    iris: string
    /** 1 = Ram; 1.3 = heavier, angrier brows; 0.8 = softer */
    browWeight: number
    tilak: Tilak
    /** used by 'flame', 'urdhva' centre, 'tripundra' dot and 'bindi' */
    tilakColor: string
    /** default 'calm' */
    eyes?: Eyes
    /** default 'smile' */
    mouth?: Mouth
    /** moustache colour; null/omitted = clean shaven */
    moustache?: string | null
    /** default 'oval' (Ram) */
    shape?: FaceShape
    /** default 'straight' */
    nose?: Nose
    /** a few days of beard shadow */
    stubble?: boolean
    /** forehead and cheek lines for older characters */
    wrinkles?: boolean
  }

  hair: {
    color: string
    /** default 'locks' */
    hairline?: Hairline
    /** a string of beads across the forehead; colour, null = none */
    headband?: string | null
    /** jata (top-knot) */
    bun: boolean
    /** 1 = Ram's bun; ~2.2 = a rishi's tall jata */
    bunHeight?: number
    /** gold band round the bun; null = none */
    bunBand: string | null
    /** fluttering cloth ribbon tied to the bun; null = none */
    ribbon: string | null
    /** long hair down the back: 0 = none, 1 = Ram's length */
    backLength: number
    /** the long hair is one soft sheet over the shoulders instead of separate locks; for someone mostly seen from behind */
    loose?: boolean
    /** a long plait down the back (choti) */
    braid?: boolean
    /** two strands falling in front of the shoulders; default true */
    sideLocks?: boolean
    /** beard; length 0.3 = short, 1 = to the chest */
    beard?: { color: string; length: number } | null
    /** a crown replaces the bun */
    crown?: 'mukut' | null
  }

  outfit: {
    /** dhoti, or the saree for form 'female' */
    dhoti: RGB
    /** kamarbandh */
    sash: RGB
    /** cloth over the left shoulder (or the saree pallu); null = none */
    angavastram: RGB | null
    /**
     * what covers the chest. Default 'bare'.
     * robe = a rishi's uttariya wrapped across the chest
     * armour = a kavach; choli = blouse (female)
     */
    upper?: 'bare' | 'robe' | 'armour' | 'choli'
    /** colour of the robe, armour or choli */
    upperColor?: RGB
    /** valkal (bark cloth): no zari, no gold edges */
    plain?: boolean
  }

  accessories: {
    /** 0, 1 or 2 rudraksha malas */
    malas: 0 | 1 | 2
    earrings: boolean
    /** bands on the right upper arm and both wrists */
    armbands: 'rudraksha' | 'gold' | null
    quiver: boolean
    /** sacred thread across the chest */
    janeu?: boolean
    /** gold necklace (haar) */
    necklace?: boolean
    /** maang tikka, nath and anklets (female) */
    bridal?: boolean
  }

  pose: {
    /** what the right hand is doing */
    rightHand: RightHand
  }
}

/** every optional field filled in with its default */
export function withDefaults(s: CharacterSpec) {
  return {
    ...s,
    body: { form: 'male' as Form, faceSkin: s.body.skin, heads: 1, ...s.body },
    face: { eyes: 'calm' as Eyes, mouth: 'smile' as Mouth, shape: 'oval' as FaceShape, nose: 'straight' as Nose, stubble: false, moustache: null, wrinkles: false, ...s.face },
    hair: { hairline: 'locks' as Hairline, headband: null, bunHeight: 1, loose: false, braid: false, sideLocks: true, beard: null, crown: null, ...s.hair },
    outfit: { plain: false, upper: 'bare' as const, upperColor: s.outfit.angavastram ?? s.outfit.dhoti, ...s.outfit },
    accessories: { janeu: false, necklace: false, bridal: false, ...s.accessories },
  }
}
export type FullSpec = ReturnType<typeof withDefaults>
