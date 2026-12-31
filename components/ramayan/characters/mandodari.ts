import type { CharacterSpec } from '../spec'

export const mandodari: CharacterSpec = {
  id: 'mandodari',
  name: 'Rani Mandodari',
  note: 'Lanka ki maharani: neeli saree, sona, mukut',
  body: { height: 1.7, build: 0, skin: '#d9a07c', form: 'female' },
  face: { iris: '#3e220e', browWeight: 1, tilak: 'bindi', tilakColor: '#c8102e', eyes: 'gentle', mouth: 'lips' },
  hair: { color: '#120b07', bun: false, bunBand: null, ribbon: null, backLength: 0, braid: true, crown: 'mukut' },
  outfit: { dhoti: [28, 52, 130], sash: [226, 178, 60], angavastram: null, upper: 'choli', upperColor: [212, 164, 48] },
  accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false, necklace: true, bridal: true },
  pose: { rightHand: 'relaxed' },
}
