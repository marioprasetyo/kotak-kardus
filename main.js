import * as T from 'three'
import { makeRoom } from './room.js'
import { loadModels } from './models.js'
import { quality } from './quality.js'
const loading = document.querySelector('#loading')
const cannotPlay = (text) => {
  loading.classList.add('stuck')
  loading.querySelector('p').textContent = text
}
if (!document.createElement('canvas').getContext('webgl2')) {
  cannotPlay('This browser cannot show 3D games. Try the newest Chrome, Safari or Firefox.')
  throw new Error('WebGL 2 is not available')
}
await loadModels().catch((e) => {
  cannotPlay('Some boxes got lost on the way. Check your connection, then reload the page.')
  throw e
})
const r = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
const canvas = r.domElement
document.body.prepend(canvas)
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(46, 1, 0.04, 25)
function resize() {
  let w = innerWidth,
    h = innerHeight
  r.setPixelRatio(Math.min(Math.max(1.28, devicePixelRatio), quality.sharpest, Math.sqrt(2073600 / (w * h))) * quality.scale)
  r.setSize(w, h)
  cam.aspect = w / h
  cam.updateProjectionMatrix()
  wake()
}
// Nothing is redrawn while the room sits still, which keeps phones cool and saves battery.
let awakeUntil = Infinity
function wake() {
  awakeUntil = performance.now() + 1500
}
for (const e of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'click', 'wheel', 'change']) addEventListener(e, wake, { capture: true, passive: true })
resize()
addEventListener('resize', resize)
cam.position.set(0.38, 2.086, 5.19)
cam.lookAt(0.116, 0.839, 0.6)
scene.background = new T.Color(0xffefdc)
const hemi = new T.HemisphereLight(0xfffbf7, 0xecd0ca, 1.36)
const fill = new T.DirectionalLight(0xfff4ec, 1.3)
fill.position.set(-1.8, 6, 3.6)
const sun = new T.DirectionalLight(0xffeccd, 4.6)
sun.position.set(-1.87, 5.45, -5)
sun.target.position.set(0.66, 0, 1.54)
scene.add(sun.target, sun, hemi, fill)
r.shadowMap.enabled = true
r.shadowMap.type = T.PCFShadowMap
r.shadowMap.autoUpdate = false
r.shadowMap.needsUpdate = true
fill.castShadow = true
fill.target.position.set(0.02, 0, 0.94)
scene.add(fill.target)
fill.shadow.mapSize.set(1024, 1024)
Object.assign(fill.shadow.camera, { left: -3.7, right: 3.7, top: 3.7, bottom: -3.7, near: 0.1, far: 13 })
fill.shadow.camera.updateProjectionMatrix()
fill.shadow.normalBias = 0.012
fill.shadow.bias = -0.00045
fill.shadow.radius = 5
fill.shadow.intensity = 0.8
sun.castShadow = true
sun.shadow.mapSize.set(quality.shadow, quality.shadow)
Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 0.1, far: 16 })
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias = 0.009
sun.shadow.bias = -0.00024
sun.shadow.radius = 7
import {pack, resetPacked, animateBox,resetBox,startPour,pour} from './unbox.js'
import {cartons, belongings, poseBox} from "./packing.js"
const { fan, drawer, door, rightDoor, study, lamp } = makeRoom(scene)
door.rotation.y=0
const OPEN=1.192,CLOSED=.696
drawer.position.z=CLOSED
import { look } from './look.js'
import { mood, LAMP } from './mesh.js'
const draw = look(r, scene, cam)
// Morning and evening. Only colours change, so switching costs nothing while you play.
const morning = [hemi.color.clone(), hemi.groundColor.clone(), hemi.intensity, fill.color.clone(), fill.intensity, sun.color.clone(), sun.intensity, scene.background.clone()]
const evening = [new T.Color(0x8e8cd0), new T.Color(0x7a5a78), 0.62, new T.Color(0xa9a0ea), 0.42, new T.Color(0x9fa4ff), 0.95, new T.Color(0x4a3c5c)]
let isEvening = false
function setEvening(on) {
  isEvening = on
  const b = $('#time')
  b.setAttribute('aria-pressed', on)
  b.title = b.ariaLabel = on ? 'Back to morning (T)' : 'Evening light (T)'
}
function tickLight(dt) {
  const want = isEvening ? 1 : 0
  if (mood.dusk.value === want) return
  mood.dusk.value = reduced ? want : clamp(mood.dusk.value + Math.sign(want - mood.dusk.value) * dt * 0.75, 0, 1)
  const k = mood.dusk.value * mood.dusk.value * (3 - 2 * mood.dusk.value)
  const tint = (c, i) => c.lerpColors(morning[i], evening[i], k)
  const level = (light, i) => (light.intensity = morning[i] + (evening[i] - morning[i]) * k)
  tint(hemi.color, 0); tint(hemi.groundColor, 1); level(hemi, 2)
  tint(fill.color, 3); level(fill, 4)
  tint(sun.color, 5); level(sun, 6)
  tint(scene.background, 7)
}
import { toys } from './toys.js'
const boxes=cartons(scene)
const items=[...toys(scene),...belongings(scene),...study]
const RAIL=6,DRAWER=7,SHELF=8
const isShelf=i=>i>=SHELF
const $ = (s) => document.querySelector(s),
  modal = $('dialog'),
  hint = $('#hint'),
  hover = $('#hover')
const views = [
  [0.38, 2.086, 5.19, 0.116, 0.839, 0.6, 46],
  [.14,1.881,3.455,.069,.32,1.87,49],
  [0.99, 1.54, 2.99, 1.719, 1.109, 0.484, 50],
  [-0.01, 1.484, 2.037, -0.422, 0.929, 0.415, 43],
  [-0.549, 1.586, 3.107, -1.93, 0.649, 1.204, 48],
  [1.397,1.84,2.271,1.683,.396,.911,43],
]
let view = 0,
  desiredFov = 46,
  yaw = 0,
  pitch = 0,
  pan = 0
// On an upright screen the room is wider than the view, so dragging slides along it.
const upright = () => cam.aspect < 0.85 && view === 0
const slideTo = (x) => {
  if (upright()) pan = T.MathUtils.clamp(x - views[0][0], -1.6, 1.55)
}
const desiredPos = new T.Vector3(),
  eye = new T.Vector3(),
  base = new T.Euler(0, 0, 0, 'YXZ'),
  destQ = new T.Quaternion()
function focus(i) {
  closeBox=null;cutBtn.hidden=true
  if (i!==0&&!active) hint.style.opacity = 0
  view = i
  const [x, y, z, a, b, c, f] = views[i]
  desiredPos.set(x, y, z)
  base.setFromRotationMatrix(new T.Matrix4().lookAt(desiredPos, new T.Vector3(a, b, c), cam.up))
  desiredFov = f
  yaw = pitch = pan = 0
}
let closeBox=null,opening=null,read=false
const cutBtn=$('#cut'),note=$('#letter')
function roomView(){
 if(!active)hint.style.opacity=0
 closeBox=null
 cutBtn.hidden=true
 focus(0)
}
function inspectBox(b){
 closeBox=b
 const eye=b.root.localToWorld(new T.Vector3(0,1.243,.274))
 desiredPos.copy(eye)
 base.setFromRotationMatrix(new T.Matrix4().lookAt(eye,new T.Vector3(b.x,.21,b.z),cam.up))
 view=-1
 yaw=pitch=pan=0;desiredFov=48
 cutBtn.hidden=b.state!=='sealed'
 say('Swipe across the tape',6000)
}
function cutTape(b){
 if(b.state!=='sealed')return
 b.state='unsealing'
 opening=b
 cutBtn.hidden=true;hint.style.opacity=0;hover.hidden=true
 sound(true,34,true)
}
$('#saveLetter').onclick=()=>note.close()
$('#read').onclick=()=>{if(opening)return;drop(-1);note.showModal()}
note.onclose=()=>{if(opening?.state==='open')tipBox(opening)}
cutBtn.onclick=()=>{if(closeBox)cutTape(closeBox)}
function tipBox(b){
 roomView()
 slideTo(b.x)
 startPour(b,items)
 r.shadowMap.needsUpdate=true
 sound(true,31,true)
}
function landed(t,{angle,mat}){
 t.loose=true
 t.slot=mat?3:5
 t.turn=angle-surfaces[t.slot].angle
 footprint(t,surfaces[t.slot])
 settle(t)
 if(!reduced){
   t.flight={age:1,duration:1,valid:false,impact:true,rotation:t.obj.rotation.clone(),scale:1,start:t.rest.clone(),arc:0}
   sound(mat||!!t.hung||t.kind==='socks',t.speed)
 }
}
function tickBoxes(dt){
 const b=opening
 if(!b)return
 if(b.state==='pouring'){
   pour(b,dt,reduced,landed)
   if(b.state==='gone'){
     opening=null
     progress()
     say('Pick up an item from the floor',3700)
     r.shadowMap.needsUpdate=true
   }
   return
 }
 if(b.state==='open'){
   if(note.open||modal.open)return
   b.time+=dt
   if(b.time<(reduced?.13:.62))return
   if(!read){
    read=true
    $('#read').hidden=false
    note.showModal()
   }else tipBox(b)
   return
 }
 const before=b.state
 animateBox(b,dt,reduced)
 if(b.state!==before){
   if(b.state==='opening'){
    sound(true,26)
    for(const t of items)if(t.boxId===b.id){t.obj.visible=true;t.shadow.visible=true}
    b.letter.visible=!read
    b.letter.position.y=.355
   }
   if(b.state==='open')b.time=0
   r.shadowMap.needsUpdate=true
 }
}
function handleBox(b){
 if(b.state!=='sealed')return
 if(closeBox!==b)inspectBox(b)
 else cutTape(b)
}
focus(0)
// Surface bounds in metres. Each toy keeps its grip point and footprint.
const surfaces = [
  { name: 'Bed', y: 0.605, x0: -2.48, x1: -1.39, z0: 1.153, z1: 2.27, angle: 0.59, soft: true },
  { name: 'Desk', y: 0.795, x0:-1.168,x1:.267, z0: 0.134, z1: 0.724, angle: 0.13 },
  { name: 'Wardrobe', y: 0.564, x0: 0.853, x1: 1.866, z0: 0.14, z1: 0.678, angle: -0.34 },
  { name: 'Mat', y: 0.014, x0: -0.94, x1: 1.06, z0: 1.182, z1: 2.674, angle: 0.06, soft: true },
  { name: 'Stool', y: 0.51, x0: -0.692, x1: -0.308, z0: 0.741, z1: 1.122, angle: 0.18, soft: true },
  { name: 'Floor', y: 0.002, x0: -1.28, x1: 2.59, z0: 1.146, z1: 2.95, angle: 0 },
 {name:'Hang on rail',y:1.947,z:.37,angle:.81},
 {name:'Drawer',y:.372,x0:.87,x1:2.49,z0:OPEN-.514,z1:OPEN-.04,angle:0,soft:true},
 ...[.562,.977,1.43].map(y=>({name:'Side shelf',y,x0:1.948,x1:2.531,z0:.126,z1:.68,angle:0}))
]
const clamp = T.MathUtils.clamp
const extents = [
  [0.155, 0.126, 0.204, 35],
  [0.107, 0.147, 0.111, 46],
  [0.115, 0.144, 0.029, 38],
  [0.146, 0.083, 0.096, 32],
  [0.13, 0.064, 0.119, 28],
]
const obstacles = [


  [0, -2.307, 1.231, 0.179, 0.419],
  [1, LAMP[0], LAMP[2], 0.1, 0.1],
]
let active = null,
  drag = null,
  doorOpen = false,rightOpen=false,
  drawerOpen = false,
  hideAt = performance.now() + 7500
const ray = new T.Raycaster(),
  ndc = new T.Vector2(),
  grip = new T.Vector3(),
  dest = new T.Vector3(),
  proj = new T.Vector3()
const dots = boxes.map(() => $('#dots').appendChild(document.createElement('i')))
const motion = { pointerX: 0, pointerY: 0, following: false, zone: -1 }
// Stars are feedback on the current arrangement, never placement restrictions.
const favorites = [
  [0, 4],
  [2, 3],
  [1, 2],
  [3, 5],
  [1, 2],
]
const matched=t=>!t.loose&&(t.kind==='study'?[1,2,4].includes(t.slot)||isShelf(t.slot): t.kind==='clothes'?t.slot===RAIL||t.slot===DRAWER||isShelf(t.slot):t.kind==='socks'?t.slot===DRAWER||isShelf(t.slot):t.kind==='shoes'?isShelf(t.slot)||t.slot===2||t.slot===5:favorites[t.index].includes(t.slot))
const actions=$('#actions')


const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
const shadowFloor = 0.009
let context
function sound(soft, weight, pickup = false) {
  if (!context || !$('#foley').checked) return
  const duration = pickup ? 0.09 : soft ? 0.14 : 0.078
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate)
  const wave = buffer.getChannelData(0)
  let noise = 0
  for (let j = 0; j < wave.length; j++) {
    let t = j / context.sampleRate,
      u = t / duration
    noise = noise * 0.68 + (Math.random() - 0.5) * 0.6
    const thud = Math.sin(6.283 * t * (soft ? 93 : 168) * (weight / 35) * (1 - u * 0.42))
    wave[j] =
      (pickup ? noise * 0.09 : soft ? 0.044 * thud + 0.084 * noise : 0.084 * thud + 0.17 * noise) *
      Math.min(1, t * 670) *
      Math.exp(-5 * u)
  }
  const src = context.createBufferSource()
  src.buffer = buffer
  src.connect(context.destination)
  src.start()
}
items.forEach((t, i) => {
  const [w, d, height, speed] = t.size||extents[i]
  t.boxId??=0
  Object.assign(t, {
    w,
    d,
    height,
    speed,
    turn: 0,
    velocity: new T.Vector3(),
    goal: new T.Vector3(),
    rest: new T.Vector3(),
    index: i,
  })
  scene.add(t.shadow)
  t.shadow.scale.set(w * 7, d * 9, 1)
})
function say(text, duration = 3500) {
  hint.textContent = text
  hint.style.opacity = 1
  hideAt = performance.now() + duration
}
const finish = $('#finish'),
  memory = $('#memory')
let complete = false,
  openAt = Infinity
pack(items,boxes)
for(const t of items)resetPacked(t,boxes)
progress()
function progress() {
  const score = items.filter(matched).length
  $('#stars').textContent = score
  $('#stars').parentElement.setAttribute('aria-label', score + ' out of '+items.length+' stars')
  const n = items.filter((a) => a.slot >= 0&&!a.loose).length
  dots.forEach((d,i)=>{
   const empty=boxes[i].state==='gone'
   d.classList.toggle('done',empty)
   d.title=empty?'Unpacked':'Sealed'

 })
  $('#count').textContent = n + ' / ' + items.length
  if (n === items.length && !complete&&boxes.every(b=>b.state==='gone')) {
    complete = true
    focus(0);openAt = performance.now() + 940
  }
}
function showMemory() {
  openAt = Infinity
  memory.hidden = false
  const score = items.filter(matched).length
  const photo = $('#photo')
  photo.getContext('2d').drawImage(canvas, 0, 0, photo.width, photo.height)
  const rating = $('#rating')
  rating.innerHTML='<em>★</em> '+score+' / '+items.length+' favorite places'
  rating.setAttribute('aria-label',score+' of '+items.length+' favorite places')
  $('#memoryText').textContent =
    items[0].slot === 0
      ? 'Ibu said the bed was big enough for two. I left the whole pillow for Bunny.'
      : 'I could hear the fan ticking and the mango seller calling from the lane. My first evening in a room of my own.'
  hint.style.opacity = 0
  hover.hidden = true
  finish.showModal()
}
memory.onclick = () => {
  if (active) drop(-1)
  openAt = performance.now()
}
$('#keep').onclick = () => finish.close()
$('#repack').onclick = () => {
  finish.close()
  $('#again').click()
}
function reward(t) {
  progress()
  if (!matched(t) || !t.flight.award) return
  const star = document.createElement('strong')
  proj.copy(t.rest)
  proj.y += t.height + 0.082
  proj.project(cam)
  star.className = 'earned'
  star.textContent = '★'
  star.style.left = ((1 + proj.x) * innerWidth) / 2 + 'px'
  star.style.top = ((1 - proj.y) * innerHeight) / 2 + 'px'
  document.body.appendChild(star)
  setTimeout(() => star.remove(), 1040)
}
function cast(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2)
  ray.setFromCamera(ndc, cam)
}
const clickable = [door,rightDoor,drawer,lamp,...boxes.map(b=>b.root)]
const owner=new Map(items.map(t=>[t.obj,t]))
function visibleHit(h){
 if(h.object.material.transparent)return false
 for(let m=h.object;m;m=m.parent)if(!m.visible)return false
 return true
}

function hit(x, y) {
  if(opening)return
  cast(x, y)
  // Sealed and opening cartons own the whole hit area, including the tape.
  const targets=closeBox?[closeBox.root]:clickable.slice()
  for(const t of items){
    if(t.flight||!t.obj.visible)continue
    if(t.slot<0||closeBox)continue

    targets.push(t.obj)
  }
  const found = ray.intersectObjects(targets,true).find(visibleHit)
  if (!found) return
  let root = found.object
  while (root.parent !== scene) root = root.parent
  if(root===door||root===rightDoor||root===drawer||root===lamp)return root
 const boxId=boxes.findIndex(b=>b.root===root)
 if(boxId>=0)return boxes[boxId]
 const toy=owner.get(root)
 
 if(!toy||toy.flight)return
 if(toy.slot===DRAWER&&!drawerOpen)return drawer
 if((toy.slot===2||toy.slot===RAIL)&&!doorOpen)return door
 if(isShelf(toy.slot)&&!rightOpen)return rightDoor
 if(toy.hung)grip.set(0,toy.height,0)
  else grip.copy(found.point).sub(toy.obj.position)
  grip.y = clamp(grip.y, 0.012, toy.height * 2)
  return toy
}
function footprint(t, s) {
  const a = Math.abs(Math.cos(s.angle + t.turn)),
    b = Math.abs(Math.sin(s.angle + t.turn))
  t.dx = t.w * a + t.d * b
  t.dz = t.d * a + t.w * b
}
function clear(t, i, x, z) {
  if (
    i === 5 &&
(x > -0.965 - t.dx && x < 1.08 + t.dx && z < 2.715 + t.dz)
  )
    return false
  if((i===3||i===5)&&boxes.some(({root:b})=>b.visible&&Math.abs(x-b.position.x)<.456+t.dx&&Math.abs(z-b.position.z)<.389+t.dz))return false
  for (const [zone, ox, oz, w, d] of obstacles)
    if (zone === i && Math.abs(x - ox) < w + t.dx && Math.abs(z - oz) < d + t.dz) return false
  for (const o of items)
    if (
      t !== o &&
      (o.slot === i || ((i===3||i===5)&&(o.slot===3||o.slot===5))) &&
      Math.abs(x - o.rest.x) < o.dx + t.dx &&
      Math.abs(z - o.rest.z) < o.dz + t.dz
    )
      return false
  return true
}
function landAt(t, x, y) {
  if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) return -1
  cast(x, y)
  const { direction, origin } = ray.ray
  const storage=storageAt(t)
  if(storage>=0)return storage
  let best = Infinity,
    id = -1
  for (let i = 0; i < surfaces.length; i++) {
    if(i===RAIL||i===DRAWER||isShelf(i)|| (i===2&&!doorOpen))continue
    const s = surfaces[i]
    footprint(t, s)
    const left = s.x0 + t.dx,
      right = s.x1 - t.dx,
      near = s.z0 + t.dz,
      far = s.z1 - t.dz
    if (left > right || near > far) continue
    // First try the grabbed point, then the base when the pointer is over the surface.
    for (let k = 0; k < 3; k++) {
      const factor = 1 - k * 0.5
      const depth = (s.y + grip.y * factor - origin.y) / direction.y
      if (depth <= 0 || depth > 12) continue
      const px = clamp(origin.x + depth * direction.x - grip.x * factor, left, right)
      const pz = clamp(origin.z + depth * direction.z - grip.z * factor, near, far)
      if (!clear(t, i, px, pz)) continue
      proj.set(px + grip.x * factor, s.y + grip.y * factor, pz + grip.z * factor).project(cam)
      const dist = Math.hypot((proj.x - ndc.x) * innerWidth * 0.5, (proj.y - ndc.y) * innerHeight * 0.5)
      const score = dist + k * 9 + (i === 5 ? 4 : 0)
      if (dist < Math.max(40, innerHeight * 0.072) && score < best) {
        dest.set(px, s.y, pz)
        id = i
        best = score
      }
    }
  }
  if (id >= 0) footprint(t, surfaces[id])
  return id
}
function select(t, x, y) {
  active = t

  actions.hidden=false
  $('#hang').hidden=!t.hung
  $('#fold').hidden=!t.kind||t.kind==='study'||t.kind==='shoes'
  $('#fold').textContent=t.hung?'Fold into drawer':'Put in drawer'
  $('#shelve').hidden=t.kind!=='shoes'
  t.savedTurn = t.turn
  hover.hidden = true
  motion.following = false
  motion.pointerX = x
  motion.pointerY = y
  motion.zone = -1
  t.velocity.set(0, 0, 0)
  t.goal.copy(t.obj.position)
  t.goal.y += 0.143
  t.goal.z += 0.033
  t.obj.traverse(m=>{if(m.isMesh)m.castShadow=false})
  r.shadowMap.needsUpdate = true
  say(t.name+(t.hung?' · Rail, drawer or shelf':' · Place on a clear surface'), Infinity)
  t.shadow.visible=false;t.shadow.scale.set(t.w*7,t.d*9,1)
  if (view === 1)roomView()
  sound(true, t.speed, true)
}
function follow(x, y) {
  motion.pointerX = x
  motion.pointerY = y
  motion.following = true
  const t = active,
    zone = landAt(t, x, y)
  form(t,zone===RAIL)
  if (zone !== motion.zone) {
    motion.zone = zone
    say(zone < 0 ? 'Find a clear surface' : t.name + ' · ' + surfaces[zone].name, Infinity)
  }
  if (zone >= 0) {
    t.goal.copy(dest)
    t.goal.y += zone===RAIL?.027:zone===DRAWER?.062:.109
    t.shadow.visible = zone!==RAIL
    t.shadow.position.copy(dest)
    t.shadow.position.y += shadowFloor
    t.shadow.material.opacity = 0.31
  } else {
    ray.ray.at(Math.min(cam.position.distanceTo(t.rest) * 0.79, 2.55), t.goal).sub(grip)
    t.goal.y = Math.max(t.goal.y, 0.16)
    t.shadow.visible = false
  }
}
function settle(t) {
  t.obj.position.copy(t.rest);t.obj.scale.setScalar(1)
  t.obj.rotation.set(
    t.slot < 0 ? t.packed.tilt : 0,
    t.slot < 0 ? t.packed.yaw : surfaces[t.slot].angle + t.turn,
    0,
  )
  t.shadow.visible = t.slot >= 0&&t.slot!==RAIL
  t.shadow.position.copy(t.rest)
  t.shadow.position.y += shadowFloor
  t.shadow.material.opacity = 0.51
  form(t,t.slot===RAIL,true);t.obj.traverse(m=>{if(m.isMesh)m.castShadow=true})
  t.flight = null
  if(t.slot<0)resetPacked(t,boxes)
  r.shadowMap.needsUpdate = true
}
function drop(zone = -1) {
  if (!active) return
  const t = active,
    award = !matched(active)
  actions.hidden=true
  if (zone < 0) t.turn = t.savedTurn
  if(zone===RAIL||zone===DRAWER||isShelf(zone))t.turn=0
  if (zone >= 0) {
    t.loose=false
    t.slot = zone
    t.rest.copy(dest)
    if(zone!==RAIL)footprint(t,surfaces[zone])
  } else if (t.slot >= 0) footprint(t, surfaces[t.slot])
  else t.rest.copy(t.packed.point)
  form(t,t.slot===RAIL)
  const distance = t.obj.position.distanceTo(t.rest)
  t.flight = {
    start: t.obj.position.clone(),scale:t.obj.scale.x,
    rotation: t.obj.rotation.clone(),
    duration: reduced ? 0.05 : clamp(0.086 + distance * 0.105, 0.123, 0.412),
    age: 0,
    impact: false,
    valid: zone >= 0,
    award,
    arc: Math.min(0.43, distance * 0.22),
  }
  t.shadow.visible = t.slot >= 0&&t.slot!==RAIL
  t.shadow.position.copy(t.rest)
  t.shadow.position.y += shadowFloor
  active = null
  drag = null
  hint.style.opacity = 0
  hideAt = Infinity
  if (zone < 0 && motion.following) say('Find a little more room')
}
// A folded and a hanging garment share one identity, score and pickup state.
function form(t,hang,instant=false){
 if(!t.hung)return
 if(t.hung.visible===hang&&!instant)return
 t.hung.visible=hang
 t.flat.visible=!hang
 t.transforming=!instant&&!reduced
 t.unfold=t.transforming?0:1
 animateFold(t,0)
}
function animateFold(t,dt){
 t.unfold=Math.min(1,t.unfold+dt/.18)
 const u=1-(1-t.unfold)**3
 if(t.hung.visible)t.hung.scale.set(.66+.34*u,.15+.85*u,1)
 else t.flat.scale.set(.6+.4*u,1.5-.5*u,1)
 t.transforming=t.unfold<1
}
// Keep the player's exact coordinate if clear. When crowded, try the boundaries of neighboring items.
function fitStorage(t,id,x,z){
 const s=surfaces[id]
 if(id===RAIL){
  if(!t.hung)return false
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
 if(id===DRAWER&&!(t.hung||t.kind==='socks'||t.index===2))return false
 if(isShelf(id)&&t.index===0)return false
 const dx=t.w,dz=t.d
 const l=s.x0+dx,r=s.x1-dx,n=s.z0+dz,f=s.z1-dz
 if(l>r||n>f)return false
 x=clamp(x,l,r);z=clamp(z,n,f)
 const taken=items.filter(o=>o!==t&&o.slot===id)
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
 return best!==Infinity
}
function quickStore(id){
 const t=active
 if(!t)return
 const ids=id===SHELF?[SHELF+1,SHELF,SHELF+2]:[id]
 for(const i of ids){
  if(!fitStorage(t,i,i===RAIL?1.67:i===DRAWER?.9:2.23,i===DRAWER?.986:.414))continue
  if(i===RAIL)doorOpen=true
  else if(i===DRAWER)drawerOpen=true
  else rightOpen=true
  drop(i)
  slideTo(1.75)
  return
 }
 say('No space here yet. Try another shelf.',2600)
}
$('#turn').onclick=()=>rotateToy()
$('#hang').onclick=()=>quickStore(RAIL)
$('#fold').onclick=()=>quickStore(DRAWER)
$('#shelve').onclick=()=>quickStore(SHELF)
// Test the visible opening as well as the horizontal board, so storage works from low viewing angles.
function storageAt(t){
 const {direction:d,origin:o}=ray.ray
 if(d.z>=-.01)return -1
 const depth=(.69-o.z)/d.z
 const x=o.x+d.x*depth,y=o.y+d.y*depth
 if(depth>0&&x>=.787&&x<=1.913&&y>1.082&&y<2.25&&t.hung){
   if(fitStorage(t,RAIL,x,.37)){doorOpen=true;return RAIL}
 }
 if(depth>0&&x>=1.93&&x<=2.57&&y>.534&&y<1.857){
   const id=SHELF+(y<.96?0:y<1.41?1:2)
   if(fitStorage(t,id,x,.423)){rightOpen=true;return id}
 }
 if(d.y>=-.001)return -1
 const at=(.373-o.y)/d.y
 const dx=o.x+d.x*at,dz=o.z+d.z*at
 const front=(drawer.position.z-o.z)/d.z
 const fx=o.x+d.x*front,fy=o.y+d.y*front
 if((drawerOpen&&dx>.82&&dx<2.55&&dz>.674&&dz<OPEN+.05)||
    (fx>.81&&fx<2.56&&fy>.301&&fy<.564)){
  if(fitStorage(t,DRAWER,dx,dz)){drawerOpen=true;return DRAWER}
 }
 return -1
}

const axes = ['x', 'y', 'z']
function tickToys(dt, cameraMoved) {
  if (active) {
    const t = active,
      p = t.obj.position,
      vel = t.velocity
    if (motion.following && cameraMoved) follow(motion.pointerX, motion.pointerY)
    // Analytic critically damped spring is independent of the monitor refresh rate.
    const w = reduced ? 108 : t.speed,
      decay = Math.exp(-dt * w)
    for (const axis of axes) {
      const error = p[axis] - t.goal[axis],
        b = vel[axis] + w * error
      p[axis] = t.goal[axis] + (error + b * dt) * decay
      vel[axis] = (vel[axis] - b * w * dt) * decay
    }
    t.obj.scale.setScalar(ease(t.obj.scale.x,1,1-Math.exp(-dt*17)))
    const rot = t.obj.rotation,
      a = 1 - Math.exp(-dt * 15)
    rot.x += ((reduced ? 0 : clamp(vel.z * 0.024, -0.139, 0.139)) - rot.x) * a
    rot.z += ((reduced ? 0 : clamp(-vel.x * 0.031, -0.221, 0.221)) - rot.z) * a
    rot.y += ((motion.zone < 0 ? surfaces[t.slot].angle : surfaces[motion.zone].angle) + t.turn - rot.y) * a
  }
  for (const t of items) {
    if(t.transforming)animateFold(t,dt)
    if(t.slot===DRAWER&&t!==active&&!t.flight){
     t.obj.position.z=t.rest.z+drawer.position.z-OPEN
     t.shadow.position.z=t.obj.position.z
    }
    const f = t.flight
    if (!f) continue
    f.age += dt
    const u = Math.min(f.age / f.duration, 1),
      e = 1 - (1 - u) ** 3
    const p = t.obj.position
    t.obj.scale.setScalar(f.scale+((t.slot<0?t.packed.scale:1)-f.scale)*e)
    p.lerpVectors(f.start, t.rest, e)
    p.y =
      f.start.y + (t.rest.y - f.start.y) * (f.start.y > t.rest.y ? u * u : e) + f.arc * 4 * u * (1 - u)
    const targetY = t.slot < 0 ? t.packed.yaw : surfaces[t.slot].angle + t.turn
    t.obj.rotation.set(
      f.rotation.x * (1 - e) + (t.slot < 0 ? t.packed.tilt * e : 0),
      f.rotation.y * (1 - e) + targetY * e,
      f.rotation.z * (1 - e),
    )
    t.shadow.material.opacity = 0.21 + 0.3 * u * u
    if (u >= 1) {
      const soft = t.slot < 0 || surfaces[t.slot].soft || t.index === 0 ||t.hung||t.kind==="socks"
      if (!f.impact) {
        f.impact = true
        if (f.valid) {
          sound(soft, t.speed)
          reward(t)
        }
      }
      const s = clamp((f.age - f.duration) / 0.119, 0, 1)
      if (!reduced) p.y += (soft ? -0.008 : 0.012) * Math.sin(Math.PI * s) * (1 - s)
      if (s === 1 || reduced){
        settle(t)
        progress()
      }
    }
  }
}
function abortGesture(){
 const b=drag?.target
 if(b?.root&&drag.moved){
   if(b.state==='sealed'){b.cut=0;poseBox(b)}
 }
 drag=null
 drop(-1)
 canvas.style.cursor='grab'
}
const letGo = () => {
  fingers.clear()
  steer = second = null
  abortGesture()
}
addEventListener('blur', letGo)
// Fingers are wider than a mouse pointer, so a near miss still finds the item beside it.
function touchHit(x, y) {
  const found = hit(x, y)
  if (found?.obj || found?.root) return found
  for (const reach of [11, 21])
    for (let i = 0; i < 8; i++) {
      const near = hit(x + reach * Math.cos((i * Math.PI) / 4), y + reach * Math.sin((i * Math.PI) / 4))
      if (near?.obj) return near
    }
  return found && hit(x, y)
}
// A held item floats above the fingertip, where you can see it.
const lift = (e) => (e.pointerType === 'touch' && drag?.moved ? 58 : 0)
function wakeSound() {
  if (!$('#foley').checked || !window.AudioContext) return
  // Lets sounds play on an iPhone even when its side switch is on silent.
  if (!context && navigator.audioSession) navigator.audioSession.type = 'playback'
  context ||= new AudioContext()
  if (context.state !== 'running') context.resume()
}
const fingers = new Map()
// Two fingers move the camera: slide them together to look around, spread them to zoom.
let steer = null,
  second = null
function pair() {
  const [a, b] = fingers.values()
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
}
const steerFrom = (from) => ({ ...from, yaw, pitch, pan, fov: desiredFov })
function lookBy(from, dx, dy) {
  if (upright()) slideTo(views[0][0] + from.pan - (dx * 8.6 * Math.tan(cam.fov * 0.00873)) / innerHeight)
  else yaw = clamp(from.yaw + (dx * cam.fov * 0.01745) / innerHeight, -0.57, 0.57)
  pitch = clamp(from.pitch - (dy * cam.fov * 0.01745) / innerHeight, -0.48, 0.278)
}
function rotateToy() {
  if (!active||motion.zone===RAIL) return
  active.turn += Math.PI / 8
  if (motion.following) follow(motion.pointerX, motion.pointerY)
}
canvas.oncontextmenu = (e) => {
  e.preventDefault()
  rotateToy()
}
canvas.onpointerdown = (e) => {
  wakeSound()
  if (e.button !== 0||opening) return
  const { clientX: x, clientY: y } = e
  fingers.set(e.pointerId, { x, y })
  canvas.setPointerCapture(e.pointerId)
  if (fingers.size > 1) {
    if (fingers.size > 2) return
    // While one finger carries something, a second one taps to turn it or slides to look around.
    const carrying = active && drag?.target?.obj && !drag.prior && (drag.moved || performance.now() - drag.since > 180)
    if (carrying) {
      second = { ...steerFrom({ x, y }), id: e.pointerId, moved: false }
      return
    }
    // An item picked up with a tap stays in hand while you look around.
    if (active && drag?.prior && !drag.moved) drag = null
    else abortGesture()
    steer = steerFrom(pair())
    hint.style.opacity = active ? 1 : 0
    return
  }
  hover.hidden = true
  let target = active || (e.pointerType === 'touch' ? touchHit(x, y) : hit(x, y))
  drag = { x, y, yaw, pitch, pan, target, moved: false, prior: !!active, id: e.pointerId, since: performance.now() }
  if(target?.root&&closeBox===target&&target.state==='sealed')drag.cutting=true
  if (target?.obj && !active) select(target, x, y)
  canvas.style.cursor = 'grabbing'
}
canvas.onpointermove = (e) => {
  const x = e.clientX,
    y = e.clientY
  if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x, y })
  if (second?.id === e.pointerId) {
    if (!second.moved && Math.hypot(x - second.x, y - second.y) < 11) return
    second.moved = true
    lookBy(second, x - second.x, y - second.y)
    return
  }
  if (steer) {
    if (fingers.size < 2) return
    const now = pair()
    desiredFov = clamp((steer.fov * steer.span) / now.span, 21, 62)
    lookBy(steer, now.x - steer.x, now.y - steer.y)
    return
  }
  if (drag && e.pointerId !== drag.id) return
  if (!drag) {
    if (e.pointerType === 'touch') return
    if (active) {
      follow(x, y)
      return
    }
    const t = hit(x, y)
    hover.hidden = !t
    if (t) {
      hover.textContent =
        t.root?(closeBox===t?'Cut tape':'Open box'):
        t===lamp?(isEvening?'Turn lamp off':'Turn lamp on'):t===rightDoor?(rightOpen?'Close shelves':'Open shelves'):t === door
          ? (doorOpen ? 'Close' : 'Open') + ' wardrobe'
          : t === drawer
            ? (drawerOpen ? 'Close' : 'Open') + ' drawer'
            : t.name
      hover.style.left = Math.min(innerWidth - 156, x + 14) + 'px'
      hover.style.top = Math.max(5, y - 46) + 'px'
    }
    canvas.style.cursor = t ? 'pointer' : 'grab'
    return
  }
  const dx = x - drag.x,
    dy = y - drag.y
  if (!drag.moved && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 9 : 5)) return
  drag.moved = true
  if(drag.target?.root){
   const b=drag.target
   if(drag.cutting&&b.state==='sealed'){
    b.cut=Math.min(.99,Math.abs(dx)/Math.min(innerWidth*.32,innerHeight*.46))
    b.direction=Math.sign(dx);poseBox(b)
    if(b.cut>.87)cutTape(b)
   }
  }else if (drag.target?.obj) {
    follow(x, y - lift(e))
  } else {
    // One finger is for things. Moving the camera takes two, so it never slips by accident.
    if (e.pointerType === 'touch') return say('Use two fingers to look around', 2200)
    lookBy(drag, dx, dy)
    hint.style.opacity = 0
  }
}
canvas.onpointerup = (e) => {
  fingers.delete(e.pointerId)
  if (second?.id === e.pointerId) {
    if (!second.moved) rotateToy()
    second = null
    return
  }
  if (steer) {
    if (!fingers.size) steer = null
    return
  }
  canvas.style.cursor = 'grab'
  if (!drag || e.pointerId !== drag.id) return
  const above = lift(e)
  const { target, moved, prior } = drag
  drag = null
  if(target?.root){
   if(!moved)handleBox(target)
   else if(target.state==='sealed'){target.cut=0;poseBox(target);inspectBox(target)}
  }else if (target?.obj) {
    if (moved || prior) drop(landAt(target, e.clientX, e.clientY - above))
  } else if (!moved) {
    if(!target&&closeBox)roomView()
    if (target === door) doorOpen = !doorOpen
    if(target===rightDoor)rightOpen=!rightOpen
    if (target === drawer) drawerOpen = !drawerOpen
    if (target === lamp) setEvening(!isEvening)
  }
}
canvas.onpointerleave = () => (hover.hidden = true)
canvas.onpointercancel = (e) => {
  fingers.delete(e.pointerId)
  steer = second = null
  abortGesture()
}
canvas.onlostpointercapture = (e) => {
  fingers.delete(e.pointerId)
  if (second?.id === e.pointerId) second = null
  if (!fingers.size) steer = null
  if (drag?.id === e.pointerId) abortGesture()
}
// Stops Safari from zooming the whole page when two fingers pinch the room.
addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false })
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    desiredFov = T.MathUtils.clamp(desiredFov + e.deltaY * (e.deltaMode ? 1.25 : 0.035), 21, 62)
  },
  { passive: false },
)
$('#time').onclick = () => setEvening(!isEvening)
$('#home').onclick = ()=>{if(!opening)roomView()}
$('#view').onclick = () => {if(!opening)focus((view+1)%views.length)}
// Android can also hold the screen sideways once the game is full screen. iPhones cannot.
async function fillScreen() {
  await document.documentElement.requestFullscreen()
  await screen.orientation?.lock?.('landscape').catch(() => {})
}
$('#wide').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : fillScreen())
$('#sideways button').onclick = fillScreen
$('#sideways button').hidden = !document.fullscreenEnabled
if (!document.fullscreenEnabled) $('#wide').style.display = 'none'
$('#close').onclick = () => modal.close()
$('#info').onclick = () => {
  if(opening)return
  drop(-1)
  modal.showModal()
}
$('#again').onclick = () => {
  complete = false
  opening=null;read=false;$('#read').hidden=true
  for(const b of boxes)resetBox(b)
  openAt = Infinity
  memory.hidden = true
  for (const t of items) {
    t.turn = 0
    t.slot = -1;t.loose=false
    t.rest.copy(t.packed.point)
    settle(t)
  }
  progress()
  focus(0)
  doorOpen = drawerOpen = rightOpen=false
  modal.close()
  say('Choose a box to open')
}
$('#meter').onchange = (e) => ($('#fps').hidden = !e.target.checked)
window.onkeydown = (e) => {
  if (modal.open || finish.open||note.open||opening) return
  if (e.key.toLowerCase() === 'e') rotateToy()
  if(active?.hung&&e.key.toLowerCase()==='h')quickStore(RAIL)
  if(active?.kind&&active.kind!=='shoes'&&e.key.toLowerCase()==='f')quickStore(DRAWER)
  if (e.key === 'Escape') {
    if(closeBox)roomView()
    abortGesture()
  }
  if (e.key.toLowerCase() === 'c') $('#view').click()
  if (e.key.toLowerCase() === 't') $('#time').click()
  if (e.key.toLowerCase() === 'r') $('#home').click()
}
const meter = $('#fps'),
  lines = $('#lines')
let last = 0,
  frames = 0,
  sampleStart = 0,
  moving = false
const euler = new T.Euler(0, 0, 0, 'YXZ')
const samples = new Float32Array(1800)
let total = 0
window.roomStats = () => ({
  samples: Array.from(samples.slice(0, Math.min(total, samples.length))),
  width: canvas.width,
  height: canvas.height,
  draws: r.info.render.calls,
  triangles: r.info.render.triangles,
  stars: items.filter(matched).length,
  positions: items.map((t) => t.obj.position.toArray()),
  placed: items.map((t) => t.slot),
  turns: items.map((t) => t.turn),
  quality: quality.step,
  selected:active?.index, loose:items.map(t=>!!t.loose),
  screen:items.map(t=>{const pt=t.obj.position.clone();pt.y+=t.hung?.visible?-.18:t.height;pt.project(cam);return [Math.round((pt.x+1)*innerWidth/2),Math.round((1-pt.y)*innerHeight/2)]}), visible:items.map(t=>t.obj.visible),
  cartons:boxes.map(b=>b.state),door: door.rotation.y,rightDoor:rightDoor.rotation.y,forms:items.map(t=>t.hung?.visible),
  drawer: drawer.position.z,
})
r.info.autoReset = false
const ease = (x, y, a) => (Math.abs(x - y) < 0.0003 ? y : x + (y - x) * a)
function loop(t) {
  if (finish.open||note.open) {
    last = 0
    requestAnimationFrame(loop)
    return
  }
  const ms = last > 0 ? t - last : 0
  const dt = Math.min(0.05, (t - last) * 0.001),
    a = 1 - Math.exp(-11 * dt)
  if (last > 0) samples[total++ % samples.length] = t - last
  last = t
  const targetAngle = doorOpen ? -1.87 : 0,
    targetRight=rightOpen?1.75:0,targetZ = drawerOpen ? OPEN : CLOSED
  if (door.rotation.y !== targetAngle || rightDoor.rotation.y!==targetRight||drawer.position.z !== targetZ) {
    rightDoor.rotation.y=ease(rightDoor.rotation.y,targetRight,a)
    door.rotation.y = ease(door.rotation.y, targetAngle, a)
    drawer.position.z = ease(drawer.position.z, targetZ, a)
    moving = true
  } else if (moving) {
    moving = false
    r.shadowMap.needsUpdate = true
  }
  if (!reduced&&study[0].slot>=0) fan.rotateZ(-dt * 2.83)
  destQ.setFromEuler(euler.set(base.x + pitch, base.y + yaw, 0))
  // Narrow screens see more from top to bottom, and pinching still zooms from there.
  const fov = Math.min(76, desiredFov * Math.max(1, Math.min(1.565, 1.42 / cam.aspect)))
  // Carrying something to the edge of an upright screen slides the room along.
  if (active && drag?.moved && upright()) {
    const edge = motion.pointerX / innerWidth
    const push = edge < 0.16 ? edge / 0.16 - 1 : edge > 0.84 ? (edge - 0.84) / 0.16 : 0
    if (push) slideTo(views[0][0] + pan + push * dt * 2.1)
  }
  eye.copy(desiredPos)
  eye.x += pan
  const changed =
    cam.position.distanceToSquared(eye) > 1e-9 ||
    cam.quaternion.angleTo(destQ) > 0.00002 ||
    cam.fov !== fov
  if (changed) {
    cam.position.lerp(eye, a)
    cam.quaternion.slerp(destQ, a)
    cam.fov = ease(cam.fov, fov, a)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  if (hideAt < t) {
    hint.style.opacity = 0
    hideAt = Infinity
  }
  tickLight(dt)
  tickBoxes(dt)
  tickToys(dt, changed)
  const busy = changed || moving || active || drag || opening || mood.dusk.value !== +isEvening || r.shadowMap.needsUpdate ||
    items.some((i) => i.flight || i.transforming) || (!reduced && study[0].slot >= 0) || t >= openAt
  if (busy) wake()
  if (t < awakeUntil) {
    r.info.reset()
    draw(lines.checked, quality.corners)
    if (quality.watch(ms, t)) resize()
    if (loading.isConnected) loading.remove()
  }
  if (t >= openAt && !active && !drag && !modal.open && !finish.open && !items.some((t) => t.flight))
    showMemory()
  frames++
  if (t - sampleStart > 650) {
    if (!meter.hidden) meter.value = Math.round((1000 * frames) / (t - sampleStart)) + ' FPS'
    frames = 0
    sampleStart = t
  }
  requestAnimationFrame(loop)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) letGo()
  else {
    context?.resume()
    wake()
  }
  last = 0
  sampleStart = performance.now()
  frames = 0
})
requestAnimationFrame(loop)
