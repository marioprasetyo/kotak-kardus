// Putting a cover on the bed, the pillow or the bolster.
import * as T from 'three'
import { reduced } from '../core/page.js'
import { motion, dest, play } from '../core/state.js'
import { redrawShadows } from '../core/stage.js'
import { ray, under } from '../core/pointer.js'
import { facing, riders } from '../items/stacking.js'
import { boxes, bed, items } from '../world.js'
import { surfaces, heightAt } from '../room/places.js'
import { isReady } from '../room/openers.js'
import { hop } from './resting.js'
import { slip } from '../sound/sounds.js'
import { say } from '../screens/hint.js'
import { reward, progress } from '../screens/score.js'

const local = new T.Ray(),
  solid = new T.Box3(),
  spot = new T.Vector3()

// A cover looks for its own thing: the bed cover for the bed, a pillow cover for its pillow.
export function dressAt(t) {
  const { direction: d, origin: o } = ray.ray,
    host = t.goes
  if (host.bed) {
    const p = under(surfaces[0].y, 0)
    if (!p || p.x < -2.6 || p.x > -1.3 || p.z < 0.3 || p.z > 2.36) return -1
    if (boxes.some((b) => b.y > 0.1 && b.state !== 'gone')) return -1
    motion.dress = host
    dest.set(-1.96, surfaces[0].y + 0.1, 1.45)
    return 0
  }
  if (host.slot < 0 || !isReady(host.slot)) return -1
  const a = facing(host), c = Math.cos(a), n = Math.sin(a),
    x = o.x - host.rest.x, z = o.z - host.rest.z
  local.origin.set(x * c - z * n, o.y - host.rest.y, x * n + z * c)
  local.direction.set(d.x * c - d.z * n, d.y, d.x * n + d.z * c)
  solid.min.set(-host.w - 0.03, -0.02, -host.d - 0.03)
  solid.max.set(host.w + 0.03, host.tall + 0.05, host.d + 0.03)
  if (!local.intersectBox(solid, spot)) return -1
  const why = host.sealed ? 'Tear the plastic off first' : riders(host).some((r) => r !== t) ? 'Take the things off it first' : ''
  dest.copy(host.rest).y += host.tall + 0.02
  if (why) {
    motion.refused = why
    motion.wrong = dest.clone()
    return -1
  }
  motion.dress = host
  return host.slot
}

// The cover is on: the folded one is used up, and what it covers has changed its look.
export function putOn(t, host) {
  Object.assign(t, { flight: null, slot: -1, on: null, loose: false, worn: true })
  bed.wear(t, reduced)
  slip()
  if (host.bed) {
    surfaces[0].y = 0.606
    // Whatever lies on the bed hops up while the cover slides under it, from the foot to the head.
    for (const o of items) if (o.slot === 0 && !o.on && o !== play.active) hop(o, o.rest.x, heightAt(0, o.rest.z, o.dz), o.rest.z, 0.1, (2.3 - o.rest.z) * 0.22)
    t.rest.set(-1.96, 0.62, 1.4)
  } else {
    host.give[1] += reduced ? 0 : 4
    host.loose = false
    t.rest.copy(host.rest)
  }
  reward(t, true)
  progress()
  redrawShadows()
  const [pillow, bolster] = bed.items
  if (bed.items.every((o) => !o.goes || o.worn) && (pillow.slot || bolster.slot)) say('Now put the pillow and the bolster on the bed', 4200)
}
