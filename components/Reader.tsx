'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useCallback, useState } from 'react'
import { getBook } from '@/content/books'
import { getProgress, savePage } from '@/lib/progress'
import './book3d/styles.css'

// three.js is heavy: it downloads only when someone opens a book, never on the home page
const App = dynamic(() => import('./book3d/App'), {
  ssr: false,
  loading: () => (
    <div className="book-loading" role="status">
      <span className="spinner" aria-hidden="true" />
      Kahani khul rahi hai…
    </div>
  ),
})

export function Reader({ slug }: { slug: string }) {
  const book = getBook(slug)!
  // resume where the reader left off, unless they had finished
  const [startPage] = useState(() => {
    const p = typeof window === 'undefined' ? undefined : getProgress(slug)
    return p && !p.done ? p.page : 0
  })
  const onPage = useCallback((i: number, total: number) => savePage(slug, i, total), [slug])

  return (
    <div className="book3d">
      <App
        story={book.story}
        backHref="/"
        startPage={startPage}
        onPage={onPage}
        endExtra={
          <Link href="/" className="nav-btn primary">
            Aur kahaniyan
          </Link>
        }
      />
    </div>
  )
}
