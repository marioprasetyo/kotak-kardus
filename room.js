import { pillow } from './fabric.js'
import * as T from 'three'
import { group, PI, box, wood, ball, cyl, rod, ring, cloth, label, shade, batch } from './mesh.js'
import { rand, pick, mat, batik, bloom, calendar, sky, cane } from './art.js'
const cream = 0xfff1d0,
  oak = 0xd49665,
  honey = 0xf3bc84,
  dark = 0x865037,
  red = 0xcc4033,
  green = 0x72b998,
  brass = 0xe79e46,
  ink = 0x442934
export function makeRoom(scene) {
  const room = group(scene),
    door = group(scene, 0.81, 0, 0.713),
    rightDoor = group(scene,2.561,0,.713),
    drawer = group(scene, 1.68, 0.405, 0.696),
    study = [], fanBase=group(scene), fan = group(fanBase, 0,.274,0)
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
  wood(room, 0x73a48b, 0, 0.88, 0.03, 5.6, 0.041, 0.04)
  wood(room, dark, 0, 0.054, 0.03, 5.6, 0.108, 0.06)
  wood(room, oak, 0, 2.99, 0.04, 5.6, 0.18, 0.12)

  const vista = new T.Mesh(new T.PlaneGeometry(8, 4), new T.MeshBasicMaterial({ map: sky }))
  vista.position.set(-0.58, 2.03, -2.45)
  scene.add(vista)
  for (let x of [-1.51, -0.46, 0.59]) wood(room, green, x, 1.76, 0.03, 0.068, 1.69, 0.148)
  for (let y of [0.969, 2.57, 2.244]) wood(room, green, -0.46, y, 0.03, 2.18, 0.064, 0.15)
  wood(room, 0x92c6a7, -0.46, 0.949, 0.073, 2.32, 0.07, 0.255)
  for (let i = 0; i < 6; i++) {
    let x = -1.356 + i * 0.36
    box(room, 0x76b098, x, 2.39, 0, 0.17, 0.17, 0.045).rotation.z = PI / 4
  }
  rod(room, dark, 0.021, [-1.82, 2.708, 0.2], [0.9, 2.708, 0.2])
  for (let k of [-1, 1]) {
    ball(room, oak, -0.46 + k * 1.38, 2.708, 0.2, 0.057, 0.052, 0.052)
    const edge = k > 0 ? 0.417 : -1.545
    for (let i = -2; i <= 2; i++)
      ring(room, brass, edge + i * 0.086, 2.692, 0.2, 0.038, 0.007, 12).rotation.y = PI / 2
    const width = (t) => 0.443 + 0.096 * t - 0.32 * Math.exp(-(((t - 0.65) * 5.3) ** 2))
    cloth(room, 0xffac92, 45, 24, (u, t) => [
      edge + (u - 0.5) * width(t) + k * 0.07 * Math.sin(PI * t),
      2.69 - 1.665 * t + 0.024 * Math.cos(u * 31.4) * t ** 8,
      0.232 + (0.024 + width(t) * 0.047) * Math.cos(u * 31.4) + 0.056 * Math.sin(t * 4.85),
    ])
    ball(room, 0xffd393, edge + k * 0.064, 1.547, 0.232, 0.115, 0.047, 0.064)
  }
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
  // Bed frame, mattress, tucked batik cover and piping
  for (let z of [-1.01, 1.01]) {
    for (let x of [-0.584, 0.584]) {
      wood(bed, oak, x, 0.46, z, 0.085, 0.91, 0.085, 0.018)
      ball(bed, honey, x, 0.936, z, 0.059, 0.061, 0.059)
    }
    wood(bed, honey, 0, 0.37, z, 1.14, 0.271, 0.06, 0.022)
    wood(bed, oak, 0, 0.377, z + 0.034, 1.046, 0.187, 0.024, 0.012)
    wood(bed, 0xf9c797, 0, 0.377, z + 0.046, 1.009, 0.153, 0.022, 0.011)
    for (let x of [-0.584, 0.584]) for (let y of [0.799, 0.872]) cyl(bed, 0xb8794e, x, y, z, 0.052, 0.023)
    if (z < 0) {
      wood(bed, oak, 0, 0.837, z, 1.2, 0.08, 0.062)
      for (let i = -5; i <= 5; i++) wood(bed, honey, i * 0.099, 0.634, z, 0.057, 0.36, 0.034)
    }
  }
  wood(bed, oak, 0, 0.29, 0, 1.21, 0.18, 2.03)
  box(bed, cream, 0, 0.46, 0, 1.18, 0.22, 1.976, 0.089)
  pillow(bed)
  const sheet = (u, t) => {
    const a = (u - 0.5) * 1.62,
      side = Math.max(0, Math.abs(a) - 0.515),
      f = Math.min(PI * 0.5, side * 15)
    return [
      Math.sign(a) *
        (Math.min(0.515, Math.abs(a)) +
          0.138 * Math.sin(f) +
          0.022 * Math.sin(t * 19) +
          0.01 * Math.sin(t * 33)),
      0.595 -
        0.101 * (1 - Math.cos(f)) -
        Math.max(0, side - 0.106) +
        0.009 * Math.sin(u * 31 + t * 6) +
        0.009 * Math.cos(14 * u - 6 * t) +
        0.017 * Math.sin(u * 28) * Math.exp(-t * 9),
      -0.443 + t * 1.425 + 0.031 * Math.cos(u * 13),
    ]
  }
  cloth(bed, 0xffffff, 56, 28, sheet, batik)
  cloth(bed, 0xb3c9de, 56, 5, (u, t) => {
    let p = sheet(u, t * 0.105)
    p[1] += 0.021 + 0.007 * Math.sin(t * PI)
    p[0] *= 1.017
    return p
  })
  cloth(bed, cream, 56, 3, (u, t) => {
    let p = sheet(u, 0.094 + t * 0.009)
    p[1] += 0.034
    p[0] *= 1.028
    return p
  })
  const bolster = group(bed, -0.348, 0.701, -0.1)
  bolster.rotation.y = -0.16
  cyl(bolster, cream, 0, 0, 0, 0.108, 0.7).rotation.x = PI / 2
  for (let z of [-0.311, 0.311]) ring(bolster, 0x7da7be, 0, 0, z, 0.109, 0.009)
  for (let z of [-0.359, 0.359]) {
    ball(bolster, cream, 0, 0, z, 0.109, 0.109, 0.045)
    ring(bolster, 0xd07952, 0, 0, z, 0.107, 0.006)
  }
  shade(room, -1.92, 0.003, 1.3, 2.14, 3.4, 0.52)
  shade(bed, 0, 0.57, -0.71, 1.2, 0.73)
  // A paper kite, its knotted tail and a satchel.
  const kite = group(room, -2.18, 2.056, 0.084)
  kite.rotation.z = -0.27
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
  const bag = group(scene,0,0,0)
  const satchel=group(scene);satchel.add(bag);bag.position.y=.175;bag.scale.setScalar(.87)
  ring(bag, dark, 0, 0.204, 0, 0.081, 0.015)
  box(bag, 0xb72e25, 0, 0, 0, 0.418, 0.345, 0.145, 0.04)
  box(bag, red, 0, 0.071, 0.057, 0.433, 0.192, 0.077, 0.038)
  for (let i of [-0.124, 0.124]) {
    box(bag, dark, i, -0.039, 0.101, 0.047, 0.166, 0.019, 0.006)
    box(bag, brass, i, -0.04, 0.112, 0.063, 0.049, 0.019, 0.005)
  }
  const cal = group(room, -2.746, 1.806, 1.11)
  cal.rotation.y = PI / 2
  label(cal, calendar, 0, 0, 0, 0.47, 0.63)
  wood(cal, oak, 0, 0.318, 0, 0.487, 0.023, 0.023)
  for (let i of [-1, 1]) rod(cal, dark, 0.003, [0.174 * i, 0.319, 0], [0, 0.452, 0])
  // Writing desk
  for (let x of [-1.09, 0.19])
    for (let z of [0.132, 0.612]) {
      cyl(room, oak, x, 0.381, z, 0.047, 0.75, 0.027, 12)
      cyl(room, honey, x, 0.499, z, 0.054, 0.031)
      ball(room, honey, x, 0.566, z, 0.062, 0.06, 0.062)
      shade(room, x, 0.003, z, 0.32, 0.34)
    }
  wood(room, honey, -0.45, 0.759, 0.381, 1.48, 0.067, 0.687, 0.031)
  wood(room, oak, -0.45, 0.723, 0.381, 1.442, 0.028, 0.648, 0.013)
  wood(room, oak, -0.45, 0.676, 0.389, 1.371, 0.117, 0.584)
  for (let x of [-0.793, -0.108]) {
    wood(room, honey, x, 0.663, 0.684, 0.65, 0.109, 0.045)
    wood(room, oak, x, 0.663, 0.707, 0.577, 0.075, 0.014)
    wood(room, 0xf7c48b, x, 0.663, 0.716, 0.56, 0.063, 0.014)
    ball(room, dark, x, 0.663, 0.738, 0.033, 0.032, 0.014)
    ball(room, brass, x, 0.663, 0.756, 0.027, 0.027, 0.026)
  }
  const stool = group(room, -0.499, 0, 0.93)
  stool.rotation.y = 0.15
  for (let x of [-0.156, 0.156])
    for (let z of [-0.144, 0.144]) rod(stool, oak, 0.029, [x, 0, z], [x * 0.8, 0.428, z * 0.8])
  cyl(stool, oak, 0, 0.423, 0, 0.231, 0.056, 0.21, 36)
  ball(stool, 0x91bba3, 0, 0.456, 0, 0.231, 0.054, 0.231, 32)
  ring(stool, cream, 0, 0.46, 0, 0.231, 0.005).rotation.x = PI / 2
  shade(stool, 0, 0.003, 0, 0.784, 0.784)
  shade(room, -0.46, 0.002, 0.28, 2.48, 1.68)
  // Fan with wire guard
  const body = group(fanBase,0,.274,0)
  
  cyl(body, green, 0, -0.254, 0, 0.119, 0.042, 0.149)
  cyl(body, 0x97ceaf, 0, -0.148, 0, 0.027, 0.176, 0.043)
  cyl(body, green, 0, 0, -0.069, 0.069, 0.147).rotation.x = PI / 2
  for (let j = 0; j < 4; j++) {
    const blade = group(fan)
    blade.rotation.z = j * PI * 0.5
    ball(blade, 0x8ad1b6, 0, 0.089, 0, 0.046, 0.088, 0.01).rotation.z = 0.41
  }
  for (let j = 0; j < 4; j++)
    ring(body, j ? cream : green, 0, 0, 0.042 + j * 0.009, 0.188 - 0.041 * j, 0.004)
  for (let j = 0; j < 24; j++)
    rod(
      body,
      cream,
      0.0033,
      [0, 0, 0.08],
      [0.187 * Math.cos((PI * j) / 12), 0.187 * Math.sin((PI * j) / 12), 0.042],
      6,
    )
  ball(body, green, 0, 0, 0.082, 0.044, 0.044, 0.019)
  const books=group(scene), stack=group(books,.067,-.791,-.282), cup=group(scene),pencils=group(cup,-.172,-.794,-.533)
  let x = -0.248
  for (let i = 0; i < 7; i++) {
    const color = [red, cream, 0x5b89b0, 0xfab148, 0x789588, 0xc17860, cream][i],
      h = 0.196 + 0.083 * rand()
    box(stack, color, x, 0.791 + h / 2, 0.28, 0.051, h, 0.174, 0.004)
    for (let y of [0.83, 0.842, 0.784 + h - 0.044]) box(stack, cream, x, y, 0.368, 0.046, 0.005, 0.003)
    x += 0.053
  }
  cyl(pencils, 0xffc26a, 0.172, 0.86, 0.533, 0.056, 0.133, 0.05)
  for (let i = 0; i < 9; i++)
    rod(
      pencils,
      pick([red, cream, ink, green, oak]),
      0.006,
      [0.17, 0.818, 0.53],
      [0.169 + rand() * 0.12 - 0.06, 0.996 + rand() * 0.062, 0.49 + rand() * 0.088],
    )

  for (let i = 0; i < 8; i++) {
    let a = PI * i * 0.25
    ball(
      pencils,
      cream,
      0.172 + 0.016 * Math.cos(a),
      0.86 + 0.016 * Math.sin(a),
      0.586,
      0.009,
      0.01,
      0.004,
      9,
    )
  }
  ball(pencils, 0xb25e34, 0.172, 0.86, 0.589, 0.01, 0.01, 0.005)


  batch(body)
  batch(fan)
  for(const [obj,name,size] of [
    [fanBase,'Desk fan',[.196,.149,.207,28]],
    [satchel,'School bag',[.196,.083,.183,34]],
    [books,'Schoolbooks',[.19,.095,.126,31]],
    [cup,'Pencils',[.06,.06,.11,37]],
  ]){
   if(obj!==fanBase)batch(obj)
   study.push({obj,name,kind:'study',size,boxId:3,slot:-1,shadow:shade(scene,0,0,0,.5,.4)})
  }
  // Wardrobe with an opening woven door, hanging uniforms and shelves
  const frame = 0xffe4be,
    trim = 0xffeabe
  for (let x of [0.851, 2.52]) for (let z of [0.17, 0.6]) wood(room, oak, x, 0.092, z, 0.092, 0.18, 0.092)
  wood(room, 0xdbad87, 1.68, 1.21, 0.084, 1.819, 2.18, 0.065)
  for (let x of [0.788, 1.913, 2.568]) wood(room, frame, x, 1.213, 0.378, 0.057, 2.192, 0.617)
  for (let y of [0.132, 0.31, 0.535, 2.299]) wood(room, frame, 1.68, y, 0.376, 1.835, 0.052, 0.64)
  wood(room, trim, 1.68, 2.34, 0.376, 1.896, 0.056, 0.72, 0.016)
  for (let y of [0.956, 1.409, 1.853]) wood(room, trim, 2.236, y, 0.378, 0.612, 0.04, 0.616)
  function wovenDoor(panel,width,sign) {
    const weave=cane.clone()
    weave.repeat.x *= width/1.09
    weave.needsUpdate=true
    for (const x of [.02,width-.035]) wood(panel,frame,x*sign,1.422,0,.07,1.68,.056)
    for (const y of [.62,2.229,1.352])wood(panel,frame,width*.5*sign,y,0,width,.075,.057)
    box(panel,0xffefd1,width*.5*sign,1.42,0,width-.074,1.573,.02,0,weave)
    for(const y of [.766,2.12])cyl(panel,brass,0,y,0,.019,.107)
    ball(panel,brass,(width-.042)*sign,1.31,.052,.039,.039,.044)
  }
  wovenDoor(door,1.095,1)
  wovenDoor(rightDoor,.64,-1)
  const handle = (p, x, y, z) => {
    for (let q of [-0.106, 0.106]) rod(p, dark, 0.013, [x + q, y, z], [x + q, y, z + 0.051])
    for (let k of [-1, 1]) ball(p, brass, x + k * 0.106, y, z + 0.005, 0.026, 0.026, 0.011)
    for (let i = 0; i < 10; i++) {
      const pt = (t) => [x + 0.213 * (t - 0.5), y - 0.038 * Math.sin(PI * t), z + 0.051]
      rod(p, brass, 0.012, pt(i * 0.1), pt((i + 1) * 0.1))
      ball(p, brass, ...pt(i * 0.1), 0.012, 0.012, 0.012, 8)
    }
  }
  wood(room, oak, 1.68, 0.232, 0.697, 1.76, 0.144, 0.057)
  wood(drawer, frame, 0, 0.014, 0, 1.758, 0.182, 0.064, 0.021)
  wood(drawer, oak, 0, 0.014, 0.032, 1.664, 0.129, 0.013, 0.006)
  wood(drawer, trim, 0, 0.014, 0.041, 1.641, 0.109, 0.016)
  wood(drawer, oak, 0, -0.051, -0.29, 1.72, 0.034, 0.54)
  for (let x of [-0.834, 0.834]) wood(drawer, oak, x, 0.027, -0.29, 0.028, 0.145, 0.52)
  for (let x of [-0.464, 0.464]) {
    handle(drawer, x, 0, 0.032)
    handle(room, x + 1.68, 0.232, 0.726)
  }
  wood(drawer,oak,0,.012,-.553,1.64,.124,.021)
  shade(room, 1.67, 0.002, 0.449, 3.2, 1.64, 0.55)
  rod(room, oak, 0.019, [0.8, 2.112, 0.37], [1.91, 2.112, 0.37])
  function basket(x, y, z, w, h, d) {
    box(room, 0xffefdc, x, y + h / 2, z, w, h, d, 0.018, cane)
    for (let b of [0, h]) wood(room, honey, x, y + b, z, w + 0.018, 0.034, d + 0.016)
    box(room, dark, x, y + h * 0.64, z + d * 0.51, 0.131, 0.038, 0.009, 0.004)
  }
  basket(2.249, 1.886, 0.387, 0.485, 0.253, 0.449)

  box(room, 0xffffff, 0.06, 0.006, 1.925, 2.027, 0.009, 1.53, 0, mat)
  for (const part of [room,drawer,door,rightDoor]) batch(part)
  return {fan,drawer,door,rightDoor,study}
}
