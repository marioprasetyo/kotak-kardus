// End-to-end client check. Only a local test fixture receives these synthetic identities.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const url = process.env.URL || 'http://127.0.0.1:5192/'
const b = await chromium.launch({ channel: 'chrome' })
const errors = []
let enabled = false,
  exchanged = false,
  albumBytes,
  cloud = null,
  uploads = 0,
  writes = 0,
  refuse = false
const id = '00000000-0000-0000-0000-000000000001'
const key = 'kotak-room-1995-v1'
const user = { id, app_metadata: { provider: 'google' } }
const session = {
  user,
  access_token: 'test-only',
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  refresh_token: 'test-only',
}
const scoped = 'lia:' + id + ':'
async function device() {
  const p = await b.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block' })
  p.setDefaultTimeout(8000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('https://*.supabase.co/**', async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname
    const json = (body, status = 200) =>
      route.fulfill({ status, json: body, headers: { 'access-control-allow-origin': '*' } })
    if (path === '/auth/v1/settings') return json({ external: { google: enabled } })
    if (path === '/auth/v1/authorize') {
      const query = new URL(req.url()).searchParams
      assert.equal(query.get('provider'), 'google')
      assert.equal(query.get('redirect_to'), url)
      assert(query.get('code_challenge'))
      return route.fulfill({ status: 302, headers: { location: url + '?code=mock-code' } })
    }
    if (path === '/auth/v1/token') {
      const params = req.postDataJSON()
      assert.equal(params.auth_code, 'mock-code')
      assert(params.code_verifier)
      exchanged = true
      return json({ ...session, expires_in: 3600, token_type: 'bearer' })
    }
    if (path === '/auth/v1/logout') return json({})
    if (path === '/rest/v1/room_saves') return json(cloud ? [cloud] : [])
    if (path === '/rest/v1/rpc/save_lia_room') {
      const payload = req.postDataJSON()
      if (refuse) return json({ code: 'unavailable' }, 503)
      if (payload.expected !== (cloud?.revision || 0)) return json({ code: 'PT409' }, 409)
      writes++
      cloud = {
        layout: payload.room,
        revision: payload.expected + 1,
        updated_at: new Date().toISOString(),
        chapter_progress: {
          best_points: payload.points,
          completed_at: payload.room.seen ? new Date().toISOString() : null,
        },
        album_entries: payload.photo ? { object_path: payload.photo, caption: payload.words } : cloud?.album_entries,
      }
      return json(cloud.revision)
    }
    if (path.startsWith('/storage/v1/object/')) {
      if (req.method() === 'POST') {
        assert(path.includes('/lia-album/' + id + '/1/'))
        assert(req.postDataBuffer().includes(albumBytes))
        uploads++
        return json({ Key: 'test' })
      }
      if (req.method() === 'GET') return route.fulfill({ status: 200, contentType: 'image/jpeg', body: albumBytes })
      return json([])
    }
    errors.push('unmocked request ' + path)
    return route.abort()
  })
  await p.goto(url)
  await p.waitForSelector('#guestPlay')
  return p
}
async function signedIn(p) {
  await p.evaluate((session) => localStorage.setItem('lia-google-session', JSON.stringify(session)), session)
  await p.reload()
}
async function local(p, k) {
  return p.evaluate((k) => localStorage.getItem(k), k)
}
async function set(p, k, v) {
  await p.evaluate(([k, v]) => localStorage.setItem(k, v), [k, v])
}
try {
  const first = await device()
  await first.click('#googleLogin')
  await first.waitForFunction(() =>
    document.querySelector('#opening').shadowRoot.querySelector('#guestWarning')?.innerText.includes('not available'),
  )
  await first.click('#guestPlay')
  await first.click('#library')
  await first.click('#openBook')
  await first.click('#enterRoom')
  await first.waitForSelector('#opening', { state: 'hidden' })
  const xy = await first.evaluate(() => {
    const box = roomParts.boxes[0]
    return roomPoint(box.x, box.y + 0.29, box.z)
  })
  await first.mouse.click(...xy)
  await first.click('#cut')
  await first.waitForSelector('#letter[open]')
  await first.click('#seePrint')
  await first.click('#framePrint')
  await first.waitForFunction((k) => JSON.parse(localStorage.getItem(k))?.gone[0], key)
  const original = await local(first, key)
  enabled = true
  await first.reload()
  await first.click('#googleLogin')
  await first.waitForSelector('#importGuest')
  assert(exchanged)
  assert.equal(first.url(), url)
  assert.equal(writes, 0)
  await first.click('#importGuest')
  await first.waitForFunction((k) => localStorage.getItem(k) === '1', scoped + 'revision')
  assert.deepEqual(cloud.layout, JSON.parse(original))
  assert.equal(await local(first, key), original)
  const second = await device()
  await signedIn(second)
  await second.waitForSelector('#resumeStory')
  assert.equal(await local(second, key), null)
  assert.deepEqual(JSON.parse(await local(second, scoped + key)), cloud.layout)
  await second.click('#resumeStory')
  await second.waitForFunction(() => window.roomStats?.().cartons[0] === 'gone')
  await second.waitForSelector('#opening', { state: 'hidden' })
  await second.click('#time')
  await second.waitForFunction((k) => !!localStorage.getItem(k), scoped + 'dirty')
  await second.waitForFunction((k) => localStorage.getItem(k) === '2', scoped + 'revision', { timeout: 12000 })
  assert.equal(cloud.layout.evening, true)
  await set(first, scoped + 'dirty', 'pending')
  await first.reload()
  await first.waitForSelector('#pullSave')
  assert.equal(writes, 2)
  await first.click('#pullSave')
  await first.waitForSelector('#resumeStory')
  assert.equal(await local(first, scoped + 'revision'), '2')
  assert.equal(await local(first, key), original)
  refuse = true
  await set(first, scoped + 'dirty', 'offline')
  await first.reload()
  await first.waitForSelector('#resumeStory')
  assert.equal(await local(first, scoped + 'dirty'), 'offline')
  refuse = false
  await first.evaluate(() => window.dispatchEvent(new Event('online')))
  await first.waitForFunction((k) => localStorage.getItem(k) === '3', scoped + 'revision')
  await first.click('#signOut')
  await first.waitForSelector('#guestPlay')
  assert.equal(await local(first, key), original)
  assert.equal(await local(first, 'lia-google-session'), null)
  assert.equal(uploads, 0)
  cloud = null
  const album = 'kotak-album-1995-v1'
  const image = await first.evaluate(() => document.createElement('canvas').toDataURL('image/jpeg'))
  albumBytes = Buffer.from(image.split(',')[1], 'base64')
  const completed = { ...JSON.parse(original), gone: Array(7).fill(true), placed: Array(54).fill('worn'), seen: true }
  const third = await device()
  await set(third, key, JSON.stringify(completed))
  await set(third, album, JSON.stringify({ letter: true, image, words: 'A small memory' }))
  await set(third, 'kotak-best-1995-v1-54', '51')
  await signedIn(third)
  await third.click('#importGuest')
  await third.waitForFunction((k) => localStorage.getItem(k) === '1', scoped + 'revision')
  assert.equal(uploads, 1)
  assert.equal(cloud.album_entries.caption, 'A small memory')
  const fourth = await device()
  await signedIn(fourth)
  await fourth.waitForSelector('#resumeStory')
  assert.equal(await local(fourth, scoped + 'kotak-best-1995-v1-54'), '51')
  assert.equal(await local(fourth, scoped + album), await local(third, album))
  assert.equal(await local(fourth, album), null)
  assert.deepEqual(errors, [])
  console.log(
    'OK simulated Google callback, guest, album, best score, opt-in transfer, second device, conflicting revision, offline retry and sign-out',
  )
} finally {
  await b.close()
}
