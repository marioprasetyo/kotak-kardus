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
const { fan, drawer, drawerLow, basket, deskDrawers, door, rightDoor, study } = makeRoom(scene)
const OPEN=1.192,CLOSED=.696
import { look } from './look.js'
import { mood, bulb, twin, layShades } from './mesh.js'
const finished = look(r, scene, cam)
function draw(...how) {
  layShades(scene)
  finished(...how)
}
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
// The warm pool of light sits wherever the lamp stands, and goes with it in your hand.
function tickLamp(dt) {
  const want = lamp === active || isHome(lamp) ? 1 : 0
  bulb.on.value = reduced ? want : clamp(bulb.on.value + Math.sign(want - bulb.on.value) * dt * 3, Math.min(want, bulb.on.value), Math.max(want, bulb.on.value))
  bulb.at.value.set(0, 0.3265, 0).applyQuaternion(lamp.obj.quaternion).add(lamp.obj.position)
  return bulb.on.value !== want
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
import { bedding } from './bedding.js'
import { decor } from './decor.js'
const boxes=cartons(scene)
const bed=bedding(scene)
const items=[...toys(scene),...belongings(scene),...study,...bed.items,...decor(scene)]
const lamp=items.find(t=>t.kind==='lamp')
const RAIL=6,DRAWER=7,SHELF=8,LOW=11,DESK=12,BASKET=14,CASE=15,WALL=17
const isShelf=i=>i>=SHELF&&i<LOW,isCase=i=>i===CASE||i===CASE+1,isWall=i=>i>=WALL,hangs=i=>i===RAIL||isWall(i),isDrawer=i=>i===DRAWER||i===LOW||i===DESK||i===DESK+1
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
  closeBox=closePack=null;cutBtn.hidden=true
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
// The flat pack the camera is close to, whether the button is tearing it, and when the camera goes back.
let closePack=null,tearing=0,leaveAt=Infinity
const cutBtn=$('#cut'),note=$('#letter')
function roomView(){
 if(!active)hint.style.opacity=0
 closeBox=closePack=null;tearing=0;leaveAt=Infinity
 cutBtn.hidden=true
 focus(0)
}
function inspectBox(b){
 closeBox=b
 const eye=b.root.localToWorld(new T.Vector3(0,1.243,.274))
 desiredPos.copy(eye)
 base.setFromRotationMatrix(new T.Matrix4().lookAt(eye,new T.Vector3(b.x,b.y+.197,b.z),cam.up))
 view=-1;leaveCloseUp()
 yaw=pitch=pan=0;desiredFov=48
 cutBtn.querySelector('span').textContent='Cut tape'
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
cutBtn.onclick=()=>{if(closeBox)cutTape(closeBox);else if(closePack?.sealed)tearing=1}
function tipBox(b){
 roomView()
 slideTo(b.x)
 startPour(b,items)
 r.shadowMap.needsUpdate=true
 sound(true,31,true)
}
function landed(t,{angle,slot,below,turn,spot}){
 t.loose=true
 t.slot=slot
 t.turn=below?turn:angle-lying(t,slot)
 t.on=below
 if(below)t.spot=spot
 footprint(t,surfaces[t.slot])
 settle(t)
 if(!reduced){
   touchDown(t,.8)
   sound(slot!==5||!!t.hung||t.kind==='socks',t.speed)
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
     say(b.y>.1?'Tap a flat pack to tear it open':'Pick up an item from the floor',3700)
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
  { name: 'Bed', y: 0.572, x0: -2.5, x1: -1.41, z0: 0.41, z1: 2.27, angle: 0.59, soft: true },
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
 ...[1.245,1.561].map(y=>({name:'Bookcase',y,x0:-2.704,x1:-1.996,z0:.014,z1:.236,angle:0})),
 // Walls. `along` is the direction you slide a picture in, from a to b, and y0 to y1 is the free part.
 {name:'Wall',angle:Math.PI/2,x:-2.742,along:'z',a:.36,b:3.1,y0:1.02,y1:2.87},
 {name:'Wall',angle:-Math.PI/2,x:2.742,along:'z',a:.86,b:3.1,y0:.93,y1:2.87},
 {name:'Wall',angle:0,z:.034,along:'x',a:-2.72,b:-1.74,y0:1.97,y1:2.87},
]
// Bedding and folded cloth lie straight. Toys lie the way a child leaves them.
const lying=(t,i)=>t.square?0:surfaces[i].angle
// The bare mattress is lower than the made bed, and the head end only has its thin sheet.
const heightAt=(i,z,deep)=>i?surfaces[i].y:!bed.made?.572:z+deep*.5<.94?.586:.606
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
  // What a cover would go over if you let go now.
  dress: null,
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
const isHome=t=>t.worn||(t.slot>=0&&!t.loose&&!t.sealed&&t.kind!=='linen')
const matched=t=>t.worn||isHome(t)&&(t.kind==='bedding'?t.slot===0:t.kind==='decor'?isWall(t.slot):t.kind==='lamp'?[1,4,CASE,CASE+1].includes(t.slot)||isShelf(t.slot):t.kind==='study'?[1,2,4].includes(t.slot)||isShelf(t.slot)||isCase(t.slot): t.kind==='clothes'?t.slot===RAIL||isDrawer(t.slot)||isShelf(t.slot):t.kind==='socks'?isDrawer(t.slot)||isShelf(t.slot)||t.slot===BASKET:t.kind==='shoes'?isShelf(t.slot)||t.slot===2||t.slot===5:favorites[t.index].includes(t.slot))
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
// Short bursts of noise through a filter: plastic tearing, air rushing in, cloth sliding over cloth.
function hiss(duration, from, to, loud, grain, kind = 'bandpass') {
  if (!context || !$('#foley').checked) return
  const now = context.currentTime,
    buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate),
    wave = buffer.getChannelData(0)
  let crackle = 1
  for (let j = 0; j < wave.length; j++) {
    const u = j / wave.length
    if (grain && j % 90 === 0) crackle = Math.random() < grain ? 0.25 + Math.random() : 0.12
    wave[j] = (Math.random() * 2 - 1) * crackle * Math.min(1, u * 14) * (1 - u) ** 1.4
  }
  const src = context.createBufferSource(),
    filter = context.createBiquadFilter(),
    level = context.createGain()
  src.buffer = buffer
  filter.type = kind
  filter.Q.value = 0.8
  filter.frequency.setValueAtTime(from, now)
  filter.frequency.exponentialRampToValueAtTime(to, now + duration)
  level.gain.value = loud
  src.connect(filter).connect(level).connect(speaker.objects)
  src.start()
}
let ripped = 0
function rip(more) {
  // One little tear for every few centimetres, so the sound follows your finger.
  ripped += more
  if (ripped < 0.05) return
  hiss(0.07 + Math.min(0.09, ripped), 1500 + Math.random() * 500, 2300, 0.075, 0.55)
  ripped = 0
  navigator.vibrate?.(5)
}
function whoosh() {
  hiss(0.16, 2100, 1300, 0.08, 0.5)
  hiss(0.75, 240, 720, 0.2, 0, 'lowpass')
}
const slip = () => hiss(0.42, 520, 1150, 0.075, 0)
// A few things answer with their own small voice: the duck squeaks, the clock rings once, and the mug clinks on anything hard.
// By item number: wave, pitch at the start and after .07 s, loudness, length in seconds, and whether it needs a hard surface.
const VOICES = { 1: ['triangle', 760, 1240, 0.03, 0.12], 4: ['sine', 2350, 2350, 0.018, 0.5], 31: ['triangle', 1980, 1870, 0.016, 0.17, true] }
function voice(t) {
  if (!context || !$('#foley').checked || !VOICES[t.index]) return
  const [wave, from, to, loud, length, hard] = VOICES[t.index],
    now = context.currentTime
  if (hard && (surfaces[t.slot].soft || t.on)) return
  const tone = context.createOscillator(),
    level = context.createGain()
  tone.type = wave
  tone.frequency.setValueAtTime(from, now)
  if (to !== from) tone.frequency.exponentialRampToValueAtTime(to, now + 0.07)
  level.gain.setValueAtTime(0.0001, now)
  level.gain.exponentialRampToValueAtTime(loud, now + 0.008)
  level.gain.exponentialRampToValueAtTime(0.0001, now + length)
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
const folds = (t) => t.kind === 'clothes' || t.kind === 'linen'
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
    plush: t.plush || i === 0 || t.kind === 'clothes' || t.kind === 'socks',
  })
  if (t.sizes) {
    // Pillow and bolster know their own size: flat in the plastic, or full of air.
  } else if (t.book) {
    // The schoolbooks stand in their box. The diary lies in its own.
    t.tip = [i === 2 ? 1 : 0, 0]
    t.sink = 0
    t.upright = i !== 2
    pose(t, t.upright)
    animateBook(t, 0)
  } else {
    t.tall = tallness(t.flat || t.obj)
    // Folded cloth can carry other things.
    t.top = folds(t) ? t.tall * 0.8 : 0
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
bed.reset()
pack(items,boxes)
for(const t of items)resetPacked(t,boxes)
progress()
function progress() {
  const score = items.filter(matched).length
  $('#stars').textContent = score
  $('#stars').parentElement.setAttribute('aria-label', score + ' out of '+items.length+' stars')
  const n = items.filter(isHome).length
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
const clickable = [...openers.keys(),...boxes.map(b=>b.root)]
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
  const targets=closePack?[]:closeBox?[closeBox.root]:clickable.slice()
  for(const t of items){
    if(!t.obj.visible||t.slot<0||closeBox||(closePack&&t!==closePack))continue

    targets.push(t.obj)
  }
  const found = ray.intersectObjects(targets,true).find(visibleHit)
  if (!found) return
  let root = found.object
  while (root.parent !== scene) root = root.parent
  if(openers.has(root))return root
 const boxId=boxes.findIndex(b=>b.root===root)
 if(boxId>=0)return boxes[boxId]
 const toy=owner.get(root)
 
 if(!toy)return
 const closed=needs(toy.slot).find(o=>!o.on)
 if(closed)return closed.obj
 if(toy.hung||toy.book)grip.set(0,toy.wall?.02:toy.height,0)
  else grip.copy(found.point).sub(toy.obj.position)
  grip.y = clamp(grip.y, 0.012, toy.height * 2)
  return toy
}
const flatAngle = (t, zone, on) => (on ? facing(on) : lying(t, zone)) + t.turn
// The way an item faces when it rests, whatever it is standing on.
const facing = (t) => flatAngle(t, t.slot, t.on)
const riders = (t) => items.filter((o) => o.on === t)
// How tall an item is together with everything lying on it.
const stackTall = (t) => Math.max(t.tall, ...riders(t).map((o) => t.top + stackTall(o)))
const within = (t, o) => o === t || (o.on ? within(t, o.on) : false)
const onGround = (i) => i === 3 || i === 5
function footprint(t, s) {
  ;[t.dx, t.dz] = span(t.w, t.d, lying(t, surfaces.indexOf(s)) + t.turn)
}
const block = (t, x, z, a) => ({ x, z, w: t.w, d: t.d, a })
// Everything already standing on a surface. The rug and the floor are one ground.
function standing(t, i) {
  const list = items.filter((o) => o !== t && !o.on && (o.slot === i || (onGround(i) && onGround(o.slot)))).map((o) => block(o, o.rest.x, o.rest.z, facing(o)))
  for (const [zone, x, z, w, d, a, under] of obstacles)
    if ((zone === i || (onGround(i) && onGround(zone))) && (!under || stackTall(t) > under)) list.push({ x, z, w, d, a })
  for (const { root: b, yaw, y } of boxes) if (b.visible && (y > 0.1 ? i === 0 : onGround(i))) list.push({ x: b.position.x, z: b.position.z, w: 0.375, d: 0.285, a: yaw })
  return list
}
// Can `s` carry `t` on top?
function carries(s, t) {
  if (!s.top || s.slot < 0 || s.flight || s.hung?.visible || within(t, s) || hangs(s.slot)) return false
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
const alike = (a, b) => !!a.book === !!b.book && folds(a) === folds(b)
// The top of the pile the pointer touches. From a low angle you see the side of a pile more than its
// top, so pointing at any part of it counts. Only for the same kind: book on book, shirt on shirt.
const local = new T.Ray(),
  solid = new T.Box3()
function pileAt(t) {
  if (!t.book && !folds(t)) return null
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
  motion.near = t.wall || t.kind === 'bedding' ? '' : furniture()
  motion.dress = null
  if (t.wall) {
    const wall = wallAt(t)
    if (wall >= 0) return wall
  }
  if (t.goes) {
    const zone = dressAt(t)
    if (zone >= 0 || motion.refused) return zone
  }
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
      a = lying(t, i) + t.turn,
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
      dest.set(free.x, heightAt(i, free.z, hz), free.z)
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
// Hanging something on a wall: the free place closest to where you point.
function wallAt(t) {
  const { direction: d, origin: o } = ray.ray
  for (let i = WALL; i < surfaces.length; i++) {
    const s = surfaces[i],
      flat = s.along === 'z' ? 'x' : 'z',
      k = (s[flat] - o[flat]) / d[flat]
    if (!(k > 0 && k < 12)) continue
    const at = o[s.along] + d[s.along] * k,
      y = o.y + d.y * k
    if (at < s.a - 0.1 || at > s.b + 0.1 || y < s.y0 - 0.12 || y > s.y1 + 0.1) continue
    if (hangAt(t, i, at, y)) return i
    motion.refused = 'No room here'
    motion.wrong = new T.Vector3(s.x ?? at, y, s.z ?? at)
    return -1
  }
  return -1
}
function hangAt(t, i, at, y) {
  const s = surfaces[i],
    [half, up, down] = t.face,
    a0 = s.a + half, a1 = s.b - half,
    y0 = s.y0 + down, y1 = s.y1 - up
  if (a0 > a1 || y0 > y1) return false
  const others = items.filter((o) => o !== t && o.slot === i),
    clear = (a, b) => others.every((o) => Math.abs(a - o.rest[s.along]) >= half + o.face[0] + 0.01 || b + up + 0.01 < o.rest.y - o.face[2] || b - down - 0.01 > o.rest.y + o.face[1])
  const x = clamp(at, a0, a1), h = clamp(y, y0, y1)
  for (let r = 0; r <= 1.2; r += 0.05)
    for (let n = 0; n < (r ? 24 : 1); n++) {
      const a = clamp(x + r * Math.cos((n * Math.PI) / 12), a0, a1),
        b = clamp(h + r * Math.sin((n * Math.PI) / 12), y0, y1)
      if (!clear(a, b)) continue
      dest.set(s.x ?? a, b, s.z ?? a)
      return true
    }
  return false
}
// A cover looks for its own thing: the bed cover for the bed, a pillow cover for its pillow.
function dressAt(t) {
  const { direction: d, origin: o } = ray.ray,
    host = t.goes
  if (host.bed) {
    const p = under(surfaces[0].y, 0)
    if (!p || p.x < -2.6 || p.x > -1.3 || p.z < 0.3 || p.z > 2.36) return -1
    if (boxes.some((b) => b.y > 0.1 && b.state !== 'gone')) return -1
    motion.dress = host
    dest.set(-1.96, surfaces[0].y + 0.1, 1.45)
    return 0
  }
  if (host.slot < 0 || !isReady(host.slot)) return -1
  const a = facing(host), c = Math.cos(a), n = Math.sin(a),
    x = o.x - host.rest.x, z = o.z - host.rest.z
  local.origin.set(x * c - z * n, o.y - host.rest.y, x * n + z * c)
  local.direction.set(d.x * c - d.z * n, d.y, d.x * n + d.z * c)
  solid.min.set(-host.w - 0.03, -0.02, -host.d - 0.03)
  solid.max.set(host.w + 0.03, host.tall + 0.05, host.d + 0.03)
  if (!local.intersectBox(solid, spot)) return -1
  const why = host.sealed ? 'Tear the plastic off first' : riders(host).some((r) => r !== t) ? 'Take the things off it first' : ''
  dest.copy(host.rest).y += host.tall + 0.02
  if (why) {
    motion.refused = why
    motion.wrong = dest.clone()
    return -1
  }
  motion.dress = host
  return host.slot
}
// The cover is on: the folded one is used up, and what it covers has changed its look.
function putOn(t, host) {
  Object.assign(t, { flight: null, slot: -1, on: null, loose: false, worn: true })
  bed.wear(t, reduced)
  slip()
  if (host.bed) {
    surfaces[0].y = 0.606
    // Whatever lies on the bed hops up while the cover slides under it, from the foot to the head.
    for (const o of items) if (o.slot === 0 && !o.on && o !== active) hop(o, o.rest.x, heightAt(0, o.rest.z, o.dz), o.rest.z, 0.1, (2.3 - o.rest.z) * 0.22)
    t.rest.set(-1.96, 0.62, 1.4)
  } else {
    host.give[1] += reduced ? 0 : 4
    host.loose = false
    t.rest.copy(host.rest)
  }
  reward(t, true)
  progress()
  r.shadowMap.needsUpdate = true
  const [pillow, bolster] = bed.items
  if (bed.items.every((o) => !o.goes || o.worn) && (pillow.slot || bolster.slot)) say('Now put the pillow and the bolster on the bed', 4200)
}
// A small jump to a new place, without the thud of being dropped.
function hop(t, x, y, z, arc, wait = 0) {
  const q = new T.Quaternion().setFromAxisAngle(T.Object3D.DEFAULT_UP, facing(t))
  t.rest.set(x, y, z)
  if (reduced) return settle(t)
  t.flight = { start: t.obj.position.clone(), from: t.obj.quaternion.clone(), to: q, duration: 0.42, age: -wait, valid: false, quiet: true, arc }
}
// Tearing. Tapping a flat pack brings the camera close, then you swipe along its red strip.
const canTear = (t) => t.sealed && !t.on && [0, 1, 3, 5].includes(t.slot)
// Where the pillow will lie once it is full of air.
function roomToGrow(t) {
  const ground = onGround(t.slot),
    s = surfaces[ground ? 5 : t.slot],
    [w, d] = t.sizes[1],
    [hx, hz] = span(w, d, t.turn),
    others = standing(t, t.slot)
  return findSpot({ x: t.rest.x, z: t.rest.z, w, d, a: t.turn }, { x0: s.x0 + hx, x1: s.x1 - hx, z0: s.z0 + hz, z1: s.z1 - hz }, others, 0.95)
}
function inspectPack(t) {
  closePack = t
  leaveAt = Infinity
  const long = t.axis === 'x' ? 1.02 : 1.16
  const eye = new T.Vector3(t.rest.x * 0.985, t.rest.y + long, t.rest.z + 0.42)
  view = -1
  leaveCloseUp()
  desiredPos.copy(eye)
  base.setFromRotationMatrix(new T.Matrix4().lookAt(eye, spot.copy(t.rest).setY(t.rest.y + 0.03), cam.up))
  yaw = pitch = pan = 0
  desiredFov = 48
  cutBtn.querySelector('span').textContent = 'Tear open'
  cutBtn.hidden = false
  say('Swipe along the red strip', 6000)
}
// The strip as it lies on the screen, so a swipe follows it whichever way the pack is turned.
function stripOnScreen(t) {
  const half = t.axis === 'x' ? 0.285 : 0.335,
    end = (k) => {
      proj.set(t.axis === 'x' ? half * k : 0, 0.03, t.axis === 'x' ? 0 : half * k).applyMatrix4(t.obj.matrixWorld).project(cam)
      return [(proj.x * innerWidth) / 2, (-proj.y * innerHeight) / 2]
    },
    [a, b] = [end(-1), end(1)]
  return [b[0] - a[0], b[1] - a[1]]
}
function tearBy(t, dx, dy) {
  const [x, y] = stripOnScreen(t),
    long = Math.hypot(x, y) || 1,
    go = (dx * x + dy * y) / long / (long * 0.86)
  const more = bed.pull(t, drag.torn + Math.abs(go), go < 0 ? -1 : 1)
  if (more) rip(more)
  if (t.torn > 0.93) burst(t)
}
function burst(t) {
  t.turn = Math.round(t.turn / (Math.PI / 4)) * (Math.PI / 4)
  const free = roomToGrow(t)
  tearing = 0
  cutBtn.hidden = true
  drag = null
  // A pillow that is still growing throws no shadow yet: an outdated one would ripple over it.
  t.puffing = !reduced
  castShadows(t, !t.puffing)
  r.shadowMap.needsUpdate = true
  bed.burst(t, reduced)
  footprint(t, surfaces[t.slot])
  if (free) hop(t, free.x, t.rest.y, free.z, 0.05)
  whoosh()
  if (!reduced) puffs.puff(t.rest.x, t.rest.y, t.rest.z, t.w, t.d, 1.3)
  leaveAt = performance.now() + 1700
  hint.style.opacity = 0
  progress()
}
function tickPack(now, dt) {
  const t = closePack
  if (!t) return
  if (tearing) {
    const more = bed.pull(t, t.torn + dt * (reduced ? 50 : 1.9), 1)
    if (more) rip(more)
    if (t.torn > 0.93) burst(t)
  }
  if (now < leaveAt) return
  roomView()
  const cover = bed.items.find((o) => o.goes === t)
  say(cover.worn ? 'So soft!' : 'Now dress it: drop the ' + cover.name.toLowerCase() + ' on it', 4600)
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
  $('#hang').title = t.wall ? 'Hang on the wall (H)' : 'Hang on the wardrobe rail (H)'
  $('#fold').hidden = t.kind !== 'clothes' && t.kind !== 'socks'
  $('#fold').textContent = t.hung ? 'Fold into drawer' : 'Put in drawer'
  $('#shelve').hidden = t.kind !== 'shoes' && !t.book && !homes[t.kind]
  $('#shelve').textContent = t.goes ? 'Put on the ' + t.goes.name.toLowerCase() : homes[t.kind] || (t.book ? 'Put in bookcase' : 'Put on shelf')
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
  say(t.name + (t.goes ? ' · Drop it on the ' + t.goes.name.toLowerCase() : t.wall ? ' · Any wall' : t.hung ? ' · Rail, drawer or shelf' : ''), Infinity)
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
  const place = zone < 0 ? motion.refused : motion.dress ? 'Put it on the ' + motion.dress.name.toLowerCase() : motion.on ? 'On ' + (motion.on.name.startsWith('School') ? 'the ' : '') + motion.on.name.toLowerCase() : surfaces[zone].name
  if (zone !== motion.zone || place !== motion.place) {
    motion.zone = zone
    motion.place = place
    say(t.name + (place ? ' · ' + place : ''), Infinity)
  }
  const wrong = zone < 0 && motion.refused
  if (zone >= 0 || wrong) {
    held.copy(wrong ? motion.wrong : dest)
    held.y += zone === RAIL ? 0.027 : isWall(zone) ? 0 : LIFT
    // Pictures float a little in front of their wall.
    if (isWall(zone)) held.addScaledVector(spot.set(Math.sin(surfaces[zone].angle), 0, Math.cos(surfaces[zone].angle)), 0.07)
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
  if (zone >= 0) motion.goalYaw = hangs(zone) ? surfaces[zone].angle : motion.dress ? (motion.dress.bed ? 0 : facing(motion.dress)) : flatAngle(t, zone, motion.on)
  // The shadow marks the landing place. It glides there, unless the height changes.
  t.shadow.visible = zone >= 0 && !hangs(zone)
  if (t.shadow.visible && Math.abs(t.shadow.position.y - dest.y - shadowFloor) > 0.03) t.shadow.position.copy(dest).y += shadowFloor
  t.shadow.material.opacity = 0.36
}
// Put an item exactly where it belongs, together with everything lying on it.
function settle(t) {
  t.obj.position.copy(t.rest)
  t.obj.scale.setScalar(1)
  t.obj.rotation.set(t.slot < 0 ? t.packed.tilt : 0, t.slot < 0 ? t.packed.yaw : facing(t), 0)
  t.shadow.visible = t.slot >= 0 && !hangs(t.slot)
  t.shadow.position.copy(t.rest).y += shadowFloor
  t.shadow.rotation.z = t.obj.rotation.y
  t.shadow.material.opacity = 0.51
  if (t.book && t.slot < 0) t.upright = t.index !== 2
  form(t, t.slot, !t.book || t.slot < 0)
  castShadows(t, !t.puffing)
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
    on = zone >= 0 ? motion.on : null,
    dress = zone >= 0 ? motion.dress : null
  actions.hidden = true
  if (zone < 0) t.turn = t.savedTurn
  if (hangs(zone) || dress) t.turn = 0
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
  if (!hangs(t.slot)) footprint(t, surfaces[t.slot])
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
    dress,
    arc: straight ? 0 : Math.min(0.34, p.distanceTo(t.rest) * 0.2),
  }
  t.shadow.visible = !hangs(t.slot) && !dress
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
  if (!hangs(t.slot) && !sliderAt.has(t.slot)) puffs.puff(t.rest.x, t.rest.y, t.rest.z, t.dx, t.dz, strength * (under.soft ? 0.5 : 1))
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
 const hang=hangs(zone)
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
  if(!t.hung||t.wall||riders(t).length)return false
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
 const [dx,dz]=span(t.w,t.d,lying(t,id)+t.turn)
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
// One press puts a thing where it belongs, for anyone who cannot drag.
const homes={linen:'Put it on',bedding:'Put on the bed',lamp:'Put on the desk'}
function quickHang(){
 const t=active
 if(!t)return
 if(!t.wall)return quickStore(RAIL)
 motion.on=motion.dress=null;motion.refused=''
 for(const [i,a,y] of t.name==='Kite'?[[WALL+1,1.4,2.1],[WALL,2,2.1]]:[[WALL,1.11,1.9],[WALL+1,2.2,1.9]])if(hangAt(t,i,a,y))return drop(i)
 say('No space there yet',2600)
}
function quickHome(){
 const t=active,host=t.goes
 motion.on=motion.dress=null;motion.refused=''
 if(host){
  const why=host.bed?(boxes.some(b=>b.y>.1&&b.state!=='gone')?'Open the box on the bed first':''):host.slot<0?'Its '+host.name.toLowerCase()+' is still in a box':host.sealed?'Tear the plastic off first':riders(host).length?'Take the things off it first':''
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
function quickStore(id){
 const t=active
 if(!t)return
 const ids=id===SHELF?[SHELF,SHELF+1,SHELF+2]:id===CASE?[CASE+1,CASE]:id===DRAWER?[DRAWER,LOW,DESK+1,DESK]:[id]
 motion.on=motion.dress=null;motion.refused=''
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
$('#hang').onclick=()=>quickHang()
$('#fold').onclick=()=>quickStore(DRAWER)
$('#shelve').onclick=()=>homes[active?.kind]?quickHome():quickStore(active?.book?CASE:SHELF)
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
      if (t.hung && !t.wall && y > 1.082 && fitStorage(t, RAIL, x, 0.37)) return RAIL
      if (y < 1.32) {
        const s = surfaces[2],
          a = lying(t, 2) + t.turn,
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
  const u = clamp(f.age / f.duration, 0, 1),
    out = 1 - (1 - u) ** 3
  const p = t.obj.position
  p.lerpVectors(f.start, t.rest, out)
  p.y = f.start.y + (t.rest.y - f.start.y) * (f.start.y > t.rest.y ? u * u : out) + f.arc * 4 * u * (1 - u)
  t.obj.quaternion.slerpQuaternions(f.from, f.to, out)
  t.shadow.material.opacity = 0.21 + 0.3 * u * u
  if (u < 1) return
  if (f.dress) return putOn(t, f.dress)
  settle(t)
  if (f.quiet) {
    if (!t.sizes || !bed.busy) t.give[1] += 1.6
  } else if (f.valid) {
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
    want = t === active || (active && t === motion.dress) ? 0.55 : near,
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
 const b=drag?.box
 if(b?.state==='sealed'){b.cut=0;poseBox(b)}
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
  if (!active || hangs(motion.zone)) return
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
  // Close to a pack every swipe tears it, wherever it starts.
  if (closePack) {
    drag.torn = closePack.torn
    drag.tear = closePack.sealed ? closePack : null
  }
  // The same for the tape of a box. A tap still does what it always does.
  else if (closeBox?.state === 'sealed' && !active) {
    drag.box = closeBox
    drag.tap = grip.clone()
  }
  // A tap on a flat pack or a lamp that stands somewhere does something else than picking it up.
  else if (target?.obj && !active && (canTear(target) || (target === lamp && isHome(lamp)))) drag.tap = grip.clone()
  else if (target?.obj && !active) select(target, x, y)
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
    // While a pack is being torn nothing needs a name or a glow.
    const t = closePack ? null : hit(x, y)
    hovered = t?.obj ? t : null
    hover.hidden = !t
    if (t) {
      hover.textContent =
        t.root?(closeBox===t?'Cut tape':'Open box'):
        t===lamp&&isHome(t)?(isEvening?'Turn lamp off':'Turn lamp on'):
        t.sealed&&canTear(t)?'Tear open':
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
  if (drag.tear) {
    if (drag.tear.sealed) tearBy(drag.tear, dx, dy)
    return
  }
  if (closePack) return
  if (drag.box) {
    const b = drag.box
    if (b.state !== 'sealed') return
    b.cut = Math.min(0.99, Math.abs(dx) / Math.min(innerWidth * 0.32, innerHeight * 0.46))
    b.direction = Math.sign(dx)
    poseBox(b)
    if (b.cut > 0.87) cutTape(b)
    return
  }
  if (drag.tap) {
    grip.copy(drag.tap)
    drag.tap = null
    select(drag.target, drag.x, drag.y)
  }
  if (drag.target?.root) return
  if (drag.target?.obj) {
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
  const { target, moved, prior, tap, box } = drag
  drag = null
  if (closePack) {
    if (!moved && !target) roomView()
    return
  }
  if (box && moved) {
    if (box.state !== 'sealed') return
    box.cut = 0
    poseBox(box)
    inspectBox(box)
    return
  }
  if (tap && (!box || (target?.obj && (canTear(target) || (target === lamp && isHome(lamp)))))) {
    if (target === lamp) setEvening(!isEvening)
    else if (!roomToGrow(target)) say('Make some room around it first')
    else inspectPack(target)
    return
  }
  if (target?.root) {
    if (!moved) handleBox(target)
  } else if (target?.obj) {
    if (box) {
      grip.copy(tap)
      select(target, e.clientX, e.clientY)
    } else if (moved || prior) {
      if (!moved) motion.lift = 0
      follow(e.clientX, e.clientY)
      drop(motion.zone)
      if (e.pointerType === 'touch' && target.flight) target.flight.touch = true
    }
  } else if (!moved) {
    if(!target&&closeBox)roomView()
    if (openers.has(target)) toggle(openers.get(target))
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
  bed.reset()
  surfaces[0].y = 0.572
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
  if(active?.hung&&e.key.toLowerCase()==='h')quickHang()
  if(['clothes','socks','study','linen'].includes(active?.kind)&&e.key.toLowerCase()==='f')quickStore(DRAWER)
  if (e.key === 'Escape') {
    if(closeBox||closePack)roomView()
    abortGesture()
  }
  if (e.key.toLowerCase() === 'c') $('#view').click()
  if (e.key.toLowerCase() === 't') $('#time').click()
  if (e.key.toLowerCase() === 'm') $('#music').click()
  if (e.key.toLowerCase() === 'r') $('#home').click()
}
const meter = $('#fps'),
  lines = $('#lines')
let puffing = false
let last = 0,
  frames = 0,
  sampleStart = 0,
  moving = false
const euler = new T.Euler(0, 0, 0, 'YXZ')
const samples = new Float32Array(1800)
let total = 0
// The heaviest picture so far: draw calls and triangles. A picture that also redraws the shadows costs about three times as much.
const peak = [0, 0]
window.roomStats = () => ({
  samples: Array.from(samples.slice(0, Math.min(total, samples.length))),
  width: canvas.width,
  height: canvas.height,
  draws: r.info.render.calls,
  triangles: r.info.render.triangles,
  peak,
  stars: items.filter(matched).length,
  positions: items.map((t) => t.obj.position.toArray()),
  placed: items.map((t) => t.slot),
  turns: items.map((t) => t.turn),
  quality: quality.step,
  sizes:items.map(t=>[t.w,t.d]),selected:active?.index, on:items.map(t=>t.on?.index??-1), refused:motion.refused, zone:motion.zone,
  grip:active&&(()=>{const g=held.clone().project(cam);return [(g.x+1)*innerWidth/2,(1-g.y)*innerHeight/2]})(), yaw:items.map(t=>t.obj.rotation.y), tall:items.map(t=>t.tall), loose:items.map(t=>!!t.loose), sealed:items.map(t=>!!t.sealed), worn:items.map(t=>!!t.worn), torn:items.map(t=>t.torn), pack:closePack?.index, dress:motion.dress?.name,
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
// The first time a thing is drawn the graphics card has to prepare it, which can freeze the picture for half a second.
// So everything that starts out hidden is drawn once while the loading screen still covers the room.
function rehearse() {
  const shy = [], far = []
  scene.traverse((o) => {
    if (!o.visible) shy.push(o)
    if (o.frustumCulled) far.push(o)
  })
  for (const o of shy) o.visible = true
  for (const o of far) o.frustumCulled = false
  draw(lines.checked, quality.corners)
  for (const o of shy) o.visible = false
  for (const o of far) o.frustumCulled = true
  r.shadowMap.needsUpdate = true
}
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
  // Nobody can see the basket behind its closed door, so it is not drawn then.
  basket.visible = rightDoor.rotation.y !== 0 || basket.position.z !== tray.shut
  if (moving && !opens) r.shadowMap.needsUpdate = true
  moving = opens
  if (!reduced&&study[0].slot>=0) fan.rotateZ(-dt * 2.83)
  destQ.setFromEuler(euler.set(base.x + pitch, base.y + yaw, 0))
  // Squarer screens, like most tablets, see more from top to bottom, so the bed and the last box still fit
  // from side to side. Pinching still zooms from there.
  const fov = Math.min(76, desiredFov * Math.max(1, Math.min(1.565, 1.62 / cam.aspect)))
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
  tickPack(t, dt)
  const lively = tickToys(dt, changed) | puffs.tick(dt, canvas.height) | bed.tick(dt) | tickLamp(dt)
  // Shadows are only worked out again once the pillow or the cover lies still.
  if (bed.busy) puffing = true
  else if (puffing) {
    puffing = false
    for (const o of bed.items) {
      if (o.puffing && o !== active) castShadows(o, true)
      o.puffing = false
    }
    r.shadowMap.needsUpdate = true
  }
  const busy = lively || changed || moving || active || drag || opening || closePack || mood.dusk.value !== +isEvening || r.shadowMap.needsUpdate ||
    items.some((i) => i.transforming) || (!reduced && study[0].slot >= 0) || t >= openAt
  if (busy) wake()
  if (t < awakeUntil) {
    if (loading.isConnected) rehearse()
    r.info.reset()
    draw(lines.checked, quality.corners)
    if (!loading.isConnected) {
      peak[0] = Math.max(peak[0], r.info.render.calls)
      peak[1] = Math.max(peak[1], r.info.render.triangles)
    }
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
