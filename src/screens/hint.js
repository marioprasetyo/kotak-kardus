// The one line of help: what it says, when it goes away, and that it never covers the thing in your hand.
import * as T from 'three'
import { $ } from '../core/page.js'
import { play } from '../core/state.js'
import { cam } from '../core/stage.js'
import { seat } from './seat.js'

const hint = $('#hint')
let hideAt = performance.now() + 7500

const place = { at: 'high', since: 0 },
  // Where the line would be on the screen in each of its two places.
  spots = { high: null, low: null },
  corner = new T.Vector3()

// `carrying`: on a large screen the buttons for the thing in your hand have the top row, so the line goes below them.
function sit(moves = false) {
  hint.className = (play.active ? 'carrying ' : '') + (moves ? 'moves ' : '') + place.at
}

// Both places depend on how long the sentence is, so they are measured again for every sentence.
function measure() {
  const now = place.at
  for (const at of ['high', 'low']) {
    place.at = at
    sit()
    spots[at] = hint.getBoundingClientRect()
  }
  place.at = now
  sit()
}

export function say(text, duration = 3500) {
  hint.textContent = text
  if (play.active) measure()
  else {
    place.at = 'high'
    sit()
  }
  hint.style.opacity = 1
  hideAt = performance.now() + duration
}

export const hush = () => {
  hint.style.opacity = 0
}

// Shows the last line again.
export const unhush = () => {
  hint.style.opacity = 1
}

// A line that explains how something is done. Once you have done it yourself, it is not explained again.
const known = new Set()
export const learned = (what) => known.add(what)
export const teach = (what, text, duration) => (known.has(what) ? hush() : say(text, duration))

// The part of the screen that the thing in your hand takes, with a little room around it.
function reach() {
  let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity
  play.active.obj.traverseVisible((m) => {
    if (!m.geometry) return
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox()
    const { min, max } = m.geometry.boundingBox
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(m.matrixWorld).project(cam)
      const x = ((corner.x + 1) * innerWidth) / 2, y = ((1 - corner.y) * innerHeight) / 2
      l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y)
    }
  })
  return { left: l - 8, right: r + 8, top: t - 8, bottom: b + 8 }
}

const meet = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top

addEventListener('resize', () => {
  if (play.active) measure()
})

export function tickHint(t) {
  if (hideAt < t) {
    hush()
    hideAt = Infinity
  }
  if (!play.active || !spots.high || hint.style.opacity === '0') return
  const was = place.at,
    held = reach()
  if (seat(place, { high: meet(held, spots.high), low: meet(held, spots.low) }, t) !== was) sit(true)
}
