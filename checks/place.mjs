// node checks/place.mjs: the placement rules and springs, without a browser.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { push, findSpot } from '../place.js'
const free = (b, others) => others.every((o) => !push(b, o))
let n = 4242
const dice = () => (n = (n * 1103515245 + 12345) % 2147483648) / 2147483648
const area = { x0: -1, x1: 1, z0: -1, z1: 1 }
let found = 0, blocked = 0, far = 0
for (let i = 0; i < 4000; i++) {
  const others = Array.from({ length: 6 }, () => ({ x: dice() * 2 - 1, z: dice() * 2 - 1, w: 0.05 + dice() * 0.12, d: 0.05 + dice() * 0.12, a: dice() * 6 }))
  const b = { x: dice() * 2.4 - 1.2, z: dice() * 2.4 - 1.2, w: 0.05 + dice() * 0.1, d: 0.05 + dice() * 0.1, a: dice() * 6 }
  const spot = findSpot(b, area, others)
  if (!spot) { blocked++; continue }
  found++
  assert(free({ ...b, ...spot }, others), 'never overlaps')
  assert(spot.x >= -1 && spot.x <= 1 && spot.z >= -1 && spot.z <= 1, 'stays inside')
  const cx = Math.min(1, Math.max(-1, b.x)), cz = Math.min(1, Math.max(-1, b.z))
  far = Math.max(far, Math.hypot(spot.x - cx, spot.z - cz))
  if (free({ ...b, x: cx, z: cz }, others)) assert(spot.x === cx && spot.z === cz, 'a free place is never moved')
}
assert(far <= 0.3001); assert(found > 3600, 'finds a place nearly always: ' + found)
// Turned rectangles: a long thin block fits beside another at the same slant, though their outer boxes overlap.
assert.equal(push({ x: 0, z: 0, w: 0.2, d: 0.03, a: 0.8 }, { x: 0.1, z: 0.1, w: 0.2, d: 0.03, a: 0.8 }), null)
assert.equal(findSpot({ x: 0, z: 0, w: 0.1, d: 0.1, a: 0 }, { x0: 0, x1: 0, z0: 0, z1: 0 }, [{ x: 0, z: 0, w: 0.1, d: 0.1, a: 0 }]), null)
// The springs land in the same place at 30, 60 and 144 frames a second, also after a long frame.
const code = fs.readFileSync(new URL('../feel.js', import.meta.url), 'utf8')
const { glide, sway } = await import('data:text/javascript,' + encodeURIComponent(code.slice(0, code.indexOf('// A little dust')).replace(/^import.*$/gm, '')))
for (const move of [(s, dt) => glide(s, 1, 17, dt), (s, dt) => sway(s, 1, 24, 0.35, dt)]) {
  const ends = [30, 60, 144].map((fps) => { const s = [0, 0]; move(s, 0.1); for (let i = 0; i < fps / 5; i++) move(s, 1 / fps); return s[0] })
  assert(Math.max(...ends) - Math.min(...ends) < 0.02, 'same at any frame rate ' + ends)
  const s = [0, 3]; for (let i = 0; i < 100; i++) move(s, 0.05); assert(Math.abs(s[0] - 1) < 1e-3, 'comes to rest')
}
console.log(`place ok: ${found} placed, ${blocked} blocked, moved at most ${far.toFixed(2)} m`)
