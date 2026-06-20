const AUDIO_BASE = '/assets/audio'

const VOLUMES = {
  boom: 1,
  tick: 0.95,
  impact: 1,
  'engine-rev': 0.85,
  whoosh: 1,
  'bass-impact': 1,
  'orchestral-hit': 0.95,
  crowd: 0.5,
  bgm: 0.14,
  tension: 0.2,
  'rider-gathering': 0.42,
}

// Grand celebration phase timings (ms from caption appear)
const CELEBRATION = {
  CROWD_SWELL: 1500,
  RIDERS_START: 3500,
  PEAK: 7500,
  CROWD_FADE: 13000,
  RIDERS_FADE: 14000,
  FADE_DURATION: 5500,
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
  bgm: synthBgm,
  tension: synthTension,
}

class AudioManager {
  constructor() {
    this.ctx = null
    this.unlocked = false
    this.cache = new Map()
    this.loops = new Map()
    this.playing = new Set()
    this.masterGain = null
    this.synthNodes = new Map()
    this.scheduledTimers = []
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

  schedule(fn, delayMs) {
    const id = setTimeout(fn, delayMs)
    this.scheduledTimers.push(id)
    return id
  }

  clearScheduled() {
    this.scheduledTimers.forEach(clearTimeout)
    this.scheduledTimers = []
  }

  async play(name, { loop = false, fadeIn = 0, volume, forceSynth = false } = {}) {
    if (!this.unlocked) await this.unlock()
    if (!this.unlocked) return

    const vol = volume ?? this.getVolume(name)

    if (loop) this.stop(name)

    if (!forceSynth) {
      const played = await this.tryHtmlAudio(name, { loop, fadeIn, volume: vol })
      if (played) {
        if (loop) this.loops.set(name, this.cache.get(name))
        else this.playing.add(name)
        return
      }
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
      if (fadeIn > 0) this.fadeAudio(audio, 0, volume, fadeIn)
      if (!loop) audio.onended = () => this.playing.delete(name)
      return true
    } catch {
      return false
    }
  }

  fadeAudio(audio, from, to, durationMs) {
    const steps = 16
    const stepTime = durationMs / steps
    let step = 0
    const interval = setInterval(() => {
      step++
      audio.volume = from + ((to - from) * step) / steps
      if (step >= steps) clearInterval(interval)
    }, stepTime)
  }

  fadeOut(name, durationMs = 800) {
    const synthStop = this.synthNodes.get(name)
    if (synthStop) {
      synthStop(durationMs)
      return
    }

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
    const synthStop = this.synthNodes.get(name)
    if (synthStop) {
      synthStop(0)
      return
    }

    const loop = this.loops.get(name)
    const audio = loop || this.cache.get(name)
    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }
    this.loops.delete(name)
    this.playing.delete(name)
  }

  playSynth(name, { loop = false, volume = 0.5 } = {}) {
    const fn = SYNTH_MAP[name]
    if (!fn || !this.ctx) return
    fn(this.ctx, this.masterGain, volume, loop, this)
  }
}

function connect(ctx, masterGain, volume) {
  const gain = ctx.createGain()
  gain.gain.value = volume
  gain.connect(masterGain)
  return gain
}

function registerLoop(manager, name, stopFn) {
  manager.synthNodes.set(name, stopFn)
}

function addNoiseBurst(ctx, gain, t, duration, cutoff, amp) {
  const bufferSize = Math.floor(ctx.sampleRate * duration)
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
  }
  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = cutoff
  const g = ctx.createGain()
  g.gain.setValueAtTime(amp, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + duration)
  noise.connect(filter)
  filter.connect(g)
  g.connect(gain)
  noise.start(t)
}

/* ─── Basic SFX ─── */

function synthBoom(ctx, masterGain, volume) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)

  const sub = ctx.createOscillator()
  sub.type = 'sine'
  sub.frequency.setValueAtTime(52, t)
  sub.frequency.exponentialRampToValueAtTime(26, t + 1.1)
  const subG = ctx.createGain()
  subG.gain.setValueAtTime(1.1, t)
  subG.gain.exponentialRampToValueAtTime(0.001, t + 1.2)
  sub.connect(subG)
  subG.connect(gain)
  sub.start(t)
  sub.stop(t + 1.2)

  addNoiseBurst(ctx, gain, t, 0.55, 100, 0.65)
}

function synthTick(ctx, masterGain, volume) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)
  const beep = ctx.createOscillator()
  beep.type = 'square'
  beep.frequency.setValueAtTime(880, t)
  beep.frequency.exponentialRampToValueAtTime(660, t + 0.04)
  const beepG = ctx.createGain()
  beepG.gain.setValueAtTime(0.001, t)
  beepG.gain.linearRampToValueAtTime(0.85, t + 0.004)
  beepG.gain.exponentialRampToValueAtTime(0.001, t + 0.12)
  beep.connect(beepG)
  beepG.connect(gain)
  beep.start(t)
  beep.stop(t + 0.15)
}

function synthImpact(ctx, masterGain, volume) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(180, t)
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.35)
  const oscG = ctx.createGain()
  oscG.gain.setValueAtTime(1, t)
  oscG.gain.exponentialRampToValueAtTime(0.001, t + 0.45)
  osc.connect(oscG)
  oscG.connect(gain)
  osc.start(t)
  osc.stop(t + 0.5)
}

function synthEngineRev(ctx, masterGain, volume, intensity = 1) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume * (0.6 + intensity * 0.5))
  const bufferSize = Math.floor(ctx.sampleRate * 0.7)
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1
  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(180 + intensity * 250, t)
  filter.frequency.exponentialRampToValueAtTime(900 + intensity * 1200, t + 0.55)
  filter.Q.value = 2.5
  const noiseG = ctx.createGain()
  noiseG.gain.setValueAtTime(0.15 + intensity * 0.35, t)
  noiseG.gain.exponentialRampToValueAtTime(0.001, t + 0.6)
  noise.connect(filter)
  filter.connect(noiseG)
  noiseG.connect(gain)
  noise.start(t)
}

function synthWhoosh(ctx, masterGain, volume) {
  synthCinematicRise(ctx, masterGain, volume, 1.2)
}

function synthBassImpact(ctx, masterGain, volume) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)
  const osc = ctx.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(50, t)
  osc.frequency.exponentialRampToValueAtTime(20, t + 0.95)
  const oscG = ctx.createGain()
  oscG.gain.setValueAtTime(1.3, t)
  oscG.gain.exponentialRampToValueAtTime(0.001, t + 1.1)
  osc.connect(oscG)
  oscG.connect(gain)
  osc.start(t)
  osc.stop(t + 1.1)
  addNoiseBurst(ctx, gain, t, 0.4, 80, 0.6)
}

function synthOrchestralHit(ctx, masterGain, volume) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)
  const notes = [55, 82.5, 110, 165, 220, 277, 330, 440, 554]

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    osc.type = i < 3 ? 'sine' : 'triangle'
    osc.frequency.value = freq
    const oscG = ctx.createGain()
    oscG.gain.setValueAtTime(0.55 / (i * 0.45 + 1), t)
    oscG.gain.exponentialRampToValueAtTime(0.001, t + 2.4 + i * 0.06)
    osc.connect(oscG)
    oscG.connect(gain)
    osc.start(t)
    osc.stop(t + 2.8)
  })

  ;[880, 1108, 1320].forEach((freq, i) => {
    const bell = ctx.createOscillator()
    bell.type = 'sine'
    bell.frequency.value = freq
    const bellG = ctx.createGain()
    bellG.gain.setValueAtTime(0.08 / (i + 1), t + 0.05)
    bellG.gain.exponentialRampToValueAtTime(0.001, t + 2.5)
    bell.connect(bellG)
    bellG.connect(gain)
    bell.start(t + 0.05)
    bell.stop(t + 2.6)
  })

  addNoiseBurst(ctx, gain, t, 0.25, 1800, 0.12)
}

function synthCrowd(ctx, masterGain, volume, loop, manager) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume)
  const mix = ctx.createGain()
  mix.gain.setValueAtTime(0.001, t)
  mix.gain.linearRampToValueAtTime(1, t + 1.8)
  mix.connect(gain)

  const bufferSize = ctx.sampleRate * 4
  const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (0.55 + Math.sin(i / 600) * 0.25)
    }
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  noise.loop = loop

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 700
  filter.Q.value = 0.35

  const roar = ctx.createOscillator()
  roar.type = 'sawtooth'
  roar.frequency.value = 180
  const roarF = ctx.createBiquadFilter()
  roarF.type = 'bandpass'
  roarF.frequency.value = 850
  roarF.Q.value = 0.8
  const roarG = ctx.createGain()
  roarG.gain.value = 0.1

  noise.connect(filter)
  filter.connect(mix)
  roar.connect(roarF)
  roarF.connect(roarG)
  roarG.connect(mix)
  noise.start(t)
  roar.start(t)

  if (loop && manager) {
    registerLoop(manager, 'crowd', (fadeMs) => {
      const now = ctx.currentTime
      mix.gain.cancelScheduledValues(now)
      mix.gain.setValueAtTime(mix.gain.value, now)
      mix.gain.linearRampToValueAtTime(0.001, now + fadeMs / 1000)
      setTimeout(() => {
        noise.stop()
        roar.stop()
        manager.synthNodes.delete('crowd')
      }, fadeMs)
    })
  }
}

function synthBgm(ctx, masterGain, volume, loop, manager) {
  const t = ctx.currentTime
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.001, t)
  gain.gain.linearRampToValueAtTime(volume, t + 2)
  gain.connect(masterGain)

  const pad = ctx.createOscillator()
  pad.type = 'sawtooth'
  pad.frequency.value = 55
  const padFilter = ctx.createBiquadFilter()
  padFilter.type = 'lowpass'
  padFilter.frequency.value = 180
  const padG = ctx.createGain()
  padG.gain.value = 0.12
  pad.connect(padFilter)
  padFilter.connect(padG)
  padG.connect(gain)
  pad.start(t)

  const bpm = 128
  const beat = 60 / bpm
  const kickGain = ctx.createGain()
  kickGain.gain.value = 0.45
  kickGain.connect(gain)

  const scheduleKick = (time) => {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(150, time)
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.12)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.55, time)
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.15)
    osc.connect(g)
    g.connect(kickGain)
    osc.start(time)
    osc.stop(time + 0.16)
  }

  for (let i = 0; i < 64; i++) scheduleKick(t + i * beat)

  const interval = setInterval(() => {
    if (!manager.synthNodes.has('bgm')) {
      clearInterval(interval)
      return
    }
    const now = ctx.currentTime
    for (let i = 0; i < 8; i++) scheduleKick(now + i * beat)
  }, beat * 8 * 1000)

  if (loop && manager) {
    registerLoop(manager, 'bgm', (fadeMs) => {
      clearInterval(interval)
      const now = ctx.currentTime
      gain.gain.cancelScheduledValues(now)
      gain.gain.setValueAtTime(gain.gain.value, now)
      gain.gain.linearRampToValueAtTime(0.001, now + fadeMs / 1000)
      setTimeout(() => {
        pad.stop()
        manager.synthNodes.delete('bgm')
      }, fadeMs)
    })
  }
}

function synthTension(ctx, masterGain, volume, loop, manager) {
  if (manager.synthNodes.has('tension')) return
  const t = ctx.currentTime
  const gain = ctx.createGain()
  gain.gain.value = volume
  gain.connect(masterGain)
  const osc = ctx.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.value = 82
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(200, t)
  filter.frequency.linearRampToValueAtTime(600, t + 10)
  const oscG = ctx.createGain()
  oscG.gain.value = 0.08
  osc.connect(filter)
  filter.connect(oscG)
  oscG.connect(gain)
  osc.start(t)

  if (loop && manager) {
    registerLoop(manager, 'tension', (fadeMs) => {
      const now = ctx.currentTime
      gain.gain.cancelScheduledValues(now)
      gain.gain.setValueAtTime(gain.gain.value, now)
      gain.gain.linearRampToValueAtTime(0.001, now + fadeMs / 1000)
      setTimeout(() => {
        osc.stop()
        manager.synthNodes.delete('tension')
      }, fadeMs)
    })
  }
}

/* ─── Door Inauguration Sequence ─── */

function startDoorSuspense(ctx, masterGain, manager) {
  if (manager.synthNodes.has('door-suspense')) return

  const t = ctx.currentTime
  const vol = 0.35
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.001, t)
  gain.gain.linearRampToValueAtTime(vol, t + 0.6)
  gain.connect(masterGain)

  const pad = ctx.createOscillator()
  pad.type = 'sine'
  pad.frequency.setValueAtTime(55, t)
  pad.frequency.linearRampToValueAtTime(82, t + 0.7)

  const pad2 = ctx.createOscillator()
  pad2.type = 'triangle'
  pad2.frequency.setValueAtTime(110, t)
  pad2.frequency.linearRampToValueAtTime(165, t + 0.7)

  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(180, t)
  filter.frequency.linearRampToValueAtTime(420, t + 0.65)

  const mix = ctx.createGain()
  mix.gain.value = 0.12
  pad.connect(filter)
  pad2.connect(filter)
  filter.connect(mix)
  mix.connect(gain)
  pad.start(t)
  pad2.start(t)

  const pulse = ctx.createOscillator()
  pulse.type = 'sine'
  pulse.frequency.value = 1.2
  const pulseDepth = ctx.createGain()
  pulseDepth.gain.value = 0.04
  pulse.connect(pulseDepth)
  pulseDepth.connect(gain.gain)
  pulse.start(t)

  registerLoop(manager, 'door-suspense', (fadeMs) => {
    const now = ctx.currentTime
    gain.gain.cancelScheduledValues(now)
    gain.gain.setValueAtTime(gain.gain.value, now)
    gain.gain.linearRampToValueAtTime(0.001, now + fadeMs / 1000)
    setTimeout(() => {
      pad.stop()
      pad2.stop()
      pulse.stop()
      manager.synthNodes.delete('door-suspense')
    }, fadeMs)
  })
}

function playCeremonialInauguration(ctx, masterGain) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, 0.75)

  const chord = [130.81, 164.81, 196, 261.63, 329.63]
  chord.forEach((freq, i) => {
    const horn = ctx.createOscillator()
    horn.type = 'sawtooth'
    horn.frequency.value = freq
    const hornF = ctx.createBiquadFilter()
    hornF.type = 'lowpass'
    hornF.frequency.setValueAtTime(600, t)
    hornF.frequency.linearRampToValueAtTime(2200, t + 0.8)
    const hornG = ctx.createGain()
    hornG.gain.setValueAtTime(0.001, t + i * 0.02)
    hornG.gain.linearRampToValueAtTime(0.22 / (i * 0.3 + 1), t + 0.15 + i * 0.02)
    hornG.gain.setValueAtTime(0.18 / (i * 0.3 + 1), t + 0.5)
    hornG.gain.exponentialRampToValueAtTime(0.001, t + 1.6)
    horn.connect(hornF)
    hornF.connect(hornG)
    hornG.connect(gain)
    horn.start(t + i * 0.02)
    horn.stop(t + 1.7)
  })

  const timpani = ctx.createOscillator()
  timpani.type = 'sine'
  timpani.frequency.setValueAtTime(90, t)
  timpani.frequency.exponentialRampToValueAtTime(45, t + 0.35)
  const timpG = ctx.createGain()
  timpG.gain.setValueAtTime(0.7, t)
  timpG.gain.exponentialRampToValueAtTime(0.001, t + 0.5)
  timpani.connect(timpG)
  timpG.connect(gain)
  timpani.start(t)
  timpani.stop(t + 0.55)

  addNoiseBurst(ctx, gain, t + 0.05, 0.3, 250, 0.2)
}

function synthCinematicRise(ctx, masterGain, volume, duration = 1.4) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, volume * 0.7)

  const bufferSize = Math.floor(ctx.sampleRate * duration)
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1

  const noise = ctx.createBufferSource()
  noise.buffer = buffer

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(150, t)
  filter.frequency.exponentialRampToValueAtTime(2800, t + duration * 0.75)
  filter.Q.value = 0.6

  const noiseG = ctx.createGain()
  noiseG.gain.setValueAtTime(0.001, t)
  noiseG.gain.linearRampToValueAtTime(0.55, t + duration * 0.5)
  noiseG.gain.exponentialRampToValueAtTime(0.001, t + duration)

  const risePad = ctx.createOscillator()
  risePad.type = 'sine'
  risePad.frequency.setValueAtTime(110, t)
  risePad.frequency.exponentialRampToValueAtTime(440, t + duration)
  const riseG = ctx.createGain()
  riseG.gain.setValueAtTime(0.001, t)
  riseG.gain.linearRampToValueAtTime(0.15, t + duration * 0.6)
  riseG.gain.exponentialRampToValueAtTime(0.001, t + duration)

  noise.connect(filter)
  filter.connect(noiseG)
  noiseG.connect(gain)
  risePad.connect(riseG)
  riseG.connect(gain)
  noise.start(t)
  risePad.start(t)
  risePad.stop(t + duration + 0.1)
}

function playGoldenReveal(ctx, masterGain) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, 0.55)

  ;[523, 659, 784, 1047, 1319].forEach((freq, i) => {
    const chime = ctx.createOscillator()
    chime.type = 'sine'
    chime.frequency.value = freq
    const chimeG = ctx.createGain()
    chimeG.gain.setValueAtTime(0.001, t + i * 0.06)
    chimeG.gain.linearRampToValueAtTime(0.12 / (i * 0.4 + 1), t + 0.08 + i * 0.06)
    chimeG.gain.exponentialRampToValueAtTime(0.001, t + 1.8 + i * 0.1)
    chime.connect(chimeG)
    chimeG.connect(gain)
    chime.start(t + i * 0.06)
    chime.stop(t + 2)
  })

  const shimmer = ctx.createOscillator()
  shimmer.type = 'triangle'
  shimmer.frequency.setValueAtTime(880, t)
  shimmer.frequency.linearRampToValueAtTime(1760, t + 1.2)
  const shimG = ctx.createGain()
  shimG.gain.setValueAtTime(0.08, t)
  shimG.gain.exponentialRampToValueAtTime(0.001, t + 1.4)
  shimmer.connect(shimG)
  shimG.connect(gain)
  shimmer.start(t)
  shimmer.stop(t + 1.5)
}

function playDoorFullyOpenImpact(ctx, masterGain) {
  synthBassImpact(ctx, masterGain, 1)
  playGoldenReveal(ctx, masterGain)
}

/* ─── Logo Reveal (Phase 1 only — no crowd) ─── */

function playLogoRevealSequenceFixed(manager) {
  if (!manager.ctx || !manager.masterGain) return
  const ctx = manager.ctx
  const masterGain = manager.masterGain

  synthBoom(ctx, masterGain, 0.92)
  manager.schedule(() => {
    if (manager.ctx) synthOrchestralHit(manager.ctx, manager.masterGain, 1)
  }, 100)
}

/* ─── Grand Celebration Ending ─── */

function rampGain(gainNode, ctx, from, to, startTime, durationSec) {
  gainNode.gain.cancelScheduledValues(startTime)
  gainNode.gain.setValueAtTime(from, startTime)
  gainNode.gain.linearRampToValueAtTime(to, startTime + durationSec)
}

function playApplauseBurst(ctx, destination, intensity = 1, pan = 0) {
  const t = ctx.currentTime
  const burstGain = ctx.createGain()
  burstGain.gain.setValueAtTime(0.001, t)
  burstGain.gain.linearRampToValueAtTime(0.35 * intensity, t + 0.08)
  burstGain.gain.exponentialRampToValueAtTime(0.001, t + 1.2)

  const panner = ctx.createStereoPanner()
  panner.pan.value = pan
  burstGain.connect(panner)
  panner.connect(destination)

  const bufferSize = Math.floor(ctx.sampleRate * 1.1)
  const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    for (let i = 0; i < bufferSize; i++) {
      const env = 1 - i / bufferSize
      data[i] = (Math.random() * 2 - 1) * env * (0.7 + Math.random() * 0.3)
    }
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(900, t)
  filter.frequency.linearRampToValueAtTime(2400, t + 0.3)
  filter.Q.value = 0.5
  noise.connect(filter)
  filter.connect(burstGain)
  noise.start(t)
}

function startCelebrationCrowd(ctx, masterGain, manager) {
  if (manager.synthNodes.has('celebration-crowd')) return null

  const t = ctx.currentTime
  const crowdMix = ctx.createGain()
  crowdMix.gain.setValueAtTime(0.001, t)
  crowdMix.gain.linearRampToValueAtTime(0.16, t + 2)
  crowdMix.connect(masterGain)

  const bufferSize = ctx.sampleRate * 5
  const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    for (let i = 0; i < bufferSize; i++) {
      const wave = 0.5 + Math.sin(i / 400) * 0.25 + Math.sin(i / 1200) * 0.15
      data[i] = (Math.random() * 2 - 1) * wave
    }
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  noise.loop = true

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 650
  filter.Q.value = 0.3

  const voice = ctx.createOscillator()
  voice.type = 'sawtooth'
  voice.frequency.value = 160
  const voiceF = ctx.createBiquadFilter()
  voiceF.type = 'bandpass'
  voiceF.frequency.value = 750
  voiceF.Q.value = 0.6
  const voiceG = ctx.createGain()
  voiceG.gain.value = 0.06

  noise.connect(filter)
  filter.connect(crowdMix)
  voice.connect(voiceF)
  voiceF.connect(voiceG)
  voiceG.connect(crowdMix)
  noise.start(t)
  voice.start(t)

  const cheerInterval = setInterval(() => {
    if (!manager.synthNodes.has('celebration-crowd')) {
      clearInterval(cheerInterval)
      return
    }
    playApplauseBurst(ctx, crowdMix, 0.4 + Math.random() * 0.3, (Math.random() - 0.5) * 0.6)
  }, 2800)

  registerLoop(manager, 'celebration-crowd', (fadeMs) => {
    clearInterval(cheerInterval)
    const now = ctx.currentTime
    crowdMix.gain.cancelScheduledValues(now)
    crowdMix.gain.setValueAtTime(crowdMix.gain.value, now)
    crowdMix.gain.linearRampToValueAtTime(0.001, now + fadeMs / 1000)
    setTimeout(() => {
      noise.stop()
      voice.stop()
      manager.synthNodes.delete('celebration-crowd')
    }, fadeMs)
  })

  return crowdMix
}

function createBulletEngine(ctx, destination, config) {
  const { baseFreq, thumpRate, volume, pan = 0, detune = 0 } = config
  const t = ctx.currentTime

  const panner = ctx.createStereoPanner()
  panner.pan.value = pan
  panner.connect(destination)

  const engineGain = ctx.createGain()
  engineGain.gain.value = volume
  engineGain.connect(panner)

  const rumble = ctx.createOscillator()
  rumble.type = 'sawtooth'
  rumble.frequency.value = baseFreq
  rumble.detune.value = detune * 100

  const rumbleFilter = ctx.createBiquadFilter()
  rumbleFilter.type = 'lowpass'
  rumbleFilter.frequency.value = 220
  rumbleFilter.Q.value = 2.2

  const rumbleG = ctx.createGain()
  rumbleG.gain.value = 0.42

  const sub = ctx.createOscillator()
  sub.type = 'sine'
  sub.frequency.value = baseFreq * 0.5
  const subG = ctx.createGain()
  subG.gain.value = 0.28

  const bufferSize = ctx.sampleRate * 2
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1

  const exhaust = ctx.createBufferSource()
  exhaust.buffer = buffer
  exhaust.loop = true

  const exhaustFilter = ctx.createBiquadFilter()
  exhaustFilter.type = 'bandpass'
  exhaustFilter.frequency.value = 115 + detune
  exhaustFilter.Q.value = 1.8

  const exhaustG = ctx.createGain()
  exhaustG.gain.value = 0.22

  const thump = ctx.createOscillator()
  thump.type = 'sine'
  thump.frequency.value = thumpRate
  const thumpDepth = ctx.createGain()
  thumpDepth.gain.value = 0.14
  thump.connect(thumpDepth)
  thumpDepth.connect(exhaustG.gain)

  rumble.connect(rumbleFilter)
  rumbleFilter.connect(rumbleG)
  rumbleG.connect(engineGain)
  sub.connect(subG)
  subG.connect(engineGain)
  exhaust.connect(exhaustFilter)
  exhaustFilter.connect(exhaustG)
  exhaustG.connect(engineGain)

  rumble.start(t)
  sub.start(t)
  exhaust.start(t)
  thump.start(t)

  return { rumble, sub, exhaust, thump, engineGain, baseFreq, pan, type: 'classic' }
}

function createSportEngine(ctx, destination, config) {
  const engine = createEngineIdle(ctx, destination, { ...config, type: 'sport' })
  const panner = ctx.createStereoPanner()
  panner.pan.value = config.pan ?? 0
  return engine
}

function playBulletRev(ctx, engine, masterGain, intensity = 0.7, panOffset = 0) {
  const t = ctx.currentTime
  const vol = 0.22 * intensity
  const gain = ctx.createGain()
  gain.gain.value = vol
  const panner = ctx.createStereoPanner()
  panner.pan.value = (engine.pan ?? 0) + panOffset
  gain.connect(panner)
  panner.connect(masterGain)

  const duration = 0.55 + intensity * 0.35
  const startFreq = engine.baseFreq
  const peakFreq = startFreq * (2.4 + intensity * 0.8)

  const rev = ctx.createOscillator()
  rev.type = 'sawtooth'
  rev.frequency.setValueAtTime(startFreq, t)
  rev.frequency.exponentialRampToValueAtTime(peakFreq, t + duration * 0.4)
  rev.frequency.exponentialRampToValueAtTime(startFreq * 1.05, t + duration)

  const revFilter = ctx.createBiquadFilter()
  revFilter.type = 'lowpass'
  revFilter.frequency.setValueAtTime(350, t)
  revFilter.frequency.exponentialRampToValueAtTime(1400, t + duration * 0.35)
  revFilter.frequency.exponentialRampToValueAtTime(280, t + duration)

  const revG = ctx.createGain()
  revG.gain.setValueAtTime(0.001, t)
  revG.gain.linearRampToValueAtTime(0.55, t + 0.04)
  revG.gain.exponentialRampToValueAtTime(0.001, t + duration)

  const sub = ctx.createOscillator()
  sub.type = 'sine'
  sub.frequency.setValueAtTime(startFreq * 0.5, t)
  sub.frequency.exponentialRampToValueAtTime(startFreq * 1.2, t + duration * 0.35)
  sub.frequency.exponentialRampToValueAtTime(startFreq * 0.52, t + duration)
  const subG = ctx.createGain()
  subG.gain.setValueAtTime(0.001, t)
  subG.gain.linearRampToValueAtTime(0.35 * intensity, t + 0.05)
  subG.gain.exponentialRampToValueAtTime(0.001, t + duration)

  rev.connect(revFilter)
  revFilter.connect(revG)
  revG.connect(gain)
  sub.connect(subG)
  subG.connect(gain)
  rev.start(t)
  rev.stop(t + duration + 0.05)
  sub.start(t)
  sub.stop(t + duration + 0.05)

  const bufferSize = Math.floor(ctx.sampleRate * duration)
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1
  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  const nF = ctx.createBiquadFilter()
  nF.type = 'bandpass'
  nF.frequency.setValueAtTime(180, t)
  nF.frequency.exponentialRampToValueAtTime(900, t + duration * 0.45)
  const nG = ctx.createGain()
  nG.gain.setValueAtTime(0.001, t)
  nG.gain.linearRampToValueAtTime(0.18 * intensity, t + 0.06)
  nG.gain.exponentialRampToValueAtTime(0.001, t + duration)
  noise.connect(nF)
  nF.connect(nG)
  nG.connect(gain)
  noise.start(t)
}

function startRiderCommunity(ctx, masterGain, manager) {
  if (manager.synthNodes.has('rider-community')) return null

  const t = ctx.currentTime
  const communityMix = ctx.createGain()
  communityMix.gain.setValueAtTime(0.001, t)
  communityMix.gain.linearRampToValueAtTime(0.38, t + 3)
  communityMix.connect(masterGain)

  const engines = [
    createBulletEngine(ctx, communityMix, { baseFreq: 74, thumpRate: 12.8, volume: 0.6, pan: -0.35, detune: 0 }),
    createBulletEngine(ctx, communityMix, { baseFreq: 76, thumpRate: 13, volume: 0.55, pan: -0.15, detune: -1 }),
    createBulletEngine(ctx, communityMix, { baseFreq: 78, thumpRate: 13.2, volume: 0.5, pan: 0.1, detune: 1.5 }),
    createBulletEngine(ctx, communityMix, { baseFreq: 75, thumpRate: 12.6, volume: 0.48, pan: 0.3, detune: -0.5 }),
    createBulletEngine(ctx, communityMix, { baseFreq: 77, thumpRate: 13.1, volume: 0.45, pan: 0.45, detune: 2 }),
    createEngineIdle(ctx, communityMix, { baseFreq: 148, thumpRate: 21, volume: 0.22, detune: 0, type: 'sport' }),
    createEngineIdle(ctx, communityMix, { baseFreq: 162, thumpRate: 23, volume: 0.18, detune: 2, type: 'sport' }),
  ]

  const revTimers = []
  engines.slice(0, 5).forEach((engine, i) => {
    ;[1200, 2800, 4500, 6200].forEach((delay, j) => {
      const id = setTimeout(() => {
        if (manager.synthNodes.has('rider-community') && manager.ctx) {
          playBulletRev(manager.ctx, engine, manager.masterGain, 0.4 + j * 0.12)
        }
      }, delay + i * 350 + j * 200)
      revTimers.push(id)
    })
  })

  const revInterval = setInterval(() => {
    if (!manager.synthNodes.has('rider-community')) {
      clearInterval(revInterval)
      return
    }
    const bulletEngines = engines.filter((e) => e.type === 'classic')
    const engine = bulletEngines[Math.floor(Math.random() * bulletEngines.length)]
    playBulletRev(ctx, engine, masterGain, 0.35 + Math.random() * 0.4)
  }, 2600)

  manager.celebration = { ...(manager.celebration || {}), engines, revTimers, revInterval, communityMix }

  registerLoop(manager, 'rider-community', (fadeMs) => {
    clearInterval(revInterval)
    revTimers.forEach(clearTimeout)
    const now = ctx.currentTime
    communityMix.gain.cancelScheduledValues(now)
    communityMix.gain.setValueAtTime(communityMix.gain.value, now)
    communityMix.gain.linearRampToValueAtTime(0.001, now + fadeMs / 1000)
    setTimeout(() => {
      engines.forEach((e) => {
        e.rumble?.stop()
        e.sub?.stop()
        e.exhaust?.stop()
        e.thump?.stop()
      })
      manager.synthNodes.delete('rider-community')
    }, fadeMs)
  })

  return { communityMix, engines }
}

function playPeakMoment(ctx, masterGain, engines) {
  const bullets = engines.filter((e) => e.type === 'classic')
  bullets.forEach((engine, i) => {
    setTimeout(() => {
      playBulletRev(ctx, engine, masterGain, 0.85 + i * 0.02)
    }, i * 80)
  })
  playApplauseBurst(ctx, masterGain, 1, 0)
  playApplauseBurst(ctx, masterGain, 0.8, -0.3)
  playApplauseBurst(ctx, masterGain, 0.8, 0.3)
}

function stopCelebrationTimers(manager) {
  if (manager.celebration?.revTimers) {
    manager.celebration.revTimers.forEach(clearTimeout)
  }
  if (manager.celebration?.revInterval) {
    clearInterval(manager.celebration.revInterval)
  }
  manager.celebration = null
}

function createEngineIdle(ctx, destination, config) {
  const { baseFreq, thumpRate, volume, detune = 0, type = 'classic' } = config
  const t = ctx.currentTime

  const engineGain = ctx.createGain()
  engineGain.gain.value = volume
  engineGain.connect(destination)

  const rumble = ctx.createOscillator()
  rumble.type = 'sawtooth'
  rumble.frequency.value = baseFreq + detune
  rumble.detune.value = detune * 100

  const rumbleFilter = ctx.createBiquadFilter()
  rumbleFilter.type = 'lowpass'
  rumbleFilter.frequency.value = type === 'classic' ? 280 : 520
  rumbleFilter.Q.value = type === 'classic' ? 2 : 1.2

  const rumbleG = ctx.createGain()
  rumbleG.gain.value = type === 'classic' ? 0.35 : 0.22

  const bufferSize = ctx.sampleRate * 2
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1

  const exhaust = ctx.createBufferSource()
  exhaust.buffer = buffer
  exhaust.loop = true

  const exhaustFilter = ctx.createBiquadFilter()
  exhaustFilter.type = 'bandpass'
  exhaustFilter.frequency.value = type === 'classic' ? 140 + detune : 280 + detune * 2
  exhaustFilter.Q.value = 1.5

  const exhaustG = ctx.createGain()
  exhaustG.gain.value = type === 'classic' ? 0.18 : 0.14

  const thump = ctx.createOscillator()
  thump.type = 'sine'
  thump.frequency.value = thumpRate
  const thumpDepth = ctx.createGain()
  thumpDepth.gain.value = type === 'classic' ? 0.12 : 0.07
  thump.connect(thumpDepth)
  thumpDepth.connect(exhaustG.gain)

  rumble.connect(rumbleFilter)
  rumbleFilter.connect(rumbleG)
  rumbleG.connect(engineGain)
  exhaust.connect(exhaustFilter)
  exhaustFilter.connect(exhaustG)
  exhaustG.connect(engineGain)

  rumble.start(t)
  exhaust.start(t)
  thump.start(t)

  return { rumble, exhaust, thump, engineGain, type, baseFreq }
}

/* ─── Public API ─── */

export const audioManager = new AudioManager()

export function playCountdownAudio(number) {
  audioManager.play('tick', { forceSynth: true })
  if (number <= 3) {
    const intensity = (4 - number) / 3
    audioManager.play('impact', { forceSynth: true, volume: 0.75 + intensity * 0.25 })
    if (audioManager.ctx && audioManager.masterGain) {
      synthEngineRev(audioManager.ctx, audioManager.masterGain, audioManager.getVolume('engine-rev'), intensity)
    }
  }
}

export function startEventBgm() {
  audioManager.play('bgm', { loop: true, forceSynth: true, volume: audioManager.getVolume('bgm') })
}

export function fadeEventBgm(durationMs = 2500) {
  audioManager.fadeOut('bgm', durationMs)
}

export function startCountdownTension() {
  audioManager.play('tension', { loop: true, forceSynth: true, volume: audioManager.getVolume('tension') })
}

export function stopCountdownTension() {
  audioManager.fadeOut('tension', 500)
}

export async function playDoorInaugurationAudio({ pauseMs = 700, openDurationMs = 1400 } = {}) {
  await audioManager.unlock()
  if (!audioManager.ctx || !audioManager.masterGain) return

  audioManager.stop('door-suspense')
  audioManager.clearScheduled()

  const ctx = audioManager.ctx
  const masterGain = audioManager.masterGain

  startDoorSuspense(ctx, masterGain, audioManager)

  audioManager.schedule(() => {
    audioManager.fadeOut('door-suspense', 400)
    playCeremonialInauguration(ctx, masterGain)
    synthCinematicRise(ctx, masterGain, 0.85, openDurationMs / 1000)
  }, pauseMs)

  audioManager.schedule(() => {
    playDoorFullyOpenImpact(ctx, masterGain)
  }, pauseMs + openDurationMs)
}

export async function playLogoRevealAudio() {
  await audioManager.unlock()
  playLogoRevealSequenceFixed(audioManager)
}

export async function startGrandCelebration() {
  await audioManager.unlock()
  if (!audioManager.ctx || !audioManager.masterGain) return

  const ctx = audioManager.ctx
  const masterGain = audioManager.masterGain

  audioManager.stop('celebration-crowd')
  audioManager.stop('rider-community')
  stopCelebrationTimers(audioManager)

  const crowdMix = startCelebrationCrowd(ctx, masterGain, audioManager)
  audioManager.celebration = { crowdMix }

  audioManager.schedule(() => {
    if (!crowdMix || !audioManager.ctx) return
    const now = audioManager.ctx.currentTime
    rampGain(crowdMix, audioManager.ctx, crowdMix.gain.value, 0.44, now, 2.5)
    playApplauseBurst(audioManager.ctx, crowdMix, 0.75, 0)
    playApplauseBurst(audioManager.ctx, crowdMix, 0.6, -0.45)
    playApplauseBurst(audioManager.ctx, crowdMix, 0.6, 0.45)
  }, CELEBRATION.CROWD_SWELL)

  audioManager.schedule(() => {
    if (!audioManager.ctx) return
    const result = startRiderCommunity(audioManager.ctx, audioManager.masterGain, audioManager)
    if (result) audioManager.celebration = { ...audioManager.celebration, ...result }
  }, CELEBRATION.RIDERS_START)

  audioManager.schedule(() => {
    if (!audioManager.ctx || !crowdMix) return
    rampGain(crowdMix, audioManager.ctx, crowdMix.gain.value, 0.6, audioManager.ctx.currentTime, 1.5)
    const engines = audioManager.celebration?.engines
    if (engines) playPeakMoment(audioManager.ctx, audioManager.masterGain, engines)
  }, CELEBRATION.PEAK)

  audioManager.schedule(() => {
    audioManager.fadeOut('celebration-crowd', CELEBRATION.FADE_DURATION)
  }, CELEBRATION.CROWD_FADE)

  audioManager.schedule(() => {
    audioManager.fadeOut('rider-community', CELEBRATION.FADE_DURATION)
  }, CELEBRATION.RIDERS_FADE)
}

export function stopGrandCelebration() {
  stopCelebrationTimers(audioManager)
  audioManager.fadeOut('celebration-crowd', 800)
  audioManager.fadeOut('rider-community', 800)
}

/** @deprecated use startGrandCelebration */
export async function playRiderGatheringSoundscape() {
  await startGrandCelebration()
}

/** @deprecated use stopGrandCelebration */
export function fadeRiderGathering(durationMs = 4000) {
  audioManager.fadeOut('rider-community', durationMs)
  audioManager.fadeOut('celebration-crowd', durationMs)
}

export function stopDoorAudio() {
  audioManager.fadeOut('door-suspense', 300)
  audioManager.clearScheduled()
}

export function stopAllEventAudio() {
  audioManager.clearScheduled()
  ;['door-suspense', 'crowd', 'celebration-crowd', 'rider-community', 'bgm'].forEach((name) =>
    audioManager.fadeOut(name, 800),
  )
}
