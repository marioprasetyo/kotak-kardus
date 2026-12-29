// Puts everything in its box: at the start, and for "Repack boxes". Whatever a new feature remembers is undone here.
import * as T from 'three'
import { $, modal } from './core/page.js'
import { motion, play } from './core/state.js'
import { scene } from './core/stage.js'
import { folds } from './items/stacking.js'
import { pose, animateBook, tallness } from './items/pose.js'
import { BED } from './room/zones.js'
import { items, bed, boxes, keepsake, belongings } from './world.js'
import { surfaces } from './room/places.js'
import { openers } from './room/openers.js'
import { resetBox } from './unpacking/cartons.js'
import { pack, resetPacked } from './unpacking/packing.js'
import { settle } from './hand/resting.js'
import { focus } from './camera/camera.js'
import { say } from './screens/hint.js'
import { progress, ending } from './screens/score.js'

// Works out what each item needs to know about itself. Once, at the start.
function prepare(t, i) {
  const [w, d, height, speed] = t.size
  Object.assign(t, {
    w,
    d,
    height,
    speed,
    turn: 0,
    rest: new T.Vector3(),
    index: i,
    // Lying on another item, and where on it.
    on: null,
    spot: { x: 0, z: 0 },
    // Squash and stretch, the small growth under the pointer, and glow and red.
    give: [0, 0],
    perk: [0, 0],
    light: [0, 0],
    // How far a book on a shelf has slid aside, and how far it wants to (hand/parting.js).
    slide: [0, 0],
    part: 0,
    plush: t.plush || t.kind === 'clothes' || t.kind === 'socks',
  })
  if (t.sizes) {
    // Pillow and bolster know their own size: flat in the plastic, or full of air.
  } else if (t.book) {
    t.tip = [t.packedFlat ? 1 : 0, 0]
    t.sink = 0
    t.upright = !t.packedFlat
    pose(t, t.upright)
    animateBook(t, 0)
  } else {
    t.tall = tallness(t.flat || t.obj)
    // Folded cloth can carry other things.
    t.top = folds(t) ? t.tall * 0.8 : 0
  }
  t.obj.traverse((m) => {
    if (m.isMesh && m.material.vertexColors) m.userData.plain = m.material
  })
  scene.add(t.shadow)
  t.shadow.scale.set(w * 7, d * 9, 1)
}

export function begin() {
  focus(0)
  prepare(keepsake, belongings.length)
  keepsake.shadow.visible = keepsake.obj.visible = false
  items.forEach(prepare)
  bed.reset()
  pack(items, boxes)
  for (const t of items) resetPacked(t, boxes)
  progress()
}

export function startOver() {
  motion.parting = motion.pull = null
  motion.home = { slot: -1, x: 0 }
  ending.done = false
  ending.at = Infinity
  play.opening = null
  play.tearing = 0
  play.leaveAt = Infinity
  play.read = false
  items.length = belongings.length
  keepsake.obj.visible = keepsake.shadow.visible = false
  keepsake.slot = -1
  keepsake.flight = keepsake.on = null
  keepsake.turn = 0
  $('#read').hidden = true
  $('#memory').hidden = true
  for (const b of boxes) resetBox(b)
  bed.reset()
  surfaces[BED].y = 0.572
  for (const t of items) {
    Object.assign(t, { turn: 0, slot: -1, loose: false, lie: false, on: null, give: [0, 0], slide: [0, 0], part: 0 })
    t.rest.copy(t.packed.point)
    settle(t)
  }
  progress()
  focus(0)
  for (const o of openers.values()) o.on = false
  modal.close()
  say('Choose a box to open')
}
