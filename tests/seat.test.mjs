import test from 'node:test'
import assert from 'node:assert/strict'
import { seat } from '../src/screens/seat.js'

const nowhere = { high: false, low: false }

test('the help sits high, and moves down at once when the thing in your hand comes behind it', () => {
  const s = { at: 'high', since: 0 }
  assert.equal(seat(s, nowhere, 1000), 'high')
  assert.equal(seat(s, { high: true, low: false }, 1016), 'low')
})

test('it goes back up only after the way has been free for a moment, so it never flickers', () => {
  const s = { at: 'high', since: 0 }
  seat(s, { high: true, low: false }, 1000)
  assert.equal(seat(s, nowhere, 1100), 'low')
  assert.equal(seat(s, { high: true, low: false }, 1500), 'low')
  assert.equal(seat(s, nowhere, 1900), 'low')
  assert.equal(seat(s, nowhere, 2300), 'high')
})

test('low is left at once when the thing comes down there', () => {
  const s = { at: 'high', since: 0 }
  seat(s, { high: true, low: false }, 1000)
  assert.equal(seat(s, { high: false, low: true }, 1016), 'high')
})

test('something so large that it is behind both does not make it jump', () => {
  const s = { at: 'high', since: 0 }
  for (let t = 0; t < 3000; t += 16) assert.equal(seat(s, { high: true, low: true }, t), 'high')
})
