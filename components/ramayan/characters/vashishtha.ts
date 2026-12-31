import type { CharacterSpec } from '../spec'

export const vashishtha: CharacterSpec = {
  id: 'vashishtha',
  name: 'Maharshi Vashishtha',
  note: 'Raj-guru: lambi safed daadhi, unchi jata, gerua uttariya, aashirwad',
  body: { height: 1.8, build: 0.2, skin: '#dca37e' },
  face: { iris: '#4e2e16', browWeight: 1.2, tilak: 'tripundra', tilakColor: '#c8281c', eyes: 'old', mouth: 'smile', shape: 'round', nose: 'broad', moustache: '#f0ece4', wrinkles: true },
  hair: { color: '#ece8e0', bun: true, hairline: 'back', bunHeight: 2.2, bunBand: null, ribbon: null, backLength: 1, beard: { color: '#f2eee6', length: 1 } },
  outfit: { dhoti: [214, 120, 48], sash: [180, 90, 36], angavastram: [222, 136, 58], upper: 'robe' },
  accessories: { malas: 2, earrings: false, armbands: 'rudraksha', quiver: false, janeu: true },
  pose: { rightHand: 'blessing' },
}
