/**
 * Story data model.
 *
 * The whole book is DATA. The engine reads a `Page` and turns it into
 * character movement, camera motion, weather and lighting. To write a new
 * story you edit `story.ts` — you don't touch engine code.
 */

export type Vec2 = [x: number, z: number]
export type Vec3 = [x: number, y: number, z: number]

export type CharacterId = 'aarav' | 'meera'

export type Pose =
  | 'idle'
  | 'sit'
  | 'cold' // arms wrapped around self
  | 'umbrella' // right arm raised holding an umbrella overhead
  | 'give' // both hands forward, offering something
  | 'sitHold' // sitting, right hand holding something in front
  | 'read' // holding a letter up, head down
  | 'shy' // head down, hands behind back
  | 'hug'
  | 'wave'

export type Expression = 'neutral' | 'smile' | 'shy' | 'sad' | 'surprised' | 'laugh' | 'love'

export type Prop = 'umbrella' | 'umbrellaOpen' | 'flower' | 'letter' | null

export interface CharacterCue {
  /** where the character stands when this page starts (used on a "cut") */
  from: Vec2
  /** optional waypoints to walk through after `delay` seconds */
  path?: Vec2[]
  speed?: number
  delay?: number
  /** body rotation once standing still: a point to face, 'partner', or a yaw angle in radians */
  face?: Vec2 | 'partner' | number
  /** head-only look (body keeps its facing) */
  look?: 'partner' | 'up' | 'down' | null
  pose: Pose
  expression: Expression
  prop?: Prop
}

export type CameraShot =
  | {
      type: 'keys'
      /** t = seconds since the page (or interaction) started */
      keys: { t: number; pos: Vec3; look: Vec3 }[]
    }
  | {
      type: 'follow'
      /** camera position relative to the midpoint of both characters */
      offset: Vec3
      lookHeight: number
    }
  | {
      type: 'orbit'
      center: Vec3
      radius: number
      height: number
      speed: number
    }

export type MoodName = 'golden' | 'rain' | 'afterRain' | 'sunset' | 'night' | 'nightPetals'

export interface Interaction {
  id: string
  hint: string
  /** the glowing hotspot follows this character, with an offset */
  anchor: { char: CharacterId; offset: Vec3 }
  /** what changes after the reader taps */
  after: {
    characters?: Partial<Record<CharacterId, Partial<CharacterCue>>>
    camera?: CameraShot
    text?: string
    /** show the letter overlay */
    letter?: boolean
  }
}

export interface Page {
  id: string
  chapter: string
  text: string
  mood: MoodName
  /** 'cut' = fade to black and teleport; 'continue' = characters keep walking from where they are */
  transition: 'cut' | 'continue'
  characters: Record<CharacterId, CharacterCue>
  camera: CameraShot
  interaction?: Interaction
}

export interface Story {
  title: string
  subtitle: string
  cover: { mood: MoodName; camera: CameraShot; characters: Record<CharacterId, CharacterCue> }
  pages: Page[]
  letter: { greeting: string; body: string[]; signature: string }
}
