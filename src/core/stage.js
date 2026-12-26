// The drawing surface: the renderer, the scene, the camera, and when a new picture is needed.
import * as T from 'three'
import { quality } from './quality.js'

export const renderer = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
export const canvas = renderer.domElement
document.body.prepend(canvas)
export const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(46, 1, 0.04, 25)

export function resize() {
  let w = innerWidth,
    h = innerHeight
  renderer.setPixelRatio(Math.min(Math.max(1.28, devicePixelRatio), quality.sharpest, Math.sqrt(2073600 / (w * h))) * quality.scale)
  renderer.setSize(w, h)
  cam.aspect = w / h
  cam.updateProjectionMatrix()
  wake()
}

// Nothing is redrawn while the room sits still, which keeps phones cool and saves battery.
export let awakeUntil = Infinity

export function wake() {
  awakeUntil = performance.now() + 1500
}
for (const e of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'click', 'wheel', 'change']) addEventListener(e, wake, { capture: true, passive: true })
resize()
addEventListener('resize', resize)
cam.position.set(0.38, 2.086, 5.19)
cam.lookAt(0.116, 0.839, 0.6)
scene.background = new T.Color(0xffefdc)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.shadowMap.autoUpdate = false

// Shadows are only worked out again when something asks for it, because they cost as much as two pictures.
export const redrawShadows = () => (renderer.shadowMap.needsUpdate = true)
redrawShadows()
renderer.info.autoReset = false
