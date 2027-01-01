// Everything that moves by itself in a frame: the item in your hand, in the air, or still wobbling.
import * as T from 'three'
import { reduced } from '../core/page.js'
import { play, motion, held, grip, dest } from '../core/state.js'
import { glide, clamp, sway, ease } from '../core/feel.js'
import { cast, ray } from '../core/pointer.js'
import { twin } from '../look/surface.js'
import { facing } from '../items/stacking.js'
import { animateFold } from '../items/pose.js'
import { items, bed, boxes } from '../world.js'
import { surfaces } from '../room/places.js'
import { isReady, needs, openUp, sliderAt } from '../room/openers.js'
import { putOn } from './covers.js'
import { carry, settle, touchDown } from './resting.js'
import { follow } from './hold.js'
import { cam } from '../core/stage.js'
import { part, tickSlide } from './parting.js'
import { sound, voice } from '../sound/sounds.js'
import { progress } from '../screens/score.js'

const spot = new T.Vector3(),
  swing = new T.Quaternion(),
  lean = new T.Euler(),
  // Where the camera was in the last picture.
  eye = new T.Vector3()

// Moves everything that is in the hand, in the air or still wobbling. Returns true while anything moves.
export function tickItems(dt, cameraMoved) {
  let lively = false
  if (play.active) {
    const t = play.active,
      p = t.obj.position
    if (motion.inHand) {
      // Keep the object clear of the central drop area and the right-hand
      // controls. Leaving it at pickup depth would bury it behind the furniture.
      const a = reduced ? 1 : 1 - Math.exp(-13 * dt)
      motion.pointerX += (innerWidth * .23 - motion.pointerX) * a
      motion.pointerY += (innerHeight * .58 - motion.pointerY) * a
      motion.goalDepth = Math.min(1.95, cam.position.y - .17, cam.position.z - .86)
    }
    if (motion.following && cameraMoved) follow(motion.pointerX, motion.pointerY)
    if (motion.waits >= 0 && !isReady(motion.waits)) {
      if (performance.now() - motion.since > 130) needs(motion.waits).forEach((o) => openUp(o))
      motion.opening = true
    } else if (motion.opening) {
      motion.opening = false
      if (motion.following) follow(motion.pointerX, motion.pointerY)
    }
    // Straight under the pointer in the same frame. Only distance and nudges take time.
    glide(motion.raise, motion.lift, 24, dt)
    cast(motion.pointerX, motion.pointerY - motion.raise[0])
    // When the camera moves, the thing stays where it is in the room. Without this it would lag behind and dip into the furniture.
    if (motion.following && cameraMoved) motion.depth[0] -= spot.copy(ray.ray.origin).sub(eye).dot(ray.ray.direction)
    const quick = reduced ? 90 : 1
    ray.ray.at(glide(motion.depth, motion.goalDepth, 17 * quick, dt), held)
    motion.goalOff.toArray().forEach((goal, i) => held.setComponent(i, held.getComponent(i) + glide(motion.off[i], goal, 21 * quick, dt)))
    // It hangs from the point you hold, so its base trails behind when you move.
    spot.copy(held).sub(grip)
    const vx = (spot.x - motion.last.x) / Math.max(dt, 0.004),
      vz = (spot.z - motion.last.z) / Math.max(dt, 0.004)
    motion.last.copy(spot)
    const heavy = clamp(40 / t.speed, 0.8, 1.4)
    lean.set(
      sway(motion.tilt[0], reduced ? 0 : clamp(vz * 0.075, -0.2, 0.2), 13 / heavy, 0.5, dt),
      0,
      sway(motion.tilt[1], reduced ? 0 : clamp(-vx * 0.1, -0.3, 0.3), 13 / heavy, 0.5, dt),
    )
    swing.setFromEuler(lean)
    p.copy(held).sub(spot.copy(grip).applyQuaternion(swing))
    // Coming out of its row a book moves straight to the front first, then sideways.
    if (motion.pull) {
      const { x, z, out } = motion.pull,
        free = clamp(((p.z - z) / out - 0.86) * 9, 0, 1)
      p.x = x + (p.x - x) * free
      if (free === 1) {
        motion.pull = null
        part()
      }
    }
    const yaw = reduced ? motion.goalYaw : sway(motion.yaw, motion.goalYaw, 20, 0.62, dt)
    t.obj.quaternion.setFromAxisAngle(T.Object3D.DEFAULT_UP, yaw).premultiply(swing)
    if (t.shadow.visible) {
      const a = motion.zone >= 0 ? 1 - Math.exp(-dt * 26) : 0
      t.shadow.position.x += (dest.x - t.shadow.position.x) * a
      t.shadow.position.z += (dest.z - t.shadow.position.z) * a
      t.shadow.rotation.z = yaw
    }
  }
  for (const t of items) {
    if (t.transforming) animateFold(t, dt)
    const s = sliderAt.get(t.slot)
    if (s && t !== play.active && !t.flight && !t.on) {
      const z = t.rest.z + s.obj.position.z - s.open
      if (t.obj.position.z !== z) {
        t.obj.position.z = t.shadow.position.z = z
        carry(t)
      }
    }
    if (tickSlide(t, dt)) lively = true
    if (t.flight) fly(t, dt)
    if (shape(t, dt) || t === play.active || t.flight) {
      lively = true
      carry(t)
    }
  }
  eye.copy(cam.position)
  return lively
}

// Into a row: to the place in front of it, then straight back between the others.
function pushIn(t, f) {
  const u = clamp(f.age / f.turn, 0, 1),
    out = 1 - (1 - u) ** 3,
    k = clamp((f.age - f.turn * 0.94) / (f.duration - f.turn * 0.94), 0, 1),
    p = t.obj.position
  spot.copy(t.rest).z += f.push
  spot.x += t.slide[0]
  p.lerpVectors(f.start, spot, out)
  p.y += f.arc * 4 * u * (1 - u)
  p.z -= f.push * k * k * (3 - 2 * k)
}

function fly(t, dt) {
  const f = t.flight
  f.age += dt
  const u = clamp(f.age / f.duration, 0, 1),
    out = 1 - (1 - u) ** 3
  const p = t.obj.position
  if (f.push) pushIn(t, f)
  else {
    p.lerpVectors(f.start, t.rest, out)
    p.y = f.start.y + (t.rest.y - f.start.y) * (f.start.y > t.rest.y ? u * u : out) + f.arc * 4 * u * (1 - u)
  }
  t.obj.quaternion.slerpQuaternions(f.from, f.to, out)
  t.shadow.material.opacity = 0.21 + 0.3 * u * u
  if (u < 1) return
  if (f.dress) return putOn(t, f.dress)
  settle(t)
  if (f.quiet) {
    if (!t.sizes || !bed.busy) t.give[1] += 1.6
  } else if (f.valid) {
    touchDown(t, clamp(0.55 + f.duration * 1.6, 0.6, 1.15))
    sound(surfaces[t.slot].soft || t.plush || !!t.on?.plush, t.speed)
    voice(t)
    if (f.touch) navigator.vibrate?.(8)
  } else {
    touchDown(t, 0.5)
    sound(true, t.speed)
  }
  progress()
}

// Large things are packed a little smaller, so that they fit under the flaps. They grow while they pour out.
const inBox = (t) => t.boxId !== undefined && !['pouring', 'gone'].includes(boxes[t.boxId].state)

// Squash, growth under the pointer, and the glow. Returns true until everything is at rest.
function shape(t, dt) {
  const near = (t === play.hovered || t === play.found) && !play.active ? 1 : 0,
    want = t === play.active || (play.active && t === motion.dress) ? 0.55 : near,
    wrong = t === play.active && motion.refused && motion.zone < 0 ? 1 : 0
  const still = Math.abs(t.give[0]) < 0.0008 && Math.abs(t.give[1]) < 0.02
  const calm = still && t.perk[0] === near && t.light[0] === want && t.light[1] === wrong
  if (calm && (t.give[0] || t.give[1])) t.give = [0, 0]
  if (calm && t.posed === near) return false
  t.posed = calm ? near : -1
  if (still) t.give = [0, 0]
  else sway(t.give, 0, t.plush ? 25 : 36, t.plush ? 0.3 : 0.38, dt)
  if (reduced) t.perk = [near, 0]
  else if (Math.abs(t.perk[0] - near) < 0.002 && Math.abs(t.perk[1]) < 0.02) t.perk = [near, 0]
  else sway(t.perk, near, 22, 0.55, dt)
  const fade = 1 - Math.exp(-dt * 16)
  t.light[0] = ease(t.light[0], want, fade)
  t.light[1] = ease(t.light[1], wrong, fade)
  // Soft things squash. Hard things keep their shape and rock instead.
  const g = clamp(t.give[0], -0.2, 0.2),
    big = (inBox(t) ? t.packed.scale : 1) * (1 + 0.035 * t.perk[0]),
    squash = t.plush ? g : g * 0.35
  t.obj.scale.set(big * (1 + squash * 0.45), big * (1 - squash), big * (1 + squash * 0.45))
  if (!t.plush && t !== play.active && !t.flight && !t.on && t.slot >= 0) t.obj.rotation.set(0, facing(t), g * 0.55)
  t.obj.traverse((m) => {
    const plain = m.userData.plain
    if (!plain) return
    const glows = t.light[0] > 0 || t.light[1] > 0
    m.material = glows ? twin(plain) : plain
    if (glows) m.material.touch.fromArray(t.light)
  })
  return true
}
