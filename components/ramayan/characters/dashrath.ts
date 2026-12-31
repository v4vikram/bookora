import type { CharacterSpec } from '../spec'

export const dashrath: CharacterSpec = {
  id: 'dashrath',
  name: 'Raja Dashrath',
  note: 'Ayodhya naresh: safed daadhi, mukut, laal rajsi vastra',
  body: { height: 1.82, build: 0.35, skin: '#e6ad86' },
  face: { iris: '#5a3418', browWeight: 1.1, tilak: 'urdhva', tilakColor: '#d8261a', eyes: 'old', mouth: 'firm', shape: 'long', nose: 'hooked', moustache: '#e8e2d8', wrinkles: true },
  hair: { color: '#e2dcd2', bun: false, hairline: 'back', bunBand: null, ribbon: null, backLength: 0.8, crown: 'mukut', beard: { color: '#ece6dc', length: 0.45 } },
  outfit: { dhoti: [232, 186, 70], sash: [150, 30, 40], angavastram: [170, 30, 45] },
  accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false, janeu: true, necklace: true },
  pose: { rightHand: 'relaxed' },
}
