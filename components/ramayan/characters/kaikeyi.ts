import type { CharacterSpec } from '../spec'

export const kaikeyi: CharacterSpec = {
  id: 'kaikeyi',
  name: 'Rani Kaikeyi',
  note: 'Bharat ki maa: baingani saree, tez aankhein, mukut',
  body: { height: 1.67, build: 0, skin: '#f0c09a', form: 'female' },
  face: { iris: '#4a2810', browWeight: 1.1, tilak: 'bindi', tilakColor: '#c8102e', eyes: 'sharp', mouth: 'lips' },
  hair: { color: '#140d08', bun: false, bunBand: null, ribbon: null, backLength: 0, braid: true, crown: 'mukut' },
  outfit: { dhoti: [120, 28, 96], sash: [226, 178, 60], angavastram: null, upper: 'choli', upperColor: [210, 160, 50] },
  accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false, necklace: true, bridal: true },
  pose: { rightHand: 'relaxed' },
}
