// What the checks can ask the running game. Only for tests, the game itself never uses it.
import * as T from 'three'
import { play, motion, held } from './core/state.js'
import { quality } from './core/quality.js'
import { canvas, renderer, cam } from './core/stage.js'
import { frameTimes, peak } from './core/meter.js'
import { matched } from './items/kinds.js'
import { facing } from './items/stacking.js'
import { items, boxes, door, rightDoor, drawer } from './world.js'
import { obstacles, surfaces, RUG } from './room/places.js'
import { sliders } from './room/openers.js'
import { poseBox } from './unpacking/cartons.js'
import { hit } from './hand/pick.js'
import { closeUp } from './camera/camera.js'

window.roomStats = () => ({
  samples: frameTimes(),
  width: canvas.width,
  height: canvas.height,
  draws: renderer.info.render.calls,
  triangles: renderer.info.render.triangles,
  peak,
  stars: items.filter(matched).length,
  positions: items.map((t) => t.obj.position.toArray()),
  placed: items.map((t) => t.slot),
  turns: items.map((t) => t.turn),
  quality: quality.step,
  sizes:items.map(t=>[t.w,t.d]),selected:play.active?.index, on:items.map(t=>t.on?.index??-1), refused:motion.refused, zone:motion.zone,
  grip:play.active&&(()=>{const g=held.clone().project(cam);return [(g.x+1)*innerWidth/2,(1-g.y)*innerHeight/2]})(), yaw:items.map(t=>t.obj.rotation.y), tall:items.map(t=>t.tall), loose:items.map(t=>!!t.loose), sealed:items.map(t=>!!t.sealed), worn:items.map(t=>!!t.worn), torn:items.map(t=>t.torn), pack:play.closePack?.index, found:play.found?.index, dress:motion.dress?.name,
  screen:items.map(t=>{const pt=t.obj.position.clone();pt.y+=t.hung?.visible?-.18:t.height;pt.project(cam);return [Math.round((pt.x+1)*innerWidth/2),Math.round((1-pt.y)*innerHeight/2)]}), visible:items.map(t=>t.obj.visible),
  cartons:boxes.map(b=>b.state),door: door.rotation.y,rightDoor:rightDoor.rotation.y,forms:items.map(t=>t.hung?.visible),
  drawer: drawer.position.z, slides: sliders.map(o=>o.obj.position.z), upright: items.map(t=>t.upright), close: closeUp.on, eye: cam.position.toArray(), near: motion.near,
})

// Where a point of the room is on the screen. Used by the checks.
window.roomPoint = (...p) => {
  const g = new T.Vector3(...p).project(cam)
  return [((g.x + 1) * innerWidth) / 2, ((1 - g.y) * innerHeight) / 2]
}

// The parts themselves, for checks that measure or move them.
window.roomParts = { boxes, items, obstacles, surfaces, RUG, facing, hit, poseBox, matched }
