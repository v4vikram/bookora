import type { Story } from '../story/types'

export function LetterModal({ letter, onClose }: { letter: NonNullable<Story['letter']>; onClose: () => void }) {
  return (
    <div className="letter-backdrop" onClick={onClose}>
      <article className="letter" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Aarav ka khat">
        <p className="letter-greeting">{letter.greeting}</p>
        {letter.body.map((line, i) => (
          <p key={i} style={{ animationDelay: `${0.4 + i * 0.9}s` }}>
            {line}
          </p>
        ))}
        <p className="letter-sign" style={{ animationDelay: `${0.4 + letter.body.length * 0.9}s` }}>
          {letter.signature}
        </p>
        <button className="nav-btn primary" onClick={onClose}>
          Khat band karo
        </button>
      </article>
    </div>
  )
}
