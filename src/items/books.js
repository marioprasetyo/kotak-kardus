// What every book can do: stand on a shelf and lie down.
import * as T from 'three'
import { group, model, batch } from '../look/shapes.js'

// A book stands on a shelf and lies down everywhere else, so each one knows both ways.
// Its body turns around its own middle. `up` and `flat` are [half width, half depth, height].
export function makeBook(obj, name, drawnLying = false) {
  const body = group(obj),
    { geometry } = model(body, name)
  geometry.computeBoundingBox()
  const b = geometry.boundingBox
  // The diary's ribbon hangs out at one end. Measure the book without it.
  if (drawnLying) b.max.z = -b.min.z
  const mid = b.getCenter(new T.Vector3()),
    { x, y, z } = b.getSize(new T.Vector3())
  geometry.translate(-mid.x, -mid.y, -mid.z)
  batch(body)
  const still = new T.Quaternion()
  if (!drawnLying) return { body, up: [x / 2, z / 2, y], flat: [y / 2, z / 2, x], stand: still, lie: new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI / 2) }
  const turn = new T.Matrix4().makeBasis(new T.Vector3(0, 0, -1), new T.Vector3(-1, 0, 0), new T.Vector3(0, 1, 0))
  return { body, up: [y / 2, x / 2, z], flat: [x / 2, z / 2, y], stand: new T.Quaternion().setFromRotationMatrix(turn), lie: still }
}
