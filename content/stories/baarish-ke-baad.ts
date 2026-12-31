import seconds from '@/content/voices/baarish-ke-baad.seconds.json'
import type { Story, Vec2 } from '@/components/book3d/story/types'

/**
 * "Baarish Ke Baad" — a short original demo love story.
 *
 * World layout (top view, x → right, z → toward the viewer):
 *
 *        cherry tree (-5,-8)          lake (6,-11)
 *                  \                 bench (5,-4.6)
 *                   \     path      /
 *   bus stop (-10,4) ---------------
 *   ======================= road (z ≈ 7.5) ==========================
 */

/** shift a polyline sideways so two characters can walk next to each other */
function offsetPath(points: Vec2[], side: number): Vec2[] {
  return points.map((p, i) => {
    const a = points[Math.max(0, i - 1)]
    const b = points[Math.min(points.length - 1, i + 1)]
    const dx = b[0] - a[0]
    const dz = b[1] - a[1]
    const len = Math.hypot(dx, dz) || 1
    return [p[0] + (-dz / len) * side, p[1] + (dx / len) * side]
  })
}

const walkToLake: Vec2[] = [
  [-10.1, 3.2],
  [-8, 1.6],
  [-5, 0.6],
  [-2, -0.3],
  [1, -1.6],
  [3.6, -3.0],
]

export const baarishKeBaad: Story = {
  title: 'Baarish Ke Baad',
  subtitle: 'Ek chhoti si 3D prem kahani',
  world: 'baarish',
  voice: { base: '/audio/baarish-ke-baad', seconds },

  cover: {
    mood: 'golden',
    camera: { type: 'orbit', center: [-2, 0.5, -2], radius: 23, height: 9, speed: 0.045 },
    characters: {
      aarav: { from: [-1.6, -0.3], face: 'partner', pose: 'idle', expression: 'smile' },
      meera: { from: [-0.6, -0.3], face: 'partner', pose: 'idle', expression: 'smile' },
    },
  },

  pages: [
    {
      id: 'p1',
      chapter: 'Ek Shaam',
      mood: 'golden',
      transition: 'cut',
      text:
        'Shehar ki ek sunehri shaam. Bus stop par Meera akeli khadi thi — thaki hui, apne hi khayalon mein gum. ' +
        'Tabhi sadak ke us paar se Aarav aaya, aur chupchaap uske paas khada ho gaya. Dono ek hi bus ka intezaar kar rahe the.',
      characters: {
        meera: { from: [-10.4, 4.6], face: 0, pose: 'idle', expression: 'neutral' },
        aarav: {
          from: [-2.5, 5.4],
          path: [[-6, 5.2], [-9.2, 4.9]],
          speed: 1.25,
          delay: 1.2,
          face: 0,
          look: 'partner',
          pose: 'idle',
          expression: 'smile',
          prop: 'umbrella',
        },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [-3.5, 3.4, 15.5], look: [-8.5, 1.3, 4.8] },
          { t: 11, pos: [-8.2, 2.0, 10.2], look: [-9.9, 1.35, 4.7] },
        ],
      },
    },

    {
      id: 'p2',
      chapter: 'Pehli Baarish',
      mood: 'rain',
      transition: 'continue',
      text:
        'Achanak baadal garje aur tez baarish shuru ho gayi. Meera ke paas chhatri nahi thi — woh thand se simat gayi. ' +
        'Aarav ne apne haath mein pakdi chhatri ko dekha… phir Meera ko.',
      characters: {
        meera: { from: [-10.4, 4.6], face: 0, look: null, pose: 'cold', expression: 'sad' },
        aarav: { from: [-9.2, 4.9], face: 0, look: 'partner', pose: 'idle', expression: 'neutral', prop: 'umbrella' },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [-7.2, 2.5, 10.4], look: [-9.8, 1.35, 4.7] },
          { t: 9, pos: [-7.9, 2.2, 9.6], look: [-9.9, 1.4, 4.7] },
        ],
      },
      interaction: {
        id: 'open-umbrella',
        hint: 'Aarav ki chhatri par tap karo ☂',
        anchor: { char: 'aarav', offset: [-0.32, 0.85, 0.05] },
        after: {
          text: '“Ek chhatri mein do log aa sakte hain,” Aarav ne dheere se kaha. Meera pehli baar muskurayi.',
          characters: {
            aarav: { path: [[-9.95, 4.75]], speed: 0.9, delay: 0.3, pose: 'umbrella', prop: 'umbrellaOpen', expression: 'smile' },
            meera: { pose: 'idle', look: 'partner', expression: 'shy' },
          },
          camera: {
            type: 'keys',
            keys: [
              { t: 0, pos: [-8.2, 2.3, 9.6], look: [-10.1, 1.5, 4.7] },
              { t: 8, pos: [-8.8, 2.05, 8.7], look: [-10.15, 1.55, 4.7] },
            ],
          },
        },
      },
    },

    {
      id: 'p3',
      chapter: 'Saath Saath',
      mood: 'afterRain',
      transition: 'continue',
      text:
        'Baarish ruk gayi, par baatein nahi rukin. Bus aayi aur chali gayi — dono mein se kisi ka dhyaan hi nahi gaya. ' +
        'Geeli sadak ki khushboo mein, dono dheere-dheere jheel ki taraf chal pade.',
      characters: {
        aarav: {
          from: [-9.95, 4.75],
          path: offsetPath(walkToLake, -0.36),
          speed: 1.0,
          delay: 0.8,
          face: 'partner',
          look: 'partner',
          pose: 'idle',
          expression: 'smile',
          prop: 'umbrella',
        },
        meera: {
          from: [-10.4, 4.6],
          path: offsetPath(walkToLake, 0.36),
          speed: 1.0,
          delay: 1.0,
          face: 'partner',
          look: 'partner',
          pose: 'idle',
          expression: 'laugh',
        },
      },
      camera: { type: 'follow', offset: [3.4, 2.1, 4.2], lookHeight: 1.25 },
    },

    {
      id: 'p4',
      chapter: 'Jheel Kinare',
      mood: 'sunset',
      transition: 'cut',
      text:
        'Jheel ke kinare ek purani bench thi. Suraj dhal raha tha aur paani sone jaisa chamak raha tha. ' +
        'Meera itna hansi, jitna woh mahino se nahi hansi thi. Aarav ke haath mein raste se toda hua ek laal phool tha.',
      characters: {
        aarav: { from: [4.6, -4.6], face: Math.PI, look: 'partner', pose: 'sitHold', expression: 'smile', prop: 'flower' },
        meera: { from: [5.4, -4.6], face: Math.PI, look: null, pose: 'sit', expression: 'laugh' },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [9.5, 2.8, -0.6], look: [5.2, 1.0, -6.5] },
          { t: 10, pos: [5.0, 1.75, -1.4], look: [5.4, 1.2, -11] },
        ],
      },
      interaction: {
        id: 'give-flower',
        hint: 'Phool par tap karo 🌹',
        anchor: { char: 'aarav', offset: [-0.22, 0.95, 0.45] },
        after: {
          text: 'Aarav ne phool uski taraf badhaya. Meera ke gaal us phool se bhi zyada laal ho gaye.',
          characters: {
            aarav: { pose: 'sit', prop: null, look: 'partner', expression: 'shy' },
            meera: { pose: 'sitHold', prop: 'flower', look: 'partner', expression: 'love' },
          },
          camera: {
            type: 'keys',
            keys: [
              { t: 0, pos: [7.0, 2.0, -9.4], look: [5.0, 0.95, -4.6] },
              { t: 9, pos: [6.1, 1.65, -8.5], look: [5.0, 1.0, -4.6] },
            ],
          },
        },
      },
    },

    {
      id: 'p5',
      chapter: 'Ek Khat',
      mood: 'night',
      transition: 'cut',
      text:
        'Raat ho chuki thi. Cherry ke ped par lalten jal rahi thin aur jugnu hawa mein naach rahe the. ' +
        'Aarav ne kaanpte haathon se jeb se ek chhota sa khat nikala.',
      characters: {
        aarav: { from: [-5.6, -5.6], face: 'partner', pose: 'give', expression: 'shy', prop: 'letter' },
        meera: { from: [-4.4, -5.6], face: 'partner', pose: 'idle', expression: 'surprised' },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [-4.5, 2.5, 0.4], look: [-5, 1.6, -6.8] },
          { t: 10, pos: [-4.8, 1.9, -1.6], look: [-5, 1.4, -6.2] },
        ],
      },
      interaction: {
        id: 'open-letter',
        hint: 'Khat par tap karo ✉',
        anchor: { char: 'aarav', offset: [0, 1.15, 0.55] },
        after: {
          letter: true,
          text: 'Meera ne khat padha. Ek pal ke liye jaise saari duniya ruk gayi.',
          characters: {
            aarav: { pose: 'shy', prop: null, look: 'down', expression: 'shy' },
            meera: { pose: 'read', prop: 'letter', look: 'down', expression: 'love' },
          },
        },
      },
    },

    {
      id: 'p6',
      chapter: 'Haan',
      mood: 'nightPetals',
      transition: 'continue',
      text:
        'Meera ne khat ko seene se lagaya, aage badhi, aur jawab mein bas ek lafz kaha — “Haan.” ' +
        'Us raat cherry ke phool der tak baraste rahe, jaise aasmaan bhi khush ho.',
      characters: {
        aarav: { from: [-5.6, -5.6], face: 'partner', pose: 'hug', expression: 'love', look: null },
        meera: { from: [-4.4, -5.6], path: [[-5.16, -5.6]], speed: 0.6, delay: 0.8, face: 'partner', pose: 'hug', expression: 'love' },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [-4.9, 1.75, -3.0], look: [-5.3, 1.45, -5.6] },
          { t: 5, pos: [-4.7, 1.8, -2.6], look: [-5.3, 1.45, -5.6] },
          { t: 16, pos: [0.5, 7.5, 7.5], look: [-5, 1.6, -6.5] },
        ],
      },
    },
  ],

  letter: {
    greeting: 'Meera,',
    body: [
      'Main shabdon mein bahut achha nahi hoon. Par aaj baarish mein jab tum muskurayi, toh laga ki main shayad saari zindagi bas usi ek pal ka intezaar kar raha tha.',
      'Kal bhi baarish ho ya na ho… kya tum phir se mere saath chalogi?',
    ],
    signature: '— Aarav',
  },
}
