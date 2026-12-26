// Drawers, shelves, basket, bookcase and rail: which one you point at, and where in it there is room.
import * as T from 'three'
import { dest, motion } from '../core/state.js'
import { clamp } from '../core/feel.js'
import { ray, under } from '../core/pointer.js'
import { riders, stackTall, block, standing } from '../items/stacking.js'
import { stands, pose } from '../items/pose.js'
import { RAIL, isDrawer, BASKET, isCase, SHELF, CASE } from '../room/zones.js'
import { items } from '../world.js'
import { surfaces, ceilings, lying } from '../room/places.js'
import { sliderAt, blocking, needs, sliders, tray, isOpen, sideDoor } from '../room/openers.js'
import { span, findSpot } from './place.js'
import { standAmong } from './parting.js'

const spot = new T.Vector3()

// Keep the player's exact coordinate if clear. When crowded, try the boundaries of neighboring items.
// `calm` puts a book where no other has to move, when there is such a place.
export function fitStorage(t,id,x,z,calm){
 const s=surfaces[id]
 if(id===RAIL){
  if(!t.hung||t.wall||riders(t).length)return false
  const hung=items.filter(o=>o!==t&&o.slot===RAIL)
  const spacing=.211
  const wanted=clamp(x,.958,1.734)
  const candidates=[wanted,.958,1.734,...hung.flatMap(o=>[o.rest.x-spacing,o.rest.x+spacing])]
  candidates.sort((a,b)=>Math.abs(a-wanted)-Math.abs(b-wanted))
  const ok=candidates.find(a=>a>=.958&&a<=1.734&&hung.every(o=>Math.abs(o.rest.x-a)>=spacing-.0001))
  if(ok===undefined)return false
  dest.set(ok,s.y,s.z)
  return true
 }
 const stand=!!t.book&&stands(t,id),slider=sliderAt.get(id),inTheWay=slider&&!slider.on&&blocking(slider)
 if(t.book)pose(t,stand)
 if(stand)t.turn=0
 const what=isDrawer(id)?'the drawer':id===BASKET?'the basket':isCase(id)?'the bookcase':'this shelf'
 if(inTheWay){motion.refused=inTheWay.name+' is in the way';return false}
 if(s.y+stackTall(t)>ceilings[id]){motion.refused='Too tall for '+what;return false}
 const [dx,dz]=span(t.w,t.d,lying(t,id)+t.turn)
 const l=s.x0+dx,r=s.x1-dx,n=s.z0+dz,f=s.z1-dz
 if(l>r||n>f){motion.refused='Too big for '+what;return false}
 if(stand){
  if(standAmong(t,id,x,calm))return true
  motion.refused='No room here'
  return false
 }
 x=clamp(x,l,r);z=clamp(z,n,f)
 const taken=items.filter(o=>o!==t&&o.slot===id&&!o.on)
 const xs=[x,l,r],zs=[z,n,f]
 for(const o of taken){
  xs.push(o.rest.x+dx+o.dx+.002,o.rest.x-dx-o.dx-.002)
  zs.push(o.rest.z+dz+o.dz+.002,o.rest.z-dz-o.dz-.002)
 }
 let best=Infinity
 for(const a of xs)for(const b of zs){
  if(a<l||a>r||b<n||b>f)continue
  const dist=(x-a)**2+(z-b)**2
  if(dist>=best||taken.some(o=>Math.abs(a-o.rest.x)<dx+o.dx&&Math.abs(b-o.rest.z)<dz+o.dz))continue
  best=dist;dest.set(a,s.y,b)
 }
 if(best===Infinity)motion.refused='No room here'
 return best!==Infinity
}

// The drawer, basket, shelf or rail the pointer is over. It tests the opening you see as well as the
// board itself, so storage works from low viewing angles too.
const outline = new T.Box3()

export function storageAt(t) {
  const { direction: d, origin: o } = ray.ray
  if (d.z >= -0.01) return -1
  // Aim at a board through its opening. Looking level or upward, use the middle of its depth.
  const put = (id, x) => {
    const s = surfaces[id],
      // A book goes where its back is seen, at the front of the board.
      p = d.y < -0.06 && !(t.book && stands(t, id)) ? under(s.y, 1) : null
    motion.refused = ''
    if (fitStorage(t, id, ...(p && p.z < s.z1 + 0.22 ? [p.x, p.z] : [x, (s.z0 + s.z1) / 2]))) return id
    // Shown in red just in front of it.
    motion.wrong = new T.Vector3(clamp(x, s.x0 + 0.08, s.x1 - 0.08), s.y + (sliderAt.has(id) ? 0.12 : 0), Math.max(s.z1 + 0.14, needs(id).length ? 0.93 : 0))
    return -1
  }
  // Something that is pulled out hangs in front of the rest, so the nearest one wins.
  let near = Infinity,
    zone = -1,
    across = 0
  for (const s of sliders) {
    if (s === tray && !isOpen(sideDoor)) continue
    const z = s.obj.position.z + s.front
    outline.min.set(s.x0, s.y0, Math.min(s.body, z - 0.02))
    outline.max.set(s.x1, s.y1, z)
    if (!ray.ray.intersectBox(outline, spot)) continue
    const far = spot.distanceTo(o)
    if (far < near) {
      near = far
      zone = s.zone
      across = spot.x
    }
  }
  const at = (z) => {
    const k = (z - o.z) / d.z
    return [o.x + d.x * k, o.y + d.y * k, k]
  }
  let [x, y, k] = at(0.69)
  if (k < near && y > 0.534 && y < 2.25) {
    if (x >= 0.787 && x <= 1.913) {
      if (t.hung && !t.wall && y > 1.082 && fitStorage(t, RAIL, x, 0.37)) return RAIL
      if (y < 1.32) {
        const s = surfaces[2],
          a = lying(t, 2) + t.turn,
          [hx, hz] = span(t.w, t.d, a),
          p = d.y < -0.06 ? under(s.y, 1) : null,
          [px, pz] = p && p.z < 0.9 ? [p.x, p.z] : [x, 0.4]
        const free = findSpot(block(t, px, pz, a), { x0: s.x0 + hx, x1: s.x1 - hx, z0: s.z0 + hz, z1: s.z1 - hz }, standing(t, 2), 0.5)
        if (free) {
          dest.set(free.x, s.y, free.z)
          return 2
        }
        motion.refused = 'No room here'
        motion.wrong = new T.Vector3(clamp(x, 0.95, 1.8), s.y, 0.93)
        return -1
      }
    }
    if (x >= 1.93 && x <= 2.57) return put(y < 0.96 ? BASKET : y < 1.41 ? SHELF : y < 1.857 ? SHELF + 1 : SHELF + 2, x)
  }
  if (zone >= 0) return put(zone, across)
  ;[x, y] = at(0.24)
  if (x > -2.74 && x < -1.96 && y > 1.2 && y < 1.92) return put(y < 1.555 ? CASE : CASE + 1, x)
  return -1
}
