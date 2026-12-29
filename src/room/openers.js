// Doors, drawers and the basket: what opens, how far, and what must be open before something fits.
import { play, motion } from '../core/state.js'
import { ease } from '../core/feel.js'
import { redrawShadows } from '../core/stage.js'
import { DRAWER, LOW, BASKET, DESK, RAIL, isShelf } from './zones.js'
import { door, rightDoor, drawer, drawerLow, basket, deskDrawers, items } from '../world.js'
import { OPEN } from './places.js'
import { say } from '../screens/hint.js'

// Everything that opens. A door turns to `open`. A drawer or the basket slides to `open`, and its box
// (x0 to x1, y0 to y1, and `front` ahead of its middle) is where the pointer finds it.
const swings = (obj, open, what) => ({ obj, open, what, turns: true, shut: 0, on: false, since: 0 })
const slides = (obj, zone, open, x0, x1, y0, y1, front, body, what = 'drawer') => ({ obj, zone, open, x0, x1, y0, y1, front, body, what, shut: obj.position.z, on: false, since: 0 })
export const leftDoor = swings(door, -1.87, 'wardrobe'),
  sideDoor = swings(rightDoor, 1.75, 'shelves'),
  upper = slides(drawer, DRAWER, OPEN, 0.805, 2.555, 0.315, 0.507, 0.03, 0.69),
  lower = slides(drawerLow, LOW, OPEN, 0.805, 2.555, 0.158, 0.284, 0.03, 0.69),
  tray = slides(basket, BASKET, 0.86, 2.0, 2.48, 0.562, 0.8, 0.205, 0.66, 'basket')
export const sliders = [upper, lower, tray, ...deskDrawers.map((d, i) => slides(d, DESK + i, 0.965, d.position.x - 0.286, d.position.x + 0.286, 0.624, 0.732, 0.016, 0.62))]
export const openers = new Map([leftDoor, sideDoor, ...sliders].map((o) => [o.obj, o]))
export const sliderAt = new Map(sliders.map((o) => [o.zone, o]))

// What has to be open before something can go to a place, in order.
export const needs = (zone) =>
  zone === RAIL || zone === 2 ? [leftDoor] : isShelf(zone) ? [sideDoor] : zone === BASKET ? [sideDoor, tray] : sliderAt.has(zone) ? [sliderAt.get(zone)] : []
export const isOpen = (o) => (o.turns ? Math.abs(o.obj.rotation.y) > 1 : o.obj.position.z > o.open - 0.05)
export const isReady = (zone) => needs(zone).every(isOpen)

// A tall thing on the stool stands in the way of the desk drawers.
export const blocking = (o) =>
  isDeskDrawer(o) && items.find((t) => t.slot === 4 && t !== play.active && t.rest.y + t.tall > o.y0 && Math.abs(t.rest.x - o.obj.position.x) < 0.286 + t.dx && t.rest.z - t.dz < o.open + o.front)
export const isDeskDrawer = (o) => o.zone === DESK || o.zone === DESK + 1

export function openUp(o, byHand = false) {
  const t = !o.on && blocking(o)
  if (t) return say(t.name + ' is in the way of the drawer')
  // What opened by itself for something you carry also closes by itself. What you open stays open.
  if (byHand || !o.on) o.auto = !byHand && !o.turns
  o.on = true
  o.since = performance.now()
}

export function toggle(o) {
  play.changed = true
  if (o.on) o.on = false
  else openUp(o, true)
  // The basket goes back in before its door closes.
  if (o === sideDoor && !o.on) tray.on = false
}

// Where each one should be right now.
function wanted(o) {
  if (o === sideDoor && basket.position.z > tray.shut + 0.1) return o.open
  if (o === tray && !(o.on && isOpen(sideDoor))) return o.shut
  // With both big drawers open the upper one draws back, so you can see into the lower one.
  if (o === upper && o.on && lower.on && lower.since > o.since) return 0.86
  return o.on ? o.open : o.shut
}

let moving = false
// Moves them a little further. Returns true while anything moves.
export function tickOpeners(t, a) {
  let opens = false
  for (const o of openers.values()) {
    if (o.auto && o.on) {
      if (play.active && motion.waits === o.zone) o.since = t
      else if (t - o.since > 1300) o.on = false
    }
    const goal = wanted(o),
      now = o.turns ? o.obj.rotation.y : o.obj.position.z
    if (now === goal) continue
    opens = true
    if (o.turns) o.obj.rotation.y = ease(now, goal, a)
    else o.obj.position.z = ease(now, goal, a)
  }
  // Nobody can see the basket behind its closed door, so it is not drawn then.
  basket.visible = rightDoor.rotation.y !== 0 || basket.position.z !== tray.shut
  if (moving && !opens) redrawShadows()
  return (moving = opens)
}
