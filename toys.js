import { group, ball, box, cyl, shade, batch, model, PI } from './mesh.js'
export function toys(scene) {
  const vanilla = 0xffeed6,
    eye = 0x492e31,
    red = 0xeb5848,
    gold = 0xffc232
  const bunny = group(scene),
    duck = group(scene),
    book = group(scene),
    bus = group(scene),
    clock = group(scene)
  model(bunny, 'bunny')
  model(book, 'diary')
  model(clock, 'clock')
  ball(duck, gold, 0, 0.076, 0, 0.092, 0.078, 0.112)
  ball(duck, gold, 0, 0.167, 0.058, 0.082, 0.081, 0.079)
  ball(duck, gold, 0, 0.104, -0.089, 0.035, 0.048, 0.048).rotation.x = -0.5
  for (let k of [-1, 1]) {
    ball(duck, eye, k * 0.04, 0.177, 0.124, 0.008, 0.01, 0.007)
    ball(duck, 0xffaf21, k * 0.085, 0.086, 0, 0.025, 0.04, 0.071)
  }
  ball(duck, 0xff7621, 0, 0.149, 0.141, 0.051, 0.017, 0.043)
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
  return [bunny, duck, book, bus, clock].map((obj, i) => {
    batch(obj)
    const shadow = shade(obj, 0, 0.003, 0, 0.49, 0.383, 0.48)
    return { obj, shadow, name: ['Bunny', 'Duck', 'Diary', 'Toy bus', 'Clock'][i], slot: -1 }
  })
}
