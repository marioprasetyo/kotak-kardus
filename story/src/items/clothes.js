// Clothes, shoes and socks.
import * as T from 'three'
import { group, model, batch } from '../look/shapes.js'
import { shade } from '../look/shades.js'

// Each garment has a folded and a hanging shape, both made in Blender.
// Both are ready at startup so nothing is built under the pointer.
function clothing(scene,name,part){
 const obj=group(scene),flat=group(obj),hung=group(obj)
 model(flat,part+'Flat');model(hung,part+'Hung')
 batch(flat);batch(hung);hung.visible=false
 return {obj,name,flat,hung,kind:'clothes',size:[.155,.14,.04,36],boxId:1}
}

function pair(scene,name,part,kind,size){
 const obj=group(scene)
 model(obj,part);batch(obj)
 return {obj,name,kind,size,boxId:2}
}

// A pair is one item, so the gap between its halves must be clickable too. Never drawn.
const untouched=new T.MeshBasicMaterial({visible:false})

export function pairTarget(t){
 const bounds=new T.Box3().setFromObject(t.obj),size=bounds.getSize(new T.Vector3())
 const m=new T.Mesh(new T.BoxGeometry(size.x,size.y,size.z),untouched)
 bounds.getCenter(m.position)
 t.obj.add(m)
}

export function clothes(scene){
 const things=[
  clothing(scene,'School uniform','uniform'),
  clothing(scene,'Floral dress','dress'),
  clothing(scene,'Mint shirt','mint'),
  clothing(scene,'Honey shirt','honey'),
  pair(scene,'Sneakers','sneakers','shoes',[.13,.152,.075,31]),
  pair(scene,'Sandals','sandals','shoes',[.131,.149,.04,31]),
  pair(scene,'Peach socks','peachSocks','socks',[.084,.112,.044,43]),
  pair(scene,'Sage socks','sageSocks','socks',[.084,.112,.044,43])
 ]
 for(const t of things){
  t.slot=-1;t.shadow=shade(scene,0,0,0,.5,.4)
  if(t.kind==='shoes'||t.kind==='socks')pairTarget(t)
 }
 return things
}
