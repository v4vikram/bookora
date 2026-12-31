/**
 * Tiny generative soundtrack built with the Web Audio API:
 *  - a soft pad that slowly walks through a romantic chord progression
 *  - occasional music-box notes on top
 *  - filtered noise for rain, whose volume follows the page's mood
 *
 * No audio files are needed. The voice-over is separate: see narrator.ts.
 */

const CHORDS = [
  [57, 60, 64, 67], // Am7
  [53, 57, 60, 64], // Fmaj7
  [48, 52, 55, 59], // Cmaj7
  [55, 59, 62, 64], // G6
]
const BELL = [69, 72, 74, 76, 79, 81, 84]

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12)

class Ambient {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private music!: GainNode
  private rain!: GainNode
  private filter!: BiquadFilterNode
  private timer: number | null = null
  private chordIdx = 0
  muted = false

  start() {
    if (this.ctx) {
      void this.ctx.resume()
      return
    }
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    this.ctx = ctx

    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.destination)
    this.master.gain.setTargetAtTime(this.muted ? 0 : 0.9, ctx.currentTime, 1.5)

    this.filter = ctx.createBiquadFilter()
    this.filter.type = 'lowpass'
    this.filter.frequency.value = 1600
    this.music = ctx.createGain()
    this.music.gain.value = 0.22
    this.music.connect(this.filter)
    this.filter.connect(this.master)

    // simple echo for a dreamy feel
    const delay = ctx.createDelay(1)
    delay.delayTime.value = 0.42
    const fb = ctx.createGain()
    fb.gain.value = 0.32
    this.filter.connect(delay)
    delay.connect(fb)
    fb.connect(delay)
    delay.connect(this.master)

    // rain = looped white noise through a band-pass
    const len = ctx.sampleRate * 2
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    const noise = ctx.createBufferSource()
    noise.buffer = buf
    noise.loop = true
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 2400
    bp.Q.value = 0.5
    this.rain = ctx.createGain()
    this.rain.gain.value = 0
    noise.connect(bp).connect(this.rain).connect(this.master)
    noise.start()

    this.playChord()
    this.timer = window.setInterval(() => this.playChord(), 7000)
  }

  private playChord() {
    const ctx = this.ctx
    if (!ctx) return
    const now = ctx.currentTime
    const notes = CHORDS[this.chordIdx++ % CHORDS.length]
    for (const n of notes) {
      for (const detune of [-6, 6]) {
        const o = ctx.createOscillator()
        o.type = 'triangle'
        o.frequency.value = midi(n)
        o.detune.value = detune
        const g = ctx.createGain()
        g.gain.setValueAtTime(0, now)
        g.gain.linearRampToValueAtTime(0.05, now + 2.2)
        g.gain.setTargetAtTime(0, now + 6.2, 1.1)
        o.connect(g).connect(this.music)
        o.start(now)
        o.stop(now + 11)
      }
    }
    // a few music-box notes
    const count = 2 + Math.floor(Math.random() * 3)
    for (let i = 0; i < count; i++) {
      const at = now + 0.8 + i * (1.2 + Math.random() * 0.8)
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = midi(BELL[Math.floor(Math.random() * BELL.length)])
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, at)
      g.gain.linearRampToValueAtTime(0.09, at + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 2.4)
      o.connect(g).connect(this.music)
      o.start(at)
      o.stop(at + 2.5)
    }
  }

  /** 0..1, called every frame-ish with the blended mood */
  setRain(amount: number) {
    if (!this.ctx) return
    this.rain.gain.setTargetAtTime(amount * 0.12, this.ctx.currentTime, 0.4)
    // music gets a bit more muffled in the rain
    this.filter.frequency.setTargetAtTime(1600 - amount * 700, this.ctx.currentTime, 0.5)
  }

  /** lower the music while someone speaks */
  duck(on: boolean) {
    if (!this.ctx) return
    this.music.gain.setTargetAtTime(on ? 0.07 : 0.22, this.ctx.currentTime, 0.35)
  }

  setMuted(m: boolean) {
    this.muted = m
    if (!this.ctx) return
    this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.3)
  }

  stop() {
    if (this.timer) window.clearInterval(this.timer)
    void this.ctx?.close()
    this.ctx = null
  }
}

export const ambient = new Ambient()
