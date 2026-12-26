// The camera comes closer when you carry something to the wardrobe or the bookcase, and goes back after the drop.
import * as T from 'three'
import { motion, play } from '../core/state.js'
import { cam } from '../core/stage.js'
import { ray, cast } from '../core/pointer.js'
import { stackTall } from '../items/stacking.js'
import { isCase } from '../room/zones.js'
import { desiredPos, aim, closeUp, startMove, views, leaveCloseUp } from './camera.js'

const spot = new T.Vector3()

// The corners that must stay in view, and how far to go at most (1 would be all the way).
const box8 = (x0, x1, y0, y1, z) => [[x0, y0, z], [x1, y0, z], [x0, y1, z], [x1, y1, z]].map((p) => new T.Vector3(...p))
const PLACES = {
  wardrobe: { wall: 0.7, most: 0.46, least: 0.22, see: [...box8(0.77, 2.6, 0.12, 2.12, 0.7), ...box8(0.82, 2.54, 0.14, 0.5, 1.22)] },
  bookcase: { wall: 0.24, most: 0.6, least: 0.3, see: box8(-2.76, -1.93, 1.17, 1.93, 0.24) },
}

const viewer = new T.PerspectiveCamera()

// Which storage furniture the pointer is over. The camera uses it to step closer.
export function furniture() {
  const { direction: d, origin: o } = ray.ray
  if (d.z > -0.01) return ''
  const inside = (z, x0, x1, y0, y1) => {
    const k = (z - o.z) / d.z,
      x = o.x + d.x * k,
      y = o.y + d.y * k
    return x > x0 && x < x1 && y > y0 && y < y1
  }
  return inside(0.72, 0.7, 2.66, -0.12, 2.5) ? 'wardrobe' : inside(0.24, -2.8, -1.9, 1.12, 2) ? 'bookcase' : ''
}

function stepCloser(place) {
  const { wall, most, least, see } = PLACES[place]
  cast(motion.pointerX, motion.pointerY - motion.lift)
  const { origin: o, direction: d } = ray.ray,
    all = (wall - o.z) / d.z
  viewer.copy(cam, false)
  // How far the furniture sticks out of the picture, left/right and up/down, at a step k.
  const over = (k) => {
    viewer.position.copy(o).addScaledVector(d, all * k).add(shift)
    viewer.updateMatrixWorld()
    let l = 0, r = 0, b = 0, t = 0
    for (const p of see) {
      spot.copy(p).project(viewer)
      l = Math.min(l, spot.x + 0.95)
      r = Math.max(r, spot.x - 0.95)
      b = Math.min(b, spot.y + 0.9)
      t = Math.max(t, spot.y - 0.95)
    }
    return [l + r, b + t]
  }
  const shift = new T.Vector3()
  let k = most
  while (k > least && over(k).some((n) => Math.abs(n) > 0.001)) k -= 0.02
  // Pointing at a far corner: move aside just enough to see all of it.
  for (let i = 0; i < 6; i++) {
    const [x, y] = over(k),
      half = Math.tan(cam.fov * 0.00873) * all * (1 - k)
    shift.x += x * half * cam.aspect
    shift.y += y * half
  }
  over(k)
  desiredPos.copy(viewer.position)
  desiredPos.x -= aim.pan
  closeUp.on = place
  startMove()
  document.body.classList.add('near')
}

function stepBack() {
  desiredPos.fromArray(views[0])
  leaveCloseUp()
  closeUp.fresh = false
  startMove()
}

// You just picked something up. If that was at the furniture itself, the camera waits longer before it comes closer.
export function beginCarry() {
  closeUp.near = furniture()
  closeUp.fresh = !closeUp.near
  closeUp.since = performance.now()
}

export function tickCloseUp(now) {
  const c = closeUp
  if (play.active) c.back = 0
  if (play.active && motion.following) {
    if (c.on) return
    // Only when the thing in your hand could go there.
    const near = motion.near === 'bookcase' && stackTall(play.active) > 0.3 ? '' : motion.near
    if (near !== c.near) {
      c.near = near
      c.since = now
    }
    // Passing by is not enough, and neither is picking something up from there.
    if (!near) c.fresh = true
    else if (aim.view === 0 && !play.steer && !play.second && aim.fov > 34 && now - c.since > (c.fresh ? 260 : motion.home.slot >= 0 ? 450 : 900)) stepCloser(near)
  } else if (c.on && !play.active && !play.drag) {
    // Long enough to see it land. Whoever is sorting books gets time to take the next one, and then it stays.
    if (!c.back) c.back = now + (isCase(motion.home.slot) && isCase(motion.zone) ? 2600 : 750)
    else if (now > c.back) stepBack()
  }
}
