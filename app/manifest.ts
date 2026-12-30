import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kathalok',
    short_name: 'Kathalok',
    description: '3D kahaniyan, phone par.',
    start_url: '/',
    display: 'standalone',
    background_color: '#1a1430',
    theme_color: '#1a1430',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  }
}
