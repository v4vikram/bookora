import type { CharacterSpec } from '../spec'
import { dashrath } from './dashrath'
import { lakshman } from './lakshman'
import { ram } from './ram'

/**
 * The same people in other clothes. Not in the /lab list: these are for
 * stories, which refer to them by their own id in `cast`.
 */

/** before the exile: a prince with crown, silk and gold */
export const ramRajkumar: CharacterSpec = {
  ...ram,
  hair: { ...ram.hair, bun: false, bunBand: null, ribbon: null, crown: 'mukut' },
  outfit: { dhoti: [246, 196, 62], sash: [176, 34, 44], angavastram: [206, 52, 44] },
  accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false, janeu: true, necklace: true },
  pose: { rightHand: 'relaxed' },
}
export const lakshmanRajkumar: CharacterSpec = {
  ...lakshman,
  hair: { ...lakshman.hair, headband: null, bun: false, bunBand: null, ribbon: null, crown: 'mukut' },
  outfit: { dhoti: [240, 226, 190], sash: [38, 84, 130], angavastram: [44, 104, 150] },
  accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false, janeu: true, necklace: true },
  pose: { rightHand: 'relaxed' },
}

/** Dashrath's minister and charioteer */
export const sumantra: CharacterSpec = {
  ...dashrath,
  id: 'sumantra',
  name: 'Sumantra',
  note: 'Dashrath ke mantri aur saarthi',
  body: { height: 1.74, build: 0.3, skin: '#d99f78' },
  face: { ...dashrath.face, eyes: 'calm', shape: 'square', nose: 'broad', moustache: '#8d8780' },
  hair: { color: '#8d8780', hairline: 'back', bun: true, bunBand: '#9c1c2a', ribbon: null, backLength: 0.4, beard: { color: '#a19b93', length: 0.25 } },
  outfit: { dhoti: [238, 228, 204], sash: [40, 96, 84], angavastram: [52, 120, 104], upper: 'robe' },
  accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false, janeu: true },
}

/** exile: valkal (bark cloth), jata and rudraksha */
const bark = { dhoti: [168, 118, 70], sash: [112, 72, 42], angavastram: [150, 100, 58], plain: true } satisfies CharacterSpec['outfit']
export const ramVan: CharacterSpec = {
  ...ram,
  hair: { ...ram.hair, bunBand: '#5a2f18', ribbon: null },
  outfit: bark,
  accessories: { malas: 2, earrings: false, armbands: 'rudraksha', quiver: true, janeu: true },
}
export const lakshmanVan: CharacterSpec = {
  ...lakshman,
  hair: { ...lakshman.hair, headband: '#6e3d22', bunBand: '#5a2f18', ribbon: null },
  outfit: { ...bark, dhoti: [184, 140, 86] },
  accessories: { malas: 1, earrings: false, armbands: 'rudraksha', quiver: true, janeu: true },
}
