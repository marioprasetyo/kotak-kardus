import { group, rod, cloth } from './mesh.js'
const { sin, cos, pow, abs, max } = Math
const pearl = 0xfff6dd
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
