// The sounds things make. All of them are worked out in code, there are no sound files.
import { $ } from '../core/page.js'
import { surfaces } from '../room/places.js'
import { context, speaker } from './speaker.js'

export function sound(soft, weight, pickup = false) {
  if (!context || !$('#foley').checked) return
  const duration = pickup ? 0.09 : soft ? 0.14 : 0.078
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate)
  const wave = buffer.getChannelData(0)
  let noise = 0
  for (let j = 0; j < wave.length; j++) {
    let t = j / context.sampleRate,
      u = t / duration
    noise = noise * 0.68 + (Math.random() - 0.5) * 0.6
    const thud = Math.sin(6.283 * t * (soft ? 93 : 168) * (weight / 35) * (1 - u * 0.42))
    wave[j] =
      (pickup ? noise * 0.09 : soft ? 0.044 * thud + 0.084 * noise : 0.084 * thud + 0.17 * noise) *
      Math.min(1, t * 670) *
      Math.exp(-5 * u)
  }
  const src = context.createBufferSource()
  src.buffer = buffer
  src.connect(speaker.objects)
  src.start()
}

// Short bursts of noise through a filter: plastic tearing, air rushing in, cloth sliding over cloth.
function hiss(duration, from, to, loud, grain, kind = 'bandpass') {
  if (!context || !$('#foley').checked) return
  const now = context.currentTime,
    buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate),
    wave = buffer.getChannelData(0)
  let crackle = 1
  for (let j = 0; j < wave.length; j++) {
    const u = j / wave.length
    if (grain && j % 90 === 0) crackle = Math.random() < grain ? 0.25 + Math.random() : 0.12
    wave[j] = (Math.random() * 2 - 1) * crackle * Math.min(1, u * 14) * (1 - u) ** 1.4
  }
  const src = context.createBufferSource(),
    filter = context.createBiquadFilter(),
    level = context.createGain()
  src.buffer = buffer
  filter.type = kind
  filter.Q.value = 0.8
  filter.frequency.setValueAtTime(from, now)
  filter.frequency.exponentialRampToValueAtTime(to, now + duration)
  level.gain.value = loud
  src.connect(filter).connect(level).connect(speaker.objects)
  src.start()
}

let ripped = 0

export function rip(more) {
  // One little tear for every few centimetres, so the sound follows your finger.
  ripped += more
  if (ripped < 0.05) return
  hiss(0.07 + Math.min(0.09, ripped), 1500 + Math.random() * 500, 2300, 0.075, 0.55)
  ripped = 0
  navigator.vibrate?.(5)
}

export function whoosh() {
  hiss(0.16, 2100, 1300, 0.08, 0.5)
  hiss(0.75, 240, 720, 0.2, 0, 'lowpass')
}

export const slip = () => hiss(0.42, 520, 1150, 0.075, 0)

// Books sliding over a board.
export const shuffle = () => hiss(0.13, 620, 420, 0.05, 0)

// A few things answer with their own small voice, about one in five. An item has it as
// `voice`: [wave, pitch at the start, pitch after .07 s, loudness, length in seconds, only on something hard].
export function voice(t) {
  if (!context || !$('#foley').checked || !t.voice) return
  const [wave, from, to, loud, length, hard] = t.voice,
    now = context.currentTime
  if (hard && (surfaces[t.slot].soft || t.on)) return
  const tone = context.createOscillator(),
    level = context.createGain()
  tone.type = wave
  tone.frequency.setValueAtTime(from, now)
  if (to !== from) tone.frequency.exponentialRampToValueAtTime(to, now + 0.07)
  level.gain.setValueAtTime(0.0001, now)
  level.gain.exponentialRampToValueAtTime(loud, now + 0.008)
  level.gain.exponentialRampToValueAtTime(0.0001, now + length)
  tone.connect(level).connect(speaker.objects)
  tone.start(now)
  tone.stop(now + 0.55)
}
