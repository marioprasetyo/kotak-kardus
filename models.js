import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
// Objects made in Blender. Each file holds one painted mesh, or a few when parts must move.
const names = ['stool', 'desk', 'curtains', 'lamp', 'toys', 'clock', 'desktop', 'fan']
const parts = new Map()
export async function loadModels() {
  const loader = new GLTFLoader().setPath(import.meta.env.BASE_URL + 'models/')
  await Promise.all(
    names.map(async (name) => {
      const { scene } = await loader.loadAsync(name + '.glb')
      scene.traverse((m) => {
        if (m.isMesh) parts.set(m.name, m)
      })
    }),
  )
}
export function part(name) {
  if (!parts.has(name)) throw new Error('No model named ' + name)
  return parts.get(name)
}
