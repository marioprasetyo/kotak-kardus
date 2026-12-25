import { group, ball, cyl, rod, ring, cloth, box, label, shade, PI } from './mesh.js'
import { bloom, paint } from './art.js'
const tau = PI * 2
const { sin, cos, sqrt, pow, abs, max } = Math
const pearl = 0xfff6dd,
  thread = 0xffdec6,
  gold = 0xd8984a
const cosPow = (a, n) => Math.sign(cos(a)) * pow(abs(cos(a)), n)
const flower = paint(
  256,
  192,
  (g, r, o, l) => {
    r(0, 0, 256, 192, '#fff3cf')
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const x = i * 84 + (j % 2) * 42,
          y = j * 64
        for (let k = 0; k < 5; k++)
          o(x + cos((k * tau) / 5) * 10, y + sin((k * tau) / 5) * 10, 7, 7, '#cf838a')
        o(x, y, 5, 5, '#fad275')
        o(x + 20, y + 15, 10, 4, '#96bf9a', -0.64)
      }
  },
  2,
  1,
)
const print = paint(
  512,
  512,
  (g, r, o, l) => {
    r(0, 0, 512, 512, '#fff0d6')
    for (let y = 0; y <= 512; y += 128)
      for (let x = y % 256 ? 64 : 0; x <= 512; x += 128) {
        l([x - 13, y + 30, x, y, x + 26, y - 29], '#7ba896', 2)
        o(x - 14, y + 15, 14, 6, '#73a795', 0.58)
        o(x + 16, y - 19, 11, 5, '#98bd98', -0.8)
        for (let k = 0; k < 5; k++)
          o(x + cos((k * tau) / 5) * 11, y + sin((k * tau) / 5) * 11, 9, 9, '#eb8e87')
        o(x, y, 6, 6, '#f6c04d')
        o(x + 30, y - 31, 7, 7, '#a18ebc')
        o(x + 49, y + 33, 4, 4, '#d7a662')
      }
  },
  2,
  2,
)
const crest = paint(128, 148, (g, r, o, l) => {
  r(0, 0, 128, 148, '#fff4df')
  l([6, 6, 122, 6, 118, 99, 64, 141, 10, 99, 6, 6], '#aa252a', 1, true)
  l([13, 13, 115, 13, 110, 94, 64, 130, 18, 94, 13, 13], '#efbd5d', 4)
  o(64, 52, 10, 19, '#fff09e')
  for (let s of [-1, 1]) l([64, 76, 64 + s * 31, 59, 64 + s * 28, 82, 64, 97], '#fff3c6', 1, true)
})
// Pattern pieces share a continuous silhouette from the shoulder to the sleeve.
export function garment(room, x, z, color, turn, school = false) {
  const p = group(room, x, 1.947, z)
  p.rotation.y = turn
  const floral = color === 0xffcccc,
    amber = color === 0xeab878
  const body = floral ? 0xffffff : color,
    material = floral ? print : null
  const trim = school ? 0xe4d9c8 : floral ? 0xd6736c : amber ? 0xffe4af : 0x44847a
  const hook = group(p)
  hook.rotation.y = -turn + 0.44
  let prev = [0, 0.069, 0]
  for (let j = 0; j <= 16; j++) {
    const a = PI * (-0.5 + j / 12),
      pt = [0.04 * cos(a), 0.148 + 0.041 * sin(a), 0]
    rod(hook, 0xba7c3c, 0.0046, prev, pt, 6)
    prev = pt
  }
  for (const side of [-1, 1]) {
    rod(p, 0xb3703d, 0.012, [0, 0.066, 0], [side * 0.166, -0.018, 0])
  }
  // Sew both sides of the garment together at the silhouette. Spread the folds at the waist.
  const hem = school ? -0.277 : floral ? -0.636 : amber ? -0.402 : -0.458
  const half = school ? 0.131 : floral ? 0.206 : 0.154
  const profile = (u, t, front) => {
    const q = u * 2 - 1,
      a = abs(q)
    const shoulder = 0.06 - 0.091 * a ** 1.4
    const neck = front === 1 ? 0.101 : 0.016
    const top = shoulder - neck * max(0, 1 - (a / 0.366) ** 2) ** 0.67
    const x = q * (0.166 + (half - 0.166) * t ** 1.6 - 0.019 * sin(t * PI)) + 0.006 * t * sin(t * 5) * a
    const y = top + (hem - top) * t + 0.006 * sin(q * 7 + 1) * t ** 3
    const wrinkles =
      0.009 * sin(q * 11 + 1 + t * 1.8) + 0.004 * sin(q * 21 - t * 3) + 0.005 * sin(q * 6 - 0.1)
    const depth = (0.052 + 0.021 * sin(t * PI) + wrinkles * (0.37 + t)) * max(0, 1 - q ** 6) ** 0.48
    return [x, y, front * depth]
  }
  for (let side of [-1, 1]) {
    const panel = cloth(p, body, 42, 18, (u, t) => profile(u, t, side), material)
    const { color: rgb, position: pos } = panel.geometry.attributes
    for (let i = 0; i < rgb.count; i++) {
      let xx = pos.getX(i),
        yy = pos.getY(i)
      const shade =
        side === -1
          ? 0.58
          : 1 - 0.19 * (abs(xx) / half) ** 3 - 0.23 * Math.exp(-(((yy + 0.025) / 0.058) ** 2))
      for (let k = 0; k < 3; k++) rgb.array[i * 3 + k] *= shade
    }
    if (!school)
      cloth(p, trim, 42, 1, (u, t) => {
        let [x, y, z] = profile(u, 0.966 + 0.034 * t, side)
        return [x * 1.003, y, z + side * 0.002]
      })
    // Rounded sleeve heads cross the armhole seam under the shoulder.
    const sleeve = (u, t, add = 0) => {
      const a = tau * u,
        sw = cos(a),
        depth = sin(a)
      const puff = floral ? 0.022 : 0.008
      const width = 0.044 + 0.022 * sin(t * 1.85) + puff * sin(t * PI) + add
      const dist = school ? 0.078 : 0.052
      const length = school ? 0.148 : floral ? 0.136 : 0.208
      return [
        side * (0.112 + dist * t + 0.016 * sin(t * PI) + sw * width * 0.89),
        0.001 - t * length + sw * width * 0.42 - 0.006 * depth * depth + 0.004 * sin(5 * a) * t,
        depth * (width - 0.006) + 0.003 * sin(5 * a + 0.6) * t,
      ]
    }
    cloth(p, body, 24, 12, sleeve, material)
    cloth(
      p,
      body,
      24,
      5,
      (u, t) => {
        const [x, y, z] = sleeve(u, 0)
        return [x * (1 - 0.25 * t), y + 0.011 * sin(t * PI) - 0.012 * t, z * (1 - t)]
      },
      material,
    )
    cloth(p, trim, 24, 3, (u, t) => sleeve(u, 0.862 + 0.138 * t, 0.003))
    cloth(p, school ? 0xfff9ef : pearl, 24, 1, (u, t) => sleeve(u, 0.89 + t * 0.065, 0.004))
    cloth(p, 0xc69981, 24, 3, (u, t) => {
      const [x, y, z] = sleeve(u, 1)
      return [x * (1 - 0.21 * t), y + 0.014 * t, z * (1 - t)]
    })
  }
  if (school) {
    // Folded points of the collar, button band and stitched patch pocket
    for (let k of [-1, 1]) {
      for (let layer of [0, 1]) {
        cloth(p, layer ? 0xfffcf4 : 0xc8b6a6, 12, 5, (u, t) => {
          const x = 0.003 + 0.061 * u + 0.031 * t
          const y = -0.045 + 0.093 * u - (0.048 + 0.018 * u) * t + 0.011 * sin(u * PI)
          return [k * x, y + 0.006 * layer, 0.072 + 0.016 * t + 0.003 * layer + 0.005 * sin(u * PI)]
        })
      }
    }
    box(p, 0xd9c6b6, 0.001, -0.169, 0.075, 0.028, 0.22, 0.004)
    box(p, 0xfff8eb, 0.003, -0.169, 0.079, 0.024, 0.22, 0.004)
    for (let i = 0; i < 3; i++)
      ball(p, 0x995849, 0.003, -0.108 - i * 0.063, 0.084, 0.0065, 0.0065, 0.004, 10)
    cloth(p, 0xe8ddce, 8, 2, (u, t) => [
      0.051 + u * 0.072,
      -0.108 - t * (0.073 + 0.015 * (1 - abs(2 * u - 1))),
      0.075 - 0.016 * u * u,
    ])
    label(p, crest, 0.087, -0.146, 0.079, 0.039, 0.046).rotation.y = 0.16
    // Pressed skirt pleats use alternating light and shaded faces, widening toward the hem.
    const skirt = (u, t) => {
      const a = u * tau,
        fold = sin(15 * a + 0.24)
      const ridge = 0.011 * fold + 0.004 * sin(30 * a) + 0.003 * sin(a * 7)
      return [
        (0.145 + 0.067 * t + ridge * t) * sin(a),
        -0.259 - t * 0.401 + 0.006 * cos(a * 5) * t,
        (0.089 + 0.012 * t + ridge * (0.22 + 1.5 * t)) * cos(a),
      ]
    }
    const pleats = cloth(p, 0xcb3943, 150, 9, skirt)
    const { color: rgb, uv } = pleats.geometry.attributes
    for (let i = 0; i < rgb.count; i++) {
      const phase = uv.getX(i) * tau * 15
      const tint = 0.96 - 0.35 * (0.5 - 0.5 * sin(phase)) - 0.11 * uv.getY(i)
      for (let k = 0; k < 3; k++) rgb.array[i * 3 + k] *= tint
    }
    cloth(p, 0x982d39, 100, 1, (u, t) => {
      let [x, y, z] = skirt(u, 0.974 + 0.023 * t)
      return [x * 1.008, y, z * 1.01]
    })
    cloth(p, 0x892534, 48, 2, (u, t) => [0.158 * sin(tau * u), -0.258 - 0.041 * t, 0.101 * cos(tau * u)])
    for (let k of [-1, 1])
      box(p, 0xb83640, k * 0.082, -0.278, 0.089, 0.016, 0.052, 0.012, 0.004).rotation.y = k * 0.35
    box(p, gold, 0, -0.278, 0.103, 0.053, 0.032, 0.008, 0.004)
    box(p, 0x772b32, 0, -0.278, 0.109, 0.035, 0.019, 0.006)
  } else {
    cloth(p, trim, 42, 3, (u, t) => {
      const [x, y, z] = profile(u, t * 0.054, 1)
      return [x, y, z + 0.003]
    })
    if (floral) {
      cloth(p, trim, 36, 2, (u, t) => [0.156 * sin(u * tau), -0.207 - t * 0.024, 0.082 * cos(u * tau)])
      for (let k of [-1, 1])
        ball(p, 0xdf796f, k * 0.024, -0.218, 0.085, 0.026, 0.017, 0.012).rotation.z = k * 0.26
      ball(p, 0xffad8a, 0, -0.218, 0.093, 0.011, 0.011, 0.01)
    }
  }
}
export function folded(room, x, y, z, i, col, printFlowers = false) {
  const p = group(room, x, y, z)
  p.rotation.y = 0.075 * sin(4 * i)
  const width = 0.214 + 0.016 * cos(i * 7),
    height = 0.04 + 0.002 * sin(4 * i)
  // Surface curves continuously around the folded front. Upper and lower halves are slightly offset.
  for (let side of [-1, 1]) {
    const sheet = (u, t) => {
      const a = u * tau,
        s = cosPow(a, 0.39),
        f = cosPow(a - PI / 2, 0.46)
      const r = pow(max(0, 1 - pow(abs(t * 2 - 1), 7)), 0.31)
      return [
        width * s * r + 0.009 * side,
        (t - 0.5) * height + side * 0.018 + 0.003 * sin(s * 5 + i) * f,
        0.19 * f * r + 0.008 * cos(i + side) + 0.008 * sin(s * 4),
      ]
    }
    cloth(p, col, 40, 10, sheet, printFlowers ? flower : null)
  }
  if (i === 3 || i === 5) {
    const collar = ring(p, pearl, 0, 0.036, -0.096, 0.067, 0.009, 24)
    collar.rotation.x = PI / 2
    collar.scale.y = 0.69
    for (let i = 0; i < 2; i++) ball(p, 0xec9e74, 0, 0.037, 0.006 + i * 0.06, 0.009, 0.004, 0.009, 8)
  }
}
export function pillow(bed) {
  const p = group(bed, 0, 0.657, -0.708)
  p.rotation.x = 0.29
  p.rotation.y = -0.07
  const surface = (u, t, k) => {
    const x = 2 * u - 1,
      z = 2 * t - 1
    const bulk = pow(max(0, (1 - x * x) * (1 - z * z)), 0.45)
    const wrinkle = 0.009 * cos(x * 20 + z * 3) * pow(abs(z), 3) + 0.007 * sin(z * 17) * pow(abs(x), 4)
    return [
      x * (0.427 + 0.037 * z * z),
      0.018 * x * x + 0.009 * z * z + k * (0.113 * bulk + 0.004) + wrinkle,
      z * (0.21 + 0.031 * x * x),
    ]
  }
  for (let k of [-1, 1]) cloth(p, pearl, 28, 18, (u, t) => surface(u, t, k))
  for (let edge = 0; edge < 4; edge++) {
    const pt = (t) => surface(edge < 2 ? edge : t, edge < 2 ? t : edge - 2, 0)
    for (let i = 0; i < 16; i++) rod(p, 0xe2a27e, 0.005, pt(i / 16), pt((i + 1) / 16), 5)
  }
}
export function shoes(room, x, turn) {
  const p = group(room, x, 0.98, 0.434)
  p.rotation.y = turn
  for (let i = 0; i < 2; i++) {
    cloth(p, i === 0 ? pearl : 0x789dbd, 32, 12, (u, t) => {
      const a = tau * u,
        s = cosPow(a, 0.78),
        f = cosPow(a - PI / 2, 0.73)
      const radius = i === 0 ? 0.91 + 0.08 * sin(t * PI) : 1 - 0.32 * t * t
      const h = i === 0 ? 0.016 + 0.029 * t : 0.042 + t * (0.079 - 0.034 * f)
      return [s * 0.076 * radius, h, 0.176 * f * radius]
    })
  }
  ball(p, 0x739db9, 0, 0.099, 0, 0.064, 0.026, 0.118)
  ball(p, pearl, 0, 0.07, 0.107, 0.068, 0.032, 0.063)
  ball(p, 0x435062, 0, 0.134, -0.067, 0.044, 0.009, 0.054)
  const rim = ring(p, 0xa9cdd2, 0, 0.136, -0.067, 0.047, 0.008, 20)
  rim.rotation.x = PI / 2
  rim.scale.y = 1.27
  for (let j = 0; j < 3; j++)
    rod(
      p,
      pearl,
      0.006,
      [-0.037, 0.132 - 0.006 * j, 0.012 + j * 0.03],
      [0.037, 0.132 - 0.006 * j, 0.018 + j * 0.03],
    )

}
