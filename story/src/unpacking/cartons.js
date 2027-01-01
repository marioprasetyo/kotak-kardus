// The cardboard boxes: where they stand, how they look, and how their flaps move.
import { paint } from '../look/art.js'
import { group, model, batch, label, PI, box } from '../look/shapes.js'
import { shade } from '../look/shades.js'

// Each box stands where all four flaps can open without touching the bed, the wall or the next box (checks/overlap.mjs).
const BOXES=[
 [.222,1.81,-.13],
 [-.72,1.866,.134],
 [1.166,1.875,-.173],
 [2.11,1.735,-.199],
 // The new things for the bed come in a box that stands on the bare mattress.
 [-1.95,1.05,.11,.574],[-.72,1.866,.134,.390],[1.166,1.875,-.173,.390]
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
 return BOXES.map(([x,z,yaw,y=.013],id)=>{
  const root=group(scene,x,y,z)
  root.rotation.y=yaw
  model(root,'cartonBody')
  batch(root)
  const sides=[],lids=[]
  for(const [k,side,lid] of [[-1,'Left','Back'],[1,'Right','Front']]){
   // Each flap turns around the fold it shares with its wall (the same numbers as in blender/carton.py).
   const a=group(root,k*.361,.3565,0);model(a,'cartonSide'+side);batch(a);sides.push(a)
   const b=group(root,0,.366,k*.268);model(b,'cartonLid'+lid);batch(b);lids.push(b)
  }
  const tape=group(root,0,.3765,0)
  label(tape,tapePrint,0,0,0,.734,.113).rotation.x=-PI/2
  // The strip folds down over both ends, to where the rest of it sticks to the side.
  for(const k of [-1,1])box(tape,0xffdc94,k*.3671,-.0108,0,.0014,.0222,.113)
  batch(tape)
  const letter=group(root,0,.441,0)
  box(letter,0xffe6b8,0,0,0,.48,.015,.292,.007)
  label(letter,mailPrint,0,.009,0,.477,.29).rotation.x=-PI/2
  letter.rotation.set(.18,-.154,0)
  batch(letter);letter.visible=false
  const shadow=shade(root,0,.002,0,1.26,1.014,.46)
  return {id,root,shadow,sides,lids,tape,letter,state:'sealed',time:0,cut:0,opening:0,x,y,z,yaw}
 })
}

// How far the flaps turn: the short ones at the sides, then the long ones at the back and the front.
export const FLAPS={side:2.07,back:-2.35,front:4}

// Swings open, goes a touch too far and settles, like stiff card.
const swing=(u,from,to)=>{u=Math.min(1,Math.max(0,(u-from)/(to-from)))-1;return 1+2.1*u**3+1.1*u**2}

export function poseBox(b){
 // The long flaps lie on top, so they go first.
 const long=swing(b.opening,0,.8),short=swing(b.opening,.26,1)
 b.tape.visible=b.cut<1
 b.tape.scale.x=Math.max(.001,1-b.cut); b.tape.position.x=.37*b.cut*(b.direction||1)
 b.sides[0].rotation.z=FLAPS.side*short
 b.sides[1].rotation.z=-FLAPS.side*short
 b.lids[0].rotation.x=FLAPS.back*long
 b.lids[1].rotation.x=FLAPS.front*long
 // The letter lies flat between the things and the short flaps, and comes up once the flaps are out of the way.
 const up=Math.min(1,Math.max(0,(short-.4)/.6))
 b.letter.position.y=.334+.054*up
 b.letter.rotation.x=.18*up
 b.root.visible=b.state!=='gone'
}

export function animateBox(b,dt,reduced){
 if(b.state==='unsealing'){
  b.cut=Math.min(1,b.cut+dt*(reduced?100:3.3))
  if(b.cut===1)b.state='opening'
 }else if(b.state==='opening'){
  b.time+=dt*(reduced?100:1.15)
  b.opening=Math.min(1,b.time)
  if(b.opening>=1)b.state='open'
 }else return false
 poseBox(b)
 return true
}

export function resetBox(b){
 b.root.scale.setScalar(1);b.root.rotation.set(0,b.yaw,0)
 b.root.position.set(b.x,b.y,b.z)
 b.shadow.visible=true
 b.letter.visible=false
 b.state='sealed';b.opening=b.cut=b.time=0
 poseBox(b)
}
