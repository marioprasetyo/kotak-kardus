import test from 'node:test'
import assert from 'node:assert/strict'
import { stray } from '../src/room/stray.js'
import { ready } from '../src/room/rating.js'
import { BED, FLOOR, DRAWER } from '../src/room/zones.js'

const gone = [{ state: 'gone' }, { state: 'gone' }]
const fallen = (name, more) => ({ name, kind: 'toy', slot: FLOOR, loose: true, ...more })
const placed = (name, more) => ({ name, kind: 'shoes', slot: FLOOR, loose: false, ...more })
const pack = (name, more) => ({ name, kind: 'bedding', slot: BED, loose: true, sealed: true, ...more })
const cover = (name, more) => ({ name, kind: 'linen', slot: BED, loose: true, ...more })

test('nothing is pointed out while a box is still closed or pouring', () => {
  for (const state of ['sealed', 'open', 'pouring'])
    assert.equal(stray([fallen('Duck')], [{ state: 'gone' }, { state }]), undefined)
})

test('untouched things come first, then a closed pack, then a cover', () => {
  const quilt = cover('Bed cover'), pillow = pack('Pillow'), duck = fallen('Duck')
  const room = [quilt, pillow, duck]
  assert.equal(stray(room, gone), duck)
  duck.loose = false
  assert.equal(stray(room, gone), pillow)
  pillow.sealed = pillow.loose = false
  assert.equal(stray(room, gone), quilt)
  quilt.worn = true
  assert.equal(stray(room, gone), undefined)
})

test('a cover put away in a drawer is still not on the bed', () => {
  const quilt = cover('Bed cover', { slot: DRAWER, loose: false })
  assert.equal(stray([placed('Shoes'), quilt], gone), quilt)
})

test('shoes put on the floor on purpose may stay there', () => {
  assert.equal(stray([placed('Shoes'), placed('Sandals')], gone), undefined)
})

test('in a pile the top one is pointed out, because it can be taken', () => {
  const low = fallen('Atlas'), middle = fallen('Maths', { on: low }), top = fallen('Poems', { on: middle })
  assert.equal(stray([low, middle, top], gone), top)
  // Something the player put on it on purpose is not the thing to point out.
  assert.equal(stray([low, placed('Mug', { on: low })], gone), low)
})

test('asking again shows another one, and starts over after the last', () => {
  const room = [fallen('Duck'), placed('Shoes'), fallen('Bus'), pack('Pillow')]
  const [duck, , bus, pillow] = room
  assert.equal(stray(room, gone, duck), bus)
  assert.equal(stray(room, gone, bus), pillow)
  assert.equal(stray(room, gone, pillow), duck)
  bus.loose = false
  assert.equal(stray(room, gone, bus), duck)
  duck.loose = pillow.sealed = pillow.loose = false
  assert.equal(stray(room, gone, duck), undefined)
})

test('something is pointed out exactly as long as the room is not finished', () => {
  const room = [fallen('Duck'), pack('Pillow'), cover('Bed cover'), { name: 'Print', keepsake: true, slot: -1 }]
  const steps = [() => (room[0].loose = false), () => (room[1].sealed = room[1].loose = false), () => (room[2].worn = true)]
  for (const step of steps) {
    assert.equal(ready(room, gone), false)
    assert.ok(stray(room, gone))
    step()
  }
  assert.equal(ready(room, gone), true)
  assert.equal(stray(room, gone), undefined)
})
