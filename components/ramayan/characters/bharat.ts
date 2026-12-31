import type { CharacterSpec } from '../spec'

export const bharat: CharacterSpec = {
  id: 'bharat',
  name: 'Bharat',
  note: 'Nandigram ka tapasvi: safed dhoti, unchi jata, rudraksha',
  body: { height: 1.83, build: 0.8, skin: '#e2a982' },
  face: { iris: '#5e3416', browWeight: 0.95, tilak: 'urdhva', tilakColor: '#d8261a', eyes: 'soft', mouth: 'firm', shape: 'long', nose: 'strong', stubble: true },
  hair: { color: '#1b120c', bun: true, hairline: 'parted', bunHeight: 1.6, bunBand: null, ribbon: null, backLength: 1 },
  outfit: { dhoti: [238, 226, 200], sash: [196, 120, 50], angavastram: [214, 140, 60] },
  accessories: { malas: 2, earrings: false, armbands: 'rudraksha', quiver: false, janeu: true },
  pose: { rightHand: 'relaxed' },
}
