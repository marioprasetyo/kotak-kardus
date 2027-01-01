// Draws one picture of the room.
import { $ } from '../core/page.js'
import { quality } from '../core/quality.js'
import { renderer, scene, cam, redrawShadows } from '../core/stage.js'
import { look } from './finish.js'
import { layShades } from './shades.js'

import { foldedShadows } from './folded-shadows.js'
import { items } from '../world.js'

const lines = $('#lines')
const finished = look(renderer, scene, cam)

export function draw() {
  layShades(scene)
  foldedShadows(scene,items,renderer.shadowMap.needsUpdate)
  finished(lines.checked, quality.corners)
}

// The first time a thing is drawn the graphics card has to prepare it, which can freeze the picture for half a second.
// So everything that starts out hidden is drawn once while the loading screen still covers the room.
export function rehearse() {
  const shy = [], far = []
  scene.traverse((o) => {
    if (!o.visible) shy.push(o)
    if (o.frustumCulled) far.push(o)
  })
  for (const o of shy) o.visible = true
  for (const o of far) o.frustumCulled = false
  draw()
  for (const o of shy) o.visible = false
  for (const o of far) o.frustumCulled = true
  redrawShadows()
}
