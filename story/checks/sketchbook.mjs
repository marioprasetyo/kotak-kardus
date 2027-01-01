// Keep the same book from its cover through the map, even if the player rotates the phone.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome' })
const url = process.env.URL || 'http://127.0.0.1:5193/'
const errors = []
try {
  for (const [width, height] of [[390,844],[360,800],[320,568],[768,1024],[667,375],[844,390],[568,320],[1366,768]]) {
    const portrait = height > width
    const animate = width === 390 || width === 667
    const p = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true,
      reducedMotion: animate ? 'no-preference' : 'reduce' })
    p.setDefaultTimeout(5000)
    p.on('pageerror', e => errors.push(e.message))
    const tap = id => p.locator('#' + id).tap()
    const visible = selector => p.locator(selector).waitFor({ state: 'visible' })
    const size = selector => p.locator(selector).evaluate(e => [e.offsetWidth, e.offsetHeight])
    const fit = async () => {
      const bad = await p.locator('.desk button:visible').evaluateAll(buttons => buttons.filter(b => {
        const r = b.getBoundingClientRect()
        return b.offsetWidth < 44 || b.offsetHeight < 44 || r.top < 0 || r.left < 0 ||
          r.right > innerWidth || r.bottom > innerHeight
      }).map(b => [b.id || b.innerText, b.offsetWidth, b.offsetHeight]))
      assert.deepEqual(bad, [], 'Touch controls at ' + width)
    }
    await p.goto(url)
    await tap('guestPlay')
    await tap('library')
    await visible('#openBook')
    await p.evaluate(() => document.fonts.ready)
    const cover = await size('.board')
    await fit()
    await tap('openBook')
    if (animate) {
      await visible('#book.opening')
      assert.deepEqual(await size('#spread .left'), cover, 'No growing page mid-turn')
    }
    await visible('#book.opened')
    assert.deepEqual(await size('#spread .left'), cover, 'Cover and sheet dimensions')
    assert.equal(await p.locator('#spread .right').isVisible(), !portrait)
    await fit()
    if (portrait) {
      await tap('showMap')
      await visible('#spread .right')
      await p.locator('.turn').waitFor({ state: 'detached' })
      assert.deepEqual(await size('#spread .right'), cover)
      assert.equal(await p.locator('#spread .left').isVisible(), false)
      await fit()
    }
    await tap('next')
    if (animate) {
      await p.setViewportSize({width:height, height:width})
      await p.locator('.turn').waitFor({ state: 'detached' })
      await visible('#spread .right')
      await p.setViewportSize({width,height})
    }
    await visible('#spread .right')
    await visible('#spread:not([inert])')
    const pin = await p.locator('#spread .pin').first().boundingBox()
    await p.touchscreen.tap(pin.x + pin.width / 2, pin.y + pin.height / 2)
    await visible('#lockText')
    assert.match(await p.locator('#lockText').textContent(), /Chapter 05/)
    await tap('previous')
    await p.locator('.turn').waitFor({ state: 'detached' })
    if (portrait) await tap('showSketch')
    await visible('#enterRoom')
    await p.locator('.turn').waitFor({ state: 'detached' })
    assert.equal(await p.locator('#spread [data-play]').count(), 1)
    if (width === 390) {
      await p.keyboard.press('ArrowRight')
      await p.keyboard.press('ArrowRight')
      await visible('#spread.showMap:not([inert])')
      assert.equal(await p.locator('#spread [data-play]').count(), 1, 'A repeated key must not skip a spread')
      await p.keyboard.press('ArrowLeft')
      await visible('#spread:not(.showMap):not([inert])')
      await tap('backHome')
      await tap('library')
      await tap('openBook')
      await p.setViewportSize({ width: height, height: width })
      await visible('#book.opened #spread:not([inert])')
      await visible('#enterRoom')
      await visible('#next')
    }
    await tap('backHome')
    await visible('#library')
    await p.close()
    console.log(width, height, 'OK')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
