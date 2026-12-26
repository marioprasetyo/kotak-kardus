// Where a held thing can go: the free spot nearest to where you point.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { push, span, findSpot } from '../src/hand/place.js'
import { diceFrom } from './dice.mjs'

const free = (b, others) => others.every((o) => !push(b, o)), area = { x0: -1, x1: 1, z0: -1, z1: 1 }

test('blocks that do not touch need no push', () => {
  assert.equal(push({ x: 0, z: 0, w: 0.1, d: 0.1, a: 0 }, { x: 0.3, z: 0, w: 0.1, d: 0.1, a: 0 }), null)
})
test('blocks a hair apart need no push either', () => {
  assert.equal(push({ x: 0, z: 0, w: 0.1, d: 0.1, a: 0 }, { x: 0.205, z: 0, w: 0.1, d: 0.1, a: 0 }), null)
})
test('a block is pushed to the side it is already on', () => {
  const other = { x: 0, z: 0, w: 0.1, d: 0.1, a: 0 }
  assert(push({ x: 0.15, z: 0, w: 0.1, d: 0.1, a: 0 }, other)[0] > 0); assert(push({ x: -0.15, z: 0, w: 0.1, d: 0.1, a: 0 }, other)[0] < 0)
})
test('a block is pushed out the shortest way', () => {
  const [x, z] = push({ x: 0.15, z: 0.02, w: 0.1, d: 0.1, a: 0 }, { x: 0, z: 0, w: 0.1, d: 0.1, a: 0 })
  assert(Math.abs(x - 0.05) < 1e-9 && Math.abs(z) < 1e-9, `${x} ${z}`)
})
test('two long thin blocks fit side by side at the same slant', () => {
  assert.equal(push({ x: 0, z: 0, w: 0.2, d: 0.03, a: 0.8 }, { x: 0.1, z: 0.1, w: 0.2, d: 0.03, a: 0.8 }), null)
})
test('a quarter turn swaps width and depth', () => {
  const [x, z] = span(0.3, 0.1, Math.PI / 2)
  assert(Math.abs(x - 0.1) < 1e-9 && Math.abs(z - 0.3) < 1e-9)
})
test('there is no spot on a place that is too small', () => {
  assert.equal(findSpot({ x: 0, z: 0, w: 0.1, d: 0.1, a: 0 }, { x0: 1, x1: 0, z0: 0, z1: 1 }, []), null)
})
test('there is no spot when the only place is taken', () => {
  assert.equal(findSpot({ x: 0, z: 0, w: 0.1, d: 0.1, a: 0 }, { x0: 0, x1: 0, z0: 0, z1: 0 }, [{ x: 0, z: 0, w: 0.1, d: 0.1, a: 0 }]), null)
})
test('in 4,000 random rooms a thing lands free, on the surface and near the pointer', () => {
  const dice = diceFrom(4242); let found = 0, far = 0
  for (let i = 0; i < 4000; i++) {
    const others = Array.from({ length: 6 }, () => ({ x: dice() * 2 - 1, z: dice() * 2 - 1, w: 0.05 + dice() * 0.12, d: 0.05 + dice() * 0.12, a: dice() * 6 }))
    const b = { x: dice() * 2.4 - 1.2, z: dice() * 2.4 - 1.2, w: 0.05 + dice() * 0.1, d: 0.05 + dice() * 0.1, a: dice() * 6 }, spot = findSpot(b, area, others)
    if (!spot) continue
    found++
    assert(free({ ...b, ...spot }, others), 'never overlaps')
    assert(Math.abs(spot.x) <= 1 && Math.abs(spot.z) <= 1, 'stays on the surface')
    const x = Math.min(1, Math.max(-1, b.x)), z = Math.min(1, Math.max(-1, b.z))
    far = Math.max(far, Math.hypot(spot.x - x, spot.z - z))
    if (free({ ...b, x, z }, others)) assert(spot.x === x && spot.z === z, 'a free place is never moved')
  }
  assert(far <= 0.3001, 'near the pointer: ' + far); assert(found > 3600, 'nearly always finds a place: ' + found)
})
