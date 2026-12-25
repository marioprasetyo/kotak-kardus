import * as T from 'three'
import {poseBox} from './packing.js'

// Interior partitions in carton space. Fit the actual posed geometry, including handles and ears.
const layouts=[
 [-.18,0,.303,.49,-1.29],[.073,-.128,.172,.235,0],
 [.254,-.132,.165,.231,0],[.254,.124,.169,.234,0,Math.PI/2],[.07,.123,.173,.233,-.56],
 [.17,-.13,.328,.243,.91],[-.17,-.13,.328,.243,.87],[-.17,.12,.328,.241,.9],[.17,.12,.328,.241,.89],
 [-.17,-.093,.331,.301,0],[.17,-.093,.332,.302,0],[-.15,.161,.23,.161,0],[.16,.161,.23,.161,0],
 [-.163,-.103,.346,.29,-.24],[.188,-.099,.296,.283,-.28],[-.094,.154,.42,.185,0],[.242,.154,.16,.18,0]
]
export function pack(items,boxes){
 const bounds=new T.Box3(),v=new T.Vector3(),size=new T.Vector3()
 for(const [i,t] of items.entries()){
  const b=boxes[t.boxId], [x,z,w,d,tilt,turn=0]=layouts[i]
  const o=t.obj
  o.visible=true
  o.rotation.set(tilt,turn,0,'YXZ')
  o.position.set(0,0,0)
  o.updateMatrixWorld(true)
  bounds.makeEmpty()
  o.traverseVisible(m=>{
   if(!m.isMesh||m.material.transparent)return
   const pts=m.geometry.attributes.position
   for(let j=0;j<pts.count;j++)bounds.expandByPoint(v.fromBufferAttribute(pts,j).applyMatrix4(m.matrixWorld))
  })
  bounds.getSize(size)
  const scale=Math.min(1,w/size.x,d/size.z,.297/size.y)
  bounds.getCenter(v)
  const origin=new T.Vector3(x-v.x*scale,.035-bounds.min.y*scale,z-v.z*scale)
  const anchor=new T.Vector3(x,.036,z)
  const base=b.root.localToWorld(anchor)
  t.packed={point:b.root.localToWorld(origin),base,tilt,yaw:b.yaw+turn,scale,width:size.x*scale,depth:size.z*scale}
  o.visible=false
 }
}
export function resetPacked(t,boxes){
 const {point,base,tilt,yaw,scale,width,depth}=t.packed
 t.obj.position.copy(point)
 t.obj.rotation.set(tilt,yaw,0,'YXZ')
 t.obj.scale.setScalar(scale)
 t.obj.visible=boxes[t.boxId].state==='open'
 t.shadow.visible=t.obj.visible
 t.shadow.position.copy(base)
 t.shadow.scale.set(width*2,depth*1.92,1)
 t.shadow.material.opacity=.63
}
export function animateBox(b,dt,reduced){
 if(b.state==='unsealing'){
  b.cut=Math.min(1,b.cut+dt*(reduced?100:3.3))
  if(b.cut===1)b.state='opening'
 }else if(b.state==='opening'){
  b.time+=dt*(reduced?100:1.48)
  b.opening=1-(1-Math.min(1,b.time))**3
  if(b.opening>=1)b.state='open'
 }else return false
 poseBox(b)
 return true
}
export function resetBox(b){
 b.root.scale.setScalar(1);b.root.rotation.set(0,b.yaw,0)
 b.root.position.set(b.x,.013,b.z)
 b.shadow.visible=true
 b.letter.visible=false
 b.state='sealed';b.opening=b.cut=b.time=0
 poseBox(b)
}

// Keep landing areas clear until the corresponding box has been emptied.
// Angles are the resting yaw in radians. The player can move everything afterwards.
const landings=[
 [-.255,1.56,.34],[.274,1.68,-.18],[-.238,2.071,-.17],[.164,2.139,-.12],[.042,1.67,.13],
 [-.702,1.669,-.036],[-1.11,1.647,.13],[-1.132,2.038,-.08],[-.712,2.069,.085],
 [.833,1.675,.082],[1.25,1.638,-.13],[.894,2.056,-.087],[1.243,2.05,.22],
 [1.773,1.486,-.09],[2.248,1.54,-.325],[1.737,2.006,.084],[2.08,1.911,.13]
]
const smooth=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t)}
const pourPivot=new T.Vector3(), axisY=new T.Vector3(0,1,0)
export function startPour(b,items){
 b.state='pouring'
 b.time=0
 b.shadow.visible=false
 b.letter.visible=false
 b.cargo=items.filter(t=>t.boxId===b.id)
 for(const [j,t] of b.cargo.entries()){
   const [x,z,angle]=landings[t.index]
   const mat=x>=-.95&&x<=1.074
   t.rest.set(x,mat?.014:.002,z)
   t.spill={local:b.root.worldToLocal(t.packed.point.clone()),angle,mat,delay:.34+j*.032,landed:false,rotation:new T.Quaternion().setFromAxisAngle(axisY,-b.yaw).multiply(t.obj.quaternion),target:new T.Quaternion().setFromAxisAngle(axisY,angle)}
   t.obj.traverse(m=>{if(m.isMesh)m.castShadow=false})
   t.shadow.visible=false
 }
}
// Rotate the loaded carton about its base before releasing each item over the lip.
export function pour(b,dt,reduced,land){
 const time=b.time+=reduced?2:dt
 const rise=smooth(time/.44),exit=smooth((time-.755)/.445)
 const angle=1.79*smooth((time-.08)/.49)
 b.root.position.set(b.x,.013+.692*rise+.3*exit,b.z-.472*rise)
 b.root.rotation.set(angle,b.yaw,0,'YXZ')
 b.root.scale.setScalar(Math.max(.01,1-exit))
 b.root.visible=exit<1
 for(const [i,lid] of b.lids.entries()) lid.rotation.x=(i?3.49:-2.57)+(i?.98:-1.9)*rise
 for(const t of b.cargo){
   const f=t.spill
   if(f.landed)continue
   const o=t.obj,u=T.MathUtils.clamp((time-f.delay)/.65,0,1)
   // Stay in carton space until the entire mesh has cleared the rim.
   const slide=smooth(u/.41),fall=Math.max(0,(u-.41)/.59)
   pourPivot.copy(f.local)
   pourPivot.y+=.513*slide
   pourPivot.applyQuaternion(b.root.quaternion).add(b.root.position)
   const travel=smooth(fall)
   o.position.lerpVectors(pourPivot,t.rest,travel)
   o.position.y=T.MathUtils.lerp(pourPivot.y,t.rest.y,fall*fall)
   o.quaternion.multiplyQuaternions(b.root.quaternion,f.rotation).slerp(f.target,smooth(fall*1.16))
   o.scale.setScalar(T.MathUtils.lerp(t.packed.scale,1,travel))
   t.shadow.visible=u>.12
   t.shadow.scale.set(t.w*7,t.d*9,1)
   t.shadow.position.set(o.position.x,t.rest.y+.006,o.position.z)
   t.shadow.material.opacity=.13+.38*u*u
   if(u===1){f.landed=true;land(t,f)}
 }
 if(exit===1){b.state='gone';b.cargo=null}
}
