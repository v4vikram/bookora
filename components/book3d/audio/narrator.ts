import { ambient } from './ambient'

// a few silent samples: played inside the reader's first tap, which is what
// lets phones play the later pages without another tap
const SILENCE = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA=='

/** plays one voice-over clip at a time and keeps the music low underneath */
class Narrator {
  private el: HTMLAudioElement | null = null
  private timer = 0
  muted = false

  /** call from a tap or key press */
  unlock() {
    if (this.el) return
    this.el = new Audio(SILENCE)
    this.el.preload = 'auto'
    this.el.muted = this.muted
    this.el.onended = () => ambient.duck(false)
    void this.el.play().catch(() => {})
  }

  play(url: string, delayMs = 0) {
    this.stop()
    const el = this.el
    if (!el) return
    this.timer = window.setTimeout(() => {
      el.src = url
      el.currentTime = 0
      ambient.duck(!this.muted)
      // a blocked or missing clip must never stop the story
      void el.play().catch(() => ambient.duck(false))
    }, delayMs)
  }

  stop() {
    window.clearTimeout(this.timer)
    this.el?.pause()
    ambient.duck(false)
  }

  setMuted(m: boolean) {
    this.muted = m
    if (!this.el) return
    this.el.muted = m
    ambient.duck(!m && !this.el.paused)
  }

  /** the tab went to the background or came back */
  setHidden(hidden: boolean) {
    const el = this.el
    if (!el) return
    if (hidden) el.pause()
    else if (el.currentTime > 0 && !el.ended) void el.play().catch(() => {})
  }
}

export const narrator = new Narrator()
