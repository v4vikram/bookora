import type { CharacterSpec } from '../spec'

export const shatrughan: CharacterSpec = {
  id: 'shatrughan',
  name: 'Shatrughan',
  note: 'Lakshman ke judwa: Ayodhya ke rajkumar, mukut aur talwar',
  body: { height: 1.79, build: 0.85, skin: '#efc09c' },
  face: { iris: '#6a3818', browWeight: 1.05, tilak: 'urdhva', tilakColor: '#d8261a', eyes: 'bright', mouth: 'smile', shape: 'square' },
  hair: { color: '#1e140d', bun: false, hairline: 'curls', bunBand: null, ribbon: null, backLength: 0.6, crown: 'mukut' },
  outfit: { dhoti: [40, 70, 150], sash: [226, 178, 60], angavastram: [176, 40, 50] },
  accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false, janeu: true, necklace: true },
  pose: { rightHand: 'sword' },
}
