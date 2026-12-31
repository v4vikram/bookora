import type { CharacterSpec } from '../spec'

export const sita: CharacterSpec = {
  id: 'sita',
  name: 'Mata Sita',
  note: 'Janaki: laal-sunehri saree, choti mein gajra, dulhan ke gehne',
  body: { height: 1.68, build: 0, skin: '#f0c4a2', form: 'female' },
  face: { iris: '#6a3a1a', browWeight: 1, tilak: 'bindi', tilakColor: '#c8102e', eyes: 'gentle', mouth: 'lips' },
  hair: { color: '#1a110b', bun: false, bunBand: null, ribbon: null, backLength: 0, braid: true },
  outfit: { dhoti: [196, 28, 48], sash: [226, 178, 60], angavastram: null, upper: 'choli', upperColor: [232, 168, 40] },
  accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false, necklace: true, bridal: true },
  pose: { rightHand: 'relaxed' },
}
