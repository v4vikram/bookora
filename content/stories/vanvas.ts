import seconds from '@/content/voices/ramayan-vanvas.seconds.json'
import type { CharacterCue, Story } from '@/components/book3d/story/types'
import { lakshmanRajkumar, lakshmanVan, ramRajkumar, ramVan, sumantra } from '@/components/ramayan/characters/costumes'
import { dashrath } from '@/components/ramayan/characters/dashrath'
import { kaikeyi } from '@/components/ramayan/characters/kaikeyi'
import { kaushalya } from '@/components/ramayan/characters/kaushalya'
import { sita } from '@/components/ramayan/characters/sita'
import { vashishtha } from '@/components/ramayan/characters/vashishtha'

/**
 * Ramayan, Ayodhya Kand: from the announcement of Ram's coronation to the
 * chariot leaving Ayodhya.
 *
 * The order of events follows Valmiki (Ayodhya Kanda, sargas 2–40); the
 * "Raghukul reet" chaupai is Dashrath's, from the Ramcharitmanas.
 * Dialogue is retold in Hinglish, not a word-for-word translation.
 *
 * Places: 'sabha' (throne at z = −6.6 on a 0.45 m dais), 'kaksh'
 * (Kaikeyi's chamber), 'nagar' (gate at z = −12, road toward +z).
 */

const DAIS = 0.45
const onThrone: Pick<CharacterCue, 'from' | 'y' | 'face'> = { from: [0, -6.5], y: DAIS, face: 0 }

/** standing on the chariot as it drives off; the numbers match RATH in world/ayodhya/Nagar.tsx */
const RIDE = { y: 0.78, glide: true, speed: 1.05, delay: 1.2 }
const riding = (x: number, z: number): Pick<CharacterCue, 'from' | 'path' | 'y' | 'glide' | 'speed' | 'delay'> => ({
  from: [x, -5 + z],
  path: [[x, 26 + z]],
  ...RIDE,
})

export const vanvas: Story = {
  title: 'Vanvas',
  subtitle: 'Ayodhya se vidaai · Ramayan, Ayodhya Kand',
  world: 'sabha',
  cast: { ram: ramRajkumar, lakshman: lakshmanRajkumar, ramVan, lakshmanVan, sita, dashrath, kaikeyi, kaushalya, vashishtha, sumantra },

  voice: { base: '/audio/ramayan-vanvas', seconds },

  cover: {
    stage: 'darbar',
    mood: 'utsav',
    camera: {
      type: 'keys',
      keys: [
        { t: 0, pos: [2.2, 2.0, 4.6], look: [0, 1.5, -4] },
        { t: 24, pos: [-1.6, 1.7, 2.2], look: [0, 1.5, -4] },
      ],
    },
    characters: {
      dashrath: { ...onThrone, pose: 'throne', expression: 'smile' },
      ram: { from: [0.55, -1.6], face: 0.05, pose: 'idle', expression: 'smile' },
      sita: { from: [-0.4, -1.5], face: 0.1, pose: 'poise', expression: 'smile' },
    },
  },

  pages: [
    {
      id: 'v1',
      chapter: 'Kal Rajtilak Hai',
      mood: 'utsav',
      stage: 'darbar',
      transition: 'cut',
      text:
        'Ayodhya ki raj sabha mein aaj utsav hai. Boodhe Raja Dashrath ne sabke saamne ghoshna ki: “Kal mere sabse bade putra, Ram, ka rajtilak hoga.” ' +
        'Guru Vashishtha ne haan mein sir hilaya, aur poori sabha jai-jaikar se goonj uthi.',
      characters: {
        dashrath: { ...onThrone, pose: 'throne', look: 'ram', expression: 'smile' },
        vashishtha: { from: [1.9, -5.2], y: DAIS, face: -0.35, look: 'ram', pose: 'bless', expression: 'smile' },
        ram: { from: [0, 2.6], path: [[0, -2.2]], speed: 1.15, delay: 0.6, face: 'dashrath', pose: 'namaste', expression: 'smile' },
        lakshman: { from: [-1.9, -2.6], face: 0.9, look: 'ram', pose: 'idle', expression: 'smile' },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [2.6, 2.6, 5.4], look: [0, 1.4, -5] },
          { t: 9, pos: [2.2, 2.0, 1.8], look: [-0.1, 1.2, -5] },
        ],
      },
    },

    {
      id: 'v2',
      chapter: 'Kop Bhavan',
      mood: 'diya',
      world: 'kaksh',
      transition: 'cut',
      text:
        'Par usi raat, dasi Manthara ne Rani Kaikeyi ke mann mein zeher ghol diya: “Ram raja bana, toh tumhare Bharat ka kya hoga?” ' +
        'Dashrath khushi se khabar sunane aaye… aur dekha ki gehne zameen par bikhre hain, aur Kaikeyi muh pher kar khadi hai.',
      characters: {
        kaikeyi: { from: [1.1, -1.3], face: 0.55, pose: 'aloof', expression: 'angry' },
        dashrath: { from: [-3.4, 1.8], path: [[-1.7, 0.2], [-0.5, -0.9]], speed: 0.85, delay: 1, face: 'kaikeyi', look: 'kaikeyi', pose: 'plead', expression: 'surprised' },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [2.9, 1.9, 4.6], look: [0, 1.25, -1.4] },
          { t: 11, pos: [1.7, 1.65, 2.6], look: [0.4, 1.35, -1.3] },
        ],
      },
    },

    {
      id: 'v3',
      chapter: 'Do Vardaan',
      mood: 'diya',
      world: 'kaksh',
      transition: 'cut',
      text:
        'Bahut pehle, ek yuddh mein Kaikeyi ne Dashrath ki jaan bachayi thi. Tab Raja ne do vardaan dene ka vachan diya tha. ' +
        'Kaikeyi ne kaha: “Maharaj, aaj woh dono vardaan mujhe chahiye.”',
      characters: {
        kaikeyi: { from: [0.75, -1], face: 'dashrath', look: 'dashrath', pose: 'poise', expression: 'neutral' },
        dashrath: { from: [-0.55, -0.8], face: 'kaikeyi', look: 'kaikeyi', pose: 'idle', expression: 'neutral' },
      },
      camera: {
        type: 'keys',
        portrait: 1.3,
        keys: [
          { t: 0, pos: [0.5, 1.75, 3.0], look: [0.1, 1.35, -1] },
          { t: 9, pos: [-0.5, 1.7, 1.75], look: [0.25, 1.4, -1] },
        ],
      },
      interaction: {
        id: 'do-vardaan',
        hint: 'Kaikeyi par tap karo, vardaan suno',
        anchor: { char: 'kaikeyi', offset: [0, 1.12, 0.24] },
        after: {
          text:
            '“Pehla: rajtilak Bharat ka ho. Doosra: Ram chaudah saal ke liye van jaaye.” ' +
            'Dashrath kaanp gaye. Par unhe apne kul ki reet yaad thi: “Raghukul reet sada chali aai, praan jaahun baru bachanu na jaai.” Praan chale jaayein, vachan nahi jaata.',
          characters: {
            kaikeyi: { pose: 'demand', expression: 'angry' },
            dashrath: { pose: 'grieve', look: 'down', expression: 'cry', path: [[-0.85, -0.7]], speed: 0.5, delay: 0.6, glide: true },
          },
          camera: {
            type: 'keys',
            portrait: 1.3,
            keys: [
              { t: 0, pos: [-1.1, 1.6, 1.5], look: [0.4, 1.4, -1] },
              { t: 6, pos: [1.2, 1.6, 0.8], look: [-0.95, 1.42, -0.72] },
            ],
          },
        },
      },
    },

    {
      id: 'v4',
      chapter: 'Ram Ka Uttar',
      mood: 'subah',
      stage: 'sannata',
      transition: 'cut',
      text:
        'Subah Ram ko bulaya gaya. Pita singhasan par toote hue baithe the, unke muh se bas ek shabd nikla: “Ram…” ' +
        'Tab Kaikeyi ne khud sab bata diya. Sabha mein sannata chha gaya. Sabki nazar Ram par thi.',
      characters: {
        dashrath: { ...onThrone, pose: 'slump', expression: 'cry' },
        kaikeyi: { from: [1.55, -5.3], y: DAIS, face: 'ram', look: 'ram', pose: 'demand', expression: 'neutral' },
        ram: { from: [-0.35, -2.4], face: 'dashrath', look: 'dashrath', pose: 'idle', expression: 'neutral' },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [-2.8, 2.7, 2.8], look: [0.3, 1.0, -4.6] },
          { t: 10, pos: [-2.5, 2.4, 1.5], look: [0.3, 1.05, -4.6] },
        ],
      },
      interaction: {
        id: 'ram-uttar',
        hint: 'Ram par tap karo, unka uttar suno',
        anchor: { char: 'ram', offset: [0.1, 1.35, -0.3] },
        after: {
          text:
            'Ram ke chehre par na gussa tha, na dukh. Haath jod kar bole: “Bas itni si baat, Maa? Pita ka vachan mere liye raj se bada hai. ' +
            'Bharat raja bane. Main aaj hi van jaata hoon.”',
          characters: { ram: { pose: 'namaste', expression: 'smile', face: 'kaikeyi', look: null }, kaikeyi: { pose: 'poise', expression: 'surprised' } },
          camera: {
            type: 'keys',
            cut: true,
            keys: [
              { t: 0, pos: [1.7, 2.15, -4.6], look: [-0.35, 1.5, -2.4] },
              { t: 9, pos: [0.75, 1.75, -3.75], look: [-0.35, 1.58, -2.4] },
            ],
          },
        },
      },
    },

    {
      id: 'v5',
      chapter: 'Maa Ka Aashirwad',
      mood: 'subah',
      transition: 'cut',
      text:
        'Maa Kaushalya bete ke rajtilak ke liye pooja kar rahi thin. Ram ne unhe van ki baat batayi. Maa toot gayi: ' +
        '“Tujhe jaane kaise doon, beta?” Ram unke saamne ghutnon par baith gaye.',
      characters: {
        kaushalya: { from: [-0.55, -1.6], face: 'ram', look: 'down', pose: 'weep', expression: 'cry' },
        ram: { from: [0.4, -1.45], face: 'kaushalya', pose: 'kneel', look: 'up', expression: 'neutral' },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [0.9, 1.7, 2.9], look: [-0.1, 0.85, -1.5] },
          { t: 10, pos: [0.3, 1.45, 1.9], look: [-0.1, 0.88, -1.5] },
        ],
      },
      interaction: {
        id: 'aashirwad',
        hint: 'Maa ke haath par tap karo 🙏',
        anchor: { char: 'kaushalya', offset: [0, 1.15, 0.3] },
        after: {
          text: 'Kaanpta haath Ram ke sir par aaya. “Jaa, Ram. Jis dharm ko tu nibha raha hai, wahi dharm teri raksha kare.”',
          characters: { kaushalya: { pose: 'bless', expression: 'sad' }, ram: { look: null, expression: 'smile' } },
        },
      },
    },

    {
      id: 'v6',
      chapter: 'Lakshman Ka Krodh',
      mood: 'udaas',
      transition: 'cut',
      text:
        'Lakshman ki aankhein laal thin: “Bhaiya, yeh anyay hai! Aap kahein toh main akela sabse lad jaoon!” ' +
        'Ram ne chhote bhai ke kandhe par haath rakha: “Krodh nahi, Lakshman. Pita ki aagya hi dharm hai.” Lakshman ka sir jhuk gaya. “Toh main bhi saath chalunga.”',
      characters: {
        lakshman: { from: [-0.5, -1.2], face: 'ram', look: 'ram', pose: 'anger', expression: 'angry' },
        ram: { from: [1.7, -0.6], path: [[0.28, -1.15]], speed: 0.8, delay: 2.4, face: 'lakshman', look: 'lakshman', pose: 'comfort', expression: 'neutral' },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [0.7, 1.75, 1.6], look: [-0.25, 1.5, -1.2] },
          { t: 9, pos: [0.15, 1.7, 1.25], look: [-0.1, 1.48, -1.2] },
        ],
      },
    },

    {
      id: 'v7',
      chapter: 'Jahan Ram, Wahin Ayodhya',
      mood: 'udaas',
      transition: 'cut',
      text:
        'Ram ne Sita ko samjhaya: “Van mein kaante hain, jaanwar hain. Tum yahin raho.” ' +
        'Sita ne unki aankhon mein dekha.',
      characters: {
        sita: { from: [-0.45, -1.2], face: 'ram', look: 'ram', pose: 'poise', expression: 'sad' },
        ram: { from: [0.45, -1.1], face: 'sita', look: 'sita', pose: 'plead', expression: 'sad' },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [0.2, 1.65, 2.0], look: [0, 1.35, -1.2] },
          { t: 9, pos: [0.35, 1.6, 0.95], look: [-0.05, 1.42, -1.2] },
        ],
      },
      interaction: {
        id: 'sita-uttar',
        hint: 'Sita par tap karo, unka uttar suno',
        anchor: { char: 'sita', offset: [0, 1.12, 0.26] },
        after: {
          text: '“Aap van jaayenge, toh main aapke aage-aage chalungi, raste ke kaante hataate hue. Mahal nahi, aapka saath mera ghar hai.” Ram ke paas ab koi jawab nahi tha.',
          characters: { sita: { pose: 'namaste', expression: 'smile' }, ram: { pose: 'idle', expression: 'smile' } },
          camera: {
            type: 'keys',
            keys: [
              { t: 0, pos: [0.75, 1.6, 0.4], look: [-0.3, 1.45, -1.2] },
              { t: 8, pos: [0.5, 1.55, 0.05], look: [-0.32, 1.48, -1.2] },
            ],
          },
        },
      },
    },

    {
      id: 'v8',
      chapter: 'Valkal',
      mood: 'udaas',
      stage: 'sannata',
      transition: 'cut',
      text:
        'Mukut utar gaya, resham utar gaya. Ram aur Lakshman ne ped ki chhaal ke vastra, valkal, pehen liye. ' +
        'Teeno aakhri baar pita ke saamne aaye. Dashrath ne uthna chaha, par pairon ne saath nahi diya.',
      characters: {
        dashrath: { ...onThrone, pose: 'slump', expression: 'cry' },
        ramVan: { from: [0, 1.2], path: [[0, -2.7]], speed: 0.9, delay: 0.5, face: 'dashrath', pose: 'namaste', expression: 'neutral' },
        lakshmanVan: { from: [1.05, 1.8], path: [[1.05, -2.3]], speed: 0.9, delay: 0.7, face: 'dashrath', pose: 'namaste', expression: 'sad' },
        sita: { from: [-1, 1.8], path: [[-1, -2.3]], speed: 0.9, delay: 0.7, face: 'dashrath', pose: 'namaste', expression: 'sad' },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [-0.6, 2.0, -5.6], look: [0, 1.4, 1] },
          { t: 6, pos: [-1.6, 2.1, -5.9], look: [0.05, 1.5, -2.4] },
          { t: 13, pos: [-2.4, 2.1, -5.4], look: [0.1, 1.45, -2.6] },
        ],
      },
    },

    {
      id: 'v9',
      chapter: 'Rath Chal Pada',
      mood: 'godhuli',
      world: 'nagar',
      stage: 'chalo',
      transition: 'cut',
      text:
        'Mantri Sumantra ka rath nagar dwar se nikla. Sadak ke dono taraf poori Ayodhya khadi thi. Kisi ne awaaz di: ' +
        '“Rath dheere chalao! Humein Ram ka chehra jee bhar kar dekh lene do.”',
      characters: {
        ramVan: { ...riding(-0.22, 0.12), face: 0, pose: 'namaste', expression: 'smile' },
        lakshmanVan: { ...riding(0.48, -0.5), face: 0, pose: 'idle', expression: 'neutral' },
        sumantra: { ...riding(0.42, 0.66), face: 0, pose: 'plead', expression: 'sad' },
        sita: { ...riding(-0.55, -0.55), face: 0, pose: 'poise', look: 'down', expression: 'sad' },
      },
      camera: { type: 'follow', targets: ['ramVan'], offset: [-2.5, 1.3, 4.9], lookHeight: 1.05 },
    },

    {
      id: 'v10',
      chapter: 'Chaudah Saal',
      mood: 'godhuli',
      world: 'nagar',
      stage: 'chalo-aage',
      transition: 'cut',
      text:
        'Raja Dashrath nange pair peeche daude: “Ram! Rath roko!” Par rath door hota gaya, aur dhool ke baadal mein kho gaya. ' +
        'Ram ne raj khoya, par vachan nahi. Chaudah saal ka safar shuru ho chuka tha.',
      characters: {
        ramVan: { ...riding(-0.22, 0.12), face: 0, pose: 'idle', expression: 'neutral' },
        lakshmanVan: { ...riding(0.48, -0.5), face: 0, pose: 'idle', expression: 'neutral' },
        sumantra: { ...riding(0.42, 0.66), face: 0, pose: 'plead', expression: 'sad' },
        sita: { ...riding(-0.55, -0.55), face: 0, pose: 'poise', expression: 'sad' },
        dashrath: { from: [0.3, -10.4], path: [[0.3, -6.4]], speed: 0.95, delay: 1.2, face: 0, look: 'ramVan', pose: 'plead', expression: 'cry' },
        kaushalya: { from: [-0.9, -10.6], path: [[-0.8, -8]], speed: 0.6, delay: 1.6, face: 0, pose: 'weep', expression: 'cry' },
      },
      camera: {
        type: 'keys',
        keys: [
          { t: 0, pos: [2.5, 1.7, -4.4], look: [-0.1, 1.35, -9.6] },
          { t: 5, pos: [2.4, 1.6, -4.0], look: [0.1, 1.35, -7.4] },
          { t: 13, pos: [1.9, 2.6, -11.2], look: [0, 1.5, 4] },
          { t: 24, pos: [1.2, 5.2, -13.5], look: [0, 1.5, 12] },
        ],
      },
    },
  ],
}
