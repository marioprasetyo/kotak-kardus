import * as T from 'three'
import { group, box, label, batch, shade, ball, cyl, ring, rod, PI } from './mesh.js'
import { paint } from './art.js'
import { garment, folded, shoes } from './fabric.js'

const boxes=[
 [.045,1.81,-.13],
 [-.902,1.866,.134],
 [1.066,1.875,-.173],
 [2.025,1.735,-.199]
]
const tapePrint=paint(1024,128,(g,r,o,l)=>{
 r(0,0,1024,128,'#ffd78b')
 for(let i=0;i<1024;i+=19)r(i,0,1,128,'#df995448')
 r(0,0,1024,6,'#ffeebc');r(0,119,1024,9,'#b66a32')
 g.setLineDash([22,16]);l([0,64,1024,64],'#994431',6);g.setLineDash([])
 for(let x of [36,891,936])l([x,42,x+26,64,x,86],'#8d4622',9)
})
const mailPrint=paint(640,394,(g,r,o,l,type)=>{
 r(0,0,640,394,'#fff4d7')
 for(let x=-12;x<680;x+=44)for(let y of [0,374])l([x,y,x+23,y,x+9,y+20,x-14,y+20],x%88>0?'#df8065':'#59958c',1,true)
 l([0,375,314,130,640,375],'#cca680',4)
 l([1,20,319,254,640,20],'#ddbd8e',12)
 l([1,20,319,249,640,20],'#fff9e5',1,true)
 o(320,240,54,54,'#b84535');o(320,239,48,48,'#e9684e')
 type('♥',320,262,63,'#fff2ce')
})
export function cartons(scene) {
 return boxes.map(([x,z,yaw],id)=>{
  const root=group(scene,x,.013,z)
  root.rotation.y=yaw
  box(root,0xc38045,0,.017,0,.718,.035,.54)
  for(const k of [-1,1]){
    box(root,0xd69253,0,.178,k*.271,.739,.356,.016)
    box(root,0xe8a764,k*.36,.178,0,.017,.356,.539)
    box(root,0xe7ba73,k*.31,.178,.281,.047,.354,.005)
    box(root,0xb3793a,k*.36,.356,0,.016,.002,.54)
  }
  batch(root)
  const sides=[],lids=[]
  for(const k of [-1,1]){
   const side=group(root,k*.36,.355,0)
   box(side,0xe7aa67,-k*.103,0,0,.206,.01,.529);batch(side)
   sides.push(side)
   const lid=group(root,0,.366,k*.271)
   box(lid,k===1?0xefae6a:0xf6be7e,0,0,-k*.134,.733,.012,.268)
   batch(lid);lids.push(lid)
  }
  const tape=group(root,0,.374,0)
  label(tape,tapePrint,0,0,0,.74,.113).rotation.x=-PI/2
  batch(tape)
  const letter=group(root,0,.441,0)
  box(letter,0xffe6b8,0,0,0,.48,.015,.292,.007)
  label(letter,mailPrint,0,.009,0,.477,.29).rotation.x=-PI/2
  letter.rotation.set(.18,-.154,0)
  batch(letter);letter.visible=false
  const shadow=shade(root,0,.002,0,1.26,1.014,.46)
  return {id,root,shadow,sides,lids,tape,letter,state:'sealed',time:0,cut:0,opening:0,x,z,yaw}
 })
}
export function poseBox(b){
 const a=b.opening
 b.tape.visible=b.cut<1
 b.tape.scale.x=Math.max(.001,1-b.cut); b.tape.position.x=.37*b.cut*(b.direction||1)
 b.sides[0].rotation.z=2.07*a
 b.sides[1].rotation.z=-2.07*a
 b.lids[0].rotation.x=-2.57*a
 b.lids[1].rotation.x=3.49*a
 b.lids[1].scale.z=1-.59*a
 b.root.visible=b.state!=='gone'
}
// Each garment has a pressed and a hanging shape with the same colors and details.
// Both are batched at startup so no geometry is built under the pointer.
function clothing(scene,name,color,school=false){
 const obj=group(scene),flat=group(obj),hung=group(obj)
 const fold=group(flat)
 fold.scale.set(.699,.79,.68)
 folded(fold,0,.041,0,3,color===0xffcccc?0xffffff:color,color===0xffcccc)
 if(school){
  box(flat,0xbe3945,0,.012,.012,.308,.024,.25,.011)
  fold.position.y=.021
  box(flat,0xda5847,.077,.084,.043,.037,.006,.04)
 }
 const pivot=group(hung,0,-1.947,0)
 garment(pivot,0,.37,color,0,school)
 pivot.position.z=-.37
 batch(flat);batch(hung);hung.visible=false
 return {obj,name,flat,hung,kind:'clothes',size:[.166,.14,.04,36],boxId:1}
}
function socks(scene,name,color,edge){
 const obj=group(scene)
 for(const k of [-1,1]){
  const roll=group(obj,k*.041,.04,0)
  cyl(roll,color,0,0,0,.041,.168,.041,16).rotation.x=PI/2
  for(let z of [.03,.054])cyl(roll,edge,0,0,z,.042,.013,.042,16).rotation.x=PI/2
  ring(roll,edge,0,0,.084,.035,.007,18)
  ball(roll,color,0,0,-.077,.04,.04,.028)
  ball(roll,0x995e52,0,0,.085,.024,.024,.003,12)
 }
 batch(obj)
 return {obj,name,kind:'socks',size:[.085,.102,.044,43],boxId:2}
}
function footwear(scene,sandals){
 const obj=group(scene)
 if(sandals){
  for(let k of [-1,1]){
   const sole=group(obj,k*.076,0,0)
   sole.rotation.y=-.057*k
   ball(sole,0xcd6354,0,.015,0,.065,.015,.153)
   ball(sole,0xffd4a4,0,.022,0,.064,.012,.149)
   for(let j of [-1,1]){
    rod(sole,0xed8362,.012,[0,.061,.088],[.057*j,.029,-.026])
   }
   ball(sole,0xfff3db,0,.061,.088,.028,.012,.025)
   ball(sole,0xfca436,0,.073,.088,.012,.005,.012)
  }
 }else{
  const pair=group(obj,0,-.98*.866,-.434*.866)
  pair.scale.setScalar(.866)
  for(let k of [-1,1])shoes(pair,k*.094,-k*.065)
 }
 batch(obj)
 return {obj,kind:'shoes',name:sandals?'Sandals':'Sneakers',size:[.16,.157,sandals?.04:.075,31],boxId:2}
}
// A pair is one item, so the gap between its halves must be clickable too. Never drawn.
const untouched=new T.MeshBasicMaterial({visible:false})
function pairTarget(t){
 const bounds=new T.Box3().setFromObject(t.obj),size=bounds.getSize(new T.Vector3())
 const m=new T.Mesh(new T.BoxGeometry(size.x,size.y,size.z),untouched)
 bounds.getCenter(m.position)
 t.obj.add(m)
}
export function belongings(scene){
 const things=[
  clothing(scene,'School uniform',0xfffbf4,true),
  clothing(scene,'Floral dress',0xffcccc),
  clothing(scene,'Mint shirt',0x8fbbaa),
  clothing(scene,'Honey shirt',0xeab878),
  footwear(scene,false),footwear(scene,true),
  socks(scene,'Peach socks',0xffad9c,0xfff2d6),
  socks(scene,'Sage socks',0x74b79d,0xfff3d6)
 ]
 for(const t of things){
  t.slot=-1;t.shadow=shade(scene,0,0,0,.5,.4)
  if(t.kind==='shoes'||t.kind==='socks')pairTarget(t)
 }
 return things
}
