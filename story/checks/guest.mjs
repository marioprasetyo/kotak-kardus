import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
  const calls = []
  p.on('request', (r) => {
    if (r.url().includes('.supabase.co')) calls.push(r.url().split('?')[0])
  })
  p.setDefaultTimeout(5000)
  await p.goto(process.env.URL || 'http://127.0.0.1:5192/')
  await p.waitForSelector('#guestPlay')
  if (process.env.VITE_GUEST_ONLY === 'true') {
    assert.equal(await p.locator('#googleLogin').count(), 0)
    assert.doesNotMatch(await p.locator('#guestWarning').innerText(), /Google/)
  }
  assert.equal(await p.title(), 'LIA — Life in Albums')
  await p.screenshot({ path: '.story-preview/screens/accounts.png' })
  assert.match(await p.locator('#guestWarning').innerText(), /clear/i)
  assert.equal(await p.locator('input[type=password]').count(), 0)
  await p.click('#guestPlay')
  await p.click('#library')
  await p.click('#openBook')
  await p.click('#enterRoom')
  await p.waitForSelector('#opening', { state: 'hidden' })
  await p.click('#info')
  assert.equal(await p.locator('dialog[open] > span').first().innerText(), 'LIA — Life in Albums')
  assert.match(await p.locator('#cloudState').innerText(), /browser/i)
  assert.deepEqual(calls, [])
  console.log('OK guest warning, room entry, zero cloud requests')
} finally {
  await b.close()
}
