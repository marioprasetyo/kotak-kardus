// Where each item lies in its box, and where it lands when the box is emptied. Both tables go by item number.
import * as T from 'three'
import { FLAPS } from './cartons.js'

// Interior partitions in carton space: x, z, width, depth, tilt, turn, and how high above the bottom it lies.
// Fit the actual posed geometry, including handles and ears.
const layouts=[
 [-.18,0,.303,.49,-1.29],[.073,-.128,.172,.235,0],
 [.254,-.132,.165,.231,0],[.254,.124,.169,.234,0,Math.PI/2],[.07,.123,.173,.233,-.56],
 [.17,-.13,.328,.243,0],[-.17,-.13,.328,.243,0],[-.17,.12,.328,.241,0],[.17,.12,.328,.241,0],
 [-.165,-.09,.31,.31,0,0,.09],[-.165,-.09,.31,.31,0],[-.165,.16,.28,.17,0,Math.PI/2],[-.165,.16,.28,.17,0,Math.PI/2,.095],
 [-.163,-.103,.346,.29,-.24],[.188,-.099,.296,.283,-.28],[-.262,.154,.052,.185,0],[.242,.154,.16,.18,0],
 // The other schoolbooks stand in a row beside the first.
 [-.218,.154,.036,.185,0],[-.173,.154,.054,.185,0],[-.125,.154,.042,.185,0],[-.076,.154,.056,.185,0],[-.029,.154,.038,.185,0],[.013,.154,.046,.185,0],
 // For the bed: the flat packs at the bottom, the covers on them, the kite and the rolled calendar on top.
 [0,-.045,.66,.40,0],[0,.135,.66,.22,0,Math.PI/2,.065],[-.135,-.12,.38,.29,0,0,.065],[.19,-.09,.26,.22,0,0,.065],[.19,-.09,.26,.22,0,0,.110],
 [0,0,.655,.485,0,Math.PI/2,.171],[.0,-.17,.56,.09,.1,.05,.203],
 // The lamp lies beside the shoes.
 [.175,0,.30,.47,Math.PI/2],
 // The mug stands on the diary, with its handle to the front.
 [.256,-.132,.156,.226,0,-Math.PI/2,.043],
 [.17,-.13,.328,.243,0,0,.07],[-.17,-.13,.328,.243,0,0,.07],[-.17,.12,.328,.24,0,0,.07],[.17,.12,.328,.24,0,0,.07],
 [-.166,-.12,.316,.24,0],[.163,-.12,.314,.235,0],[-.166,.124,.31,.233,0],
 [-.168,-.12,.317,.235,0],[-.168,-.12,.317,.235,0,0,.052],[.184,.119,.275,.23,0],
 [-.165,.16,.28,.17,0,Math.PI/2,.186],[.161,-.122,.310,.238,0],
 [.167,.12,.3,.235,0],[.167,.12,.3,.23,0,0,.055],[-.166,.12,.31,.234,0,0,.075],
 [.167,-.12,.3,.235,0,0,.055],[.166,.12,.30,.23,0,0,.093],[-.167,-.09,.30,.30,0,0,.235],
 [-.155,.12,.32,.235,0,Math.PI/2],[-.155,.12,.315,.23,0,0,.029],[-.155,.12,.31,.23,0,0,.068],[-.166,-.12,.317,.235,0,0,.102]
]

export function pack(items,boxes){
 const bounds=new T.Box3(),v=new T.Vector3(),size=new T.Vector3()
 for(const [i,t] of items.entries()){
  const b=boxes[t.boxId], [x,z,w,d,tilt,turn=0,lift=0]=layouts[i]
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
  const scale=Math.min(1,w/size.x,d/size.z,(.284-lift)/size.y) // leaves room for the letter under the flaps
  bounds.getCenter(v)
  const origin=new T.Vector3(x-v.x*scale,.035+lift-bounds.min.y*scale,z-v.z*scale)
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

// Keep landing areas clear until the corresponding box has been emptied.
// Angles are the resting yaw in radians. The player can move everything afterwards.
const landings=[
 [-.105,1.56,.34],[.424,1.68,-.18],[-.088,2.071,-.17],[.314,2.139,-.12],[.192,1.67,.13],
 [-.702,1.669,-.036],[-1.10,1.647,.13],[-1.10,2.038,-.08],[-.712,2.069,.085],
 [.833,1.675,.082],[1.22,1.638,-.13],[.894,2.056,-.087],[1.243,2.05,.22],
 [1.860,1.486,-.09],[2.305,1.54,-.325],[1.725,2.030,.12],[2.400,1.905,.13],
 // A fourth number is the item it lands on: the books come out as two small piles.
[.006,.004,-.16,15],[2.055,2.060,-.10],[-.008,.003,.10,17],[.004,-.004,.13,18],[.007,.002,.17,19],[-.005,.004,-.21,20],
 // Onto the bare bed, with the folded covers in one pile.
 // The flat packs keep free space around them, so they can puff up where they lie: the pillow at the head.
 [-1.96,.71,.05],[-2.075,1.883,.0],[-1.65,1.817,-.07],[.004,.002,.12,25],[-.004,.003,-.1,26],[-2.125,1.220,1.58],[-1.665,2.10,.06],
 // The lamp stands between the sandals and the fan, clear of the closed boxes on both sides.
 [1.508,1.47,0],
 // The mug rolls between the bus and the shoes, clear of the shoe box when that one is still closed.
 [.632,2.07,-.24],
 [0,0,.01,5],[0,0,.02,6],[0,0,.01,7],[0,0,-.01,8],
 [-.68,2.415,0],[-.327,2.415,0],[0,0,.01,36],[.042,2.415,0],[0,0,0,39],[.364,2.412,0],
 [1.199,2.41,0],[.878,2.42,0],[0,0,.02,37],[0,0,-.01,44],[0,0,.02,38],[0,0,-.02,46],[0,0,.02,45],
 [1.446,2.41,0],[1.74,2.42,0],[0,-.053,0,50],[0,.082,0,50],[.592,2.417,0]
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
   let [x,z,angle,on]=landings[t.index]
   const below=on===undefined?null:items[on],turn=angle,spot={x,z}
   if(below){
    const {rest,spill}=below,c=Math.cos(spill.angle),s=Math.sin(spill.angle)
    t.rest.set(rest.x+x*c+z*s,rest.y+(below.book?below.book.flat[2]:below.top),rest.z-x*s+z*c)
    angle+=spill.angle
   }
   // Which surface it lands on: the bed for the box that stands there, else the rug or the floor.
   const slot=below?below.spill.slot:b.id===4?0:x>=-.95&&x<=1.074?3:5
   if(!below)t.rest.set(x,slot?slot===3?.014:.002:b.y-.002,z)
   t.spill={below,turn,spot,slot,local:b.root.worldToLocal(t.packed.point.clone()),angle,delay:.34+j*.032,landed:false,rotation:new T.Quaternion().setFromAxisAngle(axisY,-b.yaw).multiply(t.obj.quaternion),target:new T.Quaternion().setFromAxisAngle(axisY,angle)}
   t.obj.traverse(m=>{if(m.isMesh)m.castShadow=false})
   t.shadow.visible=false
 }
}

// Rotate the loaded carton about its base before releasing each item over the lip.
export function pour(b,dt,reduced,land,tip){
 const time=b.time+=reduced?2:dt
 const rise=smooth(time/.44),exit=smooth((time-.755)/.445)
 const angle=1.79*smooth((time-.08)/.49)
 b.root.position.set(b.x,b.y+.692*rise+.3*exit,b.z-.472*rise)
 b.root.rotation.set(angle,b.yaw,0,'YXZ')
 b.root.scale.setScalar(Math.max(.01,1-exit))
 b.root.visible=exit<1
 for(const [i,lid] of b.lids.entries()) lid.rotation.x=(i?FLAPS.front:FLAPS.back)+(i?.6:-2.1)*rise
 for(const t of b.cargo){
   const f=t.spill
   if(f.landed)continue
   const o=t.obj,u=T.MathUtils.clamp((time-f.delay)/.65,0,1)
   // Stay in carton space until the entire mesh has cleared the rim.
   const slide=smooth(u/.41),fall=Math.max(0,(u-.41)/.59)
   if(fall&&!f.tipped){f.tipped=true;tip(t)}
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
 // The last things may still be falling when the box itself is gone.
 if(exit===1&&b.cargo.every(t=>t.spill.landed)){b.state='gone';b.cargo=null}
}
