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
  'rider-gathering': synthRiderGathering,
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

/* ─── Logo Reveal ─── */

function playLogoRevealSequenceFixed(manager) {
  if (!manager.ctx || !manager.masterGain) return
  const ctx = manager.ctx
  const masterGain = manager.masterGain

  synthBoom(ctx, masterGain, 0.9)
  manager.schedule(() => {
    if (manager.ctx) synthOrchestralHit(manager.ctx, manager.masterGain, 1)
  }, 120)

  manager.play('crowd', { loop: true, forceSynth: true, volume: 0.48, fadeIn: 1400 })
}

/* ─── Rider Gathering Soundscape ─── */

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

function playEngineRev(ctx, engine, masterGain, intensity = 0.6) {
  const t = ctx.currentTime
  const gain = connect(ctx, masterGain, 0.25 * intensity)

  const duration = 0.5 + intensity * 0.4
  const startFreq = engine.baseFreq
  const peakFreq = engine.type === 'classic' ? startFreq * (2.2 + intensity) : startFreq * (3.5 + intensity * 1.5)

  const rev = ctx.createOscillator()
  rev.type = engine.type === 'classic' ? 'sawtooth' : 'square'
  rev.frequency.setValueAtTime(startFreq, t)
  rev.frequency.exponentialRampToValueAtTime(peakFreq, t + duration * 0.45)
  rev.frequency.exponentialRampToValueAtTime(startFreq * 1.1, t + duration)

  const revFilter = ctx.createBiquadFilter()
  revFilter.type = 'lowpass'
  revFilter.frequency.setValueAtTime(400, t)
  revFilter.frequency.exponentialRampToValueAtTime(1800, t + duration * 0.4)
  revFilter.frequency.exponentialRampToValueAtTime(350, t + duration)

  const revG = ctx.createGain()
  revG.gain.setValueAtTime(0.001, t)
  revG.gain.linearRampToValueAtTime(0.5, t + 0.05)
  revG.gain.exponentialRampToValueAtTime(0.001, t + duration)

  rev.connect(revFilter)
  revFilter.connect(revG)
  revG.connect(gain)
  rev.start(t)
  rev.stop(t + duration + 0.05)

  const bufferSize = Math.floor(ctx.sampleRate * duration)
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1
  const noise = ctx.createBufferSource()
  noise.buffer = buffer
  const nFilter = ctx.createBiquadFilter()
  nFilter.type = 'bandpass'
  nFilter.frequency.setValueAtTime(200, t)
  nFilter.frequency.exponentialRampToValueAtTime(1200, t + duration * 0.5)
  const nG = ctx.createGain()
  nG.gain.setValueAtTime(0.001, t)
  nG.gain.linearRampToValueAtTime(0.2 * intensity, t + 0.08)
  nG.gain.exponentialRampToValueAtTime(0.001, t + duration)
  noise.connect(nFilter)
  nFilter.connect(nG)
  nG.connect(gain)
  noise.start(t)
}

function synthRiderGathering(ctx, masterGain, volume, loop, manager) {
  if (manager.synthNodes.has('rider-gathering')) return

  const t = ctx.currentTime
  const master = ctx.createGain()
  master.gain.setValueAtTime(0.001, t)
  master.gain.linearRampToValueAtTime(volume, t + 2.5)
  master.connect(masterGain)

  const engines = [
    createEngineIdle(ctx, master, { baseFreq: 78, thumpRate: 13, volume: 0.55, detune: 0, type: 'classic' }),
    createEngineIdle(ctx, master, { baseFreq: 76, thumpRate: 12.5, volume: 0.45, detune: -1.5, type: 'classic' }),
    createEngineIdle(ctx, master, { baseFreq: 80, thumpRate: 13.2, volume: 0.4, detune: 2, type: 'classic' }),
    createEngineIdle(ctx, master, { baseFreq: 145, thumpRate: 22, volume: 0.35, detune: 0, type: 'sport' }),
    createEngineIdle(ctx, master, { baseFreq: 168, thumpRate: 24, volume: 0.3, detune: 3, type: 'sport' }),
    createEngineIdle(ctx, master, { baseFreq: 155, thumpRate: 23, volume: 0.32, detune: -2, type: 'sport' }),
  ]

  const revTimers = []
  const scheduleRevs = () => {
    engines.forEach((engine, i) => {
      const delay = 1800 + Math.random() * 4500 + i * 400
      const id = setTimeout(() => {
        if (manager.synthNodes.has('rider-gathering') && manager.ctx) {
          playEngineRev(manager.ctx, engine, manager.masterGain, 0.45 + Math.random() * 0.45)
        }
      }, delay)
      revTimers.push(id)
    })
  }

  scheduleRevs()
  const revInterval = setInterval(() => {
    if (!manager.synthNodes.has('rider-gathering')) {
      clearInterval(revInterval)
      return
    }
    const engine = engines[Math.floor(Math.random() * engines.length)]
    playEngineRev(ctx, engine, masterGain, 0.35 + Math.random() * 0.5)
  }, 2200)

  registerLoop(manager, 'rider-gathering', (fadeMs) => {
    clearInterval(revInterval)
    revTimers.forEach(clearTimeout)

    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setValueAtTime(master.gain.value, now)
    master.gain.linearRampToValueAtTime(0.001, now + fadeMs / 1000)

    setTimeout(() => {
      engines.forEach(({ rumble, exhaust, thump }) => {
        rumble.stop()
        exhaust.stop()
        thump.stop()
      })
      manager.synthNodes.delete('rider-gathering')
    }, fadeMs)
  })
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

export async function playRiderGatheringSoundscape() {
  await audioManager.unlock()
  audioManager.fadeOut('crowd', 2000)
  audioManager.play('rider-gathering', {
    loop: true,
    forceSynth: true,
    volume: audioManager.getVolume('rider-gathering'),
  })
}

export function fadeRiderGathering(durationMs = 4000) {
  audioManager.fadeOut('rider-gathering', durationMs)
}

export function stopDoorAudio() {
  audioManager.fadeOut('door-suspense', 300)
  audioManager.clearScheduled()
}

export function stopAllEventAudio() {
  audioManager.clearScheduled()
  ;['door-suspense', 'crowd', 'rider-gathering', 'bgm'].forEach((name) => audioManager.fadeOut(name, 800))
}
