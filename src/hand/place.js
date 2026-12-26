// Where a held item can go. Only numbers here, no drawing, so it can be tested by itself.
// A block is a turned rectangle seen from above: { x, z, w, d, a } = centre, half sizes, turn.

// The shortest way to push block p out of block q, or null when they do not touch.
export function push(p, q) {
  const dx = p.x - q.x,
    dz = p.z - q.z
  let least = Infinity,
    ax = 0,
    az = 0
  for (const a of [p.a, p.a + Math.PI / 2, q.a, q.a + Math.PI / 2]) {
    const x = Math.cos(a),
      z = -Math.sin(a)
    const away = dx * x + dz * z
    const deep = reach(p, x, z) + reach(q, x, z) - Math.abs(away)
    if (deep <= 0) return null
    if (deep < least) {
      least = deep
      const side = away < 0 ? -1 : 1
      ax = x * side
      az = z * side
    }
  }
  return [ax * least, az * least]
}

// How far a block sticks out from its centre in one direction.
function reach(b, x, z) {
  const c = Math.cos(b.a),
    s = Math.sin(b.a)
  return b.w * Math.abs(c * x - s * z) + b.d * Math.abs(s * x + c * z)
}

export const span = (w, d, a) => [
  Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * d,
  Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * d,
]

const clamp = (n, a, b) => Math.min(b, Math.max(a, n))

// The free place closest to where the player points, or null when nothing fits within `far` metres.
// `area` limits the block's centre. Pushing out step by step makes an item slide around its neighbours.
export function findSpot(block, area, others, far = 0.3) {
  const { x0, x1, z0, z1 } = area
  if (x0 > x1 || z0 > z1) return null
  const wantX = clamp(block.x, x0, x1),
    wantZ = clamp(block.z, z0, z1)
  const b = { ...block, x: wantX, z: wantZ }
  const near = others.filter((o) => Math.hypot(o.x - wantX, o.z - wantZ) < far + block.w + block.d + o.w + o.d)
  const deepest = () => {
    let most = null
    for (const o of near) {
      const m = push(b, o)
      if (m && (!most || Math.hypot(...m) > Math.hypot(...most))) most = m
    }
    return most
  }
  const close = () => Math.hypot(b.x - wantX, b.z - wantZ) <= far
  for (let i = 0; i < 14; i++) {
    const m = deepest()
    if (!m) {
      if (close()) return { x: b.x, z: b.z }
      break
    }
    // A hair more than touching, so rounding never leaves two things overlapping.
    const more = 1 + 0.002 / Math.max(0.002, Math.hypot(...m))
    b.x = clamp(b.x + m[0] * more, x0, x1)
    b.z = clamp(b.z + m[1] * more, z0, z1)
  }
  // Wedged between two things or against an edge: look around in growing circles.
  for (let r = 0.03; r <= far; r += 0.03)
    for (let i = 0; i < 20; i++) {
      b.x = clamp(wantX + r * Math.cos((i * Math.PI) / 10), x0, x1)
      b.z = clamp(wantZ + r * Math.sin((i * Math.PI) / 10), z0, z1)
      if (close() && !deepest()) return { x: b.x, z: b.z }
    }
  return null
}
