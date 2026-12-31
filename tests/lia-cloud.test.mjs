import test from 'node:test'
import assert from 'node:assert/strict'
import { partition, decide, roomKey, albumKey } from '../supabase/client/data.js'
const memory = () => {
  const map = new Map()
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: (k) => map.delete(k) }
}
test('guest and Google stories never share a save, backup, score or photo', () => {
  const storage = memory()
  for (const key of [roomKey, albumKey, roomKey + '-previous', 'kotak-best-1995-v1-54']) {
    const guest = partition(storage, ''),
      a = partition(storage, 'A'),
      b = partition(storage, 'B')
    guest.setItem(key, 'guest')
    assert.equal(storage.getItem(key), 'guest')
    assert.equal(a.getItem(key), null)
    a.setItem(key, 'player')
    assert.equal(b.getItem(key), null)
    assert.equal(guest.getItem(key), 'guest')
    assert.equal(a.getItem(key), 'player')
  }
})
test('reconnect never overwrites a changed copy', () => {
  assert.equal(decide(3, 4, true), 'conflict')
  assert.equal(decide(3, 3, true), 'push')
  assert.equal(decide(3, 4, false), 'pull')
  assert.equal(decide(3, 3, false), 'idle')
  assert.equal(decide(2, 0, false), 'conflict')
})

import { storySync } from '../supabase/client/sync.js'
import { setTimeout as delay } from 'node:timers/promises'
test('live conflict fetches the competing copy before offering a choice', async () => {
  const store = memory()
  globalThis.localStorage = store
  globalThis.window = new EventTarget()
  globalThis.document = new EventTarget()
  const saved = { gone: Array(7).fill(true), placed: Array(54).fill('worn'), seen: true }
  let row = null
  const source = {
    select() {
      return this
    },
    eq() {
      return this
    },
    maybeSingle() {
      return { data: row }
    },
  }
  const client = {
    auth: { getSession: () => ({ data: { session: { user: { id: 'p' } } } }) },
    from: () => source,
    storage: { from: () => ({}) },
    rpc: () => ({ error: { code: 'PT409' } }),
  }
  const session = storySync(client, 'p', () => {})
  assert.equal(await session.start(), 'empty')
  row = { updated_at: '2026-12-30T12:00:00.000Z', revision: 1, layout: saved }
  session.storage.setItem(roomKey, JSON.stringify({ ...saved, evening: true }))
  await session.flush()
  assert(session.conflict)
  assert.equal(session.date, row.updated_at)
  await session.resolve(true)
  assert.deepEqual(JSON.parse(session.storage.getItem(roomKey)), saved)
  session.stop()
  await delay(25)
})

test('retrying a first upload on reload never offers to replace it with the guest room', async () => {
  globalThis.localStorage = memory()
  globalThis.window = new EventTarget()
  globalThis.document = new EventTarget()
  const source = {
    select() {
      return this
    },
    eq() {
      return this
    },
    maybeSingle: () => ({ data: null }),
  }
  const session = storySync(
    {
      auth: { getSession: () => ({ data: { session: { user: { id: 'p' } } } }) },
      from: () => source,
      storage: { from: () => ({}) },
      rpc: () => ({ data: 1 }),
    },
    'p',
    () => {},
  )
  try {
    session.storage.setItem(roomKey, JSON.stringify({ gone: Array(7).fill(false), placed: Array(54).fill(null) }))
    assert.equal(await session.start(), 'existing')
  } finally {
    session.stop()
  }
})

test('importing a replay saves the room before attaching a previous photo to the new account', async () => {
  globalThis.localStorage = memory()
  globalThis.window = new EventTarget()
  globalThis.document = new EventTarget()
  const writes = []
  const notifications = []
  const session = storySync(
    {
      auth: { getSession: () => ({ data: { session: { user: { id: 'p' } } } }) },
      storage: {
        from: () => ({
          upload() {
            throw Error('A new player must finish first')
          },
        }),
      },
      rpc: (name, args) => {
        writes.push(args)
        return { data: 1 }
      },
    },
    'p',
    (note) => notifications.push(note),
  )
  try {
    localStorage.setItem(
      roomKey,
      JSON.stringify({ gone: Array(7).fill(false), placed: Array(54).fill(null), seen: false }),
    )
    localStorage.setItem(albumKey, JSON.stringify({ image: 'data:image/jpeg;base64,/9j/2Q==', words: 'First photo' }))
    session.importGuest()
    await session.flush()
    assert.equal(writes.length, 1)
    assert.equal(writes[0].photo, null)
    assert.equal(session.storage.getItem('photoDirty'), 'yes')
    assert.match(notifications.at(-1), /photo/i)
  } finally {
    session.stop()
  }
})
