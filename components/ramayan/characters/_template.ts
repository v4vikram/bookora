import type { CharacterSpec } from '../spec'

/**
 * Template for a new character. Copy with:
 *   npm run new-character <id> "<Name>"
 * then change the values below. Every field is explained in ../spec.ts;
 * the commented ones are optional (their defaults give Shri Ram's look).
 * Closest finished examples: ram/lakshman (prince), dashrath (king),
 * vashishtha (rishi), sita (female), hanuman (vanara), ravan (many heads).
 */
export const __ID__: CharacterSpec = {
  id: '__ID__',
  name: '__NAME__',
  note: '',
  body: { height: 1.8, build: 0.7, skin: '#e7b08a' /* form: 'male' | 'female' | 'vanara', faceSkin, heads */ },
  face: { iris: '#6f3e1c', browWeight: 1, tilak: 'none', tilakColor: '#d8261a' /* eyes, mouth, moustache, wrinkles */ },
  hair: { color: '#1b120c', bun: true, bunBand: '#e3b23c', ribbon: null, backLength: 0.8 /* bunHeight, braid, beard, crown */ },
  outfit: { dhoti: [242, 138, 28], sash: [196, 66, 28], angavastram: null /* upper, upperColor */ },
  accessories: { malas: 1, earrings: true, armbands: null, quiver: false /* janeu, necklace, bridal */ },
  pose: { rightHand: 'relaxed' /* 'bow' | 'gada' | 'sword' | 'blessing' */ },
}
