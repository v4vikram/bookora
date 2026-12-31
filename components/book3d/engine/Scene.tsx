import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode, type BloomEffect } from 'postprocessing'
import type { CameraShot, CharacterCue, CharacterId, Interaction, MoodName, Story, WorldId } from '../story/types'
import { Character, type NavState } from '../characters/Character'
import { Atmosphere } from '../world/Atmosphere'
import { WORLDS } from '../world/worlds'
import { Actor } from '../../ramayan/Actor'
import { Weather } from '../world/Weather'
import { Visitor, type Ride } from '../explore/Visitor'
import type { WorldMap } from '../explore/map'
import type { CharacterSpec } from '../../ramayan/spec'
import { CameraRig } from './CameraRig'
import { Hotspot } from './Hotspot'
import { quality, runtime } from './runtime'
import { ambient } from '../audio/ambient'

export interface Direction {
  world: WorldId
  stage?: string
  mood: MoodName
  camera: CameraShot
  characters: Record<CharacterId, CharacterCue>
  interaction?: Interaction
  interacted: boolean
}

/** merge the page's cues with what changes after the reader's tap */
export function resolveDirection(base: Omit<Direction, 'interacted'>, interacted: boolean): Direction {
  const after = interacted ? base.interaction?.after : undefined
  const characters = { ...base.characters }
  if (after?.characters) {
    for (const id of Object.keys(after.characters)) {
      characters[id] = { ...characters[id], ...after.characters[id] }
    }
  }
  return {
    ...base,
    characters,
    camera: after?.camera ?? base.camera,
    interacted,
  }
}

/** someone on this page rides the chariot, so the visitor may come along */
export const canRide = (d: Direction) => Object.values(d.characters).some((c) => c.ride)

interface Props {
  direction: Direction
  cast: Story['cast']
  nav: NavState
  onInteract: () => void
  /** 0..~0.2: how far to push the framing up (text panel is open) */
  frameShift: number
  /** the reader walks around in the story as this character; undefined = they watch it */
  explore?: { map: WorldMap; avatar: CharacterSpec; picking: boolean; onRide: (r: Ride) => void }
}

export function Scene({ direction, cast, nav, onInteract, frameShift, explore }: Props) {
  const clock = useThree((s) => s.clock)
  const gl = useThree((s) => s.gl)
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __gl: typeof gl }).__gl = gl
  }, [gl])
  useEffect(() => {
    runtime.pageStart = clock.elapsedTime
  }, [nav.nonce, clock])

  // rain sound follows the blended mood (a few times a second is plenty)
  const lastAudio = useRef(0)
  useFrame((state) => {
    if (state.clock.elapsedTime - lastAudio.current < 0.25) return
    lastAudio.current = state.clock.elapsedTime
    ambient.setRain(runtime.mood.rain)
  })

  const World = WORLDS[direction.world]
  return (
    <>
      <Atmosphere mood={direction.mood} cutNonce={nav.nonce} cut={nav.cut} />
      {explore ? <explore.map.View at={direction.world} stage={direction.stage} mood={direction.mood} /> : <World stage={direction.stage} />}
      <Weather />
      {Object.entries(direction.characters).map(([id, cue]) =>
        cast?.[id] ? (
          <Actor key={id} id={id} spec={cast[id]} cue={cue} nav={nav} />
        ) : id === 'aarav' || id === 'meera' ? (
          <Character key={id} id={id} cue={cue} nav={nav} />
        ) : null,
      )}
      {direction.interaction && !direction.interacted && (
        <Hotspot key={direction.interaction.id} interaction={direction.interaction} onTap={onInteract} />
      )}
      {explore ? (
        <Visitor
          map={explore.map}
          at={direction.world}
          mood={direction.mood}
          spec={explore.avatar}
          nonce={nav.nonce}
          people={Object.keys(direction.characters)}
          canRide={canRide(direction)}
          picking={explore.picking}
          onRide={explore.onRide}
        />
      ) : (
        <CameraRig shot={direction.camera} cast={Object.keys(direction.characters)} cutNonce={nav.nonce} cut={nav.cut} frameShift={frameShift} />
      )}
      <Effects />
    </>
  )
}

function Effects() {
  const bloom = useRef<BloomEffect>(null)
  useFrame(() => {
    if (bloom.current) bloom.current.intensity = runtime.mood.bloom
  })
  return useMemo(
    () =>
      !quality.post ? null : (
      <EffectComposer multisampling={quality.msaa ? 4 : 0}>
        <Bloom ref={bloom} mipmapBlur luminanceThreshold={0.82} luminanceSmoothing={0.2} intensity={0.6} radius={0.7} />
        <Vignette eskil={false} offset={0.22} darkness={0.62} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    ),
    [],
  )
}
