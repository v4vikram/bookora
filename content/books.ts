import type { Story } from '@/components/book3d/story/types'
import { baarishKeBaad } from './stories/baarish-ke-baad'
import { vanvas } from './stories/vanvas'

/**
 * Everything the website lists. To add a story:
 *  1. write content/stories/<slug>.ts (same format as baarish-ke-baad.ts)
 *  2. add a cover image to public/covers/<slug>.jpg
 *  3. add one entry below
 */
export const categories = [
  { slug: 'ramayan', name: 'Ramayan', emoji: '🏹' },
  { slug: 'love', name: 'Love', emoji: '❤️' },
] as const

export type CategorySlug = (typeof categories)[number]['slug']

export interface Book {
  slug: string
  category: CategorySlug
  title: string
  tagline: string
  summary: string
  cover: string
  minutes: number
  /** newest first on the home page */
  added: string
  story: Story
}

export const books: Book[] = [
  {
    slug: 'ramayan-vanvas',
    category: 'ramayan',
    title: 'Vanvas: Ayodhya se Vidaai',
    tagline: 'Ek vachan, chaudah saal.',
    summary: 'Kal Ram ka rajtilak hona tha. Ek raat mein sab badal gaya. Valmiki Ramayan aur Ramcharitmanas ke Ayodhya Kand se.',
    cover: '/covers/ramayan-vanvas.jpg',
    minutes: 6,
    added: '2026-12-31',
    story: vanvas,
  },
  {
    slug: 'baarish-ke-baad',
    category: 'love',
    title: 'Baarish Ke Baad',
    tagline: 'Ek chhatri, do log.',
    summary: 'Bus stop par do ajnabi, aur achanak aayi baarish. Chhatri kholo, phool do, aur ek khat padho.',
    cover: '/covers/baarish-ke-baad.jpg',
    minutes: 4,
    added: '2026-12-30',
    story: baarishKeBaad,
  },
]

export const getBook = (slug: string) => books.find((b) => b.slug === slug)
