// The flat packs with the pillow and the bolster: come close, tear the strip, and they fill with air.
import * as T from 'three'
import { cutBtn, reduced } from '../core/page.js'
import { play } from '../core/state.js'
import { cam, redrawShadows } from '../core/stage.js'
import { standing, footprint } from '../items/stacking.js'
import { onGround } from '../room/zones.js'
import { bed, puffs } from '../world.js'
import { surfaces } from '../room/places.js'
import { span, findSpot } from '../hand/place.js'
import { castShadows, hop } from '../hand/resting.js'
import { lookFrom, roomView } from '../camera/camera.js'
import { rip, whoosh } from '../sound/sounds.js'
import { say, hush, learned } from '../screens/hint.js'
import { progress } from '../screens/score.js'

const spot = new T.Vector3(),
  proj = new T.Vector3()

// Tearing. Tapping a flat pack brings the camera close, then you swipe along its red strip.
export const canTear = (t) => t.sealed && !t.on && [0, 1, 3, 5].includes(t.slot)

// Where the pillow will lie once it is full of air.
export function roomToGrow(t) {
  const ground = onGround(t.slot),
    s = surfaces[ground ? 5 : t.slot],
    [w, d] = t.sizes[1],
    [hx, hz] = span(w, d, t.turn),
    others = standing(t, t.slot)
  return findSpot({ x: t.rest.x, z: t.rest.z, w, d, a: t.turn }, { x0: s.x0 + hx, x1: s.x1 - hx, z0: s.z0 + hz, z1: s.z1 - hz }, others, 0.95)
}

export function inspectPack(t) {
  play.closePack = t
  play.leaveAt = Infinity
  const long = t.axis === 'x' ? 1.02 : 1.16
  const eye = new T.Vector3(t.rest.x * 0.985, t.rest.y + long, t.rest.z + 0.42)
  lookFrom(eye, spot.copy(t.rest).setY(t.rest.y + 0.03))
  cutBtn.querySelector('span').textContent = 'Tear open'
  cutBtn.hidden = false
  say('Swipe along the red strip', 6000)
}

// The strip as it lies on the screen, so a swipe follows it whichever way the pack is turned.
function stripOnScreen(t) {
  const half = t.axis === 'x' ? 0.285 : 0.335,
    end = (k) => {
      proj.set(t.axis === 'x' ? half * k : 0, 0.03, t.axis === 'x' ? 0 : half * k).applyMatrix4(t.obj.matrixWorld).project(cam)
      return [(proj.x * innerWidth) / 2, (-proj.y * innerHeight) / 2]
    },
    [a, b] = [end(-1), end(1)]
  return [b[0] - a[0], b[1] - a[1]]
}

export function tearBy(t, dx, dy) {
  const [x, y] = stripOnScreen(t),
    long = Math.hypot(x, y) || 1,
    go = (dx * x + dy * y) / long / (long * 0.86)
  const more = bed.pull(t, play.drag.torn + Math.abs(go), go < 0 ? -1 : 1)
  if (more) { play.changed = true; rip(more) }
  if (t.torn > 0.93) burst(t)
}

function burst(t) {
  t.turn = Math.round(t.turn / (Math.PI / 4)) * (Math.PI / 4)
  const free = roomToGrow(t)
  play.tearing = 0
  learned('pack')
  cutBtn.hidden = true
  play.drag = null
  // A pillow that is still growing throws no shadow yet: an outdated one would ripple over it.
  t.puffing = !reduced
  castShadows(t, !t.puffing)
  redrawShadows()
  bed.burst(t, reduced)
  footprint(t, surfaces[t.slot])
  if (free) hop(t, free.x, t.rest.y, free.z, 0.05)
  whoosh()
  if (!reduced) puffs.puff(t.rest.x, t.rest.y, t.rest.z, t.w, t.d, 1.3)
  play.leaveAt = performance.now() + 1700
  hush()
  progress()
}

export function tickPack(now, dt) {
  const t = play.closePack
  if (!t) return
  if (play.tearing) {
    const more = bed.pull(t, t.torn + dt * (reduced ? 50 : 1.9), 1)
    if (more) rip(more)
    if (t.torn > 0.93) burst(t)
  }
  if (now < play.leaveAt) return
  roomView()
  const cover = bed.items.find((o) => o.goes === t)
  say(cover.worn ? 'So soft!' : 'Now dress it: drop the ' + cover.name.toLowerCase() + ' on it', 4600)
}

let swelling = false
// Shadows are only worked out again once the pillow or the cover lies still.
export function tickSwelling() {
  if (bed.busy) swelling = true
  else if (swelling) {
    swelling = false
    for (const o of bed.items) {
      if (o.puffing && o !== play.active) castShadows(o, true)
      o.puffing = false
    }
    redrawShadows()
  }
}
