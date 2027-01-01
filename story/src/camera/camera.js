// Where the camera is and where it is going. It moves once, smoothly, and then holds still.
import * as T from 'three'
import { cutBtn, reduced } from '../core/page.js'
import { play, motion } from '../core/state.js'
import { ease } from '../core/feel.js'
import { cam } from '../core/stage.js'
import { hush } from '../screens/hint.js'

export const views = [
  [0.38, 2.12, 5.41, 0.116, 0.72, 0.6, 47],
  [.14,1.881,3.455,.069,.32,1.87,49],
  [0.99, 1.54, 2.99, 1.719, 1.109, 0.484, 50],
  [-0.01, 1.484, 2.037, -0.422, 0.929, 0.415, 43],
  [-0.549, 1.586, 3.107, -1.93, 0.649, 1.204, 48],
  [1.397,1.84,2.271,1.683,.396,.911,43],
]

// The view you are in (-1 is close to a box or a pack), how wide it sees, and how far you looked around from there.
export const aim = { view: 0, fov: 46, yaw: 0, pitch: 0, pan: 0 }

// On an upright screen the room is wider than the view, so dragging slides along it.
export const upright = () => cam.aspect < 0.85 && aim.view === 0
export const slideTo = (x) => {
  if (upright()) aim.pan = T.MathUtils.clamp(x - views[0][0], -1.6, 1.55)
}

// Where it wants to be, and which way it looks before you look around.
export const desiredPos = new T.Vector3()
const base = new T.Euler(0, 0, 0, 'YXZ'),
  eye = new T.Vector3(),
  euler = new T.Euler(0, 0, 0, 'YXZ'),
  destQ = new T.Quaternion()

export function focus(i) {
  leaveCloseUp()
  play.found = null
  play.closeBox=play.closePack=null;cutBtn.hidden=true
  if (i!==0&&!play.active) hush()
  aim.view = i
  const [x, y, z, a, b, c, f] = views[i]
  desiredPos.set(x, y, z)
  base.setFromRotationMatrix(new T.Matrix4().lookAt(desiredPos, new T.Vector3(a, b, c), cam.up))
  aim.fov = f
  aim.yaw = aim.pitch = aim.pan = 0
}

export function roomView(){
 if(!play.active)hush()
 play.closeBox=play.closePack=null;play.tearing=0;play.leaveAt=Infinity
 cutBtn.hidden=true
 focus(0)
}

// Comes close to one thing.
export function lookFrom(from, target) {
  desiredPos.copy(from)
  base.setFromRotationMatrix(new T.Matrix4().lookAt(from, target, cam.up))
  aim.view = -1
  play.found = null
  leaveCloseUp()
  aim.yaw = aim.pitch = aim.pan = 0
  aim.fov = 48
}

// Carrying something to the wardrobe or the bookcase brings the camera closer: one smooth move, then it
// holds completely still until you let go. It moves along the line from the eye through the pointer, so
// what you point at stays under the pointer, and it stops where the whole piece of furniture is still in
// view. That way it never has to follow your hand. After the drop it goes back by itself.
export const closeUp = { on: '', near: '', since: 0, fresh: true, back: 0, moving: false, time: 0, from: [], speed: [0, 0, 0] }

export function startMove() {
  closeUp.from = ['x', 'y', 'z'].map((k, i) => [cam.position[k], closeUp.speed[i]])
  closeUp.time = 0
  closeUp.moving = true
}

export function leaveCloseUp() {
  closeUp.on = ''
  document.body.classList.remove('near')
}

// Moves the camera a little further. Returns true while it moves.
export function tickCamera(dt, a) {
  // Pause at a side edge to look farther while dragging on a landscape phone.
  const drag = play.drag
  if (drag?.touch && drag.moved && drag.target === play.active && play.active && !upright() && !closeUp.on && !reduced) {
    const margin = Math.min(46, innerWidth * 0.06)
    const x = motion.pointerX
    const push = x < margin ? 1 - x / margin : x > innerWidth - margin ? (innerWidth - x) / margin - 1 : 0
    drag.edgeTime = push ? (drag.edgeTime || 0) + dt : 0
    if (drag.edgeTime > 0.28) aim.yaw = T.MathUtils.clamp(aim.yaw + push * dt * 0.55, -0.57, 0.57)
  }
  destQ.setFromEuler(euler.set(base.x + aim.pitch, base.y + aim.yaw, 0))
  // Squarer screens, like most tablets, see more from top to bottom, so the bed and the last box still fit
  // from side to side. Pinching still zooms from there.
  const fov = Math.min(76, aim.fov * Math.max(1, Math.min(1.565, 1.62 / cam.aspect)))
  // Carrying something to the edge of an upright screen slides the room along.
  if (play.active && play.drag?.moved && play.drag.target === play.active && upright() && !reduced && !closeUp.on) {
    const edge = motion.pointerX / innerWidth
    const push = edge < 0.16 ? edge / 0.16 - 1 : edge > 0.84 ? (edge - 0.84) / 0.16 : 0
    if (push) slideTo(views[0][0] + aim.pan + push * dt * 2.1)
  }
  eye.copy(desiredPos)
  eye.x += aim.pan
  const changed =
    closeUp.moving ||
    cam.position.distanceToSquared(eye) > 1e-9 ||
    cam.quaternion.angleTo(destQ) > 0.00002 ||
    cam.fov !== fov
  if (!changed) return false
  if (closeUp.moving) {
    // Starts and stops softly and takes exactly this long, so the camera never creeps to a halt.
    const u = Math.min(1, (closeUp.time += dt / 0.85)),
      rest = (1 - u) ** 3
    for (const [i, k] of ['x', 'y', 'z'].entries()) {
      const [from, speed] = closeUp.from[i],
        was = cam.position[k]
      cam.position[k] = eye[k] + (from - eye[k]) * rest * (1 + 3 * u + 6 * u * u) + speed * 0.85 * u * rest * (1 + 3 * u)
      closeUp.speed[i] = dt ? (cam.position[k] - was) / dt : 0
    }
    if (u === 1) {
      closeUp.moving = false
      closeUp.speed.fill(0)
    }
  } else {
    cam.position.lerp(eye, a)
    closeUp.speed.fill(0)
  }
  cam.quaternion.slerp(destQ, a)
  cam.fov = ease(cam.fov, fov, a)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  return true
}

// A child's eye on the window. Pull back once, before handing over to the player.
let arrivingAt = null
export function firstLook() {
  arrivingAt = performance.now() + 200
}
export function arriving(t) {
  if (arrivingAt === null) return false
  const u = Math.min(1, Math.max(0, (t - arrivingAt) / 1580))
  const f = u * u * u * (10 + u * (6 * u - 15))
  const [x,y,z,a,b,c] = views[0]
  cam.position.set(-.34 + (x+.34)*f, 1.54 + (y-1.54)*f, 1.96 + (z-1.96)*f)
  cam.lookAt(-.29 + (a+.29)*f, 1.51 + (b-1.51)*f, .12 + (c-.12)*f)
  cam.updateMatrixWorld()
  if (u === 1) arrivingAt = null
  return true
}
