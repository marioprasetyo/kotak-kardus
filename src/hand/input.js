// Mouse, touch and wheel. This decides what a press means and hands it on.
import * as T from 'three'
import { hover } from '../core/page.js'
import { play, grip, motion } from '../core/state.js'
import { clamp } from '../core/feel.js'
import { cam, canvas } from '../core/stage.js'
import { isEvening, setEvening } from '../look/lights.js'
import { isHome } from '../items/kinds.js'
import { lamp, basket } from '../world.js'
import { tray, openers, toggle } from '../room/openers.js'
import { poseBox } from '../unpacking/cartons.js'
import { cutTape, inspectBox, handleBox } from '../unpacking/opening.js'
import { canTear, tearBy, roomToGrow, inspectPack } from '../unpacking/packs.js'
import { touchHit, hit } from './pick.js'
import { abortGesture, rotateToy, select, follow, drop } from './hold.js'
import { aim, upright, slideTo, views, roomView } from '../camera/camera.js'
import { wakeSound } from '../sound/speaker.js'
import { unhush, hush, say } from '../screens/hint.js'

// A held item floats this many pixels above the fingertip, where you can see it.
const FINGER = 58
const fingers = new Map()
let taught = false

function pair() {
  const [a, b] = fingers.values()
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
}

const steerFrom = (from) => ({ ...from, yaw: aim.yaw, pitch: aim.pitch, pan: aim.pan, fov: aim.fov })

function lookBy(from, dx, dy) {
  if (upright()) slideTo(views[0][0] + from.pan - (dx * 8.6 * Math.tan(cam.fov * 0.00873)) / innerHeight)
  else aim.yaw = clamp(from.yaw + (dx * cam.fov * 0.01745) / innerHeight, -0.57, 0.57)
  aim.pitch = clamp(from.pitch - (dy * cam.fov * 0.01745) / innerHeight, -0.48, 0.278)
}

export const letGo = () => {
  fingers.clear()
  play.steer = play.second = null
  abortGesture()
}
addEventListener('blur', letGo)
canvas.oncontextmenu = (e) => {
  e.preventDefault()
  if (e.pointerType !== 'touch') rotateToy()
}
canvas.onpointerdown = (e) => {
  wakeSound()
  if (e.button !== 0||play.opening) return
  const { clientX: x, clientY: y } = e
  fingers.set(e.pointerId, { x, y })
  canvas.setPointerCapture(e.pointerId)
  if (fingers.size > 1) {
    if (fingers.size > 2) return
    // A second finger can steer during a direct drag. Only Turn rotates a touch selection.
    const carrying = play.active && play.drag?.target?.obj && !play.drag.prior && (play.drag.moved || performance.now() - play.drag.since > 180)
    if (carrying) {
      play.second = { ...steerFrom({ x, y }), id: e.pointerId, moved: false }
      return
    }
    // An item picked up with a tap stays in hand while you look around.
    if (play.active && play.drag?.prior) play.drag = null
    else abortGesture()
    play.steer = steerFrom(pair())
    play.active ? unhush() : hush()
    return
  }
  hover.hidden = true
  const touch = e.pointerType === 'touch'
  // Lock a drag to the thing actually touched. Give near misses a second
  // chance on tap release only, so crowded floors can still be swiped.
  const target = touch && play.active ? hit(x, y, true) : play.active || hit(x, y)
  play.drag = { x, y, yaw: aim.yaw, pitch: aim.pitch, pan: aim.pan, target, touch, moved: false, prior: !!play.active, id: e.pointerId, since: performance.now() }
  // Close to a pack every swipe tears it, wherever it starts.
  if (play.closePack) {
    play.drag.torn = play.closePack.torn
    play.drag.tear = play.closePack.sealed ? play.closePack : null
  }
  // The same for the tape of a box. A tap still does what it always does.
  else if (play.closeBox?.state === 'sealed' && !play.active) {
    play.drag.box = play.closeBox
    play.drag.tap = grip.clone()
  }
  // A tap on a flat pack or a lamp that stands somewhere does something else than picking it up.
  else if (target?.obj && !play.active && (canTear(target) || (target === lamp && isHome(lamp)))) play.drag.tap = grip.clone()
  else if (target?.obj && !play.active) select(target, x, y)
  canvas.style.cursor = 'grabbing'
}
canvas.onpointermove = (e) => {
  const x = e.clientX,
    y = e.clientY
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x, y })
  if (play.second?.id === e.pointerId) {
    if (!play.second.moved && Math.hypot(x - play.second.x, y - play.second.y) < 11) return
    play.second.moved = true
    lookBy(play.second, x - play.second.x, y - play.second.y)
    return
  }
  if (play.steer) {
    if (fingers.size < 2) return
    const now = pair()
    aim.fov = clamp((play.steer.fov * play.steer.span) / now.span, 21, 62)
    lookBy(play.steer, now.x - play.steer.x, now.y - play.steer.y)
    return
  }
  if (play.drag && e.pointerId !== play.drag.id) return
  if (!play.drag) {
    if (e.pointerType === 'touch') return
    if (play.active) {
      follow(x, y)
      return
    }
    // While a pack is being torn nothing needs a name or a glow.
    const t = play.closePack ? null : hit(x, y)
    play.hovered = t?.obj ? t : null
    hover.hidden = !t
    if (t) {
      hover.textContent =
        t.root?(play.closeBox===t?'Cut tape':'Open box'):
        t===lamp&&isHome(t)?(isEvening?'Turn lamp off':'Turn lamp on'):
        t.sealed&&canTear(t)?'Tear open':
        t===basket?(tray.on?'Push basket back':'Pull basket out'):
        openers.has(t)?(openers.get(t).on?'Close ':'Open ')+openers.get(t).what:t.name
      hover.style.left = Math.min(innerWidth - 156, x + 14) + 'px'
      hover.style.top = Math.max(5, y - 46) + 'px'
    }
    canvas.style.cursor = t && !t.obj ? 'pointer' : 'grab'
    return
  }
  const dx = x - play.drag.x,
    dy = y - play.drag.y
  if (!play.drag.moved && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 9 : 5)) return
  play.drag.moved = true
  if (play.drag.tear) {
    if (play.drag.tear.sealed) tearBy(play.drag.tear, dx, dy)
    return
  }
  if (play.closePack) return
  if (play.drag.box) {
    const b = play.drag.box
    if (b.state !== 'sealed') return
    b.cut = Math.min(0.99, Math.abs(dx) / Math.min(innerWidth * 0.32, innerHeight * 0.46))
    b.direction = Math.sign(dx)
    poseBox(b)
    if (b.cut > 0.87) cutTape(b)
    return
  }
  if (play.drag.tap) {
    grip.copy(play.drag.tap)
    play.drag.tap = null
    select(play.drag.target, play.drag.x, play.drag.y)
  }
  if (play.drag.target?.root) return
  if (play.drag.target?.obj) {
    motion.lift = e.pointerType === 'touch' ? FINGER : 0
    follow(x, y)
  } else {
    lookBy(play.drag, dx, dy)
    if (!play.active) hush()
  }
}
// A tap leaves the item in the player's hand. While looking around it has
// no landing target and must not trigger an automatic drawer or close-up.
function carryTouch() {
  motion.inHand = true
  motion.following = false
  motion.lift = 0
  motion.waits = -1
  motion.goalOff.set(0, 0, 0)
  play.active.shadow.visible = false
  if (!taught) {
    taught = true
    say('Swipe to look. Tap to place.', 4500)
  }
}

canvas.onpointerup = (e) => {
  fingers.delete(e.pointerId)
  if (play.second?.id === e.pointerId) {
    play.second = null
    return
  }
  if (play.steer) {
    if (!fingers.size) play.steer = null
    return
  }
  canvas.style.cursor = 'grab'
  if (!play.drag || e.pointerId !== play.drag.id) return
  const { target, moved, prior, tap, box, touch, x, y } = play.drag
  play.drag = null
  if (play.closePack) {
    if (!moved && !target) roomView()
    return
  }
  if (touch && prior) {
    if (moved && target !== play.active) return
    if (!moved && openers.has(target)) return toggle(openers.get(target))
    if (!moved) motion.lift = 0
    follow(e.clientX, e.clientY)
    if (motion.zone < 0) {
      carryTouch()
      say(motion.refused || 'Try another spot')
      return
    }
    const item = play.active
    drop(motion.zone)
    if (item.flight) item.flight.touch = true
    return
  }
  if (touch && !target && !moved && !box) {
    const near = touchHit(x, y)
    if (near?.obj) {
      if (near === lamp && isHome(lamp)) return setEvening(!isEvening)
      if (canTear(near)) return roomToGrow(near) ? inspectPack(near) : say('Make some room around it first')
      select(near, x, y)
      return carryTouch()
    }
  }
  if (box && moved) {
    if (box.state !== 'sealed') return
    box.cut = 0
    poseBox(box)
    inspectBox(box)
    return
  }
  if (tap && (!box || (target?.obj && (canTear(target) || (target === lamp && isHome(lamp)))))) {
    if (target === lamp) setEvening(!isEvening)
    else if (!roomToGrow(target)) say('Make some room around it first')
    else inspectPack(target)
    return
  }
  if (target?.root) {
    if (!moved) handleBox(target)
  } else if (target?.obj) {
    if (touch && !moved && !prior && !box) return carryTouch()
    if (box) {
      grip.copy(tap)
      select(target, e.clientX, e.clientY)
    } else if (moved || prior) {
      if (!moved) motion.lift = 0
      follow(e.clientX, e.clientY)
      drop(motion.zone)
      if (e.pointerType === 'touch' && target.flight) target.flight.touch = true
    }
  } else if (!moved) {
    if (!target && (play.closeBox || play.found)) roomView()
    if (openers.has(target)) toggle(openers.get(target))
  }
}
canvas.onpointerleave = () => {
  hover.hidden = true
  play.hovered = null
}
canvas.onpointercancel = (e) => {
  fingers.delete(e.pointerId)
  play.steer = play.second = null
  abortGesture()
}
canvas.onlostpointercapture = (e) => {
  fingers.delete(e.pointerId)
  if (play.second?.id === e.pointerId) play.second = null
  if (!fingers.size) play.steer = null
  if (play.drag?.id === e.pointerId) abortGesture()
}

// Stops Safari from zooming the whole page when two fingers pinch the room.
addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false })
let turnedAt = 0
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    // With something in your hand the wheel turns it, one step for each push.
    if (play.active) {
      if (Math.abs(e.deltaY) > 2 && e.timeStamp - turnedAt > 170) rotateToy(Math.sign(e.deltaY))
      if (Math.abs(e.deltaY) > 2) turnedAt = Math.max(turnedAt, e.timeStamp - 90)
      return
    }
    aim.fov = T.MathUtils.clamp(aim.fov + e.deltaY * (e.deltaMode ? 1.25 : 0.035), 21, 62)
  },
  { passive: false },
)
