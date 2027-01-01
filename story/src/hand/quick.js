// One press puts a thing where it belongs, for anyone who cannot drag.
import { $ } from '../core/page.js'
import { play, motion, dest } from '../core/state.js'
import { KINDS } from '../items/kinds.js'
import { riders, block, standing } from '../items/stacking.js'
import { RAIL, WALL, SHELF, CASE, DRAWER, LOW, DESK, isCase } from '../room/zones.js'
import { boxes } from '../world.js'
import { surfaces, lying, heightAt } from '../room/places.js'
import { span, findSpot } from './place.js'
import { fitStorage } from './storage.js'
import { hangAt } from './walls.js'
import { drop, rotateToy } from './hold.js'
import { slideTo } from '../camera/camera.js'
import { say } from '../screens/hint.js'

export function quickHang(){
 const t=play.active
 if(!t)return
 if(!t.wall)return quickStore(RAIL)
 motion.on=motion.dress=null;motion.refused=''
 for(const [i,a,y] of t.name==='Kite'?[[WALL+1,1.4,2.1],[WALL,2,2.1]]:[[WALL,1.11,1.9],[WALL+1,2.2,1.9]])if(hangAt(t,i,a,y))return drop(i)
 say('No space there yet',2600)
}

function quickHome(){
 const t=play.active,host=t.goes
 motion.on=motion.dress=null;motion.refused=''
 if(host){
  const why=host.bed?(boxes.some(b=>b.id===4&&b.state!=='gone')?'Open the box on the bed first':''):host.slot<0?'Its '+host.name.toLowerCase()+' is still in a box':host.sealed?'Tear the plastic off first':riders(host).length?'Take the things off it first':''
  if(why)return say(why,3000)
  if(host.bed)dest.set(-1.96,surfaces[0].y+.1,1.45)
  else dest.copy(host.rest).y+=host.tall+.02
  motion.dress=host
  return drop(host.bed?0:host.slot)
 }
 const i=t.kind==='lamp'?1:0,s=surfaces[i],[x,z]=i?[-1.03,.25]:t.name==='Pillow'?[-1.96,.68]:[-2.28,1.4]
 t.turn=0
 const a=lying(t,i),[hx,hz]=span(t.w,t.d,a),free=findSpot(block(t,x,z,a),{x0:s.x0+hx,x1:s.x1-hx,z0:s.z0+hz,z1:s.z1-hz},standing(t,i),1)
 if(!free)return say('No space there yet',2600)
 dest.set(free.x,heightAt(i,free.z,hz),free.z)
 drop(i)
}

export function quickStore(id){
 const t=play.active
 if(!t)return
 motion.parting=null
 const ids=id===SHELF?[SHELF,SHELF+1,SHELF+2]:id===CASE?[CASE+1,CASE]:id===DRAWER?[DRAWER,LOW,DESK+1,DESK]:[id]
 motion.on=motion.dress=null;motion.refused=''
 for(const i of ids){
  const s=surfaces[i]
  if(!fitStorage(t,i,i===RAIL?1.67:s.x0+.03,i===RAIL?0:(s.z0+s.z1)/2,true))continue
  drop(i)
  slideTo(isCase(i)?-2:1.75)
  return
 }
 say(riders(t).length?'Take the things off it first':'No space there yet',2600)
}
$('#turn').onclick=()=>rotateToy()
$('#hang').onclick=()=>quickHang()
$('#fold').onclick=()=>quickStore(DRAWER)
$('#shelve').onclick=()=>KINDS[play.active?.kind]?.home?quickHome():quickStore(play.active?.book?CASE:SHELF)
