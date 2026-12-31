'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type TouchEvent } from 'react'
import { Canvas } from '@react-three/fiber'
import type { Story } from './story/types'
import { canRide, Scene, resolveDirection } from './engine/Scene'
import { quality, runtime } from './engine/runtime'
import type { NavState } from './characters/Character'
import { AvatarPicker } from './explore/AvatarPicker'
import { avatarSpec, DEFAULT_AVATAR, loadAvatar, saveAvatar } from './explore/avatar'
import { ExploreHud } from './explore/ExploreHud'
import { input } from './explore/input'
import type { Ride } from './explore/Visitor'
import { MAPS } from './world/maps'
import { ambient } from './audio/ambient'
import { narrator } from './audio/narrator'
import { BookPanel } from './ui/BookPanel'
import { Cover } from './ui/Cover'
import { LetterModal } from './ui/LetterModal'
import { TopBar } from './ui/TopBar'

const FADE_MS = 600
/** the page's voice starts this long after it appears */
const VOICE_DELAY = 700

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
  // "Kahani mein utro": the reader walks around in the scene as their own avatar
  const map = story.map && MAPS[story.map]
  const [exploring, setExploring] = useState(false)
  /** the avatar panel is open; 'first' = before the scene has begun */
  const [picking, setPicking] = useState<'first' | 'change' | null>(null)
  const [avatar, setAvatar] = useState(() => loadAvatar() ?? DEFAULT_AVATAR)
  const [ride, setRide] = useState<Ride>(null)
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
      const cut = exploring || !started || next !== index + 1 || story.pages[next].transition === 'cut'
      const apply = () => {
        setStarted(true)
        setIndex(next)
        setNav((n) => ({ nonce: n.nonce + 1, cut }))
      }
      if (cut) withFade(apply)
      else apply()
    },
    [index, started, exploring, withFade, story],
  )

  const openBook = (walk = false) => {
    narrator.unlock()
    ambient.start()
    ambient.setMuted(muted)
    if (walk) enter(Math.min(Math.max(0, startPage), story.pages.length - 1))
    else goTo(Math.min(Math.max(0, startPage), story.pages.length - 1))
  }

  /** (re)starts a page behind the fade, watching or walking */
  const restage = (at: number, walk: boolean, choose: typeof picking = null) => {
    if (busy.current) return
    withFade(() => {
      setStarted(true)
      setIndex(at)
      setExploring(walk)
      setPicking(choose)
      setNav((n) => ({ nonce: n.nonce + 1, cut: true }))
    })
  }
  const enter = (at: number) => restage(at, true, loadAvatar() ? null : 'first')
  const avatarDone = () => {
    saveAvatar(avatar)
    if (picking === 'first') restage(index, true)
    else setPicking(null)
  }

  const restart = () => {
    withFade(() => {
      setInteracted({})
      setExploring(false)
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
      // on foot the arrow keys walk (see ExploreHud)
      if (exploring) return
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
  const spoken = story.voice?.lines[clip]
  const hasClip = started && picking !== 'first' && !!spoken
  useEffect(() => {
    if (!hasClip) return
    narrator.play(`${story.voice!.base}/${clip}.mp3`, done ? 250 : VOICE_DELAY)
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
    if (!s || !started || exploring || letterOpen) return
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

  const avatarLook = useMemo(() => avatarSpec(avatar), [avatar])
  const explore = started && exploring && map ? { map, avatar: avatarLook, picking: !!picking, onRide: setRide } : undefined

  // the controls are explained once per visit
  const [helped, setHelped] = useState(false)
  const walking = !!explore && !picking
  useEffect(() => {
    if (!walking || helped) return
    const id = window.setTimeout(() => setHelped(true), 9000)
    return () => window.clearTimeout(id)
  }, [walking, helped])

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
          <Scene
            direction={direction}
            cast={story.cast}
            nav={nav}
            onInteract={interact}
            frameShift={started && !textHidden ? (runtime.lowPower ? 0.2 : 0.16) + (tall ? 0.06 : 0) : 0}
            explore={explore}
          />
        </Suspense>
      </Canvas>

      <TopBar
        backHref={backHref}
        title={story.title}
        visible={started && !(explore && picking)}
        muted={muted}
        onToggleMute={() => setMuted((m) => !m)}
        textHidden={textHidden}
        onToggleText={() => setTextHidden((h) => !h)}
        exploring={exploring}
        onExplore={map && (() => (exploring ? restage(index, false) : enter(index)))}
        onAvatar={() => setPicking((p) => p ?? 'change')}
      />

      {!started && <Cover title={story.title} subtitle={story.subtitle} resumePage={startPage > 0 ? startPage + 1 : undefined} onOpen={() => openBook()} onEnter={map && (() => openBook(true))} />}

      {explore && picking && <AvatarPicker avatar={avatar} onChange={setAvatar} doneLabel={picking === 'first' ? 'Kahani mein utro' : 'Ho gaya'} onDone={avatarDone} />}
      {walking && (
        <ExploreHud
          pageNumber={index + 1}
          total={story.pages.length}
          chapter={page.chapter}
          text={(done && page.interaction?.after.text) || page.text}
          spoken={spoken}
          hint={page.interaction && !done ? page.interaction.hint : undefined}
          onInteract={interact}
          canRide={canRide(direction)}
          ride={ride}
          showHelp={!helped}
          onPrev={() => goTo(index - 1)}
          onNext={() => goTo(index + 1)}
          onHome={() => !busy.current && withFade(() => (input.home = true))}
        />
      )}

      {started && !explore && (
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
          spoken={spoken}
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
