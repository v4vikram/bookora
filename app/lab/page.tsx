import type { Metadata } from 'next'
import Link from 'next/link'
import { characters } from '@/components/ramayan/characters'

export const metadata: Metadata = {
  title: 'Characters · lab',
  robots: { index: false, follow: false },
}

/** internal list of every character spec, for look-dev and review */
export default function LabIndex() {
  return (
    <main className="lab-list">
      <Link href="/" className="lab-back">‹ Kathalok</Link>
      <h1>Ramayan characters</h1>
      <p>Har character ek config file hai: <code>components/ramayan/characters/</code></p>
      <ul>
        {characters.map((c) => (
          <li key={c.id}>
            <Link href={`/lab/${c.id}`}>
              <strong>{c.name}</strong>
              {c.note && <span>{c.note}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
