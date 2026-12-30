import * as THREE from 'three'
import type { MoodName } from '../story/types'

/**
 * A mood is the full "lighting + weather" setup of a page.
 * The engine blends from the current mood to the next one over a few
 * seconds, so a page turn from evening to rain feels like weather changing,
 * not like a slideshow.
 */
export interface MoodSpec {
  skyTop: string
  skyBottom: string
  fog: string
  fogNear: number
  fogFar: number
  sun: string
  sunIntensity: number
  sunDir: [number, number, number]
  ambient: string
  ambientIntensity: number
  ground: string
  water: string
  cloud: string
  cloudOpacity: number
  lamps: number
  stars: number
  rain: number
  fireflies: number
  petals: number
  bloom: number
}

export const MOODS: Record<MoodName, MoodSpec> = {
  golden: {
    skyTop: '#3f6fb0', skyBottom: '#ffc996', fog: '#f2c39a', fogNear: 28, fogFar: 95,
    sun: '#ffd09a', sunIntensity: 2.6, sunDir: [0.45, 0.32, -0.83],
    ambient: '#ffe6cc', ambientIntensity: 0.55,
    ground: '#8fae5d', water: '#5b9ac4', cloud: '#fff1e2', cloudOpacity: 0.95,
    lamps: 0, stars: 0, rain: 0, fireflies: 0, petals: 0.15, bloom: 0.55,
  },
  rain: {
    skyTop: '#3e4756', skyBottom: '#7f8a98', fog: '#6f7a88', fogNear: 6, fogFar: 42,
    sun: '#c9d4e2', sunIntensity: 0.55, sunDir: [0.25, 0.85, -0.35],
    ambient: '#aeb9c7', ambientIntensity: 0.75,
    ground: '#5e7a4a', water: '#4b5d70', cloud: '#5d6573', cloudOpacity: 1,
    lamps: 0.85, stars: 0, rain: 1, fireflies: 0, petals: 0, bloom: 0.7,
  },
  afterRain: {
    skyTop: '#6189c4', skyBottom: '#f8d2c6', fog: '#e9cdc6', fogNear: 18, fogFar: 80,
    sun: '#ffe2c4', sunIntensity: 1.9, sunDir: [0.5, 0.42, -0.75],
    ambient: '#f3e3e8', ambientIntensity: 0.6,
    ground: '#7fa458', water: '#6aa0c8', cloud: '#fbe7ea', cloudOpacity: 0.9,
    lamps: 0.15, stars: 0, rain: 0, fireflies: 0, petals: 0.25, bloom: 0.55,
  },
  sunset: {
    skyTop: '#33397f', skyBottom: '#ff8a56', fog: '#ef9670', fogNear: 20, fogFar: 85,
    sun: '#ff9b5c', sunIntensity: 2.4, sunDir: [0.08, 0.1, -1],
    ambient: '#ffb08c', ambientIntensity: 0.45,
    ground: '#8a8a4e', water: '#6a5d9a', cloud: '#ffb19a', cloudOpacity: 0.9,
    lamps: 0.35, stars: 0.1, rain: 0, fireflies: 0.15, petals: 0.1, bloom: 0.8,
  },
  night: {
    skyTop: '#050a22', skyBottom: '#1b2a5c', fog: '#141d45', fogNear: 14, fogFar: 70,
    sun: '#9fb6ff', sunIntensity: 0.55, sunDir: [-0.35, 0.55, -0.75],
    ambient: '#6676c2', ambientIntensity: 0.38,
    ground: '#34503a', water: '#22345e', cloud: '#2a3462', cloudOpacity: 0.55,
    lamps: 1, stars: 1, rain: 0, fireflies: 1, petals: 0.1, bloom: 1.1,
  },
  nightPetals: {
    skyTop: '#0a0d2e', skyBottom: '#2d2a66', fog: '#1d1d4f', fogNear: 14, fogFar: 72,
    sun: '#b9c4ff', sunIntensity: 0.6, sunDir: [-0.35, 0.55, -0.75],
    ambient: '#7a72c8', ambientIntensity: 0.42,
    ground: '#36503c', water: '#2b3a6a', cloud: '#353a72', cloudOpacity: 0.5,
    lamps: 1, stars: 1, rain: 0, fireflies: 1, petals: 1, bloom: 1.2,
  },
}

type ColorKeys = 'skyTop' | 'skyBottom' | 'fog' | 'sun' | 'ambient' | 'ground' | 'water' | 'cloud'
type NumberKeys = Exclude<keyof MoodSpec, ColorKeys | 'sunDir'>

const COLOR_KEYS: ColorKeys[] = ['skyTop', 'skyBottom', 'fog', 'sun', 'ambient', 'ground', 'water', 'cloud']
const NUMBER_KEYS: NumberKeys[] = [
  'fogNear', 'fogFar', 'sunIntensity', 'ambientIntensity', 'cloudOpacity',
  'lamps', 'stars', 'rain', 'fireflies', 'petals', 'bloom',
]

export type MoodState = Record<ColorKeys, THREE.Color> & Record<NumberKeys, number> & { sunDir: THREE.Vector3 }

export function createMoodState(name: MoodName = 'golden'): MoodState {
  const spec = MOODS[name]
  const state = { sunDir: new THREE.Vector3(...spec.sunDir).normalize() } as MoodState
  for (const k of COLOR_KEYS) state[k] = new THREE.Color(spec[k])
  for (const k of NUMBER_KEYS) state[k] = spec[k]
  return state
}

const tmp = new THREE.Color()
const tmpV = new THREE.Vector3()

/** move `state` a step toward `name`. `alpha` is the frame blend factor (0..1). */
export function blendMood(state: MoodState, name: MoodName, alpha: number) {
  const spec = MOODS[name]
  for (const k of COLOR_KEYS) state[k].lerp(tmp.set(spec[k]), alpha)
  for (const k of NUMBER_KEYS) state[k] += (spec[k] - state[k]) * alpha
  state.sunDir.lerp(tmpV.set(...spec.sunDir).normalize(), alpha).normalize()
}

/** jump straight to a mood (used on cuts, behind the fade) */
export function snapMood(state: MoodState, name: MoodName) {
  blendMood(state, name, 1)
}
