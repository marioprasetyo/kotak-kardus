// The settled bedroom. Positions in drawers are saved relative to the open drawer.
import { $, hover } from '../core/page.js'
import { play, motion } from '../core/state.js'
import { wake, redrawShadows } from '../core/stage.js'
import { bed, belongings, items, keepsake, boxes } from '../world.js'
import { isEvening, setEvening } from '../look/lights.js'
import { form } from '../items/pose.js'
import { footprint } from '../items/stacking.js'
import { resetBox } from '../unpacking/cartons.js'
import { settle } from '../hand/resting.js'
import { surfaces } from './places.js'
import { BED, RAIL, isWall } from './zones.js'
import { openers, lower, upper, tickOpeners } from './openers.js'
import { progress, ending } from '../screens/score.js'
import { roomView } from '../camera/camera.js'

const all = [...belongings, keepsake]
const doors = [...openers.values()]
const flag = x => typeof x === 'boolean'
const within = (x, bound) => Number.isFinite(x) && Math.abs(x) <= bound

function placement(t) {
  if (t.slot < 0) return t.worn ? 'worn' : null
  return {
    slot: t.slot, rest: t.rest.toArray(), turn: t.turn, loose: !!t.loose, lie: !!t.lie,
    on: t.on?.index ?? -1, spot: t.on ? [t.spot.x, t.spot.z] : null,
    ...(t.sizes ? { sealed: t.sealed, torn: t.torn, way: t.way ?? 1 } : {}),
  }
}

export function capture() {
  return {
    seen: ending.seen,
    gone: boxes.map(b => b.state === 'gone'),
    placed: items.map(placement),
    evening: isEvening,
    doors: doors.map(o => o.on && !o.auto),
    lowerFirst: lower.since < upper.since,
  }
}

// Validate before changing any scene object. A circular stack would break carry().
export function validRoom(r) {
  if (!Array.isArray(r.gone) || r.gone.length !== boxes.length || !r.gone.every(flag)) return false
  if ((r.gone[1] && !r.gone[5]) || (r.gone[2] && !r.gone[6])) return false
  if (!Array.isArray(r.doors) || r.doors.length !== doors.length || !r.doors.every(flag)) return false
  if (!flag(r.evening) || !flag(r.lowerFirst) || !Array.isArray(r.placed)) return false
  if (r.placed.length !== belongings.length && r.placed.length !== all.length) return false
  return r.placed.every((p, i) => {
    const t = all[i]
    if (t.keepsake ? !r.gone.some(Boolean) : !r.gone[t.boxId]) return p === null && !t.keepsake
    if (p === 'worn') return !!t.goes && (t.goes.bed || r.placed[t.goes.index]?.sealed === false)
    if (!p || !Number.isInteger(p.slot) || !surfaces[p.slot] || !within(p.turn, 10000)) return false
    if ((p.slot === RAIL && (!t.hung || t.wall)) || (isWall(p.slot) && !t.wall)) return false
    if (!flag(p.loose) || !flag(p.lie) || !Array.isArray(p.rest) || p.rest.length !== 3 || !p.rest.every(x => within(x, 5))) return false
    if (t.sizes && (!flag(p.sealed) || !within(p.torn, 1) || ![1,-1].includes(p.way))) return false
    if (p.on === -1) return p.spot === null
    if (!Array.isArray(p.spot) || p.spot.length !== 2 || !p.spot.every(x => within(x, 1))) return false
    let below = p.on
    for (let depth = 0; below !== -1; depth++) {
      const base = r.placed[below]
      if (!Number.isInteger(below) || depth >= all.length || base?.slot !== p.slot) return false
      below = base.on
    }
    return true
  })
}

export function restore(r) {
  play.hovered = null
  hover.hidden = true
  motion.pull = motion.parting = motion.on = motion.dress = null
  motion.home = { slot: -1, x: 0 }
  roomView()
  play.read = r.gone.some(Boolean)
  $('#read').hidden = !play.read
  boxes.forEach((b,i) => {
    resetBox(b)
    if (r.gone[i]) {
      b.state = 'gone'
      b.root.visible = b.shadow.visible = false
    }
  })
  doors.forEach((o,i) => {
    o.on = r.doors[i]
    o.auto = false
    o.since = o === lower && !r.lowerFirst ? 1 : 0
  })
  // The right door and basket depend on each other's positions.
  tickOpeners(performance.now(), 1)
  tickOpeners(performance.now(), 1)
  setEvening(r.evening)
  bed.reset()
  items.length = belongings.length
  if (r.placed.length === all.length) items.push(keepsake)
  keepsake.slot = -1
  keepsake.obj.visible = keepsake.shadow.visible = false
  // Reconnect all piles before choosing book and clothing shapes.
  for (const t of items) {
    const p = r.placed[t.index]
    Object.assign(t, {
      slot: p?.slot ?? -1, turn: p?.turn ?? 0, on: items[p?.on] ?? null,
      loose: !!p?.loose, lie: !!p?.lie, puffing: false, flight: null, transforming: false,
      part: 0, slide: [0,0], give: [0,0], perk: [0,0], posed: -1,
    })
    if (t.on) t.spot = { x: p.spot[0], z: p.spot[1] }
    if (t.slot >= 0) t.rest.fromArray(p.rest)
    else t.rest.copy(t.packed.point)
    if (t.sizes && p) {
      bed.pull(t, p.torn, p.way)
      if (!p.sealed) bed.burst(t, true)
    }
    t.obj.visible = t.slot >= 0
  }
  for (const t of items) {
    if (r.placed[t.index] === 'worn') bed.wear(t, true)
    t.shadow.scale.set(t.size[0] * 7, t.size[1] * 9, 1)
    form(t, t.slot, true)
    if (t.slot >= 0) footprint(t, surfaces[t.slot])
  }
  surfaces[BED].y = bed.made ? .606 : .572
  for (const t of items) if (t.on) settle(t)
  for (const t of items) if (!t.on) settle(t)
  ending.seen = r.seen === true
  progress()
  play.changed = false
  redrawShadows()
  wake()
}
