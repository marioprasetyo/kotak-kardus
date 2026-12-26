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
fill.position.set(-0.3, 6, 3.6)
const sun = new T.DirectionalLight(0xffeccd, 4.6)
sun.position.set(-1.87, 5.45, -5)
sun.target.position.set(0.66, 0, 1.54)
scene.add(sun.target, sun, hemi, fill)
// A light only works out shadows inside its own frame. The frame is measured from the room, walls and
// all, so no shadow is ever cut off, and it is no bigger than needed, so shadows stay sharp.
function fitShadow(light) {
  const see = new T.Matrix4().lookAt(light.position, light.target.position, light.up).setPosition(light.position).invert(),
    frame = new T.Box3(),
    corner = new T.Vector3()
  for (const x of [-2.86, 2.86]) for (const y of [0, 3.1]) for (const z of [-0.1, 5.3]) frame.expandByPoint(corner.set(x, y, z).applyMatrix4(see))
  frame.expandByScalar(0.06)
  Object.assign(light.shadow.camera, { left: frame.min.x, right: frame.max.x, bottom: frame.min.y, top: frame.max.y, near: 0.1, far: 1 - frame.min.z })
  light.shadow.camera.updateProjectionMatrix()
}
r.shadowMap.enabled = true
r.shadowMap.type = T.PCFShadowMap
r.shadowMap.autoUpdate = false
r.shadowMap.needsUpdate = true
fill.castShadow = true
fill.target.position.set(0.02, 0, 0.94)
scene.add(fill.target)
fill.shadow.mapSize.set(1024, 1024)
fitShadow(fill)
fill.shadow.normalBias = 0.012
fill.shadow.bias = -0.00045
fill.shadow.radius = 5
fill.shadow.intensity = 0.8
sun.castShadow = true
sun.shadow.mapSize.set(quality.shadow, quality.shadow)
fitShadow(sun)
sun.shadow.normalBias = 0.009
sun.shadow.bias = -0.00024
sun.shadow.radius = 7
import {pack, resetPacked, animateBox,resetBox,startPour,pour} from './unbox.js'
import {cartons, belongings, poseBox} from "./packing.js"
import { findSpot, push, span } from './place.js'
import { glide, sway, dust } from './feel.js'
const { fan, drawer, drawerLow, basket, deskDrawers, door, rightDoor, study, lamp } = makeRoom(scene)
const OPEN=1.192,CLOSED=.696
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
import { createMusic } from './music.js'
const boxes=cartons(scene)
const items=[...toys(scene),...belongings(scene),...study]
const RAIL=6,DRAWER=7,SHELF=8,LOW=11,DESK=12,BASKET=14,CASE=15
const isShelf=i=>i>=SHELF&&i<LOW,isCase=i=>i>=CASE,isDrawer=i=>i===DRAWER||i===LOW||i===DESK||i===DESK+1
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
  leaveCloseUp()
  closeBox=null;cutBtn.hidden=true
  if (i!==0&&!active) hint.style.opacity = 0
  view = i
  const [x, y, z, a, b, c, f] = views[i]
  desiredPos.set(x, y, z)
  base.setFromRotationMatrix(new T.Matrix4().lookAt(desiredPos, new T.Vector3(a, b, c), cam.up))
  desiredFov = f
  yaw = pitch = pan = 0
}
// Carrying something to the wardrobe or the bookcase brings the camera closer: one smooth move, then it
// holds completely still until you let go. It moves along the line from the eye through the pointer, so
// what you point at stays under the pointer, and it stops where the whole piece of furniture is still in
// view. That way it never has to follow your hand. After the drop it goes back by itself.
const closeUp = { on: '', near: '', since: 0, fresh: true, back: 0, moving: false, time: 0, from: [], speed: [0, 0, 0] }
// The corners that must stay in view, and how far to go at most (1 would be all the way).
const box8 = (x0, x1, y0, y1, z) => [[x0, y0, z], [x1, y0, z], [x0, y1, z], [x1, y1, z]].map((p) => new T.Vector3(...p))
const PLACES = {
  wardrobe: { wall: 0.7, most: 0.46, least: 0.22, see: [...box8(0.77, 2.6, 0.12, 2.12, 0.7), ...box8(0.82, 2.54, 0.14, 0.5, 1.22)] },
  bookcase: { wall: 0.24, most: 0.6, least: 0.3, see: box8(-2.76, -1.93, 1.17, 1.93, 0.24) },
}
const viewer = new T.PerspectiveCamera()
function startMove() {
  closeUp.from = ['x', 'y', 'z'].map((k, i) => [cam.position[k], closeUp.speed[i]])
  closeUp.time = 0
  closeUp.moving = true
}
function stepCloser(place) {
  const { wall, most, least, see } = PLACES[place]
  cast(motion.pointerX, motion.pointerY - motion.lift)
  const { origin: o, direction: d } = ray.ray,
    all = (wall - o.z) / d.z
  viewer.copy(cam, false)
  // How far the furniture sticks out of the picture, left/right and up/down, at a step k.
  const over = (k) => {
    viewer.position.copy(o).addScaledVector(d, all * k).add(shift)
    viewer.updateMatrixWorld()
    let l = 0, r = 0, b = 0, t = 0
    for (const p of see) {
      spot.copy(p).project(viewer)
      l = Math.min(l, spot.x + 0.95)
      r = Math.max(r, spot.x - 0.95)
      b = Math.min(b, spot.y + 0.9)
      t = Math.max(t, spot.y - 0.95)
    }
    return [l + r, b + t]
  }
  const shift = new T.Vector3()
  let k = most
  while (k > least && over(k).some((n) => Math.abs(n) > 0.001)) k -= 0.02
  // Pointing at a far corner: move aside just enough to see all of it.
  for (let i = 0; i < 6; i++) {
    const [x, y] = over(k),
      half = Math.tan(cam.fov * 0.00873) * all * (1 - k)
    shift.x += x * half * cam.aspect
    shift.y += y * half
  }
  over(k)
  desiredPos.copy(viewer.position)
  desiredPos.x -= pan
  closeUp.on = place
  startMove()
  document.body.classList.add('near')
}
function leaveCloseUp() {
  closeUp.on = ''
  document.body.classList.remove('near')
}
function stepBack() {
  desiredPos.fromArray(views[0])
  leaveCloseUp()
  closeUp.fresh = false
  startMove()
}
function tickCloseUp(now) {
  const c = closeUp
  if (active) c.back = 0
  if (active && motion.following) {
    if (c.on) return
    // Only when the thing in your hand could go there.
    const near = motion.near === 'bookcase' && stackTall(active) > 0.3 ? '' : motion.near
    if (near !== c.near) {
      c.near = near
      c.since = now
    }
    // Passing by is not enough, and neither is picking something up from there.
    if (!near) c.fresh = true
    else if (view === 0 && !steer && !second && desiredFov > 34 && now - c.since > (c.fresh ? 260 : 900)) stepCloser(near)
  } else if (c.on && !active && !drag) {
    // Long enough to see it land.
    if (!c.back) c.back = now + 750
    else if (now > c.back) stepBack()
  }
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
 view=-1;leaveCloseUp()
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
function landed(t,{angle,mat,below,turn,spot}){
 t.loose=true
 t.slot=mat?3:5
 t.turn=below?turn:angle-surfaces[t.slot].angle
 t.on=below
 if(below)t.spot=spot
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
   pour(b,dt,reduced,landed,t=>form(t,5))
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
 ...[.977,1.43,1.874].map(y=>({name:'Side shelf',y,x0:1.948,x1:2.531,z0:.126,z1:.68,angle:0})),
 {name:'Bottom drawer',y:.179,x0:.87,x1:2.49,z0:OPEN-.514,z1:OPEN-.04,angle:0,soft:true},
 ...deskDrawers.map(({position:{x}})=>({name:'Desk drawer',y:.6455,x0:x-.246,x1:x+.246,z0:.525,z1:.947,angle:0,soft:true})),
 {name:'Basket',y:.58,x0:2.037,x1:2.443,z0:.682,z1:1.036,angle:0,soft:true},
 ...[1.245,1.561].map(y=>({name:'Bookcase',y,x0:-2.704,x1:-1.996,z0:.014,z1:.236,angle:0}))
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
  // Room for the bottom drawer to slide open above.
  [5, 1.68, 1, 0.9, 0.28, 0, 0.15],
]
const RUG = { x: 0.06, z: 1.925, w: 1.013, d: 0.765, a: 0 }
const RUG_TOP = 0.014
// How high things may reach: up to the next shelf, or to where a drawer would no longer close.
const ceilings = { [SHELF]: 1.389, [SHELF + 1]: 1.833, [SHELF + 2]: 2.27, [DRAWER]: 0.507, [LOW]: 0.282, [DESK]: 0.735, [DESK + 1]: 0.735, [BASKET]: 0.915, [CASE]: 1.536, [CASE + 1]: 1.864 }
// Everything that opens. A door turns to `open`. A drawer or the basket slides to `open`, and its box
// (x0 to x1, y0 to y1, and `front` ahead of its middle) is where the pointer finds it.
const swings = (obj, open, what) => ({ obj, open, what, turns: true, shut: 0, on: false, since: 0 })
const slides = (obj, zone, open, x0, x1, y0, y1, front, body, what = 'drawer') => ({ obj, zone, open, x0, x1, y0, y1, front, body, what, shut: obj.position.z, on: false, since: 0 })
const leftDoor = swings(door, -1.87, 'wardrobe'),
  sideDoor = swings(rightDoor, 1.75, 'shelves'),
  upper = slides(drawer, DRAWER, OPEN, 0.805, 2.555, 0.315, 0.507, 0.03, 0.69),
  lower = slides(drawerLow, LOW, OPEN, 0.805, 2.555, 0.158, 0.284, 0.03, 0.69),
  tray = slides(basket, BASKET, 0.86, 2.0, 2.48, 0.562, 0.8, 0.205, 0.66, 'basket')
const sliders = [upper, lower, tray, ...deskDrawers.map((d, i) => slides(d, DESK + i, 0.965, d.position.x - 0.286, d.position.x + 0.286, 0.624, 0.732, 0.016, 0.62))]
const openers = new Map([leftDoor, sideDoor, ...sliders].map((o) => [o.obj, o]))
const sliderAt = new Map(sliders.map((o) => [o.zone, o]))
// What has to be open before something can go to a place, in order.
const needs = (zone) =>
  zone === RAIL || zone === 2 ? [leftDoor] : isShelf(zone) ? [sideDoor] : zone === BASKET ? [sideDoor, tray] : sliderAt.has(zone) ? [sliderAt.get(zone)] : []
const isOpen = (o) => (o.turns ? Math.abs(o.obj.rotation.y) > 1 : o.obj.position.z > o.open - 0.05)
const isReady = (zone) => needs(zone).every(isOpen)
// A tall thing on the stool stands in the way of the desk drawers.
const blocking = (o) =>
  isDeskDrawer(o) && items.find((t) => t.slot === 4 && t !== active && t.rest.y + t.tall > o.y0 && Math.abs(t.rest.x - o.obj.position.x) < 0.286 + t.dx && t.rest.z - t.dz < o.open + o.front)
const isDeskDrawer = (o) => o.zone === DESK || o.zone === DESK + 1
function openUp(o, byHand = false) {
  const t = !o.on && blocking(o)
  if (t) return say(t.name + ' is in the way of the drawer')
  // What opened by itself for something you carry also closes by itself. What you open stays open.
  if (byHand || !o.on) o.auto = !byHand && !o.turns
  o.on = true
  o.since = performance.now()
}
function toggle(o) {
  if (o.on) o.on = false
  else openUp(o, true)
  // The basket goes back in before its door closes.
  if (o === sideDoor && !o.on) tray.on = false
}
// Where each one should be right now.
function wanted(o) {
  if (o === sideDoor && basket.position.z > tray.shut + 0.1) return o.open
  if (o === tray && !(o.on && isOpen(sideDoor))) return o.shut
  // With both big drawers open the upper one draws back, so you can see into the lower one.
  if (o === upper && o.on && lower.on && lower.since > o.since) return 0.86
  return o.on ? o.open : o.shut
}
let active = null,
  drag = null,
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
  waits: -1, since: 0, place: '', near: '',
}
const LIFT = 0.07
const puffs = dust(scene)
let hovered = null
// Stars are feedback on the current arrangement, never placement restrictions.
const favorites = [
  [0, 4],
  [2, 3, BASKET],
  [1, 2, DESK, DESK + 1, CASE, CASE + 1],
  [3, 5, BASKET],
  [1, 2, CASE, CASE + 1],
]
const matched=t=>!t.loose&&(t.kind==='study'?[1,2,4].includes(t.slot)||isShelf(t.slot)||isCase(t.slot): t.kind==='clothes'?t.slot===RAIL||isDrawer(t.slot)||isShelf(t.slot):t.kind==='socks'?isDrawer(t.slot)||isShelf(t.slot)||t.slot===BASKET:t.kind==='shoes'?isShelf(t.slot)||t.slot===2||t.slot===5:favorites[t.index].includes(t.slot))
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
  src.connect(speaker.objects)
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
  tone.connect(level).connect(speaker.objects)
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
  if (t.book) {
    // The schoolbooks stand in their box. The diary lies in its own.
    t.tip = [i === 2 ? 1 : 0, 0]
    t.sink = 0
    t.upright = i !== 2
    pose(t, t.upright)
    animateBook(t, 0)
  } else {
    t.tall = tallness(t.flat || t.obj)
    // Folded clothes can carry other things.
    t.top = t.flat ? t.tall * 0.8 : 0
  }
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
const clickable = [lamp,...openers.keys(),...boxes.map(b=>b.root)]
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
  if(root===lamp||openers.has(root))return root
 const boxId=boxes.findIndex(b=>b.root===root)
 if(boxId>=0)return boxes[boxId]
 const toy=owner.get(root)
 
 if(!toy)return
 const closed=needs(toy.slot).find(o=>!o.on)
 if(closed)return closed.obj
 if(toy.hung||toy.book)grip.set(0,toy.height,0)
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
  if (!s.top || s.slot < 0 || s.flight || s.hung?.visible || within(t, s) || s.slot === RAIL) return false
  if (!isReady(s.slot)) return false
  return t.w * t.d < s.w * s.d * 2.4 && s.rest.y + s.top + stackTall(t) < (ceilings[s.slot] ?? 2.2)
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
const alike = (a, b) => !!a.book === !!b.book && !!a.flat === !!b.flat
// The top of the pile the pointer touches. From a low angle you see the side of a pile more than its
// top, so pointing at any part of it counts. Only for the same kind: book on book, shirt on shirt.
const local = new T.Ray(),
  solid = new T.Box3()
function pileAt(t) {
  if (!t.book && !t.flat) return null
  let far = Infinity,
    found = null
  for (const s of items) {
    if (s === t || !s.top || !alike(s, t) || s.slot < 0 || s.flight || s.hung?.visible || within(t, s)) continue
    const { origin: o, direction: d } = ray.ray,
      a = facing(s),
      c = Math.cos(a),
      n = Math.sin(a),
      x = o.x - s.rest.x,
      z = o.z - s.rest.z
    local.origin.set(x * c - z * n, o.y - s.rest.y, x * n + z * c)
    local.direction.set(d.x * c - d.z * n, d.y, d.x * n + d.z * c)
    solid.min.set(-s.w - 0.01, -0.008, -s.d - 0.01)
    solid.max.set(s.w + 0.01, s.top + 0.012, s.d + 0.01)
    if (!local.intersectBox(solid, spot)) continue
    const reach = spot.distanceTo(local.origin)
    if (reach < far) {
      far = reach
      found = s
    }
  }
  for (let up = found; up; up = riders(up).find((o) => o !== t && alike(o, t))) found = up
  return found && carries(found, t) ? found : null
}
// What the pointer is over, and the closest place there where the item fits. The answer is put in
// `dest`, with motion.on for the item it would lie on and motion.refused when there is no room.
function landAt(t, x, y) {
  motion.on = null
  motion.refused = ''
  if (x < 0 || x > innerWidth || y < 0 || y > innerHeight) return -1
  cast(x, y)
  motion.near = furniture()
  // Books lie down, unless a shelf below makes them stand.
  if (t.book) pose(t, false)
  let best = Infinity,
    id = -1
  const pile = pileAt(t)
  if (pile) {
    const others = riders(pile).filter((o) => o !== t).map((o) => block(o, o.spot.x, o.spot.z, o.turn)),
      free = findSpot(block(t, 0, 0, t.turn), { x0: 0, x1: 0, z0: 0, z1: 0 }, others)
    if (free) {
      motion.on = pile
      motion.spot = { x: 0, z: 0 }
      dest.set(pile.rest.x, pile.rest.y + pile.top, pile.rest.z)
      return pile.slot
    }
  }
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
      // The same kind of thing makes a neat pile.
      const neat = Math.hypot(p.x - s.rest.x, p.z - s.rest.z) < 0.06 && alike(s, t)
      const free = findSpot(block(t, neat ? 0 : lx, neat ? 0 : lz, t.turn), { x0: -ax, x1: ax, z0: -az, z1: az }, riders(s).filter((o) => o !== t).map((o) => block(o, o.spot.x, o.spot.z, o.turn)))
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
  $('#shelve').hidden = t.kind !== 'shoes' && !t.book
  $('#shelve').textContent = t.book ? 'Put in bookcase' : 'Put on shelf'
  t.savedTurn = t.turn
  hovered = null
  hover.hidden = true
  Object.assign(motion, { following: false, pointerX: x, pointerY: y, zone: -1, on: null, refused: '', lift: 0, waits: -1 })
  // Start exactly where the item is, then rise a little toward the hand.
  cast(x, y)
  closeUp.near = furniture()
  closeUp.fresh = !closeUp.near
  closeUp.since = performance.now()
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
  form(t, zone)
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
    if (zone >= 0 && !isReady(zone)) held.z = Math.max(held.z, surfaces[zone].z1 > 0.7 ? 1.05 : 0.93)
    held.add(grip)
    motion.goalDepth = held.clone().sub(origin).dot(direction)
    motion.goalOff.copy(held).sub(ray.ray.at(motion.goalDepth, spot))
    if (zone !== motion.waits) {
      motion.waits = zone
      motion.since = performance.now()
    }
    // Something tall on the stool cannot share the space with an open desk drawer.
    if (zone === 4) for (const o of sliders) if (o.on && isDeskDrawer(o) && surfaces[4].y + stackTall(t) > o.y0) o.on = false
  } else {
    // Over nothing: stay under the pointer at the same distance, but inside the room.
    motion.waits = -1
    motion.goalOff.set(0, 0, 0)
    let far = motion.goalDepth
    if (direction.z < 0) far = Math.min(far, (0.5 - origin.z) / direction.z)
    if (direction.y < 0) far = Math.min(far, (0.05 + grip.y - origin.y) / direction.y)
    motion.goalDepth = Math.max(0.9, far)
  }
  if (zone >= 0) motion.goalYaw = zone === RAIL ? surfaces[zone].angle : flatAngle(t, zone, motion.on)
  // The shadow marks the landing place. It glides there, unless the height changes.
  t.shadow.visible = zone >= 0 && zone !== RAIL
  if (t.shadow.visible && Math.abs(t.shadow.position.y - dest.y - shadowFloor) > 0.03) t.shadow.position.copy(dest).y += shadowFloor
  t.shadow.material.opacity = 0.36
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
  if (t.book && t.slot < 0) t.upright = t.index !== 2
  form(t, t.slot, !t.book || t.slot < 0)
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
    // Places in a drawer are remembered as if it were open.
    const s = sliderAt.get(t.slot)
    if (s) o.rest.z += s.open - s.obj.position.z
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
  if (zone === RAIL) t.turn = 0
  if (zone >= 0) {
    needs(zone).forEach((o) => openUp(o))
    unloose(t)
    t.slot = zone
    t.on = on
    if (on) t.spot = motion.spot
    t.rest.copy(dest)
  }
  motion.on = t.on
  form(t, t.slot)
  if (t.slot !== RAIL) footprint(t, surfaces[t.slot])
  if (!isShelf(t.slot) && !isCase(t.slot)) t.lie = false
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
// Whatever lies on an item is put in place together with it.
function unloose(t) {
  t.loose = false
  riders(t).forEach(unloose)
}
// The moment of touching down: a squash or a rock, a little dust, and the neighbours feel it.
function touchDown(t, strength) {
  if (reduced) return
  t.give[1] += (t.plush ? 3.4 : 1.7) * strength
  const under = surfaces[t.slot]
  if (t.slot !== RAIL && !sliderAt.has(t.slot)) puffs.puff(t.rest.x, t.rest.y, t.rest.z, t.dx, t.dz, strength * (under.soft ? 0.5 : 1))
  if (t.on) t.on.give[1] += t.on.plush ? 1.6 : 0.4
  if (!under.soft && !t.on) return
  for (const o of items) {
    const far = Math.hypot(o.rest.x - t.rest.x, o.rest.z - t.rest.z)
    if (o !== t && o !== active && o.slot === t.slot && !o.on && !o.flight && far < 0.42) o.give[1] += (1 - far / 0.42) * 0.9 * strength
  }
}
// A garment hangs or lies folded, and a book stands or lies down. It is still the same item.
function form(t,zone,instant=false){
 if(t.book)return turnBook(t,zone,instant||reduced)
 if(!t.hung)return
 const hang=zone===RAIL
 if(t.hung.visible===hang&&!instant)return
 t.hung.visible=hang
 t.flat.visible=!hang
 t.transforming=!instant&&!reduced
 t.unfold=t.transforming?0:1
 animateFold(t,0)
}
function animateFold(t,dt){
 if(t.book)return animateBook(t,dt)
 t.unfold=Math.min(1,t.unfold+dt/.18)
 const u=1-(1-t.unfold)**3
 if(t.hung.visible)t.hung.scale.set(.66+.34*u,.15+.85*u,1)
 else t.flat.scale.set(.6+.4*u,1.5-.5*u,1)
 t.transforming=t.unfold<1
}
const stands = (t, zone) => !t.lie && (isShelf(zone) || isCase(zone)) && !riders(t).length
// The size a book has when it stands or lies.
function pose(t, up) {
  ;[t.w, t.d, t.tall] = up ? t.book.up : t.book.flat
  t.top = up ? 0 : t.tall
  t.height = t.tall / 2
  if (t === active) grip.set(0, t.height, 0)
}
function turnBook(t, zone, instant) {
  // Over nothing it stays as it was.
  const up = zone < 0 ? t.upright : stands(t, zone) && !(t === active ? motion.on : t.on),
    before = (t.upright ? t.book.up : t.book.flat)[2] / 2
  pose(t, up)
  if (up === t.upright && !instant) return
  t.upright = up
  // In the hand it turns around the point you hold. Falling out of a box it turns in the air.
  t.sink = instant || t === active ? 0 : t.sink + before - t.height
  if (instant) t.tip = [up ? 0 : 1, 0]
  t.transforming = true
  animateBook(t, 0)
}
function animateBook(t, dt) {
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
 const stand=!!t.book&&stands(t,id),slider=sliderAt.get(id),inTheWay=slider&&!slider.on&&blocking(slider)
 if(t.book)pose(t,stand)
 if(stand)t.turn=0
 const what=isDrawer(id)?'the drawer':id===BASKET?'the basket':isCase(id)?'the bookcase':'this shelf'
 if(inTheWay){motion.refused=inTheWay.name+' is in the way';return false}
 if(s.y+stackTall(t)>ceilings[id]){motion.refused='Too tall for '+what;return false}
 const [dx,dz]=span(t.w,t.d,s.angle+t.turn)
 const l=s.x0+dx,r=s.x1-dx,n=s.z0+dz,f=s.z1-dz
 if(l>r||n>f){motion.refused='Too big for '+what;return false}
 // Books line up along the front.
 x=clamp(x,l,r);z=stand?f:clamp(z,n,f)
 const taken=items.filter(o=>o!==t&&o.slot===id&&!o.on)
 const xs=[x,l,r],zs=[z,n,f]
 for(const o of taken){
  xs.push(o.rest.x+dx+o.dx+.002,o.rest.x-dx-o.dx-.002)
  zs.push(o.rest.z+dz+o.dz+.002,o.rest.z-dz-o.dz-.002)
 }
 let best=Infinity
 for(const a of xs)for(const b of zs){
  if(a<l||a>r||b<n||b>f)continue
  // A book slips against its neighbour or the side when it is almost there.
  const dist=stand?Math.max(0,Math.abs(x-a)-(a===x?0:.03))+Math.abs(z-b)+(a===x?.0001:0):(x-a)**2+(z-b)**2
  if(dist>=best||taken.some(o=>Math.abs(a-o.rest.x)<dx+o.dx&&Math.abs(b-o.rest.z)<dz+o.dz))continue
  best=dist;dest.set(a,s.y,b)
 }
 if(best===Infinity)motion.refused='No room here'
 return best!==Infinity
}
function quickStore(id){
 const t=active
 if(!t)return
 const ids=id===SHELF?[SHELF,SHELF+1,SHELF+2]:id===CASE?[CASE+1,CASE]:id===DRAWER?[DRAWER,LOW,DESK+1,DESK]:[id]
 motion.on=null;motion.refused=''
 for(const i of ids){
  const s=surfaces[i]
  if(!fitStorage(t,i,i===RAIL?1.67:s.x0+.03,i===RAIL?0:(s.z0+s.z1)/2))continue
  drop(i)
  slideTo(isCase(i)?-2:1.75)
  return
 }
 say(riders(t).length?'Take the things off it first':'No space there yet',2600)
}
$('#turn').onclick=()=>rotateToy()
$('#hang').onclick=()=>quickStore(RAIL)
$('#fold').onclick=()=>quickStore(DRAWER)
$('#shelve').onclick=()=>quickStore(active?.book?CASE:SHELF)
// Which storage furniture the pointer is over. The camera uses it to step closer.
function furniture() {
  const { direction: d, origin: o } = ray.ray
  if (d.z > -0.01) return ''
  const inside = (z, x0, x1, y0, y1) => {
    const k = (z - o.z) / d.z,
      x = o.x + d.x * k,
      y = o.y + d.y * k
    return x > x0 && x < x1 && y > y0 && y < y1
  }
  return inside(0.72, 0.7, 2.66, -0.12, 2.5) ? 'wardrobe' : inside(0.24, -2.8, -1.9, 1.12, 2) ? 'bookcase' : ''
}
// The drawer, basket, shelf or rail the pointer is over. It tests the opening you see as well as the
// board itself, so storage works from low viewing angles too.
const outline = new T.Box3()
function storageAt(t) {
  const { direction: d, origin: o } = ray.ray
  if (d.z >= -0.01) return -1
  // Aim at a board through its opening. Looking level or upward, use the middle of its depth.
  const put = (id, x) => {
    const s = surfaces[id],
      p = d.y < -0.06 ? under(s.y, 1) : null
    motion.refused = ''
    if (fitStorage(t, id, ...(p && p.z < s.z1 + 0.22 ? [p.x, p.z] : [x, (s.z0 + s.z1) / 2]))) return id
    // Shown in red just in front of it.
    motion.wrong = new T.Vector3(clamp(x, s.x0 + 0.08, s.x1 - 0.08), s.y + (sliderAt.has(id) ? 0.12 : 0), Math.max(s.z1 + 0.14, needs(id).length ? 0.93 : 0))
    return -1
  }
  // Something that is pulled out hangs in front of the rest, so the nearest one wins.
  let near = Infinity,
    zone = -1,
    across = 0
  for (const s of sliders) {
    if (s === tray && !isOpen(sideDoor)) continue
    const z = s.obj.position.z + s.front
    outline.min.set(s.x0, s.y0, Math.min(s.body, z - 0.02))
    outline.max.set(s.x1, s.y1, z)
    if (!ray.ray.intersectBox(outline, spot)) continue
    const far = spot.distanceTo(o)
    if (far < near) {
      near = far
      zone = s.zone
      across = spot.x
    }
  }
  const at = (z) => {
    const k = (z - o.z) / d.z
    return [o.x + d.x * k, o.y + d.y * k, k]
  }
  let [x, y, k] = at(0.69)
  if (k < near && y > 0.534 && y < 2.25) {
    if (x >= 0.787 && x <= 1.913) {
      if (t.hung && y > 1.082 && fitStorage(t, RAIL, x, 0.37)) return RAIL
      if (y < 1.32) {
        const s = surfaces[2],
          a = s.angle + t.turn,
          [hx, hz] = span(t.w, t.d, a),
          p = d.y < -0.06 ? under(s.y, 1) : null,
          [px, pz] = p && p.z < 0.9 ? [p.x, p.z] : [x, 0.4]
        const free = findSpot(block(t, px, pz, a), { x0: s.x0 + hx, x1: s.x1 - hx, z0: s.z0 + hz, z1: s.z1 - hz }, standing(t, 2), 0.5)
        if (free) {
          dest.set(free.x, s.y, free.z)
          return 2
        }
        motion.refused = 'No room here'
        motion.wrong = new T.Vector3(clamp(x, 0.95, 1.8), s.y, 0.93)
        return -1
      }
    }
    if (x >= 1.93 && x <= 2.57) return put(y < 0.96 ? BASKET : y < 1.41 ? SHELF : y < 1.857 ? SHELF + 1 : SHELF + 2, x)
  }
  if (zone >= 0) return put(zone, across)
  ;[x, y] = at(0.24)
  if (x > -2.74 && x < -1.96 && y > 1.2 && y < 1.92) return put(y < 1.555 ? CASE : CASE + 1, x)
  return -1
}

// Moves everything that is in the hand, in the air or still wobbling. Returns true while anything moves.
function tickToys(dt, cameraMoved) {
  let lively = false
  if (active) {
    const t = active,
      p = t.obj.position
    if (motion.following && cameraMoved) follow(motion.pointerX, motion.pointerY)
    if (motion.waits >= 0 && !isReady(motion.waits)) {
      if (performance.now() - motion.since > 130) needs(motion.waits).forEach((o) => openUp(o))
      motion.opening = true
    } else if (motion.opening) {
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
    const s = sliderAt.get(t.slot)
    if (s && t !== active && !t.flight && !t.on) {
      const z = t.rest.z + s.obj.position.z - s.open
      if (t.obj.position.z !== z) {
        t.obj.position.z = t.shadow.position.z = z
        carry(t)
      }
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
// Large things are packed a little smaller, so that they fit under the flaps. They grow while they pour out.
const inBox = (t) => !['pouring', 'gone'].includes(boxes[t.boxId].state)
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
    big = (inBox(t) ? t.packed.scale : 1) * (1 + 0.035 * t.perk[0]),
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
// All sound leaves through one limiter. Object sounds sit clearly above the music.
let speaker = null,
  tune = null
function wakeSound() {
  if (!($('#foley').checked || $('#tune').checked) || !window.AudioContext) return
  // Lets sounds play on an iPhone even when its side switch is on silent.
  if (!context && navigator.audioSession) navigator.audioSession.type = 'playback'
  context ||= new AudioContext()
  if (!speaker) {
    const objects = context.createGain(),
      limit = context.createDynamicsCompressor(),
      level = context.createGain()
    objects.gain.value = 2.2
    limit.threshold.value = -6
    limit.knee.value = 0
    limit.ratio.value = 20
    limit.attack.value = 0.002
    limit.release.value = 0.12
    // The limiter makes everything louder by itself. This takes it back.
    level.gain.value = 0.67
    objects.connect(limit).connect(level).connect(context.destination)
    speaker = { objects, limit }
  }
  if (context.state !== 'running' && !document.hidden) context.resume()
  playTune()
}
function playTune() {
  if (!$('#tune').checked) return tune?.stop?.()
  if (!context) return
  if (tune) return tune.start?.()
  tune = {}
  createMusic(context, speaker.limit)
    .then((made) => {
      tune = made
      playTune()
    })
    .catch(() => (tune = null))
}
function setTune(on) {
  $('#tune').checked = on
  const b = $('#music')
  b.setAttribute('aria-pressed', on)
  b.title = b.ariaLabel = on ? 'Music off (M)' : 'Music on (M)'
  try {
    localStorage.setItem('kotak-music', on ? 'on' : 'off')
  } catch {}
}
let keptTune = null
try {
  keptTune = localStorage.getItem('kotak-music')
} catch {}
setTune(keptTune !== 'off')
$('#music').onclick = () => {
  setTune(!$('#tune').checked)
  wakeSound()
  playTune()
}
$('#tune').onchange = () => {
  setTune($('#tune').checked)
  wakeSound()
  playTune()
}
// A browser only lets a page make sound after the first press, wherever that lands.
for (const press of ['pointerup', 'keydown']) addEventListener(press, wakeSound, true)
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
  if (!active || motion.zone === RAIL) return
  // On a shelf, turning a book lays it down or stands it up.
  if (active.book && !motion.on && (isShelf(motion.zone) || isCase(motion.zone)) && !riders(active).length) {
    active.lie = !active.lie
    follow(motion.pointerX, motion.pointerY)
    sound(true, 60, true)
    return
  }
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
        t===lamp?(isEvening?'Turn lamp off':'Turn lamp on'):
        t===basket?(tray.on?'Push basket back':'Pull basket out'):
        openers.has(t)?(openers.get(t).on?'Close ':'Open ')+openers.get(t).what:t.name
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
    if (openers.has(target)) toggle(openers.get(target))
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
    t.slot = -1;t.loose=t.lie=false;t.on=null;t.give=[0,0]
    t.rest.copy(t.packed.point)
    settle(t)
  }
  progress()
  focus(0)
  for (const o of openers.values()) o.on = false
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
  if (e.key.toLowerCase() === 'm') $('#music').click()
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
  drawer: drawer.position.z, slides: sliders.map(o=>o.obj.position.z), upright: items.map(t=>t.upright), close: closeUp.on, eye: cam.position.toArray(), near: motion.near,
})
// Where a point of the room is on the screen. Used by the checks.
window.roomPoint = (...p) => {
  const g = new T.Vector3(...p).project(cam)
  return [((g.x + 1) * innerWidth) / 2, ((1 - g.y) * innerHeight) / 2]
}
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
  let opens = false
  for (const o of openers.values()) {
    if (o.auto && o.on) {
      if (active && motion.waits === o.zone) o.since = t
      else if (t - o.since > 1300) o.on = false
    }
    const goal = wanted(o),
      now = o.turns ? o.obj.rotation.y : o.obj.position.z
    if (now === goal) continue
    opens = true
    if (o.turns) o.obj.rotation.y = ease(now, goal, a)
    else o.obj.position.z = ease(now, goal, a)
  }
  if (moving && !opens) r.shadowMap.needsUpdate = true
  moving = opens
  if (!reduced&&study[0].slot>=0) fan.rotateZ(-dt * 2.83)
  destQ.setFromEuler(euler.set(base.x + pitch, base.y + yaw, 0))
  // Narrow screens see more from top to bottom, and pinching still zooms from there.
  const fov = Math.min(76, desiredFov * Math.max(1, Math.min(1.565, 1.42 / cam.aspect)))
  // Carrying something to the edge of an upright screen slides the room along.
  tickCloseUp(t)
  if (active && drag?.moved && upright() && !closeUp.on) {
    const edge = motion.pointerX / innerWidth
    const push = edge < 0.16 ? edge / 0.16 - 1 : edge > 0.84 ? (edge - 0.84) / 0.16 : 0
    if (push) slideTo(views[0][0] + pan + push * dt * 2.1)
  }
  eye.copy(desiredPos)
  eye.x += pan
  const changed =
    closeUp.moving ||
    cam.position.distanceToSquared(eye) > 1e-9 ||
    cam.quaternion.angleTo(destQ) > 0.00002 ||
    cam.fov !== fov
  if (changed) {
    if (closeUp.moving) {
      // Starts and stops softly and takes exactly this long, so the camera never creeps to a halt.
      const u = Math.min(1, (closeUp.time += dt / 0.85)),
        rest = (1 - u) ** 3
      for (const [i, k] of ['x', 'y', 'z'].entries()) {
        const [from, speed] = closeUp.from[i],
          was = cam.position[k]
        cam.position[k] = eye[k] + (from - eye[k]) * rest * (1 + 3 * u + 6 * u * u) + speed * 0.85 * u * rest * (1 + 3 * u)
        closeUp.speed[i] = dt ? (cam.position[k] - was) / dt : 0
      }
      if (u === 1) {
        closeUp.moving = false
        closeUp.speed.fill(0)
      }
    }
    else {
      cam.position.lerp(eye, a)
      closeUp.speed.fill(0)
    }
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
  if (document.hidden) {
    letGo()
    context?.suspend()
  } else {
    wakeSound()
    wake()
  }
  last = 0
  sampleStart = performance.now()
  frames = 0
})
requestAnimationFrame(loop)
