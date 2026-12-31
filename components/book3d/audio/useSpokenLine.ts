import { useEffect, useState } from 'react'
import type { SpokenLine } from '../story/lines'
import { narrator } from './narrator'

/** index of the line being spoken right now, or -1 while nobody speaks */
export function useSpokenLine(lines: SpokenLine[] | undefined) {
  const [now, setNow] = useState(-1)
  useEffect(() => {
    if (!lines) return
    const check = () => {
      const t = narrator.position
      let i = -1
      if (t !== null) while (i + 1 < lines.length && lines[i + 1].t <= t + 0.05) i++
      setNow(i)
    }
    const id = window.setInterval(check, 80)
    return () => {
      window.clearInterval(id)
      setNow(-1)
    }
  }, [lines])
  return now
}
