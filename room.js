import * as T from 'three'
import { group, PI, box, wood, ball, cyl, rod, ring, cloth, label, shade, batch, model, mood, LAMP } from './mesh.js'
import { makeBook } from './books.js'
import { rand, pick, mat, batik, bloom, calendar, sky, cane } from './art.js'
const cream = 0xfff1d0,
  oak = 0xd49665,
  honey = 0xf3bc84,
  dark = 0x865037,
  red = 0xcc4033,
  green = 0x72b998,
  brass = 0xe79e46,
  ink = 0x442934
// The painted view turns to dusk: a peach horizon, violet above, a moon and a few stars.
function duskSky(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.dusk = mood.dusk
    shader.fragmentShader =
      'uniform float dusk;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        if(dusk>0.){
          vec3 c=diffuseColor.rgb;
          float bright=max(c.r,max(c.g,c.b)),h=vMapUv.y;
          float open=smoothstep(.66,.82,bright)*smoothstep(.34,.39,h);
          vec3 air=mix(vec3(.92,.47,.37),vec3(.20,.19,.44),smoothstep(.38,.74,h));
          vec2 m=(vMapUv-vec2(.553,.532))*vec2(2.,1.);
          float r=length(m);
          air+=vec3(1.,.86,.62)*(smoothstep(.0235,.0215,r)+.16*exp(-r*22.));
          vec2 cell=floor(vMapUv*vec2(120.,60.)),f=fract(vMapUv*vec2(120.,60.))-.5;
          float dice=fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5);
          air+=step(.955,dice)*smoothstep(.13,.02,length(f))*smoothstep(.46,.62,h)*.7;
          vec3 land=c*vec3(.30,.27,.46)+vec3(.045,.022,.05);
          diffuseColor.rgb=mix(c,mix(land,air,open),dusk);
        }`,
      )
  }
  return material
}
export function makeRoom(scene) {
  const room = group(scene),
    door = group(scene, 0.81, 0, 0.713),
    rightDoor = group(scene,2.561,0,.713),
    drawer = group(scene, 1.68, 0.405, 0.696),
    drawerLow = group(scene, 1.68, 0.221, 0.696),
    basket = group(scene, 2.24, 0.562, 0.392),
    deskDrawers = [-0.748, -0.152].map((x) => group(scene, x, 0.678, 0.645)),
    study = [], fanBase=group(scene), fan = group(fanBase, 0, 0.274, 0)
  const bed = group(room, -1.96, 0, 1.33)
  const floor = 0xefe0c6
  box(room, 0xb29e82, 0, -0.055, 2.5, 5.6, 0.08, 5.2)
  for (let i = -6; i < 6; i++)
    for (let j = 0; j < 11; j++)
      box(
        room,
        pick([floor, 0xf6e8d2, 0xf5e4c9]),
        i * 0.48 + 0.24,
        -0.014,
        j * 0.48 + 0.24,
        0.473,
        0.028,
        0.473,
        0.004,
        null,
        'tile',
      )
  // Walls frame a genuine opening. Daylight enters through the mullions.
  for (let [x, y, w, h] of [
    [-2.15, 1.7, 1.3, 3.4],
    [1.69, 1.7, 2.22, 3.4],
    [-0.46, 0.483, 2.08, 0.966],
    [-0.46, 2.98, 2.08, 0.84],
  ])
    box(room, 0xfff2d8, x, y, -0.066, w, h, 0.132)
  for (let k of [-1, 1]) {
    box(room, 0xfff2d8, k * 2.86, 1.7, 2.5, 0.12, 3.4, 5)
    box(room, 0xaac7af, k * 2.79, 0.44, 2.5, 0.03, 0.88, 5)
    wood(room, 0x73a48b, k * 2.77, 0.88, 2.5, 0.05, 0.041, 5)
    wood(room, dark, k * 2.77, 0.054, 2.5, 0.07, 0.108, 5)
    wood(room, oak, k * 2.75, 2.99, 2.5, 0.12, 0.18, 5)
  }
  box(room, 0xaac7af, 0, 0.44, 0.012, 5.6, 0.88, 0.025)
  // The ceiling shows on upright phones. It throws no shadow, so the room keeps its daylight.
  const ceiling = box(scene, 0xfff6e2, 0, 3.42, 2.5, 5.72, 0.04, 5.1)
  ceiling.castShadow = ceiling.receiveShadow = false
  // Nothing you can see: it only stops the sun from slipping in over the top of the back wall.
  const eaves = new T.Mesh(new T.BoxGeometry(12, 5, 0.1), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }))
  eaves.position.set(0, 5.85, -0.07)
  eaves.castShadow = true
  scene.add(eaves)
  wood(room, 0x73a48b, 0, 0.88, 0.03, 5.6, 0.041, 0.04)
  wood(room, dark, 0, 0.054, 0.03, 5.6, 0.108, 0.06)
  wood(room, oak, 0, 2.99, 0.04, 5.6, 0.18, 0.12)

  const vista = new T.Mesh(new T.PlaneGeometry(8, 4), duskSky(new T.MeshBasicMaterial({ map: sky })))
  vista.position.set(-0.58, 2.03, -2.45)
  scene.add(vista)
  for (let x of [-1.51, -0.46, 0.59]) wood(room, green, x, 1.76, 0.03, 0.068, 1.69, 0.148)
  for (let y of [0.969, 2.57, 2.244]) wood(room, green, -0.46, y, 0.03, 2.18, 0.064, 0.15)
  wood(room, 0x92c6a7, -0.46, 0.949, 0.073, 2.32, 0.07, 0.255)
  for (let i = 0; i < 6; i++) {
    let x = -1.356 + i * 0.36
    box(room, 0x76b098, x, 2.39, 0, 0.17, 0.17, 0.045).rotation.z = PI / 4
  }
  model(room, 'curtains')
  // Two broad leaves outside the window frame the view.
  for (let k of [-1, 1])
    for (let j = 0; j < 7; j++) {
      const x = -0.5 + 1.4 * k,
        tx = rand() * 0.79 + 0.19,
        y = 1 + rand() * 1.55
      cloth(room, pick([0x83b350, 0x6c9d43, 0xa6c758]), 6, 16, (u, t) => [
        x - k * tx * t,
        0.4 + y * t + 0.4 * Math.sin(t * PI) + (u - 0.5) * 0.41 * Math.sin(PI * t),
        -0.77 + j * 0.055 + 0.06 * Math.sin(u * PI),
      ])
    }
  model(bed, 'bed')
  model(bed, 'blanket')
  shade(room, -1.92, 0.003, 1.3, 2.14, 3.4, 0.52)
  // A paper kite with its tail, hung on the right wall across from the calendar.
  const kite = group(room, 2.735, 1.93, 1.14)
  kite.rotation.set(0, -PI / 2, -0.2, 'YXZ')
  for (let i = 0; i < 4; i++) {
    let a = [
        [0, 0.412],
        [0.355, 0],
        [0, -0.486],
        [-0.355, 0],
      ],
      b = a[i],
      e = a[(i + 1) % 4]
    cloth(kite, [0xffbf49, 0xe56552, 0x4c92b5, 0x82ae75][i], 1, 1, (u, t) => [
      (b[0] * u + e[0] * (1 - u)) * t,
      (b[1] * u + e[1] * (1 - u)) * t,
      0,
    ])
  }
  rod(kite, cream, 0.009, [0, -0.49, 0.014], [0, 0.42, 0.014])
  rod(kite, cream, 0.008, [-0.36, 0, 0.014], [0.36, 0, 0.014])
  for (let i = 0; i < 3; i++)
    cloth(kite, [red, 0xffaf38, green][i], 1, 20, (u, t) => [
      (u - 0.5) * 0.029 + (i - 1) * t * 0.16 + 0.052 * Math.sin(t * 8),
      -0.47 - t * (0.49 + i * 0.066),
      0.013,
    ])
  const satchel = group(scene)
  model(satchel, 'satchel')
  const cal = group(room, -2.746, 1.806, 1.11)
  cal.rotation.y = PI / 2
  label(cal, calendar, 0, 0, 0, 0.47, 0.63)
  wood(cal, oak, 0, 0.318, 0, 0.487, 0.023, 0.023)
  for (let i of [-1, 1]) rod(cal, dark, 0.003, [0.174 * i, 0.319, 0], [0, 0.452, 0])
  // Writing desk, with a lamp that lights the evening.
  model(room, 'desk', -0.45, 0, 0.381)
  for (let x of [-1.09, 0.19]) for (let z of [0.132, 0.612]) shade(room, x, 0.003, z, 0.32, 0.34)
  const lamp = group(scene, LAMP[0], 0.7935, LAMP[2])
  model(lamp, 'lamp')
  model(lamp, 'lampShade')
  batch(lamp)
  shade(lamp, 0, 0.004, 0, 0.36, 0.32, 0.5)
  const stool = group(room, -0.499, 0, 0.93)
  stool.rotation.y = 0.15
  model(stool, 'stool')
  shade(stool, 0, 0.003, 0, 0.784, 0.784)
  shade(room, -0.46, 0.002, 0.28, 2.48, 1.68)
  model(fanBase, 'fan')
  model(fan, 'fanBlades')
  const cup = group(scene)
  model(cup, 'cup')
  batch(fan)
  const addStudy = (obj, name, more) => study.push({ obj, name, kind: 'study', boxId: 3, slot: -1, shadow: shade(scene, 0, 0, 0, .5, .4), ...more })
  const addBook = (name, i) => {
    const obj = group(scene),
      book = makeBook(obj, 'book' + i)
    addStudy(obj, name, { book, size: [book.flat[0], book.flat[1], book.flat[2] / 2, 31] })
  }
  for (const m of fanBase.children) if (m.isMesh) m.castShadow = m.receiveShadow = true
  batch(satchel)
  batch(cup)
  addStudy(fanBase, 'Desk fan', { size: [.196, .149, .207, 28] })
  addStudy(satchel, 'School bag', { size: [.185, .084, .183, 34] })
  addBook('Fairy tales', 0)
  addStudy(cup, 'Pencils', { size: [.06, .06, .11, 37] })
  ;['Songbook', 'Atlas', 'Math book', 'Nature book', 'Puzzle book', 'Dictionary'].forEach((name, i) => addBook(name, i + 1))
  // Wardrobe. The doors and drawer are separate so they can move. Their woven panels are drawn
  // here as a repeating picture, which stays sharp up close.
  model(room, 'wardrobe')
  for (const [panel, name, width, sign] of [[door, 'doorLeft', 1.095, 1], [rightDoor, 'doorRight', 0.64, -1]]) {
    model(panel, name)
    const across = (width - 0.12) / 0.046
    for (const [y, h] of [[0.99, 0.66], [1.788, 0.806]]) {
      const weave = box(panel, 0xffffff, (width / 2 - 0.007) * sign, y, 0, width - 0.12, h, 0.012, 0, cane),
        uv = weave.geometry.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * across, uv.getY(i) * h / 0.046)
    }
  }
  model(drawer, 'drawer')
  model(drawerLow, 'drawerLow')
  model(basket, 'basket')
  for (const d of deskDrawers) model(d, 'deskDrawer')
  model(room, 'bookcase')
  shade(room, 1.67, 0.002, 0.449, 3.2, 1.64, 0.55)
  box(room, 0xffffff, 0.06, 0.006, 1.925, 2.027, 0.009, 1.53, 0, mat)
  for (const part of [room,drawer,drawerLow,basket,...deskDrawers,door,rightDoor]) batch(part)
  return {fan,drawer,drawerLow,basket,deskDrawers,door,rightDoor,study,lamp,vista}
}
