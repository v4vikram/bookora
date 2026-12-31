import { ambient } from './ambient'

// a few silent samples: played inside the reader's first tap, which is what
// lets phones play the later pages without another tap
const SILENCE = 'data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQgAAACAgICAgICAgA=='

/** plays one voice-over clip at a time and keeps the music low underneath */
class Narrator {
  private el: HTMLAudioElement | null = null
  private timer = 0
  private speaking = false
  muted = false

  /** seconds into the clip being spoken (muted or not), null when there is none */
  get position() {
    return this.speaking && this.el ? this.el.currentTime : null
  }

  /** call from a tap or key press */
  unlock() {
    if (this.el) return
    this.el = new Audio(SILENCE)
    this.el.preload = 'auto'
    this.el.muted = this.muted
    this.el.onended = () => this.quiet()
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
      this.speaking = true
      // a blocked or missing clip must never stop the story
      void el.play().catch((e: DOMException) => {
        // AbortError only means that the next clip or stop() came first
        if (e.name !== 'AbortError') this.quiet()
      })
    }, delayMs)
  }

  stop() {
    window.clearTimeout(this.timer)
    this.el?.pause()
    this.quiet()
  }

  private quiet() {
    this.speaking = false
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
