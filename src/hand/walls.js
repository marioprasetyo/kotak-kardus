// Hanging something on a wall.
import * as T from 'three'
import { motion, dest } from '../core/state.js'
import { clamp } from '../core/feel.js'
import { ray } from '../core/pointer.js'
import { WALL } from '../room/zones.js'
import { items } from '../world.js'
import { surfaces } from '../room/places.js'

// Hanging something on a wall: the free place closest to where you point.
export function wallAt(t) {
  const { direction: d, origin: o } = ray.ray
  for (let i = WALL; i < surfaces.length; i++) {
    const s = surfaces[i],
      flat = s.along === 'z' ? 'x' : 'z',
      k = (s[flat] - o[flat]) / d[flat]
    if (!(k > 0 && k < 12)) continue
    const at = o[s.along] + d[s.along] * k,
      y = o.y + d.y * k
    if (at < s.a - 0.1 || at > s.b + 0.1 || y < s.y0 - 0.12 || y > s.y1 + 0.1) continue
    if (hangAt(t, i, at, y)) return i
    motion.refused = 'No room here'
    motion.wrong = new T.Vector3(s.x ?? at, y, s.z ?? at)
    return -1
  }
  return -1
}

export function hangAt(t, i, at, y) {
  const s = surfaces[i],
    [half, up, down] = t.face,
    a0 = s.a + half, a1 = s.b - half,
    y0 = s.y0 + down, y1 = s.y1 - up
  if (a0 > a1 || y0 > y1) return false
  const others = items.filter((o) => o !== t && o.slot === i),
    clear = (a, b) => others.every((o) => Math.abs(a - o.rest[s.along]) >= half + o.face[0] + 0.01 || b + up + 0.01 < o.rest.y - o.face[2] || b - down - 0.01 > o.rest.y + o.face[1])
  const x = clamp(at, a0, a1), h = clamp(y, y0, y1)
  for (let r = 0; r <= 1.2; r += 0.05)
    for (let n = 0; n < (r ? 24 : 1); n++) {
      const a = clamp(x + r * Math.cos((n * Math.PI) / 12), a0, a1),
        b = clamp(h + r * Math.sin((n * Math.PI) / 12), y0, y1)
      if (!clear(a, b)) continue
      dest.set(s.x ?? a, b, s.z ?? a)
      return true
    }
  return false
}
