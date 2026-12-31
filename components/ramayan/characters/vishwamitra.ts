import type { CharacterSpec } from '../spec'

export const vishwamitra: CharacterSpec = {
  id: 'vishwamitra',
  name: 'Brahmarshi Vishwamitra',
  note: 'Ram ke guru: tez nazar, kali-safed daadhi, kesari uttariya',
  body: { height: 1.84, build: 0.45, skin: '#d49a72' },
  face: { iris: '#3e2410', browWeight: 1.35, tilak: 'tripundra', tilakColor: '#c8281c', eyes: 'sharp', mouth: 'firm', shape: 'square', nose: 'hooked', moustache: '#9a968f', wrinkles: true },
  hair: { color: '#5e5a56', bun: true, hairline: 'parted', bunHeight: 2, bunBand: null, ribbon: null, backLength: 1, beard: { color: '#a8a49e', length: 0.8 } },
  outfit: { dhoti: [230, 110, 30], sash: [150, 60, 24], angavastram: [236, 128, 40], upper: 'robe' },
  accessories: { malas: 2, earrings: false, armbands: 'rudraksha', quiver: false, janeu: true },
  pose: { rightHand: 'relaxed' },
}
