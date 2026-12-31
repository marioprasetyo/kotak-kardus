// Check both the first visit and a returning guest on narrow and wide screens.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
const title = 'LIA — Life in Albums'
const url = process.env.URL || 'http://127.0.0.1:5193/'
const errors = []
try {
  for (const [width, height] of [
    [1366, 768],
    [390, 844],
    [820, 380],
    [568, 320],
    [320, 568],
    [768, 1024],
  ]) {
    const p = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' })
    p.setDefaultTimeout(6000)
    await p.goto(url)
    await p.waitForSelector('#guestPlay')
    assert.equal(await p.title(), title)
    assert.equal(await p.getByRole('heading', { name: title, exact: true }).count(), 1)
    for (const mode of ['welcome', 'return']) {
      if (mode === 'return') {
        await p.evaluate(() => localStorage.setItem('lia-entered-01', 'true'))
        await p.click('#guestPlay')
        await p.waitForSelector('#resumeStory')
      }
      await p.evaluate(() => document.fonts.ready)
      const bounds = await p.locator('.title').boundingBox()
      if (bounds.y < 0 || bounds.y + bounds.height > height || bounds.x < 0 || bounds.x + bounds.width > width) {
        errors.push({ mode, width, height, bounds })
      }
      await p.screenshot({ path: '.story-preview/screens/' + mode + '-' + width + '.png' })
    }
    await p.close()
  }
  assert.deepEqual(errors, [])
  console.log('Title and guest controls fit all six viewports.')
} finally {
  await browser.close()
}
