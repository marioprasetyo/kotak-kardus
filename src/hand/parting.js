// Books on a shelf slide aside for the one in your hand, so you can put it between any two of them.
// While you hold it they only try: they go back when you move on, and stay when you let go.
import { dest, motion, play } from '../core/state.js'
import { glide } from '../core/feel.js'
import { reduced } from '../core/page.js'
import { redrawShadows } from '../core/stage.js'
import { carry } from './resting.js'
import { stands } from '../items/pose.js'
import { isShelf, isCase } from '../room/zones.js'
import { items } from '../world.js'
import { surfaces } from '../room/places.js'
import { arrange, closeHole } from './row.js'
import { shuffle } from '../sound/sounds.js'

// A held book waits this far in front of the row, and is pushed in from there. So it never goes through another book.
const FRONT = 0.03
export const pulledOut = (t) => 2 * t.d + FRONT

// Whether a book stands (or would stand) in a row at this place.
export const inRow = (t, zone, on = t.on) => !!t.book && !on && (isShelf(zone) || isCase(zone)) && stands(t, zone)
const byPlace = (a, b) => a.rest.x - b.rest.x
const rowAt = (t, id) => items.filter((o) => o !== t && o.slot === id && !o.on && o.book && o.upright).sort(byPlace)
const asRow = (list) => list.map((o) => ({ x: o.rest.x, w: o.w }))

// The last answer, so that a trembling hand changes nothing.
const last = { t: null, id: -1, first: null, at: -1 }

// Finds the place for a standing book at x on shelf `id` and puts it in `dest`. Who has to slide is in motion.parting.
export function standAmong(t, id, x, calm = false) {
  const s = surfaces[id]
  let row = rowAt(t, id)
  // Everything else on the shelf stays where it is, unless it stands so far back that books pass in front of it.
  const deep = 2 * Math.max(t.d, ...row.map((o) => o.d)),
    walls = items.filter((o) => o !== t && o.slot === id && !o.on && !row.includes(o) && o.rest.z + o.dz > s.z1 - deep).map((o) => [o.rest.x - o.dx, o.rest.x + o.dx])
  row = row.filter((o) => {
    const [a, b] = [o.rest.x - o.w, o.rest.x + o.w],
      stuck = walls.some((w) => a < w[1] - 0.001 && b > w[0] + 0.001)
    if (stuck) walls.push([a, b])
    return !stuck
  })
  // The free stretches between those, the nearest first.
  const parts = []
  let l = s.x0
  for (const [a, b] of walls.sort((a, b) => a[0] - b[0])) {
    if (a - 0.002 > l) parts.push([l, a - 0.002])
    l = Math.max(l, b + 0.002)
  }
  if (l < s.x1) parts.push([l, s.x1])
  const away = ([a, b]) => Math.max(0, a - x, x - b)
  for (const [a, b] of parts.sort((p, q) => away(p) - away(q))) {
    const list = row.filter((o) => o.rest.x > a && o.rest.x < b),
      from = motion.home.slot === id && motion.home.x > a && motion.home.x < b ? motion.home.x : null,
      was = last.t === t && last.id === id && last.first === a ? last.at : -1,
      got = arrange(asRow(list), t.w, x, a, b, { from, was, calm })
    if (!got) continue
    Object.assign(last, { t, id, first: a, at: got.at })
    dest.set(got.x, s.y, s.z1 - t.d)
    motion.parting = list.map((o, i) => [o, got.slides[i]]).filter(([, far]) => far)
    return true
  }
  return false
}

// Lets the books slide to where motion.parting wants them, and all others back. Not before the held one is out of its row.
export function part() {
  let news = false
  for (const o of items) {
    const far = !motion.pull && motion.parting?.find(([b]) => b === o)?.[1] || 0
    if (Math.abs(far - o.part) < 1e-6) continue
    o.part = far
    news = true
  }
  if (news) shuffle()
}

// You let go: the books stay where they slid to. Where it stood before, the row closes.
export function keepParted(t) {
  const { home } = motion
  let moved = motion.parting || []
  if (home.slot >= 0 && t.slot !== home.slot) {
    const row = rowAt(t, home.slot),
      far = closeHole(asRow(row), t.book.up[0], home.x)
    moved = moved.concat(row.map((o, i) => [o, far[i]]).filter(([, far]) => far))
  }
  for (const [o, far] of moved) {
    o.rest.x += far
    // The picture does not jump: what is still to go is now measured from the new place.
    o.slide[0] -= far
    o.part = 0
  }
  motion.parting = null
  if (moved.length) shuffle()
}

// Nobody holds a book over them any more.
export function letBack() {
  motion.parting = null
  last.t = null
  part()
}

// Whether the books are still making way, so the new one waits a moment before it goes in.
export const stillParting = () => items.some((o) => Math.abs(o.slide[0] - o.part) > 0.004)

// One step of sliding. Returns true while a book moves.
export function tickSlide(t, dt) {
  if (t.slide[0] === t.part && !t.slide[1]) return false
  if (reduced) t.slide = [t.part, 0]
  else glide(t.slide, t.part, 26, dt)
  if (Math.abs(t.slide[0] - t.part) < 0.0002 && Math.abs(t.slide[1]) < 0.004) {
    t.slide = [t.part, 0]
    if (!play.active) redrawShadows()
  }
  if (t !== play.active && !t.flight) {
    t.obj.position.x = t.shadow.position.x = t.rest.x + t.slide[0]
    carry(t)
  }
  return true
}
