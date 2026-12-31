'use client'

import dynamic from 'next/dynamic'

// three.js only loads on the lab pages
const CharacterViewer = dynamic(() => import('./CharacterViewer'), {
  ssr: false,
  loading: () => (
    <div className="book-loading" role="status">
      <span className="spinner" aria-hidden="true" />
      Character load ho raha hai…
    </div>
  ),
})

export function CharacterLab({ id }: { id: string }) {
  return <CharacterViewer id={id} />
}
