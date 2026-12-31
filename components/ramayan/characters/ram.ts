import type { CharacterSpec } from '../spec'

/** Shri Ram: the base the whole format was built from. */
export const ram: CharacterSpec = {
  id: 'ram',
  name: 'Shri Ram',
  note: 'Vanvaas roop: kesariya dhoti, dhanush, tarkash',
  body: { height: 1.85, build: 1, skin: '#e7b08a' },
  face: { iris: '#7a4420', browWeight: 1, tilak: 'flame', tilakColor: '#d8261a' },
  hair: { color: '#1b120c', bun: true, bunBand: '#e3b23c', ribbon: '#f28a1c', backLength: 1 },
  outfit: { dhoti: [242, 138, 28], sash: [196, 66, 28], angavastram: [242, 138, 28] },
  accessories: { malas: 2, earrings: true, armbands: 'rudraksha', quiver: true },
  pose: { rightHand: 'bow' },
}
