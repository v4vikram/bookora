import type { CharacterSpec } from '../spec'

export const hanuman: CharacterSpec = {
  id: 'hanuman',
  name: 'Hanuman',
  note: 'Pavanputra: gada, mukut, poonch, janeu',
  body: { height: 1.85, build: 1, skin: '#d2763a', form: 'vanara', faceSkin: '#f2c79a' },
  face: { iris: '#7a4416', browWeight: 1, tilak: 'urdhva', tilakColor: '#e0401c', eyes: 'vanara' },
  hair: { color: '#94552c', bun: false, bunBand: null, ribbon: null, backLength: 0, crown: 'mukut' },
  outfit: { dhoti: [214, 54, 30], sash: [236, 176, 50], angavastram: null },
  accessories: { malas: 1, earrings: true, armbands: 'gold', quiver: false, janeu: true },
  pose: { rightHand: 'gada' },
}
