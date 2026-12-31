import type { CharacterSpec } from '../spec'

export const surpanakha: CharacterSpec = {
  id: 'surpanakha',
  name: 'Surpanakha',
  note: 'Ravan ki behen: hari saree, khule baal, khoonkhar nazar',
  body: { height: 1.75, build: 0, skin: '#a8705a', form: 'female' },
  face: { iris: '#8a1a10', browWeight: 1.2, tilak: 'none', tilakColor: '#c8102e', eyes: 'fierce', mouth: 'snarl' },
  hair: { color: '#0e0806', bun: false, bunBand: null, ribbon: null, backLength: 1 },
  outfit: { dhoti: [30, 80, 54], sash: [226, 178, 60], angavastram: null, upper: 'choli', upperColor: [90, 20, 30] },
  accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false, necklace: true },
  pose: { rightHand: 'relaxed' },
}
