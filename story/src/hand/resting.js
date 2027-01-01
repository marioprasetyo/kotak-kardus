// An item at rest: exactly in its place, with everything that lies on it, and the moment it touches down.
import * as T from 'three'
import { reduced } from '../core/page.js'
import { play } from '../core/state.js'
import { redrawShadows } from '../core/stage.js'
import { riders, facing } from '../items/stacking.js'
import { form } from '../items/pose.js'
import { hangs } from '../room/zones.js'
import { boxes, puffs, items } from '../world.js'
import { surfaces } from '../room/places.js'
import { sliderAt } from '../room/openers.js'
import { resetPacked } from '../unpacking/packing.js'

export const shadowFloor = 0.009

const swing = new T.Quaternion()

export function castShadows(t, on) {
  if (t.sharedShade) t.restingShade = on
  const cast = on && (!t.sharedShade || hangs(t.slot))
  t.obj.traverse((m) => {
    if (m.isMesh) m.castShadow = cast
  })
  for (const o of riders(t)) castShadows(o, on)
}

// Put an item exactly where it belongs, together with everything lying on it.
export function settle(t) {
  t.obj.position.copy(t.rest).x += t.slide[0]
  t.obj.scale.setScalar(1)
  t.obj.rotation.set(t.slot < 0 ? t.packed.tilt : 0, t.slot < 0 ? t.packed.yaw : facing(t), 0)
  t.shadow.visible = t.slot >= 0 && !hangs(t.slot)
  t.shadow.position.copy(t.obj.position).y += shadowFloor
  t.shadow.rotation.z = t.obj.rotation.y
  t.shadow.material.opacity = 0.51
  if (t.book && t.slot < 0) t.upright = !t.packedFlat
  form(t, t.slot, !t.book || t.slot < 0)
  castShadows(t, !t.puffing)
  t.flight = null
  if (t.slot < 0) resetPacked(t, boxes)
  carry(t)
  restOn(t)
  redrawShadows()
}

function restOn(t) {
  for (const o of riders(t)) {
    o.slot = t.slot
    o.rest.copy(o.obj.position)
    // Places in a drawer are remembered as if it were open.
    const s = sliderAt.get(t.slot)
    if (s) o.rest.z += s.open - s.obj.position.z
    restOn(o)
  }
}

// Everything on an item moves, turns and squashes with it.
export function carry(t) {
  for (const o of riders(t)) {
    if (o === play.active || o.flight) continue
    t.obj.updateMatrix()
    o.obj.position.set(o.spot.x, t.top, o.spot.z).applyMatrix4(t.obj.matrix)
    o.obj.quaternion.copy(t.obj.quaternion).multiply(swing.setFromAxisAngle(T.Object3D.DEFAULT_UP, o.turn))
    o.shadow.visible = t.obj.visible
    o.shadow.position.copy(o.obj.position).y += shadowFloor
    o.shadow.rotation.z = o.obj.rotation.y
    carry(o)
  }
}

// Whatever lies on an item is put in place together with it.
export function unloose(t) {
  t.loose = false
  riders(t).forEach(unloose)
}

// The moment of touching down: a squash or a rock, a little dust, and the neighbours feel it.
export function touchDown(t, strength) {
  if (reduced) return
  t.give[1] += (t.plush ? 3.4 : 1.7) * strength
  const under = surfaces[t.slot]
  if (!hangs(t.slot) && !sliderAt.has(t.slot)) puffs.puff(t.rest.x, t.rest.y, t.rest.z, t.dx, t.dz, strength * (under.soft ? 0.5 : 1))
  if (t.on) t.on.give[1] += t.on.plush ? 1.6 : 0.4
  if (!under.soft && !t.on) return
  for (const o of items) {
    const far = Math.hypot(o.rest.x - t.rest.x, o.rest.z - t.rest.z)
    if (o !== t && o !== play.active && o.slot === t.slot && !o.on && !o.flight && far < 0.42) o.give[1] += (1 - far / 0.42) * 0.9 * strength
  }
}

// A small jump to a new place, without the thud of being dropped.
export function hop(t, x, y, z, arc, wait = 0) {
  const q = new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP, facing(t))
  t.rest.set(x, y, z)
  if (reduced) return settle(t)
  t.flight = { start: t.obj.position.clone(), from: t.obj.quaternion.clone(), to: q, duration: 0.42, age: -wait, valid: false, quiet: true, arc }
}
