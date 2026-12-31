import type { WorldMap } from '../explore/map'
import type { MapId } from '../story/types'
import { Ayodhya } from './ayodhya/Ayodhya'
import { AYODHYA } from './ayodhya/map'

/** worlds the reader can walk through with their own avatar; a story names its world in `map` */
export const MAPS: Record<MapId, WorldMap> = {
  ayodhya: { ...AYODHYA, View: Ayodhya },
}
