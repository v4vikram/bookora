'use client'

import { useState } from 'react'
import { books, categories, type CategorySlug } from '@/content/books'
import { BookCard } from './BookCard'

export function Library() {
  const [cat, setCat] = useState<CategorySlug>(categories[0].slug)
  const list = books.filter((b) => b.category === cat).sort((a, b) => b.added.localeCompare(a.added))
  return (
    <section className="library" aria-labelledby="lib-h">
      <h2 id="lib-h" className="sr">Kahaniyan</h2>
      <div className="cats" role="tablist" aria-label="Category">
        {categories.map((c) => (
          <button key={c.slug} role="tab" aria-selected={c.slug === cat} className="cat" onClick={() => setCat(c.slug)}>
            <span aria-hidden="true">{c.emoji}</span> {c.name}
            <small>{books.filter((b) => b.category === c.slug).length}</small>
          </button>
        ))}
      </div>
      <div className="books" role="tabpanel">
        {list.map((b, i) => (
          <BookCard key={b.slug} book={b} priority={i === 0} />
        ))}
      </div>
      <p className="soon">Nayi kahaniyan jald aa rahi hain.</p>
    </section>
  )
}
