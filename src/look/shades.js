// The soft contact shadow under each thing.
import * as T from 'three'
import { soft } from './art.js'
import { v, PI } from './shapes.js'

// The soft dark patch under a thing. Each one is only a place, a size and a strength (`material.opacity`);
// layShades draws all of them together, because every separate drawing costs time.
const patches = []

export function shade(p, x, y, z, w, d, opacity = 0.4) {
  const m = new T.Object3D()
  m.material = { opacity }
  m.patch = v(w, d, 1)
  m.rotation.x = -PI / 2
  m.position.set(x, y, z)
  p.add(m)
  patches.push(m)
  return m
}

let laid
const place = new T.Matrix4()

function inSight(o) {
  for (; o; o = o.parent) if (!o.visible) return false
  return true
}

// Call this before every picture. All patches must exist before the first one.
export function layShades(scene) {
  if (!laid) {
    const material = new T.MeshBasicMaterial({ color: 0x572915, map: soft, transparent: true, depthWrite: false }),
      plane = new T.PlaneGeometry(1, 1)
    plane.setAttribute('strength', new T.InstancedBufferAttribute(new Float32Array(patches.length), 1))
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = 'attribute float strength;varying float vStrength;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvStrength=strength;')
      shader.fragmentShader = 'varying float vStrength;\n' + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a*=vStrength;')
    }
    laid = new T.InstancedMesh(plane, material, patches.length)
    // Before anything see-through, such as the plastic of a pack, so that lies over its shadow.
    laid.renderOrder = -1
    laid.frustumCulled = false
    scene.add(laid)
  }
  const strength = laid.geometry.attributes.strength
  let n = 0
  for (const m of patches) {
    if (!inSight(m)) continue
    m.updateWorldMatrix(true, false)
    laid.setMatrixAt(n, place.copy(m.matrixWorld).scale(m.patch))
    strength.array[n++] = m.material.opacity
  }
  laid.count = n
  laid.instanceMatrix.needsUpdate = strength.needsUpdate = true
}
