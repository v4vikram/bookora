import type { CSSProperties, ReactNode } from 'react'
import { CLOTHS, css, HAIR, SKINS, type Avatar } from './avatar'

interface Props {
  avatar: Avatar
  onChange: (a: Avatar) => void
  /** what the button at the end says */
  doneLabel: string
  onDone: () => void
}

/** choose who you are in the story; the avatar behind the panel changes as you pick */
export function AvatarPicker({ avatar, onChange, doneLabel, onDone }: Props) {
  const set = (change: Partial<Avatar>) => onChange({ ...avatar, ...change })
  return (
    <section className="picker" aria-label="Apna avatar banao">
      <h2>Apna avatar banao</h2>
      <Row label="Tum">
        <Choice on={avatar.form === 'male'} onClick={() => set({ form: 'male' })}>
          Purush
        </Choice>
        <Choice on={avatar.form === 'female'} onClick={() => set({ form: 'female' })}>
          Stree
        </Choice>
      </Row>
      <Row label="Rang">
        {SKINS.map((c, i) => (
          <Choice key={c} swatch={c} on={avatar.skin === i} onClick={() => set({ skin: i })} name={`Rang ${i + 1}`} />
        ))}
      </Row>
      <Row label="Baal">
        {HAIR[avatar.form].map((name, i) => (
          <Choice key={name} on={avatar.hair === i} onClick={() => set({ hair: i })}>
            {name}
          </Choice>
        ))}
      </Row>
      <Row label="Kapde">
        {CLOTHS.map(([main, second], i) => (
          <Choice key={i} swatch={`linear-gradient(135deg, ${css(main)} 62%, ${css(second)} 62%)`} on={avatar.cloth === i} onClick={() => set({ cloth: i })} name={`Kapde ${i + 1}`} />
        ))}
      </Row>
      <button className="open-btn" onClick={onDone}>
        {doneLabel}
      </button>
    </section>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="picker-row" role="group" aria-label={label}>
      <span>{label}</span>
      <div>{children}</div>
    </div>
  )
}

function Choice({ on, onClick, swatch, name, children }: { on: boolean; onClick: () => void; swatch?: string; name?: string; children?: ReactNode }) {
  return (
    <button
      className={swatch ? 'swatch' : 'choice'}
      style={swatch ? ({ background: swatch } as CSSProperties) : undefined}
      aria-pressed={on}
      aria-label={name}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
