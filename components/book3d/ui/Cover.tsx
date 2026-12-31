interface Props {
  title: string
  subtitle: string
  resumePage?: number
  onOpen: () => void
  /** walk into the story instead of watching it; undefined = this story has no walkable world */
  onEnter?: () => void
}

export function Cover({ title, subtitle, resumePage, onOpen, onEnter }: Props) {
  return (
    <div className="cover">
      <div className="cover-card">
        <div className="cover-kicker">Ek Interactive 3D Kitaab</div>
        <h1>{title}</h1>
        <p className="cover-sub">{subtitle}</p>
        <div className="cover-rule" />
        <button className="open-btn" onClick={onOpen} autoFocus>
          {resumePage ? `Page ${resumePage} se aage padho` : 'Kitaab kholo'}
        </button>
        {onEnter && (
          <button className="enter-btn" onClick={onEnter}>
            🚶 Kahani mein utro
            <small>apna avatar banao, Ayodhya mein ghoomo</small>
          </button>
        )}
        <p className="cover-tip">🎧 Headphones ke saath behtar</p>
      </div>
    </div>
  )
}
