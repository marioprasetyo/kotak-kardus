import { group, ball, ring, box, cyl, rod, shade, batch, label, PI } from './mesh.js'
import { bloom } from './art.js'
export function toys(scene) {
  const vanilla = 0xffeed6,
    pink = 0xffaea2,
    eye = 0x492e31,
    red = 0xeb5848,
    gold = 0xffc232
  const bunny = group(scene),
    duck = group(scene),
    book = group(scene),
    bus = group(scene),
    clock = group(scene)
  const head = group(bunny, 0, 0.274, 0.01)
  head.rotation.z = -0.12
  ball(bunny, vanilla, 0, 0.133, 0, 0.106, 0.131, 0.092, 24)
  ball(head, vanilla, 0, 0, 0, 0.129, 0.116, 0.104, 24)
  for (let k of [-1, 1]) {
    ball(bunny, vanilla, 0.085 * k, 0.052, 0.066, 0.058, 0.052, 0.071)
    ball(bunny, vanilla, 0.091 * k, 0.144, 0.049, 0.043, 0.08, 0.039).rotation.z = k * 0.459
    ball(head, eye, 0.05 * k, 0.003, 0.096, 0.011, 0.014, 0.008)
    ball(head, 0xffffff, 0.05 * k - 0.003, 0.009, 0.103, 0.0038, 0.004, 0.002, 8)
    ball(head, pink, 0.077 * k, -0.021, 0.08, 0.02, 0.011, 0.005).rotation.y = k * 0.6
    ball(head, vanilla, 0.016 * k, -0.022, 0.1, 0.023, 0.018, 0.01)
    ball(bunny, red, k * 0.035, 0.183, 0.09, 0.036, 0.027, 0.018).rotation.z = k * 0.29
    const ear = group(head, k * 0.053, 0.074, -0.007)
    ear.rotation.z = k === 1 ? -1.05 : 0.255
    ball(ear, vanilla, 0, 0.068, 0, 0.039, 0.109, 0.034)
    ball(ear, pink, 0, 0.08, 0.025, 0.023, 0.076, 0.009)
    if (k === 1) ball(ear, vanilla, 0.029, 0.152, 0, 0.072, 0.038, 0.034).rotation.z = 0.38
  }
  ball(head, 0xa45c4e, 0, -0.012, 0.112, 0.012, 0.008, 0.005)
  ball(bunny, 0xc83938, 0, 0.18, 0.114, 0.019, 0.02, 0.014)
  ball(duck, gold, 0, 0.076, 0, 0.092, 0.078, 0.112)
  ball(duck, gold, 0, 0.167, 0.058, 0.082, 0.081, 0.079)
  ball(duck, gold, 0, 0.104, -0.089, 0.035, 0.048, 0.048).rotation.x = -0.5
  for (let k of [-1, 1]) {
    ball(duck, eye, k * 0.04, 0.177, 0.124, 0.008, 0.01, 0.007)
    ball(duck, 0xffaf21, k * 0.085, 0.086, 0, 0.025, 0.04, 0.071)
  }
  ball(duck, 0xff7621, 0, 0.149, 0.141, 0.051, 0.017, 0.043)
  box(book, vanilla, 0, 0.019, 0, 0.204, 0.032, 0.265, 0.005)
  for (let y of [0.005, 0.038]) box(book, 0x559b8c, 0, y, 0, 0.216, 0.008, 0.276, 0.003)
  box(book, 0x37675a, -0.104, 0.021, 0, 0.015, 0.04, 0.276, 0.006)
  label(book, bloom, 0, 0.043, 0, 0.153, 0.179).rotation.x = -PI / 2
  box(bus, red, 0, 0.079, 0, 0.285, 0.087, 0.119, 0.02)
  box(bus, 0x86c0ca, 0, 0.145, 0, 0.26, 0.076, 0.106, 0.02)
  box(bus, vanilla, 0, 0.177, 0, 0.278, 0.023, 0.121, 0.01)
  for (let k of [-1, 1]) {
    for (let x of [-0.08, 0, 0.08]) box(bus, red, x, 0.136, k * 0.053, 0.013, 0.067, 0.006)
    for (let x of [-0.09, 0.09]) {
      cyl(bus, eye, x, 0.036, k * 0.064, 0.036, 0.02).rotation.x = PI / 2
      cyl(bus, vanilla, x, 0.036, k * 0.075, 0.018, 0.005).rotation.x = PI / 2
    }
    ball(bus, gold, 0.139, 0.079, k * 0.034, 0.009, 0.015, 0.014)
  }
  cyl(clock, 0x65a8ae, 0, 0.128, 0, 0.107, 0.077).rotation.x = PI / 2
  cyl(clock, vanilla, 0, 0.128, 0.041, 0.096, 0.008).rotation.x = PI / 2
  ring(clock, 0xe9a74d, 0, 0.128, 0.048, 0.095, 0.006)
  for (let k of [-1, 1]) {
    ball(clock, 0x62b7ba, k * 0.08, 0.226, 0, 0.051, 0.03, 0.038).rotation.z = -k * 0.58
    rod(clock, eye, 0.008, [k * 0.05, 0.053, 0], [k * 0.072, 0, 0])
    rod(clock, eye, 0.006, [0, 0.128, 0.048], [k * 0.05, 0.168 - k * 0.017, 0.048])
  }
  for (let i = 0; i < 12; i++)
    ball(
      clock,
      eye,
      0.078 * Math.cos((i * PI) / 6),
      0.128 + 0.078 * Math.sin((i * PI) / 6),
      0.049,
      0.005,
      0.005,
      0.004,
      8,
    )
  return [bunny, duck, book, bus, clock].map((obj, i) => {
    batch(obj)
    const shadow = shade(obj, 0, 0.003, 0, 0.49, 0.383, 0.48)
    return { obj, shadow, name: ['Bunny', 'Duck', 'Diary', 'Toy bus', 'Clock'][i], slot: -1 }
  })
}
