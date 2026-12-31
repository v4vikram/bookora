import { useEffect, useRef, useState, type ReactNode } from 'react'

/** reveals text letter by letter, in `seconds` (the voice's length) or at a fixed pace; tap to finish instantly */
function useTypewriter(text: string, seconds: number | undefined, startDelay: number) {
  const [n, setN] = useState(0)
  const speed = useRef(44)
  useEffect(() => {
    speed.current = seconds ? Math.max(8, text.length / seconds) : 44
  }, [text, seconds])
  useEffect(() => {
    setN(0)
    let raf = 0
    let chars = 0
    let last = performance.now() + startDelay
    const tick = (now: number) => {
      if (now > last) {
        chars += ((now - last) / 1000) * speed.current
        last = now
      }
      setN((shown) => Math.max(shown, Math.min(text.length, Math.floor(chars))))
      if (chars < text.length) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [text, startDelay])
  return { shown: text.slice(0, n), done: n >= text.length, finish: () => setN(text.length) }
}

interface Props {
  pageNumber: number
  total: number
  chapter: string
  text: string
  afterText?: string
  hint?: string
  hidden: boolean
  /** open or close the text drawer */
  onToggle: () => void
  textDelay: number
  /** voice lengths, so the text appears as it is spoken */
  textSeconds?: number
  afterSeconds?: number
  isLast: boolean
  showDragHint: boolean
  onPrev: () => void
  onNext: () => void
  onJump: (i: number) => void
  onRestart: () => void
  endExtra?: ReactNode
}

export function BookPanel(p: Props) {
  const main = useTypewriter(p.text, p.textSeconds, p.textDelay)
  const after = useTypewriter(p.afterText ?? '', p.afterSeconds, 250)
  const [dragHint, setDragHint] = useState(p.showDragHint)

  useEffect(() => {
    if (!dragHint) return
    const id = window.setTimeout(() => setDragHint(false), 6500)
    return () => window.clearTimeout(id)
  }, [dragHint])

  const finishAll = () => {
    main.finish()
    after.finish()
  }
  const label = String(p.pageNumber).padStart(2, '0')
  const showEnd = p.isLast && main.done

  return (
    <>
      {dragHint && <div className="drag-hint"><span className="hint-touch">☝ Upar swipe = agla page · side mein drag = ghoom ke dekho</span><span className="hint-mouse">✋ Drag karke aas-paas dekho · scroll se zoom · ← → se page</span></div>}

      {p.hidden && (
        <div className="drawer-closed">
          <button onClick={p.onPrev} disabled={p.pageNumber === 1} aria-label="Pichla page">
            ‹
          </button>
          <button className="drawer-handle drawer-open" onClick={p.onToggle} aria-expanded={false}>
            <span className="chev" /> Text
          </button>
          <button onClick={p.onNext} disabled={p.isLast} aria-label="Agla page">
            ›
          </button>
        </div>
      )}
      <section className={`panel ${p.hidden ? 'panel-hidden' : ''}`} aria-live="polite" inert={p.hidden}>
        <button className="drawer-handle drawer-close" onClick={p.onToggle} aria-expanded aria-label="Text chhupao">
          <span className="chev down" />
        </button>
        <header className="panel-head">
          <span className="chapter">
            Page {label} · {p.chapter}
          </span>
          <span className="dots" role="tablist">
            {Array.from({ length: p.total }, (_, i) => (
              <button
                key={i}
                className={`dot ${i === p.pageNumber - 1 ? 'active' : ''}`}
                aria-label={`Page ${i + 1}`}
                onClick={() => p.onJump(i)}
              />
            ))}
          </span>
        </header>

        <div className="story-text" onClick={finishAll}>
          <p>
            {main.shown}
            {!main.done && <span className="caret" />}
          </p>
          {p.afterText && (
            <p className="after">
              {after.shown}
              {!after.done && <span className="caret" />}
            </p>
          )}
        </div>

        {p.hint && main.done && <div className="hint">✨ {p.hint}</div>}

        <footer className="panel-foot">
          <button className="nav-btn" onClick={p.onPrev} disabled={p.pageNumber === 1} aria-label="Pichla page">
            ‹ Pichla
          </button>
          {showEnd ? (
            <div className="the-end">
              <span>— Samaapt —</span>
              <button className="nav-btn" onClick={p.onRestart}>
                Phir se ↺
              </button>
              {p.endExtra}
            </div>
          ) : (
            <button className="nav-btn primary" onClick={p.onNext} disabled={p.isLast} aria-label="Agla page">
              Agla ›
            </button>
          )}
        </footer>
      </section>
    </>
  )
}
