// "Find a loose item": comes close to one thing that still waits for a place. You still decide where it goes.
import * as T from 'three'
import { play } from '../core/state.js'
import { scene, wake } from '../core/stage.js'
import { items, boxes } from '../world.js'
import { needs, openUp } from '../room/openers.js'
import { isDrawer, BASKET } from '../room/zones.js'
import { stray } from '../room/stray.js'
import { hop } from '../hand/resting.js'
import { lookFrom, roomView } from './camera.js'
import { say } from '../screens/hint.js'

// Where the camera may stand, seen from the thing: aside, up and to the front, in metres. The first one that sees it is taken.
const ABOVE = [0, 0.95, 0.62],
  FRONT = [0, 0.4, 1.1],
  STANDS = [ABOVE, [0, 0.62, 1], [-0.5, 0.85, 0.6], [0.5, 0.85, 0.6], [0, 1.2, 0.16], FRONT]

const eye = new T.Vector3(),
  middle = new T.Vector3(),
  sight = new T.Raycaster()

const shown = (m) => {
  for (; m; m = m.parent) if (!m.visible) return false
  return true
}

function stand(t, [aside, up, front]) {
  eye.set(T.MathUtils.clamp(middle.x + aside, -2.5, 2.5), middle.y + up, middle.z + front)
  return eye
}

// Whether nothing stands between the camera and the thing.
function sees(t) {
  sight.set(eye, middle.clone().sub(eye).normalize())
  const first = sight.intersectObjects(scene.children, true).find((h) => !h.object.material.transparent && shown(h.object))
  let root = first?.object
  while (root && root.parent !== scene) root = root.parent
  return root === t.obj
}

let last
export const canFind = () => !!stray(items, boxes)

export function find() {
  const t = stray(items, boxes, last)
  if (!t) return
  last = t
  roomView()
  middle.copy(t.rest).y += t.tall / 2
  const closed = needs(t.slot)
  if (closed.length) {
    // What is put away in the wardrobe or the desk is shown by opening it.
    for (const o of closed) if (!o.on) openUp(o, true)
    play.changed = true
    stand(t, isDrawer(t.slot) || t.slot === BASKET ? ABOVE : FRONT)
  } else if (!STANDS.some((s) => stand(t, s) && sees(t))) stand(t, ABOVE)
  lookFrom(eye, middle)
  play.found = t
  // A small jump once the camera is there, so you see at once which one it is.
  if (!closed.length && !t.on) hop(t, t.rest.x, t.rest.y, t.rest.z, 0.05, 0.6)
  say(t.name + ' · ' + (t.sealed ? 'Still in its plastic' : t.goes ? 'Not on the ' + t.goes.name.toLowerCase() + ' yet' : 'Not placed yet'), 6000)
  wake()
}
