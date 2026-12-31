import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { useSpokenLine } from '../audio/useSpokenLine'
import { splitLines, type SpokenLine } from '../story/lines'
import { input, isWalkKey, resetInput, scene } from './input'
import type { Ride } from './Visitor'

interface Props {
  pageNumber: number
  total: number
  chapter: string
  /** the text of the clip being played, and when its lines start */
  text: string
  spoken?: SpokenLine[]
  /** what the reader can still do on this page (the story's own tap) */
  hint?: string
  onInteract: () => void
  /** the chariot is on stage and may be ridden */
  canRide: boolean
  ride: Ride
  /** explain the controls */
  showHelp: boolean
  onPrev: () => void
  onNext: () => void
  /** lost: back to the scene */
  onHome: () => void
}

/** everything on top of the picture while the reader walks around in the story */
export function ExploreHud(p: Props) {
  const lines = useMemo(() => splitLines(p.text), [p.text])
  const now = useSpokenLine(p.spoken)
  // the story waits for a tap: remind the reader once the voice is done
  const [heard, setHeard] = useState(false)
  useEffect(() => setHeard(false), [p.text])
  useEffect(() => {
    if (now >= 0) setHeard(true)
  }, [now])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (isWalkKey(e.code)) {
        input.keys.add(e.code)
        e.preventDefault()
      } else if (e.repeat) return
      else if (e.code === 'KeyE') input.ride = true
      else if (e.code === 'KeyN') input.greet = true
    }
    const up = (e: KeyboardEvent) => input.keys.delete(e.code)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    // a key released in another window would otherwise stay pressed
    window.addEventListener('blur', resetInput)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', resetInput)
      resetInput()
    }
  }, [])

  const line = now >= 0 ? lines[now] : undefined
  const who = p.spoken?.[now]?.who
  return (
    <div className="hud">
      <div className="hud-top">
        <nav className="hud-pages" aria-label="Kahani ke page">
          <button onClick={p.onPrev} disabled={p.pageNumber === 1} aria-label="Pichla page">
            ‹
          </button>
          <span>
            {p.pageNumber}/{p.total} · {p.chapter}
          </span>
          <button onClick={p.onNext} disabled={p.pageNumber === p.total} aria-label="Agla page">
            ›
          </button>
        </nav>
        <Compass onHome={p.onHome} />
        {p.ride === 'arrived' ? (
          <div className="hud-note">🌊 Tamasa nadi aa gayi. Utar kar ghoomo, ya agla page kholo.</div>
        ) : p.canRide && !p.ride ? (
          <div className="hud-note">🐎 Rath tumhare liye ruka hai. Paas jao aur Ram ke saath chadho.</div>
        ) : null}
        {p.showHelp && (
          <div className="hud-note">
            <span className="hint-touch">🕹 Gola ghumao = chalo · screen par ungli chalao = aas-paas dekho · 🙏 = namaste</span>
            <span className="hint-mouse">W A S D ya ← ↑ ↓ → = chalo · Shift = daudo · mouse drag = dekho · N = namaste · E = rath</span>
          </div>
        )}
      </div>

      <div className="hud-bottom">
        <Joystick />
        <div className="hud-middle">
          {p.hint && heard && now < 0 && (
            <button className="hud-hint" onClick={p.onInteract}>
              ✨ {p.hint}
            </button>
          )}
          {line && (
            <p className="subtitle" aria-live="polite">
              {who && who !== 'narrator' && <b>{who}</b>}
              {line}
            </p>
          )}
        </div>
        <div className="hud-actions">
          {p.ride && (
            <button className="hud-ride" onClick={() => (input.ride = true)}>
              {p.ride === 'near' ? '🐎 Rath par chadho' : 'Rath se utro'}
            </button>
          )}
          <button className="hud-round" onClick={() => (input.greet = true)} aria-label="Namaste karo" title="Namaste karo (N)">
            🙏
          </button>
        </div>
      </div>
    </div>
  )
}

/** metres from the scene before the way back is shown */
const FAR = 13

/** the reader has wandered off: which way the story is, how far, and a tap to be back */
function Compass({ onHome }: { onHome: () => void }) {
  const [metres, setMetres] = useState(0)
  const arrow = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const id = window.setInterval(() => {
      setMetres(Math.round(scene.metres))
      if (arrow.current) arrow.current.style.transform = `rotate(${-scene.left}rad)`
    }, 100)
    return () => window.clearInterval(id)
  }, [])
  if (metres < FAR) return null
  return (
    <button className="hud-home" onClick={onHome}>
      <span ref={arrow} aria-hidden="true">
        ▲
      </span>
      Kahani {metres} m · wapas chalo
    </button>
  )
}

/** how far the knob may travel, px */
const REACH = 44

function Joystick() {
  const knob = useRef<HTMLSpanElement>(null)
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const r = e.currentTarget.getBoundingClientRect()
    let x = (e.clientX - r.left - r.width / 2) / REACH
    let y = (e.clientY - r.top - r.height / 2) / REACH
    const length = Math.hypot(x, y)
    if (length > 1) {
      x /= length
      y /= length
    }
    input.stick.x = x
    input.stick.y = -y
    knob.current!.style.transform = `translate(${x * REACH}px, ${y * REACH}px)`
  }
  const end = () => {
    input.stick.x = input.stick.y = 0
    knob.current!.style.transform = ''
  }
  return (
    <div
      className="joystick"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        move(e)
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      aria-hidden="true"
    >
      <span ref={knob} />
    </div>
  )
}
