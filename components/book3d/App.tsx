'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type TouchEvent } from 'react'
import { Canvas } from '@react-three/fiber'
import type { Story } from './story/types'
import { Scene, resolveDirection } from './engine/Scene'
import { quality, runtime } from './engine/runtime'
import type { NavState } from './characters/Character'
import { ambient } from './audio/ambient'
import { narrator } from './audio/narrator'
import { BookPanel } from './ui/BookPanel'
import { Cover } from './ui/Cover'
import { LetterModal } from './ui/LetterModal'
import { TopBar } from './ui/TopBar'

const FADE_MS = 600
/** the page's text and voice start this long after it appears */
const TEXT_DELAY = 700

interface Props {
  story: Story
  backHref: string
  /** page to open on "Kitaab kholo" (resume) */
  startPage?: number
  /** called whenever the reader lands on a page */
  onPage?: (index: number, total: number) => void
  /** shown on the last page, next to "Phir se padho" */
  endExtra?: ReactNode
}

/** a vertical flick of at least this many px turns the page */
const SWIPE_PX = 60

export default function App({ story, backHref, startPage = 0, onPage, endExtra }: Props) {
  const [started, setStarted] = useState(false)
  const [index, setIndex] = useState(0)
  const [nav, setNav] = useState<NavState>({ nonce: 0, cut: true })
  const [interacted, setInteracted] = useState<Record<string, boolean>>({})
  const [fading, setFading] = useState(false)
  const [letterOpen, setLetterOpen] = useState(false)
  const [muted, setMuted] = useState(false)
  const [textHidden, setTextHidden] = useState(false)
  const busy = useRef(false)

  const page = story.pages[index]
  const done = !!interacted[page.id]

  // a long answer makes the text panel taller
  const tall = done && (page.interaction?.after.text?.length ?? 0) > 130

  const direction = useMemo(
    () =>
      started
        ? resolveDirection(
            { world: page.world ?? story.world, stage: page.stage, mood: page.mood, camera: page.camera, characters: page.characters, interaction: page.interaction },
            done,
          )
        : resolveDirection({ ...story.cover, world: story.cover.world ?? story.world }, false),
    [started, page, done, story],
  )

  /** fade to black, swap, fade back in */
  const withFade = useCallback((apply: () => void) => {
    busy.current = true
    setFading(true)
    window.setTimeout(() => {
      apply()
      // a new page may build new characters and a new place: stay dark until it has been drawn
      requestAnimationFrame(() =>
        requestAnimationFrame(() =>
          window.setTimeout(() => {
            setFading(false)
            busy.current = false
          }, 120),
        ),
      )
    }, FADE_MS)
  }, [])

  const goTo = useCallback(
    (next: number) => {
      if (busy.current || next < 0 || next >= story.pages.length || (started && next === index)) return
      setLetterOpen(false)
      const cut = !started || next !== index + 1 || story.pages[next].transition === 'cut'
      const apply = () => {
        setStarted(true)
        setIndex(next)
        setNav((n) => ({ nonce: n.nonce + 1, cut }))
      }
      if (cut) withFade(apply)
      else apply()
    },
    [index, started, withFade, story],
  )

  const openBook = () => {
    narrator.unlock()
    ambient.start()
    ambient.setMuted(muted)
    goTo(Math.min(Math.max(0, startPage), story.pages.length - 1))
  }

  const restart = () => {
    withFade(() => {
      setInteracted({})
      setStarted(false)
      setIndex(0)
      setNav((n) => ({ nonce: n.nonce + 1, cut: true }))
    })
  }

  const interact = useCallback(() => {
    if (!page.interaction || interacted[page.id]) return
    setInteracted((s) => ({ ...s, [page.id]: true }))
    if (page.interaction.after.letter) window.setTimeout(() => setLetterOpen(true), 1100)
  }, [page, interacted])

  // keyboard: ← → and space
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // a focused button already reacts to Space/Enter natively — don't handle it twice
      if ((e.key === ' ' || e.key === 'Enter') && e.target instanceof HTMLButtonElement) return
      if (!started) {
        if (e.key === 'Enter' || e.key === ' ') openBook()
        return
      }
      if (letterOpen) {
        if (e.key === 'Escape' || e.key === 'Enter') setLetterOpen(false)
        return
      }
      if (e.key === 'ArrowRight' || e.key === ' ') goTo(index + 1)
      if (e.key === 'ArrowLeft') goTo(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    ambient.setMuted(muted)
    narrator.setMuted(muted)
  }, [muted])

  // voice-over: the page's clip, then the answer's clip after the tap
  const clip = done ? `${page.id}-after` : page.id
  const clipSeconds = (id: string) => story.voice?.seconds[id]
  const hasClip = started && !!clipSeconds(clip)
  useEffect(() => {
    if (!hasClip) return
    narrator.play(`${story.voice!.base}/${clip}.mp3`, done ? 250 : TEXT_DELAY)
    return () => narrator.stop()
    // nav.nonce: play again when the reader comes back to a page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasClip, clip, nav.nonce, story])
  useEffect(() => {
    const onVisibility = () => narrator.setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  // leaving the page must stop the music and the voice
  useEffect(
    () => () => {
      narrator.stop()
      ambient.stop()
    },
    [],
  )

  useEffect(() => {
    if (started) onPage?.(index, story.pages.length)
  }, [started, index, onPage, story])

  // reels-style: flick up = next page, flick down = previous.
  // Sideways drags stay free for looking around the scene.
  const touch = useRef<{ x: number; y: number; t: number } | null>(null)
  const onTouchStart = (e: TouchEvent) => {
    const p = e.touches[0]
    touch.current = e.touches.length === 1 ? { x: p.clientX, y: p.clientY, t: performance.now() } : null
  }
  const onTouchEnd = (e: TouchEvent) => {
    const s = touch.current
    touch.current = null
    if (!s || !started || letterOpen) return
    const p = e.changedTouches[0]
    // a drag on the drawer handle opens or closes the text instead of turning the page
    if ((e.target as HTMLElement).closest?.('.drawer-handle')) {
      if (Math.abs(p.clientY - s.y) > 24) setTextHidden(p.clientY > s.y)
      return
    }
    const dx = p.clientX - s.x
    const dy = p.clientY - s.y
    const quick = performance.now() - s.t < 700
    if (!quick || Math.abs(dy) < SWIPE_PX || Math.abs(dy) < Math.abs(dx) * 1.4) return
    // let the text box scroll if its text is longer than the box
    const scroller = (e.target as HTMLElement).closest?.('.story-text') as HTMLElement | null
    if (scroller && scroller.scrollHeight > scroller.clientHeight + 2) return
    goTo(index + (dy < 0 ? 1 : -1))
  }

  return (
    <div className="app" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <Canvas
        className="stage"
        shadows={quality.shadows}
        dpr={quality.lowres ? 0.6 : [1, runtime.lowPower ? 1.5 : 2]}
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        camera={{ fov: 42, near: 0.1, far: 1000, position: [10, 9, 20] }}
      >
        <Suspense fallback={null}>
          <Scene direction={direction} cast={story.cast} nav={nav} onInteract={interact} frameShift={started && !textHidden ? (runtime.lowPower ? 0.2 : 0.16) + (tall ? 0.06 : 0) : 0} />
        </Suspense>
      </Canvas>

      <TopBar
        backHref={backHref}
        title={story.title}
        visible={started}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        textHidden={textHidden}
        onToggleText={() => setTextHidden((h) => !h)}
      />

      {!started && <Cover title={story.title} subtitle={story.subtitle} resumePage={startPage > 0 ? startPage + 1 : undefined} onOpen={openBook} />}

      {started && (
        <BookPanel
          key={page.id}
          pageNumber={index + 1}
          total={story.pages.length}
          chapter={page.chapter}
          text={page.text}
          afterText={done ? page.interaction?.after.text : undefined}
          hint={page.interaction && !done ? page.interaction.hint : undefined}
          hidden={textHidden}
          onToggle={() => setTextHidden((h) => !h)}
          textDelay={TEXT_DELAY}
          textSeconds={muted ? undefined : clipSeconds(page.id)}
          afterSeconds={muted ? undefined : clipSeconds(`${page.id}-after`)}
          isLast={index === story.pages.length - 1}
          onPrev={() => goTo(index - 1)}
          onNext={() => goTo(index + 1)}
          onJump={goTo}
          onRestart={restart}
          showDragHint={index === 0}
          endExtra={endExtra}
        />
      )}

      {letterOpen && story.letter && <LetterModal letter={story.letter} onClose={() => setLetterOpen(false)} />}

      <div className={`fade ${fading ? 'on' : ''}`} />
    </div>
  )
}
