// Where the item in your hand would land: on a pile, on a surface, in storage, on a wall, or over its own thing.
import * as T from 'three'
import { motion, dest } from '../core/state.js'
import { clamp } from '../core/feel.js'
import { ray, cast, under, pixelsAway } from '../core/pointer.js'
import { folds, alike, within, facing, riders, carries, block, standing } from '../items/stacking.js'
import { pose } from '../items/pose.js'
import { items } from '../world.js'
import { surfaces, lying, RUG_TOP, heightAt, RUG } from '../room/places.js'
import { findSpot, span, push } from './place.js'
import { storageAt } from './storage.js'
import { wallAt } from './walls.js'
import { dressAt } from './covers.js'
import { furniture } from '../camera/closeup.js'

// Scratch space, so nothing new is made while you drag.
const local = new T.Ray(),
  solid = new T.Box3(),
  spot = new T.Vector3()

function pileAt(t) {
  if (!t.book && !folds(t)) return null
  let far = Infinity,
    found = null
  for (const s of items) {
    if (s === t || !s.top || !alike(s, t) || s.slot < 0 || s.flight || s.hung?.visible || within(t, s)) continue
    const { origin: o, direction: d } = ray.ray,
      a = facing(s),
      c = Math.cos(a),
      n = Math.sin(a),
      x = o.x - s.rest.x,
      z = o.z - s.rest.z
    local.origin.set(x * c - z * n, o.y - s.rest.y, x * n + z * c)
    local.direction.set(d.x * c - d.z * n, d.y, d.x * n + d.z * c)
    solid.min.set(-s.w - 0.01, -0.008, -s.d - 0.01)
    solid.max.set(s.w + 0.01, s.top + 0.012, s.d + 0.01)
    if (!local.intersectBox(solid, spot)) continue
    const reach = spot.distanceTo(local.origin)
    if (reach < far) {
      far = reach
      found = s
    }
  }
  for (let up = found; up; up = riders(up).find((o) => o !== t && alike(o, t))) found = up
  return found && carries(found, t) ? found : null
}

// What the pointer is over, and the closest place there where the item fits. The answer is put in
// `dest`, with motion.on for the item it would lie on and motion.refused when there is no room.
export function landAt(t, x, y) {
  motion.on = motion.parting = null
  motion.refused = ''
  if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) return -1
  cast(x, y)
  motion.near = t.wall || t.kind === 'bedding' ? '' : furniture()
  motion.dress = null
  if (t.wall) {
    const wall = wallAt(t)
    if (wall >= 0) return wall
  }
  if (t.goes) {
    const zone = dressAt(t)
    if (zone >= 0 || motion.refused) return zone
  }
  // Books lie down, unless a shelf below makes them stand.
  if (t.book) pose(t, false)
  let best = Infinity,
    id = -1
  const pile = pileAt(t)
  if (pile) {
    const others = riders(pile).filter((o) => o !== t).map((o) => block(o, o.spot.x, o.spot.z, o.turn)),
      free = findSpot(block(t, 0, 0, t.turn), { x0: 0, x1: 0, z0: 0, z1: 0 }, others)
    if (free) {
      motion.on = pile
      motion.spot = { x: 0, z: 0 }
      dest.set(pile.rest.x, pile.rest.y + pile.top, pile.rest.z)
      return pile.slot
    }
  }
  // On top of something flat. The item has to be over it, not only near it.
  for (const s of items) {
    if (s === t || !carries(s, t)) continue
    const top = s.rest.y + s.top,
      a = facing(s),
      c = Math.cos(a),
      n = Math.sin(a)
    for (const part of [1, 0]) {
      const p = under(top, part)
      if (!p) continue
      const lx = (p.x - s.rest.x) * c - (p.z - s.rest.z) * n,
        lz = (p.x - s.rest.x) * n + (p.z - s.rest.z) * c
      if (Math.abs(lx) > s.w || Math.abs(lz) > s.d) continue
      const [hx, hz] = span(t.w, t.d, t.turn),
        ax = Math.max(s.w - hx, s.w * 0.3),
        az = Math.max(s.d - hz, s.d * 0.3)
      // The same kind of thing makes a neat pile.
      const neat = Math.hypot(p.x - s.rest.x, p.z - s.rest.z) < 0.06 && alike(s, t)
      const free = findSpot(block(t, neat ? 0 : lx, neat ? 0 : lz, t.turn), { x0: -ax, x1: ax, z0: -az, z1: az }, riders(s).filter((o) => o !== t).map((o) => block(o, o.spot.x, o.spot.z, o.turn)))
      const score = part ? 0 : 12
      if (!free || score >= best) continue
      best = score
      id = s.slot
      motion.on = s
      motion.spot = free
      dest.set(s.rest.x + free.x * c + free.z * n, top, s.rest.z - free.x * n + free.z * c)
    }
  }
  if (id >= 0 && best === 0) return id
  const storage = storageAt(t)
  if (storage >= 0) {
    motion.on = null
    return storage
  }
  if (motion.refused) return -1
  const near = Math.max(48, innerHeight * 0.09)
  for (const i of [0, 1, 4, 5]) {
    const s = surfaces[i],
      a = lying(t, i) + t.turn,
      [hx, hz] = span(t.w, t.d, a)
    const area = { x0: s.x0 + hx, x1: s.x1 - hx, z0: s.z0 + hz, z1: s.z1 - hz }
    // The stool is small. Bigger things may hang over its edge a little.
    if (i === 4) for (const k of ['x', 'z']) if (area[k + 0] > area[k + 1]) area[k + 0] = area[k + 1] = (area[k + 0] + area[k + 1]) / 2
    const others = standing(t, i)
    for (const part of [1, 0.5, 0]) {
      const p = under(i === 5 ? RUG_TOP : s.y, part)
      if (!p) continue
      const inside = p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1
      const wide = i === 4 && Math.max(hx, hz) > 0.235
      const free = !wide && findSpot(block(t, p.x, p.z, a), area, others, 0.5)
      if (!free) {
        if (inside && part === 1) {
          motion.refused = wide ? 'Too big for the stool' : 'No room here'
          motion.wrong = p.clone()
        }
        continue
      }
      // An edge pulls the item in from close by. Neighbours may push it further.
      if (pixelsAway(clamp(p.x, area.x0, area.x1), p.y, clamp(p.z, area.z0, area.z1), part) > near) continue
      const score = pixelsAway(free.x, p.y, free.z, part) + (1 - part) * 18 + (i === 5 ? 4 : 0)
      if (score >= best) continue
      best = score
      motion.on = null
      id = i
      dest.set(free.x, heightAt(i, free.z, hz), free.z)
      if (i === 5) {
        // Standing partly on the rug counts as standing on it, so nothing sinks into its edge.
        const me = block(t, free.x, free.z, a)
        dest.y = push(me, RUG) ? RUG_TOP : s.y
        id = Math.abs(free.x - RUG.x) < RUG.w && Math.abs(free.z - RUG.z) < RUG.d ? 3 : 5
      }
    }
  }
  if (id >= 0) motion.refused = ''
  return id
}
