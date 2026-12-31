// All sound leaves through here: the first press that allows it, one limiter, and the music switch.
import { $ } from '../core/page.js'
import { createMusic } from './music.js'

export let context

// Object sounds sit clearly above the music.
export let speaker = null,
  tune = null

export function wakeSound() {
  if (!($('#foley').checked || $('#tune').checked) || !window.AudioContext) return
  // Lets sounds play on an iPhone even when its side switch is on silent.
  if (!context && navigator.audioSession) navigator.audioSession.type = 'playback'
  context ||= new AudioContext()
  if (!speaker) {
    const objects = context.createGain(),
      limit = context.createDynamicsCompressor(),
      level = context.createGain()
    objects.gain.value = 2.2
    limit.threshold.value = -6
    limit.knee.value = 0
    limit.ratio.value = 20
    limit.attack.value = 0.002
    limit.release.value = 0.12
    // The limiter makes everything louder by itself. This takes it back.
    level.gain.value = 0.67
    objects.connect(limit).connect(level).connect(context.destination)
    speaker = { objects, limit }
  }
  if (context.state !== 'running' && !document.hidden) context.resume()
  playTune()
}

export const sleepSound = () => context?.suspend()

let inFinale = false
export function chapterMusic(active) {
  inFinale = active
  if (!active) tune?.resolve?.()
  else if ($('#tune').checked) tune?.celebrate?.()
}

function playTune() {
  if (!$('#tune').checked) return tune?.stop?.()
  if (!context) return
  if (tune) {
    tune.start?.()
    if (inFinale) tune.celebrate?.()
    return
  }
  tune = {}
  createMusic(context, speaker.limit)
    .then((made) => {
      tune = made
      playTune()
    })
    .catch(() => (tune = null))
}

function setTune(on) {
  $('#tune').checked = on
  const b = $('#music')
  b.setAttribute('aria-pressed', on)
  b.title = b.ariaLabel = on ? 'Music off (M)' : 'Music on (M)'
  try {
    localStorage.setItem('kotak-music', on ? 'on' : 'off')
  } catch {}
}

let keptTune = null
try {
  keptTune = localStorage.getItem('kotak-music')
} catch {}
setTune(keptTune !== 'off')
$('#music').onclick = () => {
  setTune(!$('#tune').checked)
  wakeSound()
  playTune()
}
$('#tune').onchange = () => {
  setTune($('#tune').checked)
  wakeSound()
  playTune()
}

// A browser only lets a page make sound after the first press, wherever that lands.
for (const press of ['pointerup', 'keydown']) addEventListener(press, wakeSound, true)
