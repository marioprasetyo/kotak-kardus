// Sun, sky and lamp, their shadows, and the change from morning to evening.
import * as T from 'three'
import { $, reduced } from '../core/page.js'
import { play } from '../core/state.js'
import { quality } from '../core/quality.js'
import { clamp } from '../core/feel.js'
import { scene } from '../core/stage.js'
import { bulb, mood } from './surface.js'
import { isHome } from '../items/kinds.js'
import { lamp } from '../world.js'

const hemi = new T.HemisphereLight(0xfffbf7, 0xecd0ca, 1.36)
const fill = new T.DirectionalLight(0xfff4ec, 1.3)
fill.position.set(-0.3, 6, 3.6)
const sun = new T.DirectionalLight(0xffeccd, 4.6)
sun.position.set(-1.87, 5.45, -5)
sun.target.position.set(0.66, 0, 1.54)
scene.add(sun.target, sun, hemi, fill)

// A light only works out shadows inside its own frame. The frame is measured from the room, walls and
// all, so no shadow is ever cut off, and it is no bigger than needed, so shadows stay sharp.
function fitShadow(light) {
  light.shadow.camera.layers.enable(1)
  const see = new T.Matrix4().lookAt(light.position, light.target.position, light.up).setPosition(light.position).invert(),
    frame = new T.Box3(),
    corner = new T.Vector3()
  for (const x of [-2.86, 2.86]) for (const y of [0, 3.1]) for (const z of [-0.1, 5.3]) frame.expandByPoint(corner.set(x, y, z).applyMatrix4(see))
  frame.expandByScalar(0.06)
  Object.assign(light.shadow.camera, { left: frame.min.x, right: frame.max.x, bottom: frame.min.y, top: frame.max.y, near: 0.1, far: 1 - frame.min.z })
  light.shadow.camera.updateProjectionMatrix()
}
fill.castShadow = true
fill.target.position.set(0.02, 0, 0.94)
scene.add(fill.target)
fill.shadow.mapSize.set(1024, 1024)
fitShadow(fill)
fill.shadow.normalBias = 0.012
fill.shadow.bias = -0.00045
fill.shadow.radius = 5
fill.shadow.intensity = 0.8
sun.castShadow = true
sun.shadow.mapSize.set(quality.shadow, quality.shadow)
fitShadow(sun)
sun.shadow.normalBias = 0.009
sun.shadow.bias = -0.00024
sun.shadow.radius = 7

// Morning and evening. Only colours change, so switching costs nothing while you play.
const morning = [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity, fill.color.clone(), fill.intensity, sun.color.clone(), sun.intensity, scene.background.clone()]
const evening = [new T.Color(0x8e8cd0), new T.Color(0x7a5a78), 0.62, new T.Color(0xa9a0ea), 0.42, new T.Color(0x9fa4ff), 0.95, new T.Color(0x4a3c5c)]
export let isEvening = false

export function setEvening(on) {
  isEvening = on
  play.changed = true
  const b = $('#time')
  b.setAttribute('aria-pressed', on)
  b.title = b.ariaLabel = on ? 'Back to morning (T)' : 'Evening light (T)'
}

// The warm pool of light sits wherever the lamp stands, and goes with it in your hand.
export function tickLamp(dt) {
  const want = lamp === play.active || isHome(lamp) ? 1 : 0
  bulb.on.value = reduced ? want : clamp(bulb.on.value + Math.sign(want - bulb.on.value) * dt * 3, Math.min(want, bulb.on.value), Math.max(want, bulb.on.value))
  bulb.at.value.set(0, 0.3265, 0).applyQuaternion(lamp.obj.quaternion).add(lamp.obj.position)
  return bulb.on.value !== want
}

export function tickLight(dt) {
  const want = isEvening ? 1 : 0
  if (mood.dusk.value === want) return
  mood.dusk.value = reduced ? want : clamp(mood.dusk.value + Math.sign(want - mood.dusk.value) * dt * 0.75, 0, 1)
  const k = mood.dusk.value * mood.dusk.value * (3 - 2 * mood.dusk.value)
  const tint = (c, i) => c.lerpColors(morning[i], evening[i], k)
  const level = (light, i) => (light.intensity = morning[i] + (evening[i] - morning[i]) * k)
  tint(hemi.color, 0); tint(hemi.groundColor, 1); level(hemi, 2)
  tint(fill.color, 3); level(fill, 4)
  tint(sun.color, 5); level(sun, 6)
  tint(scene.background, 7)
}
