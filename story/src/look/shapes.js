// Puts objects in the room: Blender objects with model(), and simple shapes drawn in code.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { part } from '../core/models.js'
import { timber } from './art.js'
import { FINISH, surfaceFor } from './surface.js'

export const PI = Math.PI
export const v = (...a) => new T.Vector3(...a)

export function group(p, x = 0, y = 0, z = 0) {
  const t = new T.Group()
  p.add(t)
  t.position.set(x, y, z)
  return t
}

function mesh(p, geo, c, x, y, z, tex, finish = tex === timber ? FINISH.wood : FINISH.card) {
  let g = geo.index ? geo.toNonIndexed() : geo
  const rgb = new Float32Array(g.attributes.position.count * 3),
    cc = new T.Color(c)
  for (let i = 0; i < rgb.length; i += 3) cc.toArray(rgb, i)
  g.setAttribute('color', new T.BufferAttribute(rgb, 3))
  g.setAttribute('_finish', new T.BufferAttribute(new Float32Array(rgb.length / 3).fill(finish), 1))
  const m = new T.Mesh(g, surfaceFor(tex))
  p.add(m)
  m.position.set(x, y, z)
  return m
}

// Place a Blender object. It shares the room's light and shadow with everything drawn in code.
export function model(p, name, x = 0, y = 0, z = 0) {
  const { geometry, material } = part(name),
    g = geometry.clone()
  const white = new Uint8Array(g.attributes.position.count * 3).fill(255)
  g.setAttribute('color', new T.BufferAttribute(white, 3, true))
  material.map.anisotropy = 4
  const m = new T.Mesh(g, surfaceFor(material.map))
  p.add(m)
  m.position.set(x, y, z)
  return m
}

// Floor tiles are set into grout. Only the face and its four bevels are exposed.
// The lower ring meets the grout, so no underside or buried walls need drawing.
function tile(w,h,d,r) {
  const g = new T.BufferGeometry()
  const xyz = [], triangles = [0,1,2,0,2,3]
  for (const edge of [0,r]) {
    const x = w / 2 - r + edge, z = d / 2 - r + edge, y = h / 2 - edge
    xyz.push(-x,y,z, x,y,z, x,y,-z, -x,y,-z)
  }
  for (let i=0; i<4; i++) {
    const next = (i+1)%4
    triangles.push(i,4+i,4+next,i,4+next,next)
  }
  g.setIndex(triangles)
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(16),2))
  const face=g.toNonIndexed()
  face.computeVertexNormals()
  return face
}

export function box(p, c, x, y, z, w, h, d, r = 0, tex, finish) {
  return mesh(p, finish === 'tile' ? tile(w,h,d,r) : r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, tex, finish && FINISH[finish])
}

export const wood = (p, c, x, y, z, w, h, d, r = 0.008) => box(p, c, x, y, z, w, h, d, r, timber)

export function ball(p, c, x, y, z, w, h, d, n = 16) {
  const m = mesh(p, new T.SphereGeometry(1, n, Math.max(6, (n * 0.65) | 0)), c, x, y, z)
  m.scale.set(w, h, d)
  return m
}

export function cyl(p, c, x, y, z, a, h, b = a, n = 24) {
  return mesh(p, new T.CylinderGeometry(a, b, h, n), c, x, y, z)
}

export function rod(p, c, r, a, b, n = 10) {
  const dir = v(...b).sub(v(...a)),
    m = cyl(
      p,
      c,
      ...dir
        .clone()
        .multiplyScalar(0.5)
        .add(v(...a))
        .toArray(),
      r,
      dir.length(),
      r,
      n,
    )
  m.quaternion.setFromUnitVectors(v(0, 1, 0), dir.normalize())
  return m
}

export function ring(p, c, x, y, z, a, r, n = 40) {
  return mesh(p, new T.TorusGeometry(a, r, 6, n), c, x, y, z)
}

export function cloth(p, c, cols, rows, point, tex) {
  const g = new T.PlaneGeometry(1, 1, cols, rows)
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++)
      g.attributes.position.setXYZ(j * (cols + 1) + i, ...point(i / cols, j / rows))
  g.computeVertexNormals()
  return mesh(p, g, c, 0, 0, 0, tex, FINISH.cloth)
}

export function label(p, tex, x, y, z, w, h, c = 0xffffff) {
  return mesh(p, new T.PlaneGeometry(w, h), c, x, y, z, tex)
}

// Batch each rigid assembly by texture while preserving door, fan and item pivots.
export function batch(root) {
  root.updateWorldMatrix(true, true)
  let inv = root.matrixWorld.clone().invert(),
    parts = new Map(),
    remove = []
  root.traverse((m) => {
    if (!m.isMesh || !m.material.vertexColors) return
    let key = m.material
    const g = m.geometry.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld))
    if (!parts.has(key)) parts.set(key, [])
    parts.get(key).push(g)
    remove.push(m)
  })
  remove.forEach((m) => m.removeFromParent())
  for (let [material, all] of parts) {
    const m = new T.Mesh(mergeGeometries(all), material)
    m.castShadow = m.receiveShadow = true
    root.add(m)
  }
}
