import type { CharacterSpec } from '../spec'

export const lakshman: CharacterSpec = {
  id: 'lakshman',
  name: 'Lakshman',
  note: 'Chhote bhai, Sumitra-nandan: peeli dhoti, tez nazar, janeu',
  body: { height: 1.8, build: 0.9, skin: '#f0c292' },
  face: { iris: '#6a3818', browWeight: 1.6, tilak: 'urdhva', tilakColor: '#d8261a', eyes: 'intense', mouth: 'firm', shape: 'round', nose: 'strong' },
  hair: { color: '#1e140d', bun: true, hairline: 'back', headband: '#e6b84a', bunBand: '#e3b23c', ribbon: '#f2c21c', backLength: 0.7 },
  outfit: { dhoti: [238, 182, 42], sash: [140, 36, 30], angavastram: [214, 96, 30] },
  accessories: { malas: 1, earrings: true, armbands: 'gold', quiver: true, janeu: true },
  pose: { rightHand: 'bow' },
}
