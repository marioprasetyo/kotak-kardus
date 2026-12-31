// A miniature tracking shot. The toys and their painted textures belong to the room.
// No room state is created or touched by the film.
import * as T from 'three'
import { loadModels, part } from '../core/models.js'
const V = (...p) => new T.Vector3(...p)
export const duration = 18
export const lines = [
  [0, 'Dad drew me a map of our new town.'],
  [4.5, 'I took Bunny the long way home.'],
  [8.5, 'I’d promised him a seat by the window.'],
  [13, 'Dad had a better idea. A whole room.'],
]
const clamp = (t) => Math.max(0, Math.min(1, t))
const ease = (t) => {
  t = clamp(t)
  return t * t * (3 - 2 * t)
}
export async function miniature(canvas) {
  const tex = new T.TextureLoader()
  const [paper, desk] = await Promise.all(
    ['map', 'desk'].map((name) => tex.loadAsync('./story/' + name + '.webp')).concat(loadModels(['toys', 'bus'])),
  )
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(34, 1, 0.009, 14)
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  gl.shadowMap.enabled = true
  gl.shadowMap.type = T.PCFShadowMap
  gl.setClearColor(0xf1bd82)
  function size() {
    const w = canvas.clientWidth || 1280,
      h = canvas.clientHeight || 720
    const k = Math.min(devicePixelRatio, Math.sqrt(1480000 / w / h))
    gl.setSize(w * k, h * k, false)
    camera.aspect = w / h
    camera.fov = Math.min(64, 34 * Math.max(1, 1.45 / camera.aspect))
    camera.updateProjectionMatrix()
  }
  size()
  const light = new T.DirectionalLight(0xffe3be, 2.25)
  light.position.set(-0.8, 1, -0.46)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  Object.assign(light.shadow.camera, { left: -1.1, right: 1.1, top: 1, bottom: -1, near: 0.01, far: 4 })
  light.shadow.normalBias = 0.0015
  light.shadow.bias = -0.0003
  scene.add(new T.HemisphereLight(0xfff4ee, 0xffc7ad, 1.44), light)
  function mesh(p, g, mat, x, y, z) {
    const m = new T.Mesh(g, mat)
    p.add(m)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    return m
  }
  const paint = (color, map = null) => new T.MeshLambertMaterial({ color, map })
  for (const map of [paper, desk]) {
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
  }
  const flat = (w, h, y, material) => {
    const m = mesh(scene, new T.PlaneGeometry(w, h), material, 0, y, 0)
    m.rotation.x = -Math.PI / 2
    return m
  }
  flat(8.5, 5.2, -0.006, paint(0xffffff, desk))
  mesh(scene, new T.BoxGeometry(1.25, 0.005, 1.25), paint(0xf9deab), 0, -0.003, 0)
  flat(1.25, 1.25, 0, paint(0xffffff, paper))
  function toy(name, x, y, z) {
    const model = part(name)
    const m = mesh(scene, model.geometry, paint(0xffffff, model.material.map), x, y, z)
    m.scale.setScalar(name === 'bunny' ? 0.43 : 0.48)
    const box = new T.Box3().setFromObject(m)
    m.position.y += y - box.min.y
    return m
  }
  // Soft contact under the toys, independent of the sun.
  const stamp = document.createElement('canvas')
  stamp.width = stamp.height = 128
  const ctx = stamp.getContext('2d'),
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#421b0dc7')
  gradient.addColorStop(1, '#421b0d00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const shadow = new T.MeshBasicMaterial({ map: new T.CanvasTexture(stamp), transparent: true, depthWrite: false })
  const under = flat(0.23, 0.113, 0.003, shadow)
  under.castShadow = false
  const plush = toy('bunny', 0.49, 0.001, 0.115)
  plush.rotation.y = -0.65
  const seat = flat(0.248, 0.182, 0.003, shadow)
  seat.position.set(0.49, 0.003, 0.115)
  seat.castShadow = false
  const van = toy('bus', 0, 0.001, 0)
  const hub = van.position.y
  const route = new T.CatmullRomCurve3(
    [
      [-0.55, -0.25],
      [-0.35, -0.16],
      [-0.185, -0.145],
      [-0.07, -0.015],
      [0.09, 0.04],
      [0.155, 0.2],
      [0.31, 0.292],
      [0.52, 0.315],
    ].map(([x, z]) => V(x, 0.003, z)),
  )
  mesh(scene, new T.TubeGeometry(route, 96, 0.003, 6, false), paint(0xb63524), 0, 0, 0)
  // Hexagonal pencil barrels, cedar taper and graphite.
  function pencil(x, z, angle, colour) {
    const p = new T.Group()
    scene.add(p)
    p.position.set(x, 0.011, z)
    p.rotation.y = angle
    function piece(r, s, len, pos, c) {
      mesh(p, new T.CylinderGeometry(r, s, len, 6), paint(c), pos, 0, 0).rotation.z = -Math.PI / 2
    }
    piece(0.015, 0.015, 0.35, 0, colour)
    piece(0.004, 0.015, 0.046, 0.198, 0xefc180)
    piece(0.0003, 0.004, 0.012, 0.227, colour)
    piece(0.0155, 0.0155, 0.035, -0.16, 0xe7bf68)
    piece(0.015, 0.015, 0.024, -0.19, 0xf3a594)
  }
  pencil(-0.52, 0.43, -0.32, 0xd65535)
  pencil(-0.54, 0.49, -0.43, 0xf6b73d)
  pencil(0.712, 0.17, 1.35, 0x287565)
  pencil(0.75, 0.17, 1.1, 0xc5442d)
  for (let i = 0; i < 4; i++) {
    const tab = mesh(
      scene,
      new T.BoxGeometry(0.16, 0.001, 0.045),
      paint(i % 2 ? 0xf0c27f : 0x9fc8ad),
      i < 2 ? -0.57 : 0.57,
      0.001,
      i % 2 ? 0.58 : -0.58,
    )
    tab.rotation.y = i === 0 || i === 3 ? 0.72 : -0.84
  }
  function frame(t) {
    const d = 0.018 + 0.949 * (1 - Math.pow(1 - clamp(t / 11.6), 1.24))
    const a = route.getPointAt(d),
      v = route.getTangentAt(d)
    van.position.set(a.x, hub + 0.00065 * Math.sin(t * 23) * (1 - ease((t - 10) / 1.5)), a.z)
    van.rotation.y = under.rotation.z = -Math.atan2(v.z, v.x)
    under.position.set(a.x, 0.001, a.z)
    const at = a.clone()
    if (t < 4.5) {
      camera.position.copy(a).add(V(0.19 - 0.035 * t, 0.193 + 0.03 * t, 0.365 + 0.03 * t))
      at.add(V(0.02, 0.04, 0))
    } else if (t < 8.5) {
      const s = (t - 4.5) / 4
      camera.position.set(-0.22 + 0.23 * s, 1.12 - 0.18 * s, 0.38 + 0.11 * s)
      at.set(a.x * 0.75, 0.008, a.z * 0.78)
    } else if (t < 13) {
      const s = ease((t - 8.5) / 4.5)
      camera.position.set(0.18 + 0.13 * s, 0.36 + 0.02 * s, 0.875 - 0.084 * s)
      at.set(0.39 + 0.065 * s, 0.088, 0.19)
    } else {
      const s = ease((t - 13) / 5)
      camera.position.set(0.6 - 0.48 * s, 0.62 + 1.35 * s, 0.77 - 0.48 * s)
      at.set(0.43 - 0.43 * s, 0.062, 0.22 - 0.22 * s)
    }
    camera.lookAt(at)
    gl.render(scene, camera)
  }
  return {
    frame,
    size,
    dispose() {
      scene.traverse((o) => {
        if (!o.isMesh) return
        o.geometry.dispose()
        o.material.dispose()
      })
      paper.dispose()
      desk.dispose()
      shadow.map.dispose()
      light.shadow.dispose()
      gl.dispose()
      gl.forceContextLoss()
    },
  }
}
