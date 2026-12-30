'use client'

import Image from 'next/image'
import Link from 'next/link'
import type { Book } from '@/content/books'
import { useProgress } from '@/lib/progress'

/** The whole card opens the book; the button text says what will happen. */
export function BookCard({ book, priority = false }: { book: Book; priority?: boolean }) {
  const p = useProgress()[book.slug]
  const pages = book.story.pages.length
  const reading = p && !p.done && p.page > 0
  const cta = reading ? `Page ${p.page + 1} se aage padho` : p?.done ? 'Phir se padho' : 'Padhna shuru karo'

  return (
    <article className="book">
      <Link href={`/read/${book.slug}`} className="book-link" aria-label={`${book.title}: ${cta}`}>
        <span className="book-cover">
          <Image src={book.cover} alt="" fill sizes="(max-width: 700px) 100vw, 340px" preload={priority} />
          <span className="badge">3D</span>
        </span>
        <span className="book-text">
          <span className="book-title">{book.title}</span>
          <span className="book-tag">{book.tagline}</span>
          <span className="book-sum">{book.summary}</span>
          <span className="book-meta">
            {pages} page · {book.minutes} min
            {p?.done && <b className="read"> · Padh li ✓</b>}
          </span>
          {reading && (
            <span className="meter" aria-hidden="true">
              <i style={{ width: `${((p.page + 1) / pages) * 100}%` }} />
            </span>
          )}
          <span className="cta">{cta} →</span>
        </span>
      </Link>
    </article>
  )
}
