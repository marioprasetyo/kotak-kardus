// The shadow cameras see the same silhouettes as the player. Share one draw per light
// for flat objects, and update a mesh only when it moves or changes visibility.
import * as T from 'three'

let caster, entries
const vertex = new T.Vector3()
function prepare(scene, items) {
  entries = []
  let vertices = 0, indices = 0
  for (const t of items) {
    if (!t.sharedShade) continue
    ;(t.flat || t.obj).traverse(m => {
      if (!m.isMesh || !m.material.visible) return
      const { index, attributes } = m.geometry
      const offsets = new Uint32Array(index.count)
      for (let j = 0; j < offsets.length; j++) offsets[j] = index.getX(j) + vertices
      entries.push({ t, m, offsets, start: vertices, world: new T.Matrix4(), shown: false })
      vertices += attributes.position.count
      indices += offsets.length
    })
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(vertices * 3), 3).setUsage(T.DynamicDrawUsage))
  geometry.setIndex(new T.BufferAttribute(new Uint32Array(indices), 1).setUsage(T.DynamicDrawUsage))
  caster = new T.Mesh(geometry, new T.MeshBasicMaterial({side:T.DoubleSide}))
  caster.name = 'Folded silhouettes'
  caster.layers.set(1)
  caster.frustumCulled = false
  caster.castShadow = true
  scene.add(caster)
}

export function foldedShadows(scene, items, dirty) {
  if (!dirty) return
  if (!caster) prepare(scene, items)
  const { index, attributes: {position} } = caster.geometry
  let count = 0, changed = false
  for (const e of entries) {
    const { t, m, start } = e
    const visible = !!(t.restingShade && t.obj.visible && t.slot >= 0 && !t.hung?.visible)
    if (visible !== e.shown) changed = true
    const first = visible && !e.shown
    e.shown = visible
    if (!visible) continue
    if (changed) index.array.set(e.offsets,count)
    count += e.offsets.length
    m.updateWorldMatrix(true,false)
    if (!first && e.world.equals(m.matrixWorld)) continue
    e.world.copy(m.matrixWorld)
    const src = m.geometry.attributes.position
    for (let i = 0; i < src.count; i++) {
      vertex.fromBufferAttribute(src,i).applyMatrix4(e.world)
      position.setXYZ(start+i,vertex.x,vertex.y,vertex.z)
    }
    position.addUpdateRange(start*3,src.count*3)
    position.needsUpdate = true
  }
  if (changed) index.needsUpdate = true
  caster.geometry.setDrawRange(0,count)
  caster.visible = count > 0
}
