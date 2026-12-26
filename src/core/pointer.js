// The line from your eye through the pointer, and what it means in the room.
import * as T from 'three'
import { grip } from './state.js'
import { cam } from './stage.js'

export const ray = new T.Raycaster()
const ndc = new T.Vector2(),
  spot = new T.Vector3(),
  proj = new T.Vector3()

export function cast(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
  ray.setFromCamera(ndc, cam)
}

// Where the item's base would be if the held point stayed under the pointer at this height.
// `part` 1 keeps the point you grabbed; 0 puts the base itself under the pointer.
export function under(y, part) {
  const { direction: d, origin: o } = ray.ray
  const depth = (y + grip.y * part - o.y) / d.y
  if (!(depth > 0 && depth < 12)) return null
  return spot.set(o.x + depth * d.x - grip.x * part, y, o.z + depth * d.z - grip.z * part)
}

export function pixelsAway(x, y, z, part) {
  proj.set(x + grip.x * part, y + grip.y * part, z + grip.z * part).project(cam)
  return Math.hypot((proj.x - ndc.x) * innerWidth * 0.5, (proj.y - ndc.y) * innerHeight * 0.5)
}
