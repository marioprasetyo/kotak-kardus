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
import { findSpot, push, span } from './place.js'
import { glide, sway, dust } from './feel.js'
const { fan, drawer, door, rightDoor, study, lamp } = makeRoom(scene)
door.rotation.y=0
const OPEN=1.192,CLOSED=.696
drawer.position.z=CLOSED
import { look } from './look.js'
import { mood, LAMP, twin } from './mesh.js'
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
   touchDown(t,.8)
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
  { name: 'Floor', y: 0.002, x0: -1.28, x1: 2.59, z0: 0.79, z1: 2.95, angle: 0 },
 {name:'Hang on rail',y:1.947,z:.37,angle:.81},
 {name:'Drawer',y:.372,x0:.87,x1:2.49,z0:OPEN-.514,z1:OPEN-.04,angle:0,soft:true},
 ...[.562,.977,1.43].map(y=>({name:'Side shelf',y,x0:1.948,x1:2.531,z0:.126,z1:.68,angle:0}))
]
const clamp = T.MathUtils.clamp
const extents = [
  [0.155, 0.13, 0.204, 35],
  [0.108, 0.148, 0.111, 46],
  [0.115, 0.145, 0.029, 38],
  [0.156, 0.082, 0.096, 32],
  [0.112, 0.056, 0.119, 28],
]
// Things that never move, as turned blocks: [surface, x, z, half width, half depth, turn, height].
// An item lower than the height passes underneath.
const obstacles = [
  [0, -2.308, 1.23, 0.112, 0.375, -0.16, 0],
  [1, LAMP[0], LAMP[2], 0.088, 0.088, 0, 0],
  [5, -0.499, 0.93, 0.185, 0.185, 0.15, 0],
  // Room for the big drawer to slide open above.
  [5, 1.68, 0.98, 0.9, 0.24, 0, 0.29],
]
const RUG = { x: 0.06, z: 1.925, w: 1.013, d: 0.765, a: 0 }
const RUG_TOP = 0.014
// How much room there is above a shelf before the next one.
const ceilings = { [SHELF]: 0.936, [SHELF + 1]: 1.389, [SHELF + 2]: 1.833 }
let active = null,
  drag = null,
  doorOpen = false,rightOpen=false,
  drawerOpen = false,
  hideAt = performance.now() + 7500
const ray = new T.Raycaster(),
  ndc = new T.Vector2(),
  grip = new T.Vector3(),
  dest = new T.Vector3(),
  spot = new T.Vector3(),
  held = new T.Vector3(),
  swing = new T.Quaternion(),
  lean = new T.Euler(),
  proj = new T.Vector3()
const dots = boxes.map(() => $('#dots').appendChild(document.createElement('i')))
// What the hand is doing. The item stays on the line from your eye through the pointer: `depth` is how
// far along that line it is, and `off` is how much a surface or a neighbour nudges it aside.
const motion = {
  pointerX: 0, pointerY: 0, following: false, zone: -1, on: null, refused: '',
  lift: 0, raise: [0, 0], depth: [2, 0], goalDepth: 2, goalOff: new T.Vector3(),
  off: [[0, 0], [0, 0], [0, 0]], tilt: [[0, 0], [0, 0]], yaw: [0, 0], goalYaw: 0, last: new T.Vector3(),
  door: 0, since: 0,
}
const LIFT = 0.07
const puffs = dust(scene)
let hovered = null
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
// A few things answer with their own small voice: the duck squeaks and the clock rings once.
function voice(t) {
  if (!context || !$('#foley').checked || (t.index !== 1 && t.index !== 4)) return
  const duck = t.index === 1,
    now = context.currentTime,
    tone = context.createOscillator(),
    level = context.createGain()
  tone.type = duck ? 'triangle' : 'sine'
  tone.frequency.setValueAtTime(duck ? 760 : 2350, now)
  if (duck) tone.frequency.exponentialRampToValueAtTime(1240, now + 0.07)
  level.gain.setValueAtTime(0.0001, now)
  level.gain.exponentialRampToValueAtTime(duck ? 0.03 : 0.018, now + 0.008)
  level.gain.exponentialRampToValueAtTime(0.0001, now + (duck ? 0.12 : 0.5))
  tone.connect(level).connect(context.destination)
  tone.start(now)
  tone.stop(now + 0.55)
}
function tallness(obj) {
  const box = new T.Box3().makeEmpty()
  obj.traverse((m) => {
    if (m.isMesh && !m.material.transparent) box.union(new T.Box3().setFromBufferAttribute(m.geometry.attributes.position))
  })
  return box.max.y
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
    rest: new T.Vector3(),
    index: i,
    // Lying on another item, and where on it.
    on: null,
    spot: { x: 0, z: 0 },
    // Squash and stretch, the small growth under the pointer, and glow and red.
    give: [0, 0],
    perk: [0, 0],
    light: [0, 0],
    plush: i === 0 || t.kind === 'clothes' || t.kind === 'socks',
  })
  t.tall = tallness(t.flat || t.obj)
  // Flat things can carry other things.
  t.top = i === 2 ? t.tall * 0.95 : t.flat ? t.tall * 0.8 : 0
  t.obj.traverse((m) => {
    if (m.isMesh && m.material.vertexColors) m.userData.plain = m.material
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
      ? 'Mom said the bed was big enough for two. I left the whole pillow for Bunny.'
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
function reward(t, award) {
  if (!matched(t) || !award) return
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
    if(!t.obj.visible||t.slot<0||closeBox)continue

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
 
 if(!toy)return
 if(toy.slot===DRAWER&&!drawerOpen)return drawer
 if((toy.slot===2||toy.slot===RAIL)&&!doorOpen)return door
 if(isShelf(toy.slot)&&!rightOpen)return rightDoor
 if(toy.hung)grip.set(0,toy.height,0)
  else grip.copy(found.point).sub(toy.obj.position)
  grip.y = clamp(grip.y, 0.012, toy.height * 2)
  return toy
}
const flatAngle = (t, zone, on) => (on ? facing(on) : surfaces[zone].angle) + t.turn
// The way an item faces when it rests, whatever it is standing on.
const facing = (t) => flatAngle(t, t.slot, t.on)
const riders = (t) => items.filter((o) => o.on === t)
// How tall an item is together with everything lying on it.
const stackTall = (t) => Math.max(t.tall, ...riders(t).map((o) => t.top + stackTall(o)))
const within = (t, o) => o === t || (o.on ? within(t, o.on) : false)
const onGround = (i) => i === 3 || i === 5
function footprint(t, s) {
  ;[t.dx, t.dz] = span(t.w, t.d, s.angle + t.turn)
}
const block = (t, x, z, a) => ({ x, z, w: t.w, d: t.d, a })
// Everything already standing on a surface. The rug and the floor are one ground.
function standing(t, i) {
  const list = items.filter((o) => o !== t && !o.on && (o.slot === i || (onGround(i) && onGround(o.slot)))).map((o) => block(o, o.rest.x, o.rest.z, facing(o)))
  for (const [zone, x, z, w, d, a, under] of obstacles)
    if ((zone === i || (onGround(i) && onGround(zone))) && (!under || stackTall(t) > under)) list.push({ x, z, w, d, a })
  if (onGround(i)) for (const { root: b, yaw } of boxes) if (b.visible) list.push({ x: b.position.x, z: b.position.z, w: 0.375, d: 0.285, a: yaw })
  return list
}
// Can `s` carry `t` on top?
function carries(s, t) {
  if (!s.top || s.slot < 0 || s.flight || s.hung?.visible || within(t, s) || s.slot === RAIL || s.slot === DRAWER) return false
  if (isShelf(s.slot) && (!rightOpen || s.rest.y + s.top + stackTall(t) > ceilings[s.slot])) return false
  if (s.slot === 2 && !doorOpen) return false
  return t.w * t.d < s.w * s.d * 2.4 && s.rest.y + s.top + stackTall(t) < 2.2
}
// Where the item's base would be if the held point stayed under the pointer at this height.
// `part` 1 keeps the point you grabbed; 0 puts the base itself under the pointer.
function under(y, part) {
  const { direction: d, origin: o } = ray.ray
  const depth = (y + grip.y * part - o.y) / d.y
  if (!(depth > 0 && depth < 12)) return null
  return spot.set(o.x + depth * d.x - grip.x * part, y, o.z + depth * d.z - grip.z * part)
}
function pixelsAway(x, y, z, part) {
  proj.set(x + grip.x * part, y + grip.y * part, z + grip.z * part).project(cam)
  return Math.hypot((proj.x - ndc.x) * innerWidth * 0.5, (proj.y - ndc.y) * innerHeight * 0.5)
}
// What the pointer is over, and the closest place there where the item fits. The answer is put in
// `dest`, with motion.on for the item it would lie on and motion.refused when there is no room.
function landAt(t, x, y) {
  motion.on = null
  motion.refused = ''
  if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) return -1
  cast(x, y)
  let best = Infinity,
    id = -1
  // On top of something flat. The item has to be over it, not only near it.
  for (const s of items) {
    if (s === t || !carries(s, t)) continue
    const top = s.rest.y + s.top,
      a = facing(s),
      c = Math.cos(a),
      n = Math.sin(a)
    for (const part of [1, 0]) {
      const p = under(top, part)
      if (!p) continue
      const lx = (p.x - s.rest.x) * c - (p.z - s.rest.z) * n,
        lz = (p.x - s.rest.x) * n + (p.z - s.rest.z) * c
      if (Math.abs(lx) > s.w || Math.abs(lz) > s.d) continue
      const [hx, hz] = span(t.w, t.d, t.turn),
        ax = Math.max(s.w - hx, s.w * 0.3),
        az = Math.max(s.d - hz, s.d * 0.3)
      const free = findSpot(block(t, lx, lz, t.turn), { x0: -ax, x1: ax, z0: -az, z1: az }, riders(s).filter((o) => o !== t).map((o) => block(o, o.spot.x, o.spot.z, o.turn)))
      const score = part ? 0 : 12
      if (!free || score >= best) continue
      best = score
      id = s.slot
      motion.on = s
      motion.spot = free
      dest.set(s.rest.x + free.x * c + free.z * n, top, s.rest.z - free.x * n + free.z * c)
    }
  }
  if (id >= 0 && best === 0) return id
  const storage = storageAt(t)
  if (storage >= 0) {
    motion.on = null
    return storage
  }
  if (motion.refused) return -1
  const near = Math.max(48, innerHeight * 0.09)
  for (const i of [0, 1, 4, 5]) {
    const s = surfaces[i],
      a = s.angle + t.turn,
      [hx, hz] = span(t.w, t.d, a)
    const area = { x0: s.x0 + hx, x1: s.x1 - hx, z0: s.z0 + hz, z1: s.z1 - hz }
    // The stool is small. Bigger things may hang over its edge a little.
    if (i === 4) for (const k of ['x', 'z']) if (area[k + 0] > area[k + 1]) area[k + 0] = area[k + 1] = (area[k + 0] + area[k + 1]) / 2
    const others = standing(t, i)
    for (const part of [1, 0.5, 0]) {
      const p = under(i === 5 ? RUG_TOP : s.y, part)
      if (!p) continue
      const inside = p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1
      const wide = i === 4 && Math.max(hx, hz) > 0.235
      const free = !wide && findSpot(block(t, p.x, p.z, a), area, others, 0.5)
      if (!free) {
        if (inside && part === 1) {
          motion.refused = wide ? 'Too big for the stool' : 'No room here'
          motion.wrong = p.clone()
        }
        continue
      }
      // An edge pulls the item in from close by. Neighbours may push it further.
      if (pixelsAway(clamp(p.x, area.x0, area.x1), p.y, clamp(p.z, area.z0, area.z1), part) > near) continue
      const score = pixelsAway(free.x, p.y, free.z, part) + (1 - part) * 18 + (i === 5 ? 4 : 0)
      if (score >= best) continue
      best = score
      motion.on = null
      id = i
      dest.set(free.x, s.y, free.z)
      if (i === 5) {
        // Standing partly on the rug counts as standing on it, so nothing sinks into its edge.
        const me = block(t, free.x, free.z, a)
        dest.y = push(me, RUG) ? RUG_TOP : s.y
        id = Math.abs(free.x - RUG.x) < RUG.w && Math.abs(free.z - RUG.z) < RUG.d ? 3 : 5
      }
    }
  }
  if (id >= 0) motion.refused = ''
  return id
}
function castShadows(t, on) {
  t.obj.traverse((m) => {
    if (m.isMesh) m.castShadow = on
  })
  for (const o of riders(t)) castShadows(o, on)
}
function select(t, x, y) {
  active = t
  // Catching an item in the air is allowed.
  t.flight = null
  actions.hidden = false
  $('#hang').hidden = !t.hung
  $('#fold').hidden = !t.kind || t.kind === 'study' || t.kind === 'shoes'
  $('#fold').textContent = t.hung ? 'Fold into drawer' : 'Put in drawer'
  $('#shelve').hidden = t.kind !== 'shoes'
  t.savedTurn = t.turn
  hovered = null
  hover.hidden = true
  Object.assign(motion, { following: false, pointerX: x, pointerY: y, zone: -1, on: null, refused: '', lift: 0, door: 0 })
  // Start exactly where the item is, then rise a little toward the hand.
  cast(x, y)
  held.copy(t.obj.position).add(grip)
  motion.goalDepth = held.clone().sub(ray.ray.origin).dot(ray.ray.direction)
  motion.depth = [motion.goalDepth, 0]
  held.sub(ray.ray.at(motion.goalDepth, spot))
  motion.off = held.toArray().map((n) => [n, 0])
  motion.goalOff.copy(held).setY(held.y + LIFT)
  motion.raise = [0, 0]
  motion.tilt = [[0, 0], [0, 0]]
  motion.last.copy(t.obj.position)
  motion.yaw = [facing(t), 0]
  // Things that tumbled out of a box straighten up in your hand.
  if (t.loose) t.turn = 0
  motion.goalYaw = facing(t)
  t.give[1] -= reduced ? 0 : t.plush ? 1.5 : 0.7
  castShadows(t, false)
  r.shadowMap.needsUpdate = true
  say(t.name + (t.hung ? ' · Rail, drawer or shelf' : ''), Infinity)
  t.shadow.position.copy(t.rest).y += shadowFloor
  if (view === 1) roomView()
  sound(true, t.speed, true)
}
// Aim the held item at what is under the pointer.
function follow(x, y) {
  motion.pointerX = x
  motion.pointerY = y
  motion.following = true
  const t = active,
    zone = landAt(t, x, y - motion.lift),
    { direction, origin } = ray.ray
  form(t, zone === RAIL)
  const place = zone < 0 ? motion.refused : motion.on ? 'On ' + (motion.on.name.startsWith('School') ? 'the ' : '') + motion.on.name.toLowerCase() : surfaces[zone].name
  if (zone !== motion.zone || place !== motion.place) {
    motion.zone = zone
    motion.place = place
    say(t.name + (place ? ' · ' + place : ''), Infinity)
  }
  const wrong = zone < 0 && motion.refused
  if (zone >= 0 || wrong) {
    held.copy(wrong ? motion.wrong : dest)
    held.y += zone === RAIL ? 0.027 : LIFT
    // Wait in front of a closed door or drawer until it has opened.
    const shut = zone < 0 ? 0 : opensFor(zone)
    if (shut && !isOpen(shut)) held.z = Math.max(held.z, 0.93)
    held.add(grip)
    motion.goalDepth = held.clone().sub(origin).dot(direction)
    motion.goalOff.copy(held).sub(ray.ray.at(motion.goalDepth, spot))
    if (shut !== motion.door) {
      motion.door = shut
      motion.since = performance.now()
    }
  } else {
    // Over nothing: stay under the pointer at the same distance, but inside the room.
    motion.door = 0
    motion.goalOff.set(0, 0, 0)
    let far = motion.goalDepth
    if (direction.z < 0) far = Math.min(far, (0.5 - origin.z) / direction.z)
    if (direction.y < 0) far = Math.min(far, (0.05 + grip.y - origin.y) / direction.y)
    motion.goalDepth = Math.max(0.9, far)
  }
  if (zone >= 0) motion.goalYaw = zone === RAIL || zone === DRAWER ? surfaces[zone].angle : flatAngle(t, zone, motion.on)
  // The shadow marks the landing place. It glides there, unless the height changes.
  t.shadow.visible = zone >= 0 && zone !== RAIL
  if (t.shadow.visible && Math.abs(t.shadow.position.y - dest.y - shadowFloor) > 0.03) t.shadow.position.copy(dest).y += shadowFloor
  t.shadow.material.opacity = 0.36
}
// Which door hides a place: 1 the left door, 2 the right door, 3 the drawer.
const opensFor = (zone) => (zone === RAIL || zone === 2 ? 1 : isShelf(zone) ? 2 : zone === DRAWER ? 3 : 0)
const isOpen = (n) => (n === 1 ? door.rotation.y < -1.1 : n === 2 ? rightDoor.rotation.y > 1 : drawer.position.z > OPEN - 0.16)
function open(n) {
  if (n === 1) doorOpen = true
  if (n === 2) rightOpen = true
  if (n === 3) drawerOpen = true
}
// Put an item exactly where it belongs, together with everything lying on it.
function settle(t) {
  t.obj.position.copy(t.rest)
  t.obj.scale.setScalar(1)
  t.obj.rotation.set(t.slot < 0 ? t.packed.tilt : 0, t.slot < 0 ? t.packed.yaw : facing(t), 0)
  t.shadow.visible = t.slot >= 0 && t.slot !== RAIL
  t.shadow.position.copy(t.rest).y += shadowFloor
  t.shadow.rotation.z = t.obj.rotation.y
  t.shadow.material.opacity = 0.51
  form(t, t.slot === RAIL, true)
  castShadows(t, true)
  t.flight = null
  if (t.slot < 0) resetPacked(t, boxes)
  carry(t)
  restOn(t)
  r.shadowMap.needsUpdate = true
}
function restOn(t) {
  for (const o of riders(t)) {
    o.slot = t.slot
    o.rest.copy(o.obj.position)
    restOn(o)
  }
}
// Everything on an item moves, turns and squashes with it.
function carry(t) {
  for (const o of riders(t)) {
    if (o === active || o.flight) continue
    t.obj.updateMatrix()
    o.obj.position.set(o.spot.x, t.top, o.spot.z).applyMatrix4(t.obj.matrix)
    o.obj.quaternion.copy(t.obj.quaternion).multiply(swing.setFromAxisAngle(T.Object3D.DEFAULT_UP, o.turn))
    o.shadow.visible = t.obj.visible
    o.shadow.position.copy(o.obj.position).y += shadowFloor
    o.shadow.rotation.z = o.obj.rotation.y
    carry(o)
  }
}
function drop(zone = -1) {
  if (!active) return
  const t = active,
    award = !matched(active),
    on = zone >= 0 ? motion.on : null
  actions.hidden = true
  if (zone < 0) t.turn = t.savedTurn
  if (zone === RAIL || zone === DRAWER) t.turn = 0
  if (zone >= 0) {
    open(opensFor(zone))
    t.loose = false
    t.slot = zone
    t.on = on
    if (on) t.spot = motion.spot
    t.rest.copy(dest)
  }
  if (zone !== RAIL && t.slot !== RAIL) footprint(t, surfaces[t.slot])
  form(t, t.slot === RAIL)
  const p = t.obj.position,
    along = Math.hypot(p.x - t.rest.x, p.z - t.rest.z),
    fall = Math.max(0, p.y - t.rest.y),
    // Let go right above the place and it simply falls. Otherwise it travels there in an arc.
    straight = along < 0.14 && fall < 0.3
  t.flight = {
    start: p.clone(),
    from: t.obj.quaternion.clone(),
    to: new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP, facing(t)),
    straight,
    duration: reduced ? 0.05 : straight ? clamp(Math.sqrt((2 * fall) / 8), 0.09, 0.24) : clamp(0.15 + p.distanceTo(t.rest) * 0.13, 0.19, 0.46),
    age: 0,
    valid: zone >= 0,
    award,
    arc: straight ? 0 : Math.min(0.34, p.distanceTo(t.rest) * 0.2),
  }
  t.shadow.visible = t.slot !== RAIL
  t.shadow.position.copy(t.rest).y += shadowFloor
  active = null
  drag = null
  hint.style.opacity = 0
  hideAt = Infinity
  if (zone < 0 && motion.refused) say(motion.refused)
}
// The moment of touching down: a squash or a rock, a little dust, and the neighbours feel it.
function touchDown(t, strength) {
  if (reduced) return
  t.give[1] += (t.plush ? 3.4 : 1.7) * strength
  const under = surfaces[t.slot]
  if (t.slot !== RAIL && t.slot !== DRAWER) puffs.puff(t.rest.x, t.rest.y, t.rest.z, t.dx, t.dz, strength * (under.soft ? 0.5 : 1))
  if (t.on) t.on.give[1] += t.on.plush ? 1.6 : 0.4
  if (!under.soft && !t.on) return
  for (const o of items) {
    const far = Math.hypot(o.rest.x - t.rest.x, o.rest.z - t.rest.z)
    if (o !== t && o !== active && o.slot === t.slot && !o.on && !o.flight && far < 0.42) o.give[1] += (1 - far / 0.42) * 0.9 * strength
  }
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
  if(!t.hung||riders(t).length)return false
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
 if(id===DRAWER&&(!(t.hung||t.kind==='socks'||t.index===2)||riders(t).length)){motion.refused='Too big for the drawer';return false}
 if(isShelf(id)&&s.y+stackTall(t)>ceilings[id]){motion.refused='Too tall for this shelf';return false}
 const [dx,dz]=span(t.w,t.d,s.angle+(id===DRAWER?0:t.turn))
 const l=s.x0+dx,r=s.x1-dx,n=s.z0+dz,f=s.z1-dz
 if(l>r||n>f)return false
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
function quickStore(id){
 const t=active
 if(!t)return
 const ids=id===SHELF?[SHELF+1,SHELF,SHELF+2]:[id]
 motion.on=null;motion.refused=''
 for(const i of ids){
  if(!fitStorage(t,i,i===RAIL?1.67:i===DRAWER?.9:2.23,i===DRAWER?.986:.414))continue
  drop(i)
  slideTo(1.75)
  return
 }
 say(riders(t).length?'Take the things off it first':'No space here yet. Try another shelf.',2600)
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
 // Aim at a board through the opening. Looking level or upward, use the middle of its depth.
 const aim=id=>{
  const p=d.y<-.06?under(surfaces[id].y,1):null
  return p&&p.z<.9?[p.x,p.z]:[x,.4]
 }
 const refuse=id=>{motion.wrong=new T.Vector3(clamp(x,.95,2.45),id===DRAWER?.5:surfaces[id].y,.93);return -1}
 if(depth>0&&y>.534&&y<2.25){
  if(x>=.787&&x<=1.913){
   if(t.hung&&y>1.082&&fitStorage(t,RAIL,x,.37))return RAIL
   if(y<1.32){
    const s=surfaces[2],a=s.angle+t.turn,[hx,hz]=span(t.w,t.d,a),[px,pz]=aim(2)
    const free=findSpot(block(t,px,pz,a),{x0:s.x0+hx,x1:s.x1-hx,z0:s.z0+hz,z1:s.z1-hz},standing(t,2),.5)
    if(free){dest.set(free.x,s.y,free.z);return 2}
    motion.refused='No room here'
    return refuse(2)
   }
  }
  if(x>=1.93&&x<=2.57&&y<1.857){
   const id=SHELF+(y<.96?0:y<1.41?1:2)
   motion.refused=''
   return fitStorage(t,id,...aim(id))?id:refuse(id)
  }
 }
 if(d.y>=-.001)return -1
 const at=(.373-o.y)/d.y
 const dx=o.x+d.x*at,dz=o.z+d.z*at
 const front=(drawer.position.z-o.z)/d.z
 const fx=o.x+d.x*front,fy=o.y+d.y*front
 if((drawerOpen&&dx>.82&&dx<2.55&&dz>.674&&dz<OPEN+.05)||
    (fx>.81&&fx<2.56&&fy>.301&&fy<.564))return fitStorage(t,DRAWER,dx,dz)?DRAWER:refuse(DRAWER)
 return -1
}

// Moves everything that is in the hand, in the air or still wobbling. Returns true while anything moves.
function tickToys(dt, cameraMoved) {
  let lively = false
  if (active) {
    const t = active,
      p = t.obj.position
    if (motion.following && cameraMoved) follow(motion.pointerX, motion.pointerY)
    if (motion.door && performance.now() - motion.since > 130) open(motion.door)
    if (motion.door && !isOpen(motion.door)) motion.opening = true
    else if (motion.opening) {
      motion.opening = false
      if (motion.following) follow(motion.pointerX, motion.pointerY)
    }
    // Straight under the pointer in the same frame. Only distance and nudges take time.
    glide(motion.raise, motion.lift, 24, dt)
    cast(motion.pointerX, motion.pointerY - motion.raise[0])
    const quick = reduced ? 90 : 1
    ray.ray.at(glide(motion.depth, motion.goalDepth, 17 * quick, dt), held)
    motion.goalOff.toArray().forEach((goal, i) => held.setComponent(i, held.getComponent(i) + glide(motion.off[i], goal, 21 * quick, dt)))
    // It hangs from the point you hold, so its base trails behind when you move.
    spot.copy(held).sub(grip)
    const vx = (spot.x - motion.last.x) / Math.max(dt, 0.004),
      vz = (spot.z - motion.last.z) / Math.max(dt, 0.004)
    motion.last.copy(spot)
    const heavy = clamp(40 / t.speed, 0.8, 1.4)
    lean.set(
      sway(motion.tilt[0], reduced ? 0 : clamp(vz * 0.075, -0.2, 0.2), 13 / heavy, 0.5, dt),
      0,
      sway(motion.tilt[1], reduced ? 0 : clamp(-vx * 0.1, -0.3, 0.3), 13 / heavy, 0.5, dt),
    )
    swing.setFromEuler(lean)
    p.copy(held).sub(spot.copy(grip).applyQuaternion(swing))
    const yaw = reduced ? motion.goalYaw : sway(motion.yaw, motion.goalYaw, 20, 0.62, dt)
    t.obj.quaternion.setFromAxisAngle(T.Object3D.DEFAULT_UP, yaw).premultiply(swing)
    if (t.shadow.visible) {
      const a = motion.zone >= 0 ? 1 - Math.exp(-dt * 26) : 0
      t.shadow.position.x += (dest.x - t.shadow.position.x) * a
      t.shadow.position.z += (dest.z - t.shadow.position.z) * a
      t.shadow.rotation.z = yaw
    }
  }
  for (const t of items) {
    if (t.transforming) animateFold(t, dt)
    if (t.slot === DRAWER && t !== active && !t.flight) {
      t.obj.position.z = t.rest.z + drawer.position.z - OPEN
      t.shadow.position.z = t.obj.position.z
    }
    if (t.flight) fly(t, dt)
    if (shape(t, dt) || t === active || t.flight) {
      lively = true
      carry(t)
    }
  }
  return lively
}
function fly(t, dt) {
  const f = t.flight
  f.age += dt
  const u = Math.min(f.age / f.duration, 1),
    out = 1 - (1 - u) ** 3
  const p = t.obj.position
  p.lerpVectors(f.start, t.rest, out)
  p.y = f.start.y + (t.rest.y - f.start.y) * (f.start.y > t.rest.y ? u * u : out) + f.arc * 4 * u * (1 - u)
  t.obj.quaternion.slerpQuaternions(f.from, f.to, out)
  t.shadow.material.opacity = 0.21 + 0.3 * u * u
  if (u < 1) return
  settle(t)
  if (f.valid) {
    touchDown(t, clamp(0.55 + f.duration * 1.6, 0.6, 1.15))
    sound(surfaces[t.slot].soft || t.plush || !!t.on?.plush, t.speed)
    voice(t)
    if (f.touch) navigator.vibrate?.(8)
    reward(t, f.award)
  } else {
    touchDown(t, 0.5)
    sound(true, t.speed)
  }
  progress()
}
// Squash, growth under the pointer, and the glow. Returns true until everything is at rest.
function shape(t, dt) {
  const near = t === hovered && !active ? 1 : 0,
    want = t === active ? 0.55 : near,
    wrong = t === active && motion.refused && motion.zone < 0 ? 1 : 0
  const still = Math.abs(t.give[0]) < 0.0008 && Math.abs(t.give[1]) < 0.02
  const calm = still && t.perk[0] === near && t.light[0] === want && t.light[1] === wrong
  if (calm && (t.give[0] || t.give[1])) t.give = [0, 0]
  if (calm && t.posed === near) return false
  t.posed = calm ? near : -1
  if (still) t.give = [0, 0]
  else sway(t.give, 0, t.plush ? 25 : 36, t.plush ? 0.3 : 0.38, dt)
  if (reduced) t.perk = [near, 0]
  else if (Math.abs(t.perk[0] - near) < 0.002 && Math.abs(t.perk[1]) < 0.02) t.perk = [near, 0]
  else sway(t.perk, near, 22, 0.55, dt)
  const fade = 1 - Math.exp(-dt * 16)
  t.light[0] = ease(t.light[0], want, fade)
  t.light[1] = ease(t.light[1], wrong, fade)
  // Soft things squash. Hard things keep their shape and rock instead.
  const g = clamp(t.give[0], -0.2, 0.2),
    big = 1 + 0.035 * t.perk[0],
    squash = t.plush ? g : g * 0.35
  t.obj.scale.set(big * (1 + squash * 0.45), big * (1 - squash), big * (1 + squash * 0.45))
  if (!t.plush && t !== active && !t.flight && !t.on && t.slot >= 0) t.obj.rotation.set(0, facing(t), g * 0.55)
  t.obj.traverse((m) => {
    const plain = m.userData.plain
    if (!plain) return
    const glows = t.light[0] > 0 || t.light[1] > 0
    m.material = glows ? twin(plain) : plain
    if (glows) m.material.touch.fromArray(t.light)
  })
  return true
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
// A held item floats this many pixels above the fingertip, where you can see it.
const FINGER = 58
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
function rotateToy(way = 1) {
  if (!active || motion.zone === RAIL || motion.zone === DRAWER) return
  // One clear step at a time.
  active.turn += (Math.PI / 4) * way
  motion.goalYaw += (Math.PI / 4) * way
  if (motion.following) follow(motion.pointerX, motion.pointerY)
  sound(true, 60, true)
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
    hovered = t?.obj ? t : null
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
    canvas.style.cursor = t && !t.obj ? 'pointer' : 'grab'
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
    motion.lift = e.pointerType === 'touch' ? FINGER : 0
    follow(x, y)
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
  const { target, moved, prior } = drag
  drag = null
  if(target?.root){
   if(!moved)handleBox(target)
   else if(target.state==='sealed'){target.cut=0;poseBox(target);inspectBox(target)}
  }else if (target?.obj) {
    if (moved || prior) {
      if (!moved) motion.lift = 0
      follow(e.clientX, e.clientY)
      drop(motion.zone)
      if (e.pointerType === 'touch' && target.flight) target.flight.touch = true
    }
  } else if (!moved) {
    if(!target&&closeBox)roomView()
    if (target === door) doorOpen = !doorOpen
    if(target===rightDoor)rightOpen=!rightOpen
    if (target === drawer) drawerOpen = !drawerOpen
    if (target === lamp) setEvening(!isEvening)
  }
}
canvas.onpointerleave = () => {
  hover.hidden = true
  hovered = null
}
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
let turnedAt = 0
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    // With something in your hand the wheel turns it, one step for each push.
    if (active) {
      if (Math.abs(e.deltaY) > 2 && e.timeStamp - turnedAt > 170) rotateToy(Math.sign(e.deltaY))
      if (Math.abs(e.deltaY) > 2) turnedAt = Math.max(turnedAt, e.timeStamp - 90)
      return
    }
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
    t.slot = -1;t.loose=false;t.on=null;t.give=[0,0]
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
  if (e.key.toLowerCase() === 'q') rotateToy(-1)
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
  sizes:items.map(t=>[t.w,t.d]),selected:active?.index, on:items.map(t=>t.on?.index??-1), refused:motion.refused, zone:motion.zone,
  grip:active&&(()=>{const g=held.clone().project(cam);return [(g.x+1)*innerWidth/2,(1-g.y)*innerHeight/2]})(), yaw:items.map(t=>t.obj.rotation.y), tall:items.map(t=>t.tall), loose:items.map(t=>!!t.loose),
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
  const lively = tickToys(dt, changed) | puffs.tick(dt, canvas.height)
  const busy = lively || changed || moving || active || drag || opening || mood.dusk.value !== +isEvening || r.shadowMap.needsUpdate ||
    items.some((i) => i.transforming) || (!reduced && study[0].slot >= 0) || t >= openAt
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
