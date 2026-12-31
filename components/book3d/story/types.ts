/**
 * Story data model.
 *
 * The whole book is DATA. The engine reads a `Page` and turns it into
 * character movement, camera motion, weather and lighting. To write a new
 * story you edit `story.ts` — you don't touch engine code.
 */

import type { CharacterSpec } from '../../ramayan/spec'
import type { SpokenLine } from './lines'

export type Vec2 = [x: number, z: number]
export type Vec3 = [x: number, y: number, z: number]

/** 'aarav' and 'meera' are the built-in simple characters; every other id must be in `story.cast` */
export type CharacterId = string

/** the place a page happens in (see book3d/world/worlds.tsx) */
export type WorldId = 'baarish' | 'sabha' | 'kaksh' | 'nagar'
/** places joined into one world the reader can walk through (see book3d/world/maps.ts) */
export type MapId = 'ayodhya'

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
  // Ramayan characters only (see ramayan/rig.ts)
  | 'poise' // hands folded in front, a queen's rest pose
  | 'namaste'
  | 'kneel' // on the knees, hands joined
  | 'bless' // hand held out over someone's head
  | 'throne' // seated upright, hands on the knees
  | 'slump' // seated, forehead in the hand
  | 'grieve' // hand on the heart, head down
  | 'weep' // hand at the face
  | 'demand' // open palm thrust forward, other hand on the hip
  | 'aloof' // arms folded
  | 'anger' // fist raised
  | 'comfort' // hand on another's shoulder
  | 'plead' // both palms out

export type Expression = 'neutral' | 'smile' | 'shy' | 'sad' | 'surprised' | 'laugh' | 'love' | 'angry' | 'cry'

export type Prop = 'umbrella' | 'umbrellaOpen' | 'flower' | 'letter' | 'bow' | null

export interface CharacterCue {
  /** where the character stands when this page starts (used on a "cut") */
  from: Vec2
  /** height of the floor under them (dais, chariot) */
  y?: number
  /** move along the path without walking */
  glide?: boolean
  /** stands on the chariot and goes where it goes */
  ride?: boolean
  /** optional waypoints to walk through after `delay` seconds */
  path?: Vec2[]
  speed?: number
  delay?: number
  /** body rotation once standing still: a point, another character's id ('partner' = the other one of a pair), or a yaw angle in radians */
  face?: Vec2 | CharacterId | number
  /** head-only look (body keeps its facing) */
  look?: 'up' | 'down' | CharacterId | null
  pose: Pose
  expression: Expression
  prop?: Prop
}

export type CameraShot =
  | {
      type: 'keys'
      /** jump to this shot instead of gliding to it */
      cut?: boolean
      /** upright phones: step back this much more (1.25 = 25%) when people stand far apart */
      portrait?: number
      /** t = seconds since the page (or interaction) started */
      keys: { t: number; pos: Vec3; look: Vec3 }[]
    }
  | {
      type: 'follow'
      /** who to follow; default: everyone on the page */
      targets?: CharacterId[]
      /** camera position relative to the midpoint of the followed characters */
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

export type MoodName = 'golden' | 'rain' | 'afterRain' | 'sunset' | 'night' | 'nightPetals' | 'utsav' | 'diya' | 'subah' | 'udaas' | 'godhuli'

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
  /** default: the story's world */
  world?: WorldId
  /** what the world itself is doing on this page, e.g. 'chalo' = the chariot leaves */
  stage?: string
  /** 'cut' = fade to black and teleport; 'continue' = characters keep walking from where they are */
  transition: 'cut' | 'continue'
  /** only the characters listed here are on stage */
  characters: Record<CharacterId, CharacterCue>
  camera: CameraShot
  interaction?: Interaction
}

export interface Story {
  title: string
  subtitle: string
  world: WorldId
  /** set = the reader may enter the story with their own avatar; the map must contain every world used on the pages */
  map?: MapId
  /** Ramayan-style characters, by the id used in the cues */
  cast?: Record<CharacterId, CharacterSpec>
  cover: { world?: WorldId; stage?: string; mood: MoodName; camera: CameraShot; characters: Record<CharacterId, CharacterCue> }
  /** voice-over: <base>/<page id>.mp3 and <page id>-after.mp3, with the start of every line. Made by scripts/voice/make_voices.py */
  voice?: { base: string; lines: Record<string, SpokenLine[]> }
  pages: Page[]
  letter?: { greeting: string; body: string[]; signature: string }
}
