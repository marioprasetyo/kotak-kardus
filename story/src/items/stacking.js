// Which way things face, how much room they take, and what lies on what.
import { onGround, hangs } from '../room/zones.js'
import { items, boxes } from '../world.js'
import { lying, surfaces, obstacles, ceilings } from '../room/places.js'
import { isReady } from '../room/openers.js'
import { span } from '../hand/place.js'

export const folds = (t) => t.kind === 'clothes' || t.kind === 'linen'
export const flatAngle = (t, zone, on) => (on ? facing(on) : lying(t, zone)) + t.turn

// The way an item faces when it rests, whatever it is standing on.
export const facing = (t) => flatAngle(t, t.slot, t.on)
export const riders = (t) => items.filter((o) => o.on === t)

// How tall an item is together with everything lying on it.
export const stackTall = (t) => Math.max(t.tall, ...riders(t).map((o) => t.top + stackTall(o)))
export const within = (t, o) => o === t || (o.on ? within(t, o.on) : false)

export function footprint(t, s) {
  ;[t.dx, t.dz] = span(t.w, t.d, lying(t, surfaces.indexOf(s)) + t.turn)
}

export const block = (t, x, z, a) => ({ x, z, w: t.w, d: t.d, a })

// Everything already standing on a surface. The rug and the floor are one ground.
export function standing(t, i) {
  const list = items.filter((o) => o !== t && !o.on && (o.slot === i || (onGround(i) && onGround(o.slot)))).map((o) => block(o, o.rest.x, o.rest.z, facing(o)))
  for (const [zone, x, z, w, d, a, under] of obstacles)
    if ((zone === i || (onGround(i) && onGround(zone))) && (!under || stackTall(t) > under)) list.push({ x, z, w, d, a })
  for (const { root: b, yaw, y } of boxes) if (b.visible && (y > 0.5 ? i === 0 : onGround(i))) list.push({ x: b.position.x, z: b.position.z, w: 0.375, d: 0.285, a: yaw })
  return list
}

// Can `s` carry `t` on top?
export function carries(s, t) {
  if (!s.top || s.slot < 0 || s.flight || s.hung?.visible || within(t, s) || hangs(s.slot)) return false
  if (!isReady(s.slot)) return false
  return t.w * t.d < s.w * s.d * 2.4 && s.rest.y + s.top + stackTall(t) < (ceilings[s.slot] ?? 2.2)
}

export const alike = (a, b) => !!a.book === !!b.book && folds(a) === folds(b)
