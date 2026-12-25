import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { soft, timber } from './art.js'
import { softLight } from './look.js'
export const PI = Math.PI
export const v = (...a) => new T.Vector3(...a)
export function group(p, x = 0, y = 0, z = 0) {
  const t = new T.Group()
  p.add(t)
  t.position.set(x, y, z)
  return t
}
const mats = new Map()
function mat(tex) {
  if (!mats.has(tex))
    mats.set(tex, new T.MeshLambertMaterial({ map: tex || null, vertexColors: true, side: T.DoubleSide }))
  const material = mats.get(tex)
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 roomPos;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
   roomPos=(modelMatrix*vec4(transformed,1.)).xyz;`,
      )
    shader.fragmentShader =
      'varying vec3 roomPos;\n' +
      softLight +
      '\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 delta=(roomPos-vec3(-.52,1.75,.2))*vec3(.65,.78,.58);
    float bounce=1./(1.+dot(delta,delta));
    float rim=1.-max(dot(normal,normalize(vViewPosition)),0.);
    float ao=.70+.30*smoothstep(.0,.55,roomPos.y+.15*roomPos.z);
    outgoingLight=outgoingLight*vec3(.98,1.04,1.13)*ao + diffuseColor.rgb*(.1+.60*bounce)+vec3(1.,.83,.56)*(.045*bounce+.063*rim*rim*rim);
    outgoingLight=softLight(outgoingLight);
    #include <opaque_fragment>`,
      )
  }
  return material
}
function mesh(p, geo, c, x, y, z, tex) {
  let g = geo.index ? geo.toNonIndexed() : geo
  const rgb = new Float32Array(g.attributes.position.count * 3),
    cc = new T.Color(c)
  for (let i = 0; i < rgb.length; i += 3) cc.toArray(rgb, i)
  g.setAttribute('color', new T.BufferAttribute(rgb, 3))
  const m = new T.Mesh(g, mat(tex))
  p.add(m)
  m.position.set(x, y, z)
  return m
}
export function box(p, c, x, y, z, w, h, d, r = 0, tex) {
  return mesh(p, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), c, x, y, z, tex)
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
  return mesh(p, g, c, 0, 0, 0, tex)
}
export function label(p, tex, x, y, z, w, h, c = 0xffffff) {
  return mesh(p, new T.PlaneGeometry(w, h), c, x, y, z, tex)
}
export function shade(p, x, y, z, w, d, opacity = 0.4) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      color: 0x572915,
      map: soft,
      opacity,
      transparent: true,
      depthWrite: false,
    }),
  )
  m.rotation.x = -PI / 2
  m.position.set(x, y, z)
  p.add(m)
  return m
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
