const AUDIO_BASE = '/assets/audio'

const VOLUMES = {
  boom: 0.85,
  tick: 0.55,
  impact: 0.75,
  'engine-rev': 0.65,
  whoosh: 0.8,
  'bass-impact': 0.9,
  'orchestral-hit': 0.7,
  crowd: 0.35,
  ambience: 0.25,
}

const SYNTH_MAP = {
  boom: synthBoom,
  tick: synthTick,
  impact: synthImpact,
  'engine-rev': synthEngineRev,
  whoosh: synthWhoosh,
  'bass-impact': synthBassImpact,
  'orchestral-hit': synthOrchestralHit,
  crowd: synthCrowd,
  ambience: synthAmbience,
}

class AudioManager {
  constructor() {
    this.ctx = null
    this.unlocked = false
    this.cache = new Map()
    this.loops = new Map()
    this.playing = new Set()
    this.masterGain = null
  }

  async unlock() {
    if (this.unlocked) return

    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return

    this.ctx = new AudioCtx()
    this.masterGain = this.ctx.createGain()
    this.masterGain.gain.value = 1
    this.masterGain.connect(this.ctx.destination)

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume()
    }

    this.unlocked = true
    this.preload()
  }

  preload() {
    Object.keys(VOLUMES).forEach((name) => {
      const audio = new Audio(`${AUDIO_BASE}/${name}.mp3`)
      audio.preload = 'auto'
      audio.volume = VOLUMES[name]
      this.cache.set(name, audio)
    })
  }

  getVolume(name) {
    return VOLUMES[name] ?? 0.5
  }

  setVolume(name, value) {
    VOLUMES[name] = Math.max(0, Math.min(1, value))
    const cached = this.cache.get(name)
    if (cached) cached.volume = VOLUMES[name]
  }

  async play(name, { loop = false, fadeIn = 0, volume } = {}) {
    if (!this.unlocked) await this.unlock()
    if (!this.unlocked) return

    const vol = volume ?? this.getVolume(name)

    if (loop) {
      this.stop(name)
    } else if (this.playing.has(name)) {
      const existing = this.cache.get(name)
      if (existing && !existing.paused) {
        existing.pause()
        existing.currentTime = 0
      }
    }

    const played = await this.tryHtmlAudio(name, { loop, fadeIn, volume: vol })
    if (played) {
      if (loop) this.loops.set(name, this.cache.get(name))
      else this.playing.add(name)
      return
    }

    this.playSynth(name, { loop, volume: vol })
  }

  async tryHtmlAudio(name, { loop, fadeIn, volume }) {
    let audio = this.cache.get(name)
    if (!audio) {
      audio = new Audio(`${AUDIO_BASE}/${name}.mp3`)
      audio.preload = 'auto'
      this.cache.set(name, audio)
    }

    audio.loop = loop
    audio.volume = fadeIn > 0 ? 0 : volume
    audio.currentTime = 0

    try {
      await audio.play()

      if (fadeIn > 0) {
        this.fadeAudio(audio, 0, volume, fadeIn)
      }

      if (!loop) {
        audio.onended = () => this.playing.delete(name)
      }

      return true
    } catch {
      return false
    }
  }

  fadeAudio(audio, from, to, durationMs) {
    const steps = 20
    const stepTime = durationMs / steps
    let step = 0
    const interval = setInterval(() => {
      step++
      audio.volume = from + ((to - from) * step) / steps
      if (step >= steps) clearInterval(interval)
    }, stepTime)
  }

  fadeOut(name, durationMs = 800) {
    const loop = this.loops.get(name)
    const audio = loop || this.cache.get(name)
    if (!audio) return

    const startVol = audio.volume
    this.fadeAudio(audio, startVol, 0, durationMs)
    setTimeout(() => {
      audio.pause()
      audio.currentTime = 0
      audio.volume = startVol
      this.loops.delete(name)
      this.playing.delete(name)
    }, durationMs)
  }

  stop(name) {
    const loop = this.loops.get(name)
    const audio = loop || this.cache.get(name)
    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }
    this.loops.delete(name)
    this.playing.delete(name)
  }

  stopAll() {
    this.loops.forEach((audio) => {
      audio.pause()
      audio.currentTime = 0
    })
    this.loops.clear()
    this.playing.clear()
  }

  playSynth(name, { loop = false, volume = 0.5 } = {}) {
    const fn = SYNTH_MAP[name]
    if (!fn || !this.ctx) return
    fn(this.ctx, this.masterGain, volume, loop, this.loops, name)
  }
}

function connect(ctx, masterGain, volume) {
  const gain = ctx.createGain()
  gain.gain.value = volume
  gain.connect(masterGain)
  return gain
}

function synthBoom(ctx, masterGain, volume) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)

  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(80, t)
  osc.frequency.exponentialRampToValueAtTime(30, t + 0.6)

  const oscGain = ctx.createGain()
  oscGain.gain.setValueAtTime(0.8, t)
  oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.8)
  osc.connect(oscGain)
  oscGain.connect(gain)
  osc.start(t)
  osc.stop(t + 0.8)

  const bufferSize = ctx.sampleRate * 0.3
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
  }
  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  const noiseFilter = ctx.createBiquadFilter()
  noiseFilter.type = 'lowpass'
  noiseFilter.frequency.value = 200
  const noiseGain = ctx.createGain()
  noiseGain.gain.setValueAtTime(0.4, t)
  noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.4)
  noise.connect(noiseFilter)
  noiseFilter.connect(noiseGain)
  noiseGain.connect(gain)
  noise.start(t)
}

function synthTick(ctx, masterGain, volume) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume * 0.6)

  const osc = ctx.createOscillator()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(1800, t)
  osc.frequency.exponentialRampToValueAtTime(800, t + 0.05)

  const oscGain = ctx.createGain()
  oscGain.gain.setValueAtTime(0.5, t)
  oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08)
  osc.connect(oscGain)
  oscGain.connect(gain)
  osc.start(t)
  osc.stop(t + 0.1)

  const osc2 = ctx.createOscillator()
  osc2.type = 'sine'
  osc2.frequency.value = 3200
  const g2 = ctx.createGain()
  g2.gain.setValueAtTime(0.15, t)
  g2.gain.exponentialRampToValueAtTime(0.001, t + 0.04)
  osc2.connect(g2)
  g2.connect(gain)
  osc2.start(t)
  osc2.stop(t + 0.05)
}

function synthImpact(ctx, masterGain, volume) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)

  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(120, t)
  osc.frequency.exponentialRampToValueAtTime(40, t + 0.4)

  const oscGain = ctx.createGain()
  oscGain.gain.setValueAtTime(0.9, t)
  oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5)
  osc.connect(oscGain)
  oscGain.connect(gain)
  osc.start(t)
  osc.stop(t + 0.5)
}

function synthEngineRev(ctx, masterGain, volume, intensity = 1) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume * intensity)

  const bufferSize = ctx.sampleRate * 0.6
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(200 + intensity * 300, t)
  filter.frequency.exponentialRampToValueAtTime(600 + intensity * 800, t + 0.5)
  filter.Q.value = 2

  const noiseGain = ctx.createGain()
  noiseGain.gain.setValueAtTime(0.3 * intensity, t)
  noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 0.55)

  noise.connect(filter)
  filter.connect(noiseGain)
  noiseGain.connect(gain)
  noise.start(t)
}

function synthWhoosh(ctx, masterGain, volume) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)

  const bufferSize = ctx.sampleRate * 1.2
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(400, t)
  filter.frequency.exponentialRampToValueAtTime(2000, t + 0.6)
  filter.frequency.exponentialRampToValueAtTime(300, t + 1.1)
  filter.Q.value = 1

  const noiseGain = ctx.createGain()
  noiseGain.gain.setValueAtTime(0.001, t)
  noiseGain.gain.linearRampToValueAtTime(0.5, t + 0.3)
  noiseGain.gain.exponentialRampToValueAtTime(0.001, t + 1.1)

  noise.connect(filter)
  filter.connect(noiseGain)
  noiseGain.connect(gain)
  noise.start(t)
}

function synthBassImpact(ctx, masterGain, volume) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)

  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(60, t)
  osc.frequency.exponentialRampToValueAtTime(25, t + 0.7)

  const oscGain = ctx.createGain()
  oscGain.gain.setValueAtTime(1, t)
  oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.9)
  osc.connect(oscGain)
  oscGain.connect(gain)
  osc.start(t)
  osc.stop(t + 0.9)
}

function synthOrchestralHit(ctx, masterGain, volume) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)
  const notes = [220, 277, 330, 440]

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    osc.type = i === 0 ? 'sine' : 'triangle'
    osc.frequency.value = freq

    const oscGain = ctx.createGain()
    oscGain.gain.setValueAtTime(0.3 / (i + 1), t)
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 1.5 + i * 0.1)
    osc.connect(oscGain)
    oscGain.connect(gain)
    osc.start(t)
    osc.stop(t + 2)
  })
}

function synthCrowd(ctx, masterGain, volume, loop, loops, name) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)

  const bufferSize = ctx.sampleRate * 2
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  noise.loop = loop

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 800
  filter.Q.value = 0.5

  const noiseGain = ctx.createGain()
  noiseGain.gain.setValueAtTime(0.001, t)
  noiseGain.gain.linearRampToValueAtTime(0.4, t + 1)

  noise.connect(filter)
  filter.connect(noiseGain)
  noiseGain.connect(gain)
  noise.start(t)

  if (loop) {
    loops.set(name, { pause: () => noise.stop() })
  }
}

function synthAmbience(ctx, masterGain, volume, loop, loops, name) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)

  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.value = 55

  const osc2 = ctx.createOscillator()
  osc2.type = 'sine'
  osc2.frequency.value = 82.5

  const oscGain = ctx.createGain()
  oscGain.gain.setValueAtTime(0.001, t)
  oscGain.gain.linearRampToValueAtTime(0.3, t + 2)

  osc.connect(oscGain)
  osc2.connect(oscGain)
  oscGain.connect(gain)
  osc.start(t)
  osc2.start(t)

  if (loop) {
    loops.set(name, {
      pause: () => {
        osc.stop()
        osc2.stop()
      },
    })
  }
}

export const audioManager = new AudioManager()

export function playCountdownAudio(number) {
  audioManager.play('tick')

  if (number <= 3) {
    audioManager.play('impact', { volume: 0.4 + (4 - number) * 0.15 })
    const intensity = (4 - number) / 3
    if (audioManager.ctx && audioManager.masterGain) {
      synthEngineRev(
        audioManager.ctx,
        audioManager.masterGain,
        audioManager.getVolume('engine-rev'),
        intensity,
      )
    } else {
      audioManager.play('engine-rev', { volume: audioManager.getVolume('engine-rev') * intensity })
    }
  }
}

export function startCountdownAmbience() {
  audioManager.play('ambience', { loop: true, fadeIn: 1500 })
}

export function stopCountdownAmbience() {
  audioManager.fadeOut('ambience', 600)
}
