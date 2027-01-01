import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
const url = process.env.URL || 'http://127.0.0.1:5192/'
const errors = []
try {
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [820, 380],
  ]) {
    const p = await b.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
    p.setDefaultTimeout(6000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const visible = (s) => p.locator(s).waitFor({ state: 'visible', timeout: 3500 })
    const snap = async (s) => {
      await p.evaluate(() => document.fonts.ready)
      await p.waitForTimeout(200)
      await p.screenshot({ path: '.story-preview/screens/' + s + width + '.png' })
    }
    await p.goto(url + (width === 390 ? 'journey.html' : ''))
    await p.click('#guestPlay')
    await visible('#beginStory')
    await snap('welcome')
    await p.click('#beginStory')
    await visible('#skipStory')
    await p.click('#skipStory')
    await p.click('#openBook')
    await visible('#enterRoom')
    await snap('journey')
    if (width < height) await p.click('#showMap')
    let count = 0
    for (let i = 0; i < 8; i++) {
      const locked = p.locator('#spread [aria-disabled=true]')
      count += await locked.count()
      const bounds = await locked.first().boundingBox()
      await p.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
      await visible('#lockText')
      assert.equal(await p.locator('#spread [data-play]').count(), i ? 0 : 1)
      if (i < 7) await p.click('#next')
    }
    assert.equal(count, 29)
    if (width < height) await p.click('#showSketch')
    await p.click('#today')
    if (width === 1366) {
      await p.click('#enterRoom')
      await p.waitForSelector('#loading', { state: 'detached' })
      await p.click('#info')
      await p.click('#toBook')
      await visible('#enterRoom')
      await p.click('#backHome')
      await visible('#resumeStory')
      await p.click('#resumeStory')
      await p.click('#info')
      await p.click('#close')
      await snap('entry')
      const xy = await p.evaluate(() => {
        const box = roomParts.boxes[0]
        return roomPoint(box.x, box.y + 0.29, box.z)
      })
      await p.mouse.click(...xy)
      await p.click('#cut')
      await visible('#letter[open]')
      await p.click('#seePrint')
      await visible('#snapshot[open]')
      await p.click('#framePrint')
      await p.waitForFunction(() => window.roomStats?.().cartons[0] === 'gone')
      await p.waitForTimeout(900)
      await p.reload()
      await p.click('#resumeStory')
      await p.waitForFunction(() => window.roomStats?.().cartons[0] === 'gone')
      await p.waitForSelector('#opening', { state: 'hidden' })
      assert.equal(await p.locator('#letter[open]').count(), 0)
    }
    console.log(width, count)
    await p.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
