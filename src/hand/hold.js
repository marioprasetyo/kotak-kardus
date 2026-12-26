// Picking up, carrying, turning and letting go.
import * as T from 'three'
import { hover, reduced } from '../core/page.js'
import { play, motion, held, grip, dest } from '../core/state.js'
import { clamp } from '../core/feel.js'
import { redrawShadows, canvas } from '../core/stage.js'
import { cast, ray } from '../core/pointer.js'
import { matched } from '../items/kinds.js'
import { facing, stackTall, flatAngle, footprint, riders } from '../items/stacking.js'
import { form } from '../items/pose.js'
import { RAIL, isWall, hangs, isShelf, isCase } from '../room/zones.js'
import { surfaces } from '../room/places.js'
import { isReady, sliders, isDeskDrawer, needs, openUp } from '../room/openers.js'
import { poseBox } from '../unpacking/cartons.js'
import { landAt } from './landing.js'
import { castShadows, shadowFloor, unloose } from './resting.js'
import { inRow, pulledOut, part, keepParted, letBack, stillParting } from './parting.js'
import { aim, roomView } from '../camera/camera.js'
import { beginCarry } from '../camera/closeup.js'
import { sound } from '../sound/sounds.js'
import { say, hush } from '../screens/hint.js'
import { offer } from '../screens/actions.js'

const spot = new T.Vector3()
const LIFT = 0.07

// How much closer to your eye a book has to be to stand in front of its row.
const toFront = (t) => pulledOut(t) / Math.max(0.3, -ray.ray.direction.z)

export function select(t, x, y) {
  play.active = t
  // Catching an item in the air is allowed.
  t.flight = null
  offer(t)
  t.savedTurn = t.turn
  play.hovered = null
  hover.hidden = true
  Object.assign(motion, { following: false, pointerX: x, pointerY: y, zone: -1, on: null, refused: '', lift: 0, waits: -1 })
  // Start exactly where the item is, then rise a little toward the hand.
  cast(x, y)
  beginCarry()
  held.copy(t.obj.position).add(grip)
  motion.goalDepth = held.clone().sub(ray.ray.origin).dot(ray.ray.direction)
  motion.depth = [motion.goalDepth, 0]
  held.sub(ray.ray.at(motion.goalDepth, spot))
  motion.off = held.toArray().map((n) => [n, 0])
  motion.goalOff.copy(held).setY(held.y + LIFT)
  // A book is pulled out of its row to the front, not up through its neighbours.
  const row = t.upright && inRow(t, t.slot)
  motion.parting = null
  motion.home = row ? { slot: t.slot, x: t.rest.x } : { slot: -1, x: 0 }
  motion.pull = row ? { x: t.rest.x, z: t.rest.z, out: pulledOut(t) } : null
  if (row) {
    motion.goalOff.setY(held.y + 0.01)
    motion.goalDepth -= toFront(t)
  }
  motion.raise = [0, 0]
  motion.tilt = [[0, 0], [0, 0]]
  motion.last.copy(t.obj.position)
  motion.yaw = [facing(t), 0]
  // Things that tumbled out of a box straighten up in your hand.
  if (t.loose) t.turn = 0
  motion.goalYaw = facing(t)
  t.give[1] -= reduced ? 0 : t.plush ? 1.5 : 0.7
  castShadows(t, false)
  redrawShadows()
  say(t.name + (t.goes ? ' · Drop it on the ' + t.goes.name.toLowerCase() : t.wall ? ' · Any wall' : t.hung ? ' · Rail, drawer or shelf' : ''), Infinity)
  t.shadow.position.copy(t.rest).y += shadowFloor
  if (aim.view === 1) roomView()
  sound(true, t.speed, true)
}

// Aim the held item at what is under the pointer.
export function follow(x, y) {
  motion.pointerX = x
  motion.pointerY = y
  motion.following = true
  const t = play.active,
    zone = landAt(t, x, y - motion.lift),
    { direction, origin } = ray.ray
  form(t, zone)
  part()
  const row = inRow(t, zone, motion.on)
  const place = zone < 0 ? motion.refused : motion.dress ? 'Put it on the ' + motion.dress.name.toLowerCase() : motion.on ? 'On ' + (motion.on.name.startsWith('School') ? 'the ' : '') + motion.on.name.toLowerCase() : surfaces[zone].name
  if (zone !== motion.zone || place !== motion.place) {
    motion.zone = zone
    motion.place = place
    say(t.name + (place ? ' · ' + place : ''), Infinity)
  }
  const wrong = zone < 0 && motion.refused
  if (zone >= 0 || wrong) {
    held.copy(wrong ? motion.wrong : dest)
    held.y += zone === RAIL ? 0.027 : isWall(zone) ? 0 : row ? 0.01 : LIFT
    // Pictures float a little in front of their wall.
    if (isWall(zone)) held.addScaledVector(spot.set(Math.sin(surfaces[zone].angle), 0, Math.cos(surfaces[zone].angle)), 0.07)
    // Wait in front of a closed door or drawer until it has opened.
    if (zone >= 0 && !isReady(zone)) held.z = Math.max(held.z, surfaces[zone].z1 > 0.7 ? 1.05 : 0.93)
    held.add(grip)
    motion.goalDepth = held.clone().sub(origin).dot(direction)
    motion.goalOff.copy(held).sub(ray.ray.at(motion.goalDepth, spot))
    // In front of the row, still exactly under the pointer.
    if (row && isReady(zone)) motion.goalDepth -= toFront(t)
    if (zone !== motion.waits) {
      motion.waits = zone
      motion.since = performance.now()
    }
    // Something tall on the stool cannot share the space with an open desk drawer.
    if (zone === 4) for (const o of sliders) if (o.on && isDeskDrawer(o) && surfaces[4].y + stackTall(t) > o.y0) o.on = false
  } else {
    // Over nothing: stay under the pointer at the same distance, but inside the room.
    motion.waits = -1
    motion.goalOff.set(0, 0, 0)
    let far = motion.goalDepth
    if (direction.z < 0) far = Math.min(far, (0.5 - origin.z) / direction.z)
    if (direction.y < 0) far = Math.min(far, (0.05 + grip.y - origin.y) / direction.y)
    motion.goalDepth = Math.max(0.9, far)
  }
  if (zone >= 0) motion.goalYaw = hangs(zone) ? surfaces[zone].angle : motion.dress ? (motion.dress.bed ? 0 : facing(motion.dress)) : flatAngle(t, zone, motion.on)
  // The shadow marks the landing place. It glides there, unless the height changes.
  t.shadow.visible = zone >= 0 && !hangs(zone)
  if (t.shadow.visible && Math.abs(t.shadow.position.y - dest.y - shadowFloor) > 0.03) t.shadow.position.copy(dest).y += shadowFloor
  t.shadow.material.opacity = 0.36
}

export function drop(zone = -1) {
  if (!play.active) return
  const t = play.active,
    award = !matched(play.active),
    on = zone >= 0 ? motion.on : null,
    dress = zone >= 0 ? motion.dress : null
  offer(null)
  if (zone < 0) t.turn = t.savedTurn
  if (hangs(zone) || dress) t.turn = 0
  if (zone >= 0) {
    needs(zone).forEach((o) => openUp(o))
    unloose(t)
    t.slot = zone
    t.on = on
    if (on) t.spot = motion.spot
    t.rest.copy(dest)
    keepParted(t)
  } else letBack()
  motion.on = t.on
  form(t, t.slot)
  if (!hangs(t.slot)) footprint(t, surfaces[t.slot])
  if (!isShelf(t.slot) && !isCase(t.slot)) t.lie = false
  const p = t.obj.position,
    along = Math.hypot(p.x - t.rest.x, p.z - t.rest.z),
    fall = Math.max(0, p.y - t.rest.y),
    // Let go right above the place and it simply falls. Otherwise it travels there in an arc.
    straight = along < 0.14 && fall < 0.3
  t.flight = {
    start: p.clone(),
    from: t.obj.quaternion.clone(),
    to: new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP, facing(t)),
    straight,
    duration: reduced ? 0.05 : straight ? clamp(Math.sqrt((2 * fall) / 8), 0.09, 0.24) : clamp(0.15 + p.distanceTo(t.rest) * 0.13, 0.19, 0.46),
    age: 0,
    valid: zone >= 0,
    award,
    dress,
    arc: straight ? 0 : Math.min(0.34, p.distanceTo(t.rest) * 0.2),
  }
  // A book goes to the front of its row first, waits until the others have made way, and is pushed in.
  if (inRow(t, t.slot) && reduced) t.flight.duration = 0.001
  else if (inRow(t, t.slot)) {
    const f = t.flight,
      push = pulledOut(t),
      far = Math.hypot(along, fall)
    f.push = push
    f.arc = far > 0.4 ? f.arc : 0
    f.turn = clamp(0.06 + far * 0.13, 0.08, 0.4) + (stillParting() ? 0.12 : 0)
    f.duration = f.turn + 0.17
  }
  t.shadow.visible = !hangs(t.slot) && !dress
  t.shadow.position.copy(t.rest).y += shadowFloor
  play.active = null
  play.drag = null
  hush()
  if (zone < 0 && motion.refused) say(motion.refused)
}

export function rotateToy(way = 1) {
  if (!play.active || hangs(motion.zone)) return
  // On a shelf, turning a book lays it down or stands it up.
  if (play.active.book && !motion.on && (isShelf(motion.zone) || isCase(motion.zone)) && !riders(play.active).length) {
    play.active.lie = !play.active.lie
    follow(motion.pointerX, motion.pointerY)
    sound(true, 60, true)
    return
  }
  // One clear step at a time.
  play.active.turn += (Math.PI / 4) * way
  motion.goalYaw += (Math.PI / 4) * way
  if (motion.following) follow(motion.pointerX, motion.pointerY)
  sound(true, 60, true)
}

export function abortGesture(){
 const b=play.drag?.box
 if(b?.state==='sealed'){b.cut=0;poseBox(b)}
 play.drag=null
 drop(-1)
 canvas.style.cursor='grab'
}
