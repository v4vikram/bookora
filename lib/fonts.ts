import { Cormorant_Garamond, Dancing_Script, Inter } from 'next/font/google'

// the same three faces the 3D book uses, so the site and the reader feel like one product
export const serif = Cormorant_Garamond({ weight: ['500', '600', '700'], style: ['normal', 'italic'], subsets: ['latin'], variable: '--font-cormorant' })
export const sans = Inter({ subsets: ['latin'], variable: '--font-body' })
export const hand = Dancing_Script({ subsets: ['latin'], variable: '--font-dancing', preload: false })
