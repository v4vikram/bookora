import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { hand, sans, serif } from '@/lib/fonts'
import './globals.css'

// Vercel sets these at build time; locally we fall back to localhost.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL
const siteUrl = host ? `https://${host}` : 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Kathalok · 3D kahaniyan', template: '%s · Kathalok' },
  description: 'Kahaniyan jo aankhon ke saamne chalti hain. Phone par padho, scene mein tap karo.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#1a1430',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="hi-Latn" className={`${serif.variable} ${sans.variable} ${hand.variable}`}>
      <body>{children}</body>
    </html>
  )
}
