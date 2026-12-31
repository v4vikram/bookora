import type { CharacterSpec } from '../spec'
import { bharat } from './bharat'
import { dashrath } from './dashrath'
import { hanuman } from './hanuman'
import { kaikeyi } from './kaikeyi'
import { kaushalya } from './kaushalya'
import { lakshman } from './lakshman'
import { mandodari } from './mandodari'
import { ram } from './ram'
import { ravan } from './ravan'
import { shatrughan } from './shatrughan'
import { sita } from './sita'
import { sugriv } from './sugriv'
import { surpanakha } from './surpanakha'
import { vashishtha } from './vashishtha'
import { vibhishan } from './vibhishan'
import { vishwamitra } from './vishwamitra'

// `npm run new-character` adds new imports and entries above/below these markers.
// new-character:imports

/** in story order: Ayodhya, the gurus, Kishkindha, Lanka */
export const characters: CharacterSpec[] = [
  ram,
  lakshman,
  sita,
  bharat,
  shatrughan,
  dashrath,
  kaushalya,
  kaikeyi,
  vashishtha,
  vishwamitra,
  hanuman,
  sugriv,
  ravan,
  mandodari,
  vibhishan,
  surpanakha,
  // new-character:entries
]

export const getCharacter = (id: string) => characters.find((c) => c.id === id)
