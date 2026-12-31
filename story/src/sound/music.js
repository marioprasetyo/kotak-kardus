// The room's own tune: a music box over soft plucked strings, with a low gong at the start of every
// phrase, the way a gamelan marks its phrases. It is written here as notes, so there is no music file
// to download and nothing to license. Notes are numbered as on a piano: 60 is middle C.

const BEAT = 60 / 72
const BAR = 4 * BEAT
// How each voice is built: [pitch, loudness, seconds to fade] for every tone inside one note.
const VOICES = {
  box: { at: [71, 76, 81, 86, 91], long: 2.6, tones: [[1, 1, 0.62], [2, 0.1, 0.4], [3.01, 0.09, 0.22], [6.27, 0.045, 0.06]] },
  string: { at: [38, 44, 50, 56, 62, 68, 74], long: 2.1, tones: [[1, 1, 0.46], [2, 0.42, 0.3], [3, 0.2, 0.18], [4.02, 0.08, 0.1]] },
  // Two tones a hair apart beat slowly against each other. Gamelan makers call it ombak, the wave.
  gong: { at: [41], long: 5, tones: [[1, 1, 1.5], [1.009, 0.7, 1.5], [2, 0.5, 1.1], [2.013, 0.35, 1.1], [2.74, 0.16, 0.6], [4.1, 0.05, 0.3]] },
}

const pitch = (n) => 440 * 2 ** ((n - 69) / 12)

// Broken chords for the string, lowest note first.
const CHORDS = { F: [41, 48, 57, 60, 64], Dm: [38, 45, 53, 57, 60], Bb: [46, 53, 57, 62, 65], C: [48, 55, 60, 62, 67], Am: [45, 52, 55, 60, 64], Gm: [43, 50, 58, 62, 65] }
// Each phrase is eight bars. A bar is its chord, then the melody as beat and note.
const PHRASES = {
  home: [
    ['F', 0, 81, 1, 84, 2, 86, 3, 84], ['Dm', 0, 81, 1.5, 79, 2, 77], ['Bb', 0, 79, 1, 81, 2, 84, 3, 81], ['C', 0, 79, 2.5, 74, 3, 77],
    ['F', 0, 81, 1, 84, 2, 86, 3, 89], ['Dm', 0, 86, 1.5, 84, 2, 81], ['Gm', 0, 79, 1, 77, 2, 74, 3, 76], ['F', 0, 77],
  ],
  window: [
    ['Bb', 0, 86, 1.5, 89, 2, 86, 3, 84], ['Am', 0, 84, 1.5, 81, 2, 84], ['Gm', 0, 79, 1, 81, 2, 84, 3, 86], ['C', 0, 84, 2, 79],
    ['Bb', 0, 86, 1.5, 89, 2, 91, 3, 89], ['Am', 0, 86, 1.5, 84, 2, 81], ['Gm', 0, 79, 1, 77, 2, 79, 3, 81], ['C', 0, 79, 2, 72, 2.5, 74, 3, 77],
  ],
  // Five notes close to the Javanese pelog scale, in short figures with air between them.
  garden: [
    ['F', 0, 76, 0.5, 77, 1.5, 81, 3, 77], ['F', 0, 76, 1.5, 72], ['Bb', 0, 74, 0.5, 76, 1.5, 77, 3, 81], ['Am', 0, 76],
    ['F', 0, 84, 0.5, 82, 1.5, 81, 3, 77], ['Dm', 0, 76, 0.5, 77, 1.5, 81], ['Bb', 0, 82, 1, 81, 2, 77, 3, 76], ['C', 0, 72, 2.5, 74, 3, 77],
  ],
}

const SONG = ['home', 'home', 'window', 'home', 'garden', 'window', 'home']
// Bars of near silence before the tune comes round again.
const REST = 3

// Every note the tune needs, played once into one short recording. It is made away from the game's own
// work, so it costs no frames.
async function record(rate) {
  const takes = Object.entries(VOICES).flatMap(([name, v]) => v.at.map((note) => ({ name, note, long: v.long })))
  let end = 0
  for (const t of takes) {
    t.from = end
    end += t.long + 0.05
  }
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext,
    make = (hz) => new Offline(1, Math.ceil(end * hz), hz)
  let off
  try {
    off = make(24000)
  } catch {
    off = make(rate)
  }
  for (const t of takes) {
    const last = t.from + t.long,
      whole = off.createGain()
    whole.gain.setValueAtTime(1, last - 0.3)
    whole.gain.linearRampToValueAtTime(0, last)
    whole.connect(off.destination)
    for (const [ratio, loud, fade] of VOICES[t.name].tones) {
      const tone = off.createOscillator(),
        level = off.createGain(),
        rise = t.name === 'gong' ? 0.05 : t.name === 'box' ? 0.004 : 0.007
      tone.frequency.value = pitch(t.note) * ratio
      level.gain.setValueAtTime(0, t.from)
      level.gain.linearRampToValueAtTime(loud * 0.5, t.from + rise)
      level.gain.setTargetAtTime(0, t.from + rise, fade)
      tone.connect(level).connect(whole)
      tone.start(t.from)
      tone.stop(last)
    }
  }
  const recording = await new Promise((done, fail) => {
    off.oncomplete = (e) => done(e.renderedBuffer)
    off.startRendering()?.catch?.(fail)
  })
  return { takes, recording }
}

export async function createMusic(context, out, random = Math.random) {
  const { takes, recording } = await record(context.sampleRate)
  const bus = context.createGain(),
    fader = context.createGain(),
    echo = context.createDelay(1),
    again = context.createGain(),
    dull = context.createBiquadFilter(),
    wet = context.createGain()
  fader.gain.value = 0
  // A soft echo that gets duller each time, like a small room.
  echo.delayTime.value = BEAT * 0.75
  again.gain.value = 0.34
  dull.type = 'lowpass'
  dull.frequency.value = 1900
  wet.gain.value = 0.3
  bus.connect(fader)
  bus.connect(echo).connect(dull).connect(again).connect(echo)
  dull.connect(wet).connect(fader)
  fader.connect(out)

  function play(name, note, when, loud, side = 0, target = bus) {
    const t = takes.filter((t) => t.name === name).reduce((a, b) => (Math.abs(b.note - note) < Math.abs(a.note - note) ? b : a)),
      source = context.createBufferSource(),
      level = context.createGain()
    source.buffer = recording
    source.playbackRate.value = 2 ** ((note - t.note) / 12)
    level.gain.value = loud
    source.connect(level)
    if (context.createStereoPanner) {
      const pan = context.createStereoPanner()
      pan.pan.value = side
      level.connect(pan).connect(target)
    } else level.connect(target)
    source.start(when, t.from, t.long)
  }

  const total = SONG.length * 8 + REST
  let bar = 0,
    next = 0,
    round = 0,
    on = false
  // One bar of music. Small differences in time and touch, and now and then an extra note, so no
  // round is quite like the one before.
  function write(start) {
    const n = bar % total,
      part = SONG[Math.floor(n / 8)]
    if (!part) return
    const inPhrase = n % 8,
      verse = Math.floor(n / 8),
      [chord, ...tune] = PHRASES[part][inPhrase],
      notes = CHORDS[chord],
      touch = () => 0.88 + random() * 0.24,
      late = () => random() * 0.014
    if (!inPhrase) play('gong', 41, start, 0.2)
    if (inPhrase === 4) play('gong', 48, start, 0.09)
    // The very first phrase is the music box alone.
    if (round || verse || inPhrase > 3) {
      const steps = part === 'garden' ? [[0, 0], [1.5, 2], [2.5, 3]] : verse % 2 ? [[0, 0], [1, 1], [1.5, 2], [2, 3], [3, 2]] : [[0, 0], [1, 1], [2, 2], [3, 3]]
      for (const [beat, i] of steps) play('string', notes[i], start + beat * BEAT + late(), (beat ? 0.15 : 0.21) * touch(), -0.22)
      if (random() < 0.3) play('string', notes[4], start + 3.5 * BEAT, 0.09, -0.22)
    }
    for (let i = 0; i < tune.length; i += 2) {
      const beat = tune[i],
        note = tune[i + 1],
        when = start + beat * BEAT + late(),
        loud = (beat ? 0.2 : 0.25) * touch()
      play('box', note, when, loud, 0.14)
      if (part === 'window' && !beat && random() < 0.6) play('box', note - 12, when + 0.02, loud * 0.45, 0.14)
      if (round && !beat && random() < 0.16) play('box', note + 12, when + BEAT / 2, loud * 0.3, 0.3)
    }
  }
  // Writes everything that starts before `until`.
  function pump(until) {
    while (on && next < until) {
      write(next)
      next += BAR
      if (++bar % total === 0) round++
    }
  }
  const fade = (to, seconds) => {
    const now = context.currentTime
    fader.gain.cancelScheduledValues(now)
    fader.gain.setTargetAtTime(to, now, seconds / 3)
  }
  // A separate one-shot phrase. The quieter room score keeps time under the fade.
  let finale = null
  let timer = 0
  return {
    LEVEL: 0.7,
    pump,
    get on() {
      return on
    },
    get celebrating() { return !!finale },
    celebrate() {
      if (!on || finale) return
      fade(0, .35)
      const gain = context.createGain()
      gain.gain.value = .68
      gain.connect(out)
      finale = gain
      const start = context.currentTime + .13
      const note = (voice, time, key, volume, pan) => play(voice, key, start + time, volume, pan, gain)
      // The last box is gone. Rising chimes, a brief breath, then a warm F major sixth.
      note('gong', 0, 46, .115, 0)
      for (const [time, key] of [[0,46],[.18,53],[.36,62],[.72,48],[.90,55],[1.08,64],[1.56,41],[1.63,48],[1.72,57],[1.84,62],[2.02,65]]) {
        note('string', time, key, .195, -.2)
      }
      for (const [time,key,volume] of [[0,74,.24],[.18,77,.19],[.36,81,.24],[.72,79,.21],[.97,84,.235],[1.19,88,.17],[1.56,89,.26],[1.62,81,.14],[2.16,84,.13],[2.48,89,.115]]) {
        note('box', time, key, volume, .17)
      }
      note('gong', 1.56, 41, .14, 0)
    },
    resolve() {
      if (!finale) return
      const last = finale
      finale = null
      last.gain.setTargetAtTime(0, context.currentTime, .055)
      setTimeout(() => last.disconnect(), 380)
      if (on) fade(this.LEVEL, .75)
    },
    start() {
      if (on) return
      on = true
      next = Math.max(next, context.currentTime + 0.12)
      fade(this.LEVEL, 0.9)
      pump(next + 0.01)
      // The timer only wakes up to write the next bar. The audio clock places every note.
      timer = setInterval(() => pump(context.currentTime + 1.6), 400)
    },
    stop() {
      on = false
      this.resolve()
      clearInterval(timer)
      fade(0, 0.5)
    },
  }
}
