import type { CharacterSpec } from '../spec'

export const sugriv: CharacterSpec = {
  id: 'sugriv',
  name: 'Sugriv',
  note: 'Kishkindha ke vanar-raja: hari dhoti, mukut, sone ka haar',
  body: { height: 1.82, build: 0.85, skin: '#8a5634', form: 'vanara', faceSkin: '#d9b08a' },
  face: { iris: '#5a3010', browWeight: 1.2, tilak: 'none', tilakColor: '#d8261a', eyes: 'vanara' },
  hair: { color: '#5a3420', bun: false, bunBand: null, ribbon: null, backLength: 0, crown: 'mukut' },
  outfit: { dhoti: [60, 110, 56], sash: [214, 170, 60], angavastram: null },
  accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false, necklace: true },
  pose: { rightHand: 'relaxed' },
}
