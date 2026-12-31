// What is under the pointer.
import { play, grip } from '../core/state.js'
import { clamp } from '../core/feel.js'
import { scene } from '../core/stage.js'
import { cast, ray } from '../core/pointer.js'
import { boxes, items, keepsake } from '../world.js'
import { openers, needs } from '../room/openers.js'

const clickable = [...openers.keys(),...boxes.map(b=>b.root)]
const owner=new Map([...items, keepsake].map(t=>[t.obj,t]))

function visibleHit(h){
 if(h.object.material.transparent)return false
 for(let m=h.object;m;m=m.parent)if(!m.visible)return false
 return true
}

export function hit(x, y, carrying = false) {
  if(play.opening)return
  cast(x, y)
  // Sealed and opening cartons own the whole hit area, including the tape.
  const targets=play.closePack?[]:play.closeBox?[play.closeBox.root]:clickable.slice()
  for(const t of items){
    if(!t.obj.visible||t.slot<0||play.closeBox||(play.closePack&&t!==play.closePack))continue
    targets.push(t.obj)
  }
  const found = ray.intersectObjects(targets,true).find(visibleHit)
  if (!found) return
  let root = found.object
  while (root.parent !== scene) root = root.parent
  if (carrying) {
    // A probe while carrying must never change the grip. The inside of an open
    // drawer is a destination, only its front panel can close it.
    if (root === play.active.obj) return play.active
    const door = openers.get(root)
    if (door && (door.turns || !door.on || found.point.z >= root.position.z + door.front - 0.045)) return root
    return
  }
  if(openers.has(root))return root
 const boxId=boxes.findIndex(b=>b.root===root)
 if(boxId>=0){
  const top=boxes[boxId+4]
  return (boxId===1||boxId===2)&&top.state!=='gone'?top:boxes[boxId]
 }
 const toy=owner.get(root)
 if(!toy)return
 const closed=needs(toy.slot).find(o=>!o.on)
 if(closed)return closed.obj
 if(toy.hung||toy.book)grip.set(0,toy.wall?.02:toy.height,0)
  else grip.copy(found.point).sub(toy.obj.position)
  grip.y = clamp(grip.y, 0.012, toy.height * 2)
  return toy
}

// Fingers are wider than a mouse pointer, so a near miss still finds the item beside it.
export function touchHit(x, y) {
  const found = hit(x, y)
  if (found?.obj || found?.root) return found
  for (const reach of [11, 21])
    for (let i = 0; i < 8; i++) {
      const near = hit(x + reach * Math.cos((i * Math.PI) / 4), y + reach * Math.sin((i * Math.PI) / 4))
      if (near?.obj) return near
    }
  return found && hit(x, y)
}
