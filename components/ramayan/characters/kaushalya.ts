import type { CharacterSpec } from '../spec'

export const kaushalya: CharacterSpec = {
  id: 'kaushalya',
  name: 'Rani Kaushalya',
  note: 'Ram ki maa: safed-sunehri saree, mukut, shaant chehra',
  body: { height: 1.65, build: 0, skin: '#ecb894', form: 'female' },
  face: { iris: '#5a3418', browWeight: 0.95, tilak: 'bindi', tilakColor: '#c8102e', eyes: 'gentle', mouth: 'smile' },
  hair: { color: '#2a1d14', bun: false, bunBand: null, ribbon: null, backLength: 0, braid: true, crown: 'mukut' },
  outfit: { dhoti: [240, 232, 214], sash: [226, 178, 60], angavastram: null, upper: 'choli', upperColor: [214, 170, 70] },
  accessories: { malas: 0, earrings: true, armbands: 'gold', quiver: false, necklace: true },
  pose: { rightHand: 'relaxed' },
}
