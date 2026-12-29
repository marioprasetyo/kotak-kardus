// Loads the objects made in Blender. Every object file is in the list `names`.
import { BufferAttribute } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
// Objects made in Blender. Each file holds one painted mesh, or a few when parts must move.
const names = ['stool', 'desk', 'curtains', 'lamp', 'toys', 'clock', 'desktop', 'fan', 'duck', 'bus', 'satchel', 'clothes', 'hanging', 'footwear', 'bed', 'bedding', 'wardrobe', 'carton', 'bookcase', 'mug', 'keepsake']
const parts = new Map()
// The files store points in small whole numbers to download faster. Turn them back into metres.
function unpack(m) {
  const g = m.geometry
  for (const [name, a] of Object.entries(g.attributes)) {
    const wide = new Float32Array(a.count * a.itemSize)
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) wide[i * a.itemSize + k] = a.getComponent(i, k)
    g.setAttribute(name, new BufferAttribute(wide, a.itemSize))
  }
  m.updateMatrix()
  g.applyMatrix4(m.matrix)
  return m
}

// A phone on a weak connection can lose a file. Try each one a few times before giving up.
async function patiently(load) {
  for (const pause of [250, 700, 1600, 3000]) {
    try {
      return await load()
    } catch {
      await new Promise((r) => setTimeout(r, pause))
    }
  }
  return load()
}

export async function loadModels() {
  const loader = new GLTFLoader().setPath(import.meta.env.BASE_URL + 'models/')
  await Promise.all(
    names.map(async (name) => {
      const { scene } = await patiently(() => loader.loadAsync(name + '.glb'))
      scene.traverse((m) => {
        if (m.isMesh) parts.set(m.name, unpack(m))
      })
    }),
  )
}

export function part(name) {
  if (!parts.has(name)) throw new Error('No model named ' + name)
  return parts.get(name)
}
