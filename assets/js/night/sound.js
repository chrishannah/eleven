// Synthesised in this tab. No context, timers, audio requests or device access on page load.
;(() => {
  'use strict'
  const rand = (a, b) => a + Math.random() * (b - a)
  const pick = (a) => a[Math.floor(Math.random() * a.length)]
  const level = (n) => Math.min(1, Math.max(0, Number(n) || 0))
  const tau = Math.PI * 2
  const rate = 24000
  let ctx, master, keys, gestures, vinyl, outside, room, noise, droplets, clicks, pianoWave
  let on = false,
    turn = 0,
    ticking,
    quiet,
    words = 0,
    letters = 0,
    pace = 0,
    chord = 0
  let mix = { weather: 'rain', master: 0.62, outside: 0.8, keys: 0, vinyl: 0 }
  const due = {}
  const pendingKeys = new Map()

  function gain(to, initial = 0) {
    const node = ctx.createGain()
    node.gain.value = initial
    node.connect(to)
    return node
  }
  function fade(output, value, seconds = 0.055) {
    const param = output.gain
    const t = ctx.currentTime
    param.cancelScheduledValues(t)
    param.setTargetAtTime(value, t, seconds)
  }
  function move(param, speed, depth) {
    const lfo = ctx.createOscillator()
    lfo.frequency.value = speed
    lfo.connect(gain(param, depth))
    lfo.start()
  }
  function buffer(duration, channels, write, hz = rate) {
    const buf = ctx.createBuffer(channels, Math.ceil(duration * hz), hz)
    for (let ch = 0; ch < channels; ch++) write(buf.getChannelData(ch), ch)
    return buf
  }
  function play(buf, to, t, volume, pan, speed = 1, loop = false) {
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.playbackRate.value = speed
    src.loop = loop
    let out = gain(to, volume)
    if (pan != null) {
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = pan
      stereo.connect(out)
      out = stereo
    }
    src.connect(out)
    src.start(t)
    return src
  }

  // Short modes of wood, plastic and glass. The first millisecond softens each strike.
  function ring(data, at, frequency, amplitude, decay, slide = 0) {
    const start = Math.floor(at * rate)
    const count = Math.min(data.length - start, Math.ceil(decay * 7 * rate))
    const step = (tau * frequency) / rate,
      fall = Math.exp(-1 / (rate * decay))
    let phase = 0
    for (let i = 0; i < count; i++) {
      phase += step * (1 + (slide * i) / count)
      data[start + i] += Math.sin(phase) * amplitude * Math.min(1, i / 16)
      amplitude *= fall
    }
  }
  function brush(data, at, span, strength, tone) {
    const start = Math.floor(at * rate)
    const count = Math.min(data.length - start, Math.ceil(span * rate))
    let smooth = 0,
      low = 0
    for (let i = 0; i < count; i++) {
      smooth += tone * (rand(-1, 1) - smooth)
      low += 0.09 * (smooth - low)
      data[start + i] += (smooth - low) * Math.sin((Math.PI * i) / count) * strength
    }
  }
  function strike(d, t, pitch, strength) {
    ring(d, t, pitch * 182, strength * 0.42, 0.013, -0.18)
    ring(d, t, pitch * 382, strength * 0.25, 0.008)
    ring(d, t, pitch * 722, strength * 0.18, 0.005)
    ring(d, t, pitch * 1630, strength * 0.085, 0.003)
    brush(d, t, 0.009, strength * 0.48, 0.55)
  }
  function makeClicks() {
    const taps = Array.from({ length: 7 }, (_, i) =>
      buffer(0.225, 1, (d) => {
        const ratio = i === 6 ? 0.7 : rand(0.87, 1.22)
        brush(d, 0, 0.018, 0.13, 0.35)
        strike(d, 0.006, ratio, 0.9)
        strike(d, rand(0.056, 0.11), ratio * 1.54, rand(0.24, 0.49))
      }),
    )
    const toggle = buffer(0.22, 1, (d) => {
      strike(d, 0.001, 0.88, 0.64)
      strike(d, 0.036, 1.3, 0.7)
    })
    const shutter = buffer(0.38, 1, (d) => {
      strike(d, 0, 0.7, 0.71)
      brush(d, 0.003, 0.055, 0.35, 0.53)
      strike(d, 0.029, 1.23, 0.5)
      strike(d, 0.095, 0.92, 0.78)
      brush(d, 0.092, 0.13, 0.18, 0.45)
      strike(d, 0.156, 1.53, 0.23)
    })
    const page = buffer(0.55, 1, (d) => {
      brush(d, 0, 0.16, 0.14, 0.47)
      brush(d, 0.074, 0.3, 0.25, 0.31)
      brush(d, 0.26, 0.15, 0.18, 0.43)
      for (let i = 0; i < 18; i++) brush(d, rand(0.042, 0.35), rand(0.01, 0.046), 0.072, 0.7)
      strike(d, 0.33, 0.44, 0.25)
    })
    return { taps, switch: toggle, page, shutter }
  }

  // A filtered, changing stereo bed. Independent speeds prevent the bands lining up.
  function air(bus, speed, hz, amplitude, drift, width, type = 'lowpass') {
    const band = ctx.createBiquadFilter()
    band.type = type
    band.frequency.value = hz
    band.Q.value = 0.72
    const breath = gain(bus, amplitude)
    band.connect(breath)
    move(breath.gain, drift, amplitude * width)
    move(band.frequency, drift * 0.524, hz * width * 0.84)
    play(noise, band, ctx.currentTime, 1, null, speed, true)
  }
  function weatherBeds() {
    const rain = outside.rain,
      snow = outside.snow,
      clear = outside.clear
    air(rain, 1, 3340, 0.064, 0.076, 0.12)
    air(rain, 0.81, 910, 0.105, 0.123, 0.16)
    air(rain, 0.62, 322, 0.093, 0.041, 0.32)
    air(snow, 0.7, 285, 0.193, 0.058, 0.43)
    air(snow, 0.92, 684, 0.089, 0.108, 0.4, 'bandpass')
    air(snow, 0.82, 1580, 0.031, 0.039, 0.45)
    air(clear, 0.9, 225, 0.174, 0.035, 0.29)
    air(clear, 0.74, 955, 0.045, 0.089, 0.18)
    air(clear, 1, 3300, 0.009, 0.126, 0.26)

    // Thousands of tiny impacts on the roof, cross-layered with individual drops on glass.
    const roofHits = Array.from({ length: 60 }, () => {
      const hit = new Float32Array(Math.ceil(rate * 0.042))
      brush(hit, 0, rand(0.003, 0.02), rand(0.007, 0.056), rand(0.21, 0.78))
      ring(hit, 0, rand(330, 3170), rand(0.002, 0.013), rand(0.001, 0.006), 0.32)
      return hit
    })
    const roof = buffer(7.29, 2, (d) => {
      for (let i = 0; i < 2200; i++) {
        let offset = Math.floor(Math.random() * d.length)
        const hit = pick(roofHits)
        const strength = rand(0.71, 1.24)
        for (let j = 0; j < hit.length; j++) {
          d[offset++] += hit[j] * strength
          if (offset === d.length) offset = 0
        }
      }
    })
    play(roof, rain, ctx.currentTime, 0.84, null, 1, true)
    play(roof, rain, ctx.currentTime, 0.63, null, 0.7152, true)
    droplets = Array.from({ length: 19 }, () =>
      buffer(0.2, 1, (d) => {
        const hz = rand(350, 1560)
        brush(d, 0, rand(0.011, 0.032), 0.44, rand(0.28, 0.71))
        ring(d, 0.001, hz, 0.19, rand(0.005, 0.015), 0.55)
        ring(d, 0, hz * 1.98, 0.1, 0.006, 0.59)
        ring(d, 0.003, 280, 0.13, 0.013)
        if (Math.random() < 0.37) brush(d, rand(0.034, 0.079), 0.016, 0.22, 0.51)
      }),
    )
  }

  function nightCall(t) {
    const hz = rand(2170, 2480)
    const chirp = buffer(0.43, 1, (d) => {
      for (let i = 0; i < 4; i++) {
        ring(d, i * 0.062, hz * rand(0.992, 1.008), 0.4, 0.014, -0.082)
        ring(d, i * 0.062 + 0.019, hz * 1.018, 0.2, 0.012, -0.034)
      }
    })
    const pan = pick([-0.7, 0.5]) + rand(-0.14, 0.14)
    const volume = rand(0.013, 0.026)
    play(chirp, outside.clear, t, volume, pan)
    if (Math.random() < 0.55) play(chirp, outside.clear, t + 0.6, volume * 0.65, pan, 0.998)
  }
  function passing(t) {
    const pan = ctx.createStereoPanner(),
      length = rand(5, 11)
    const direction = pick([-1, 1]) * 0.78
    pan.pan.setValueAtTime(direction, t)
    pan.pan.linearRampToValueAtTime(-direction, t + length)
    const swell = gain(pan, 0)
    swell.gain.setValueAtTime(0, t)
    swell.gain.linearRampToValueAtTime(0.158, t + length * 0.42)
    swell.gain.linearRampToValueAtTime(0, t + length)
    const filter = ctx.createBiquadFilter()
    filter.frequency.value = rand(330, 515)
    filter.connect(swell)
    pan.connect(outside.clear)
    const src = play(noise, filter, t, 1, null, 0.65, true)
    src.stop(t + length + 0.05)
  }

  // A dusty pressing and a quiet electric piano. The notes decay into a shared room.
  function makeRecord() {
    air(vinyl, 0.86, 3480, 0.02, 0.054, 0.24)
    const dust = buffer(8.82, 2, (d) => {
      for (let i = 0; i < 350; i++) {
        const t = rand(0, 8.82),
          v = 0.01 + 0.16 * Math.random() ** 4
        brush(d, t, rand(0.001, 0.008), v, 0.52)
        ring(d, t, rand(380, 1590), v * 0.42, 0.0021)
      }
    })
    play(dust, vinyl, ctx.currentTime, 0.9, null, 1, true)
    play(dust, vinyl, ctx.currentTime, 0.49, null, 0.751, true)
    pianoWave = ctx.createPeriodicWave(
      new Float32Array(7),
      new Float32Array([0, 1, 0.14, 0.059, 0.024, 0.01, 0.008]),
    )
  }
  const voicings = [
    [41, 52, 57, 60, 67],
    [40, 50, 55, 59, 62],
    [38, 48, 53, 57, 64],
    [43, 50, 53, 57, 60],
    [36, 48, 52, 59, 62],
    [40, 50, 55, 59, 67],
    [41, 48, 52, 57, 60],
    [43, 50, 53, 59, 62],
  ]
  function piano(t) {
    const notes = voicings[chord++ % voicings.length]
    notes.forEach((midi, i) => {
      const start = t + i * rand(0.032, 0.106) + (i === 4 && Math.random() < 0.6 ? rand(0.7, 1.8) : 0)
      const note = ctx.createOscillator()
      note.setPeriodicWave(pianoWave)
      note.frequency.value = 440 * 2 ** ((midi - 69) / 12)
      note.detune.setValueAtTime(rand(-3, 3), start)
      note.detune.linearRampToValueAtTime(rand(-4, 4), start + 3)
      const pan = ctx.createStereoPanner()
      pan.pan.value = (i - 2) * 0.115 + rand(-0.15, 0.15)
      pan.connect(vinyl)
      const env = gain(pan)
      env.gain.setValueAtTime(0, start)
      env.gain.linearRampToValueAtTime([0.065, 0.043, 0.041, 0.034, 0.023][i] * rand(0.74, 1), start + 0.054)
      env.gain.setTargetAtTime(0, start + 0.06, rand(1.35, 1.75))
      env.gain.setValueAtTime(0.00001, start + 9)
      note.connect(env)
      note.start(start)
      note.stop(start + 9.1)
    })
  }

  function init() {
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -9
    limit.knee.value = 6
    limit.ratio.value = 8
    limit.attack.value = 0.002
    limit.release.value = 0.18
    limit.connect(ctx.destination)
    const bass = ctx.createBiquadFilter()
    bass.type = 'highpass'
    bass.frequency.value = 42
    bass.Q.value = 0.55
    bass.connect(limit)
    master = gain(bass)
    keys = gain(master)
    gestures = gain(master, 0.225)
    vinyl = gain(master)
    outside = { rain: gain(master), snow: gain(master), clear: gain(master) }
    room = ctx.createConvolver()
    room.buffer = buffer(
      0.27,
      2,
      (d) => {
        for (let i = 0; i < d.length; i++) {
          d[i] = i < ctx.sampleRate * 0.011 ? 0 : rand(-1, 1) * Math.exp(-i / (ctx.sampleRate * 0.057))
        }
      },
      ctx.sampleRate,
    )
    room.connect(gain(master, 0.19))
    keys.connect(room)
    gestures.connect(room)
    vinyl.connect(room)
    noise = buffer(8.59, 2, (d) => {
      for (let i = 0; i < d.length; i++) d[i] = rand(-1, 1)
    })
    weatherBeds()
    clicks = makeClicks()
    makeRecord()
    due.traffic = ctx.currentTime + 3
    due.call = ctx.currentTime + 1.8
  }

  function key(when, vol, space = false) {
    const index = space ? 54 : Math.floor(rand(0, 50))
    const pan = space ? 0.08 : ((index % 12) - 5) * 0.043
    const src = play(clicks.taps[space ? 6 : index % 6], keys, when, vol, pan, rand(0.92, 1.08))
    const timer = setTimeout(
      () => {
        pendingKeys.delete(src)
        if (!on || !mix.master || !mix.keys) return
        window.dispatchEvent(new CustomEvent('room-key', { detail: { index } }))
      },
      1000 * (when - ctx.currentTime + (ctx.baseLatency || 0.01)),
    )
    pendingKeys.set(src, { timer, when })
  }
  // Drop future strokes on mute or pause. Let strikes already sounding fade naturally.
  function clearTyping() {
    for (const [src, { timer, when }] of pendingKeys) {
      clearTimeout(timer)
      if (when > ctx.currentTime) src.stop()
    }
    pendingKeys.clear()
    words = letters = 0
    delete due.keys
  }
  // A few words at a time. Keep the deeper space bar between words and
  // leave longer pauses between thoughts, with a new pace for each phrase.
  function type(t) {
    if (!words) {
      words = Math.floor(rand(2, 7))
      pace = rand(0.105, 0.176)
    }
    if (!letters) letters = Math.floor(rand(2, 9))
    key(t, rand(0.28, 0.48))
    if (--letters) return pace * rand(0.64, 1.38)
    if (!--words) return rand(1.15, 4.8)
    const gap = pace * rand(0.75, 1.18)
    key(t + gap, rand(0.3, 0.44), true)
    return gap + rand(0.13, 0.39)
  }
  function schedule() {
    const now = ctx.currentTime
    if (!on || !mix.master || ctx.state !== 'running') return
    const fill = (name, fn) => {
      let t = Math.max(now + 0.008, due[name] || 0)
      while (t < now + 0.29) t += fn(t)
      due[name] = t
    }
    if (mix.outside && mix.weather === 'rain')
      fill('drops', (t) => {
        play(pick(droplets), outside.rain, t, rand(0.046, 0.32), rand(-0.92, 0.94), rand(0.79, 1.22))
        return 0.018 + 0.18 * Math.random() ** 2
      })
    if (mix.outside && mix.weather === 'clear') {
      fill('call', (t) => {
        nightCall(t)
        return rand(5, 16)
      })
      fill('traffic', (t) => {
        passing(t)
        return rand(13, 31)
      })
    }
    if (mix.keys) fill('keys', type)
    if (mix.vinyl)
      fill('piano', (t) => {
        piano(t)
        return rand(5.15, 6.15)
      })
  }
  function update(state = {}) {
    const wasTyping = mix.keys && mix.master
    const changed = state.weather !== undefined && mix.weather !== state.weather
    if (['rain', 'snow', 'clear'].includes(state.weather)) mix.weather = state.weather
    for (const name of ['master', 'outside', 'keys', 'vinyl']) {
      if (name in state) mix[name] = level(state[name])
    }
    if (!on || !master) return
    if (wasTyping && !(mix.keys && mix.master)) clearTyping()
    if (!wasTyping && mix.keys && mix.master) due.keys = ctx.currentTime + 0.09
    fade(master, mix.master)
    fade(keys, mix.keys)
    fade(vinyl, mix.vinyl, 0.11)
    for (const [name, node] of Object.entries(outside)) {
      fade(node, mix.weather === name ? mix.outside : 0, changed ? 0.52 : 0.095)
    }
  }
  async function start(state) {
    const token = ++turn
    clearTimeout(quiet)
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) throw new Error('Web Audio is unavailable in this browser')
    try {
      if (!ctx || ctx.state === 'closed') ctx = new Audio()
      await ctx.resume()
      if (token !== turn) return
      if (!master) init()
      const wasPlaying = on
      on = true
      update(state)
      if (!wasPlaying) {
        due.keys = ctx.currentTime + 0.24
        master.gain.cancelScheduledValues(ctx.currentTime)
        master.gain.setTargetAtTime(mix.master, ctx.currentTime, 0.23)
      }
      clearInterval(ticking)
      schedule()
      ticking = setInterval(schedule, 120)
    } catch (error) {
      if (token === turn) dispose()
      throw error
    }
  }
  function stop() {
    const token = ++turn
    on = false
    clearInterval(ticking)
    clearTimeout(quiet)
    clearTyping()
    if (!ctx) return
    if (master) fade(master, 0, 0.041)
    quiet = setTimeout(() => {
      if (turn === token && ctx && ctx.state !== 'closed') ctx.suspend().catch(() => {})
    }, 265)
  }
  function tap(type) {
    if (!on || !mix.master || ctx.state !== 'running') return
    const when = ctx.currentTime + 0.003
    if (type === 'key' && mix.keys) key(when, 0.5)
    else if (['switch', 'page', 'shutter'].includes(type)) {
      play(clicks[type], gestures, when, 0.8, rand(-0.16, 0.16), rand(0.91, 1.08))
    }
  }
  function dispose() {
    ++turn
    on = false
    clearInterval(ticking)
    clearTimeout(quiet)
    clearTyping()
    if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {})
    for (const key in due) delete due[key]
    chord = 0
    ctx = master = keys = gestures = vinyl = outside = room = noise = droplets = clicks = pianoWave = null
  }
  window.roomSound = { start, stop, update, tap, dispose }
})()
