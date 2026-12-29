import { test } from 'node:test'
import assert from 'node:assert/strict'
import { journal } from '../src/room/journal.js'

const start = (store) => journal(store, value => Number.isInteger(value?.turn))
function memory() {
  const data = new Map()
  return { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
}
test('loads the latest move and falls back to the previous one if damaged', () => {
  const s = memory(), j = start(s)
  assert.equal(j.load(), null)
  assert.equal(j.save({turn:1}), true)
  assert.equal(j.save({turn:2}), true)
  assert.equal(start(s).load().turn, 2)
  s.setItem('kotak-room-1995-v1', '{')
  const recovered = start(s)
  assert.equal(recovered.load().turn, 1)
  assert(recovered.recovered)
  assert(recovered.save({turn:3}))
  s.setItem('kotak-room-1995-v1', '{"turn":"bad"}')
  assert.equal(start(s).load().turn, 1)
})
test('a stale tab never writes over a newer room', () => {
  const s = memory(), a = start(s), b = start(s)
  a.load(); b.load()
  assert(a.save({turn:2}))
  assert.equal(b.save({turn:3}), false)
  assert(b.conflict)
  assert.equal(start(s).load().turn, 2)
})
test('blocked storage and failed writes are safe', () => {
  const s = memory(), a = start(s)
  a.load(); a.save({turn:1})
  s.setItem = () => { throw Error('full') }
  assert.equal(a.save({turn:2}), false)
  assert.equal(start(s).load().turn, 1)
  assert.equal(start(null).load(), null)
  assert.equal(start(null).save({turn:3}),false)
})
