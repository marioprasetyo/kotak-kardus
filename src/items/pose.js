// The shapes an item can have: a garment hangs or lies folded, a book stands or lies down.
import * as T from 'three'
import { reduced } from '../core/page.js'
import { play, grip, motion } from '../core/state.js'
import { glide, clamp } from '../core/feel.js'
import { riders } from './stacking.js'
import { hangs, isShelf, isCase } from '../room/zones.js'

export function tallness(obj) {
  const box = new T.Box3().makeEmpty()
  obj.traverse((m) => {
    if (m.isMesh && !m.material.transparent) box.union(new T.Box3().setFromBufferAttribute(m.geometry.attributes.position))
  })
  return box.max.y
}

// A garment hangs or lies folded, and a book stands or lies down. It is still the same item.
export function form(t,zone,instant=false){
 if(t.book)return turnBook(t,zone,instant||reduced)
 if(!t.hung)return
 const hang=hangs(zone)
 if(t.hung.visible===hang&&!instant)return
 t.hung.visible=hang
 t.flat.visible=!hang
 t.transforming=!instant&&!reduced
 t.unfold=t.transforming?0:1
 animateFold(t,0)
}

export function animateFold(t,dt){
 if(t.book)return animateBook(t,dt)
 t.unfold=Math.min(1,t.unfold+dt/.18)
 const u=1-(1-t.unfold)**3
 if(t.hung.visible)t.hung.scale.set(.66+.34*u,.15+.85*u,1)
 else t.flat.scale.set(.6+.4*u,1.5-.5*u,1)
 t.transforming=t.unfold<1
}

export const stands = (t, zone) => !t.lie && (isShelf(zone) || isCase(zone)) && !riders(t).length

// The size a book has when it stands or lies.
export function pose(t, up) {
  ;[t.w, t.d, t.tall] = up ? t.book.up : t.book.flat
  t.top = up ? 0 : t.tall
  t.height = t.tall / 2
  if (t === play.active) grip.set(0, t.height, 0)
}

function turnBook(t, zone, instant) {
  // Over nothing it stays as it was.
  const up = zone < 0 ? t.upright : stands(t, zone) && !(t === play.active ? motion.on : t.on),
    before = (t.upright ? t.book.up : t.book.flat)[2] / 2
  pose(t, up)
  // Its soft shadow is as big as the book is now, so it never sticks out of the bookcase.
  t.shadow.scale.set((t.w + 0.02) * 4, (t.d + 0.02) * 5, 1)
  if (up === t.upright && !instant) return
  t.upright = up
  // In the hand it turns around the point you hold. Falling out of a box it turns in the air.
  t.sink = instant || t === play.active ? 0 : t.sink + before - t.height
  if (instant) t.tip = [up ? 0 : 1, 0]
  t.transforming = true
  animateBook(t, 0)
}

export function animateBook(t, dt) {
  const goal = t.upright ? 0 : 1
  glide(t.tip, goal, 24, dt)
  t.sink *= Math.exp(-dt * 20)
  if (Math.abs(t.tip[0] - goal) < 0.002 && Math.abs(t.sink) < 0.0005) {
    t.tip = [goal, 0]
    t.sink = 0
    t.transforming = false
  }
  t.book.body.quaternion.slerpQuaternions(t.book.stand, t.book.lie, clamp(t.tip[0], 0, 1))
  t.book.body.position.y = t.height + t.sink
}
