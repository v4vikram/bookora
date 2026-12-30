export function Cover({ title, subtitle, resumePage, onOpen }: { title: string; subtitle: string; resumePage?: number; onOpen: () => void }) {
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
        <p className="cover-tip">🎧 Headphones ke saath behtar</p>
      </div>
    </div>
  )
}
