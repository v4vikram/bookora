'use client'

import { useSyncExternalStore } from 'react'

/**
 * Which page each book was left on. Stored in this browser (no login).
 * When accounts come, only this file needs to talk to a server.
 */
export interface Progress {
  page: number
  total: number
  done: boolean
  at: number
}
type All = Record<string, Progress>

const KEY = 'kathalok:progress:v1'
const EMPTY: All = {}
const listeners = new Set<() => void>()
let cache: All | null = null

function load(): All {
  if (cache) return cache
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    cache = raw && typeof raw === 'object' ? (raw as All) : {}
  } catch {
    cache = {} // private mode / broken data: reading still works
  }
  return cache
}

function subscribe(f: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null
      f()
    }
  }
  listeners.add(f)
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(f)
    window.removeEventListener('storage', onStorage)
  }
}

export const useProgress = () => useSyncExternalStore(subscribe, load, () => EMPTY)

export const getProgress = (slug: string): Progress | undefined => load()[slug]

export function savePage(slug: string, page: number, total: number) {
  const all = load()
  const done = page >= total - 1 || !!all[slug]?.done
  cache = { ...all, [slug]: { page, total, done, at: Date.now() } }
  try {
    localStorage.setItem(KEY, JSON.stringify(cache))
  } catch {
    /* storage blocked: keep it for this visit */
  }
  listeners.forEach((f) => f())
}
