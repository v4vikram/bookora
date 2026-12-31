import type { CharacterSpec } from '../spec'

export const ravan: CharacterSpec = {
  id: 'ravan',
  name: 'Ravan',
  note: 'Lankapati Dashanan: das sir, sone ka kavach, talwar',
  body: { height: 1.9, build: 1, skin: '#b57a58', heads: 10 },
  face: { iris: '#5a1208', browWeight: 1.3, tilak: 'tripundra', tilakColor: '#c8281c', eyes: 'fierce', mouth: 'snarl', shape: 'square', nose: 'broad', moustache: '#120a06' },
  hair: { color: '#0e0806', bun: false, hairline: 'back', bunBand: null, ribbon: null, backLength: 1, crown: 'mukut' },
  outfit: { dhoti: [96, 20, 30], sash: [226, 178, 60], angavastram: null, upper: 'armour' },
  accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false },
  pose: { rightHand: 'sword' },
}
