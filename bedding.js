import * as T from 'three'
import { group, cloth, shade, batch, model } from './mesh.js'
import { sway, glide } from './feel.js'
// The bed starts bare. The pillow and the bolster come flat in shop plastic: tear it and they fill with air.
// The three covers come folded, and each one goes over its own thing.

const clamp = T.MathUtils.clamp
const smooth = (u) => u * u * (3 - 2 * u)
// The red strip along one edge of the plastic. `torn` is how much of it is off, from 0 to 1. The loose end
// curls back over the part that still holds.
const STEPS = 30
function tearStrip(p, axis, half, edge) {
  const m = cloth(p, 0xe0604c, STEPS, 1, (u, t) => [u, 0, t]),
    at = m.geometry.attributes.position
  // The shared builder gives every triangle its own corners, so remember where each one sits on the strip.
  const where = Array.from({ length: at.count }, (_, i) => [at.getX(i), at.getZ(i)])
  m.geometry.attributes._finish.array.fill(0.9)
  return {
    m,
    set(torn, way) {
      const long = half * 2,
        front = torn * long,
        r = 0.016
      where.forEach(([u, t], i) => {
        let s = (way < 0 ? 1 - u : u) * long,
          y = 0.026
        const loose = front - s
        if (loose > 0) {
          const a = Math.min(Math.PI, loose / r)
          s = front + r * Math.sin(a) + Math.max(0, loose - Math.PI * r)
          y += r * (1 - Math.cos(a)) + 0.05 * Math.max(0, loose - Math.PI * r)
        }
        const along = (way < 0 ? -1 : 1) * (s - half),
          across = edge + (t - 0.5) * 0.03
        axis === 'x' ? at.setXYZ(i, along, y, across) : at.setXYZ(i, across, y, along)
      })
      at.needsUpdate = true
      m.geometry.computeVertexNormals()
      m.geometry.computeBoundingSphere()
    },
  }
}
function filling(scene, name, parts, axis, half, edge, flatness, flatSize, size) {
  const obj = group(scene),
    [pack, bare, cased] = parts.map((part) => {
      const g = group(obj)
      model(g, part)
      batch(g)
      return g
    }),
    strip = tearStrip(obj, axis, half, edge)
  strip.set(0, 1)
  return { obj, pack, bare, cased, strip, axis, flatness, name, kind: 'bedding', square: true, plush: true, size: flatSize, sizes: [flatSize, size], boxId: 4 }
}
function folded(scene, name, part, size) {
  const obj = group(scene)
  model(obj, part)
  batch(obj)
  return { obj, name, kind: 'linen', square: true, plush: true, size, boxId: 4 }
}
export function bedding(scene) {
  const pillow = filling(scene, 'Pillow', ['pillowPack', 'pillowBare', 'pillowCased'], 'x', 0.285, 0.18, [0.72, 0.23, 0.8], [0.311, 0.191, 0.028, 42], [0.43, 0.245, 0.1, 42]),
    bolster = filling(scene, 'Bolster', ['gulingPack', 'gulingBare', 'gulingCased'], 'z', 0.335, 0.102, [0.8, 0.24, 0.92], [0.114, 0.361, 0.03, 40], [0.118, 0.382, 0.105, 40]),
    bedCover = folded(scene, 'Bed cover', 'coverFolded', [0.19, 0.152, 0.045, 36]),
    pillowCover = folded(scene, 'Pillow cover', 'pillowCaseFolded', [0.13, 0.115, 0.018, 46]),
    bolsterCover = folded(scene, 'Bolster cover', 'gulingCaseFolded', [0.13, 0.1, 0.018, 46])
  pillowCover.goes = pillow
  bolsterCover.goes = bolster
  // The bed cover once it lies on the bed.
  const spread = group(scene, -1.96, 0, 1.33)
  model(spread, 'blanket')
  batch(spread)
  bedCover.goes = { bed: true, name: 'Bed' }
  const items = [pillow, bolster, bedCover, pillowCover, bolsterCover]
  for (const t of items) {
    t.slot = -1
    t.shadow = shade(scene, 0, 0, 0, 0.5, 0.4)
  }
  // Two pieces of clear plastic that fly off when a pack bursts open. Only one pack opens at a time.
  const film = new T.MeshBasicMaterial({ color: 0xf6fcff, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, forceSinglePass: true })
  const halves = [-1, 1].map((k) => {
    const g = new T.PlaneGeometry(1, 1, 7, 5).rotateX(-Math.PI / 2),
      at = g.attributes.position
    for (let i = 0; i < at.count; i++) at.setY(i, 0.09 * Math.sin(i * 2.7 + k) + 0.05 * Math.sin(i * 7.1))
    const m = new T.Mesh(g, film)
    m.visible = false
    scene.add(m)
    return m
  })

  // Everything that is moving by itself. Each one is stepped until it says it has finished.
  const moves = new Set()
  function play(seconds, step, end) {
    let age = 0
    step(0)
    moves.add((dt) => {
      age += dt
      const u = Math.min(1, age / seconds)
      step(u, dt)
      if (u === 1) end?.()
      return u < 1
    })
  }
  const show = (t, look) => {
    t.look = look
    t.pack.visible = look === 'pack'
    t.strip.m.visible = look === 'pack'
    t.bare.visible = look === 'bare'
    t.cased.visible = look === 'cased'
  }
  // Flat in its plastic it takes little room and nothing can lie on it.
  function resize(t, sealed) {
    ;[t.w, t.d, t.height] = t.sizes[+!sealed]
    t.sealed = sealed
    t.tall = t.height * 2
    t.top = sealed ? 0 : t.tall * 0.86
  }
  function reset() {
    moves.clear()
    film.opacity = 0
    for (const m of halves) m.visible = false
    for (const t of [pillow, bolster]) {
      show(t, 'pack')
      t.torn = 0
      resize(t, true)
      t.strip.m.position.set(0, 0, 0)
      t.strip.m.scale.setScalar(1)
      t.strip.set(0, 1)
      for (const g of [t.bare, t.cased]) {
        g.scale.setScalar(1)
        g.position.set(0, 0, 0)
      }
    }
    for (const t of items) t.worn = false
    spread.visible = false
    spread.scale.setScalar(1)
    spread.position.set(-1.96, 0, 1.33)
  }
  reset()
  return {
    items,
    bedCover,
    reset,
    get busy() {
      return moves.size > 0
    },
    get made() {
      return bedCover.worn
    },
    // Pulls the red strip. Tearing never goes back, so you can do it in several pulls.
    pull(t, torn, way) {
      if (torn <= t.torn) return 0
      const more = torn - t.torn
      if (!t.torn) t.way = way
      t.torn = Math.min(1, torn)
      t.strip.set(t.torn, t.way)
      return more
    },
    // The plastic bursts, and whatever was squeezed flat takes a deep breath.
    burst(t, quick) {
      resize(t, false)
      show(t, 'bare')
      t.strip.m.visible = !quick
      const [x, y, z] = t.flatness
      if (quick) return
      const size = t.axis === 'x' ? [0.32, 0.4] : [0.24, 0.38],
        turn = t.obj.rotation.y
      play(0.75, (u) => {
        const out = 1 - (1 - u) ** 3
        film.opacity = 0.62 * (1 - u) ** 1.3
        halves.forEach((m, i) => {
          const k = i ? 1 : -1,
            side = t.axis === 'x' ? 0.15 + 0.5 * out : 0,
            end = t.axis === 'x' ? 0 : 0.17 + 0.46 * out
          m.visible = u < 1
          m.position.set(side * k, 0.06 + 0.34 * Math.sin(u * 2.5), end * k).applyAxisAngle(T.Object3D.DEFAULT_UP, turn).add(t.obj.position)
          m.rotation.set(0.9 * out * (t.axis === 'x' ? 0.3 : k), turn, -1.5 * k * out * (t.axis === 'x' ? 1 : 0.3))
          m.scale.set(size[0] * (1 - 0.4 * out), 0.6 + 1.6 * out, size[1] * (1 - 0.35 * out))
        })
        // The strip springs into a curl and is gone.
        t.strip.m.position.set(0, 0.16 * out, 0)
        t.strip.m.position[t.axis === 'x' ? 'z' : 'x'] = 0.2 * out
        t.strip.m.scale.setScalar(Math.max(0.001, 1 - u * 2.2))
      }, () => {
        t.strip.m.visible = false
      })
      const puff = [y, 0.6],
        wide = [0, 0]
      play(1.35, (u, dt = 0) => {
        // Air rushes in, it swells a little too far, wobbles and is a pillow.
        const h = sway(puff, 1, 11.5, 0.27, dt),
          w = glide(wide, 1, 13, dt)
        t.bare.scale.set(x + (1 - x) * w + (1 - h) * 0.05 * w, Math.max(0.12, h), z + (1 - z) * w + (1 - h) * 0.05 * w)
      }, () => t.bare.scale.setScalar(1))
    },
    // Puts a cover on. The case is pulled over from one end to the other; the bed cover runs from the foot to the head.
    wear(cover, quick) {
      cover.worn = true
      cover.obj.visible = cover.shadow.visible = false
      if (cover === bedCover) {
        spread.visible = true
        if (quick) return
        play(0.85, (u) => {
          const s = Math.max(0.02, smooth(Math.min(1, u * 1.12)))
          spread.scale.z = s
          spread.scale.y = 1 + 0.05 * Math.sin(u * Math.PI)
          spread.position.z = 1.33 + 0.975 * (1 - s)
          spread.position.y = 0.05 * Math.sin(u * Math.PI)
        }, () => {
          spread.scale.setScalar(1)
          spread.position.set(-1.96, 0, 1.33)
        })
        return
      }
      const t = cover.goes,
        end = t.axis === 'x' ? 0.445 : 0.385
      if (quick) return show(t, 'cased')
      t.cased.visible = true
      play(0.62, (u) => {
        const s = Math.max(0.04, smooth(u)),
          wide = 1 + 0.045 * (1 - u)
        t.cased.scale.set(wide, wide, wide)
        t.cased.scale[t.axis] = s
        t.cased.position[t.axis] = -end * (1 - s)
        // The end that is still outside squeezes to get in.
        t.bare.scale.set(1, 1 - 0.1 * Math.sin(u * Math.PI), 1)
      }, () => {
        t.cased.scale.setScalar(1)
        t.cased.position.set(0, 0, 0)
        t.bare.scale.setScalar(1)
        show(t, 'cased')
      })
    },
    tick(dt) {
      for (const step of moves) if (!step(dt)) moves.delete(step)
      return moves.size > 0
    },
  }
}
