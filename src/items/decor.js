// Kite, calendar, lamp and bunny mug.
import { SRGBColorSpace, Texture } from 'three'
import { $ } from '../core/page.js'
import { calendar } from '../look/art.js'
import { cloth, rod, group, PI, ring, cyl, label, wood, model, batch } from '../look/shapes.js'
import { shade } from '../look/shades.js'

const oak = 0xd49665,
  dark = 0x865037,
  cream = 0xfff1d0,
  tails = [0xcc4033, 0xffaf38, 0x72b998]

// Things for the walls have two shapes, like the clothes: `flat` in a box or on the floor, `hung` on a wall.
// Hanging, their middle is where the nail is and they face the room. `face` is how far they reach from the
// nail: half the width, upward, downward.
function kitePaper(p) {
  const b = [[0, 0.309], [0.266, 0], [0, -0.365], [-0.266, 0]]
  for (let i = 0; i < 4; i++) {
    const a = b[i],
      e = b[(i + 1) % 4]
    cloth(p, [0xffbf49, 0xe56552, 0x4c92b5, 0x82ae75][i], 1, 1, (u, t) => [(a[0] * u + e[0] * (1 - u)) * t, (a[1] * u + e[1] * (1 - u)) * t, 0])
  }
  rod(p, cream, 0.007, [0, -0.367, 0.011], [0, 0.315, 0.011])
  rod(p, cream, 0.006, [-0.27, 0, 0.011], [0.27, 0, 0.011])
}

function kite(scene) {
  const obj = group(scene),
    flat = group(obj),
    hung = group(obj),
    lying = group(flat, 0, 0.004, -0.028),
    tilted = group(hung)
  lying.rotation.x = -PI / 2
  kitePaper(lying)
  // Lying down, its tail is wound up into a little bundle.
  tails.forEach((c, i) => ring(lying, c, 0.012 * (i - 1), -0.13 + 0.016 * i, 0.017 + 0.007 * i, 0.052 - 0.009 * i, 0.006, 22).scale.set(1, 1.25, 0.7))
  tilted.rotation.z = -0.2
  kitePaper(tilted)
  tails.forEach((c, i) =>
    cloth(tilted, c, 1, 20, (u, t) => [(u - 0.5) * 0.024 + (i - 1) * t * 0.12 + 0.04 * Math.sin(t * 8), -0.355 - t * (0.37 + i * 0.05), 0.012]),
  )
  return { obj, flat, hung, name: 'Kite', kind: 'decor', wall: true, face: [0.33, 0.33, 0.83], size: [0.268, 0.34, 0.02, 44], boxId: 4 }
}

function calendars(scene) {
  const obj = group(scene),
    flat = group(obj),
    hung = group(obj)
  cyl(flat, 0xfff3da, 0, 0.032, 0, 0.032, 0.47).rotation.z = PI / 2
  for (const k of [-1, 1]) cyl(flat, 0xe2c79c, k * 0.2355, 0.032, 0, 0.022, 0.002).rotation.z = PI / 2
  for (const x of [-0.11, 0.11]) cyl(flat, 0xd9775f, x, 0.032, 0, 0.0335, 0.016).rotation.z = PI / 2
  rod(flat, oak, 0.011, [-0.243, 0.011, 0.04], [0.243, 0.011, 0.04])
  label(hung, calendar, 0, 0, 0, 0.47, 0.63)
  wood(hung, oak, 0, 0.318, 0, 0.487, 0.023, 0.023)
  for (const i of [-1, 1]) rod(hung, dark, 0.003, [0.174 * i, 0.319, 0], [0, 0.452, 0])
  return { obj, flat, hung, name: 'Calendar', kind: 'decor', wall: true, face: [0.245, 0.46, 0.32], size: [0.25, 0.052, 0.033, 44], boxId: 4 }
}

function deskLamp(scene) {
  const obj = group(scene)
  model(obj, 'lamp')
  model(obj, 'lampShade')
  batch(obj)
  return { obj, name: 'Lamp', kind: 'lamp', size: [0.137, 0.137, 0.19, 30], boxId: 2 }
}

// The child's own cup, with the toy bunny painted on it.
function mug(scene) {
  const obj = group(scene)
  model(obj, 'mug')
  batch(obj)
  return { obj, name: 'Bunny mug', kind: 'study', size: [0.111, 0.084, 0.07, 40], boxId: 0, voice: ['triangle', 1980, 1870, 0.016, 0.17, true] }
}

// The image rests just above the linen mount. Its tilt matches blender/keepsake.py.
function picture(scene) {
  const obj = group(scene)
  model(obj, 'keepsake')
  const photo = new Texture($('#snapshot img'))
  photo.colorSpace = SRGBColorSpace
  photo.anisotropy = 4
  photo.needsUpdate = true
  const panel = group(obj, 0, .002, .055)
  panel.rotation.x = -.17
  label(panel, photo, 0, .117, .0126, .252, .168)
  batch(obj)
  return { obj, name: 'Dad’s photo', kind: 'study', keepsake: true, likes: [], size: [.162, .078, .117, 44] }
}

export function decor(scene) {
  const things = [kite(scene), calendars(scene), deskLamp(scene), mug(scene), picture(scene)]
  for (const t of things) {
    if (t.wall) {
      batch(t.flat)
      batch(t.hung)
      t.hung.visible = false
    }
    t.slot = -1
    t.shadow = shade(scene, 0, 0, 0, 0.5, 0.4)
  }
  return things
}
