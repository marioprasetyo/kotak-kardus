// Keep the same book from its cover through the map, even if the player rotates the phone.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome' })
const url = process.env.URL || 'http://127.0.0.1:5193/'
const errors = []
try {
  for (const [width, height] of [[390,844],[360,800],[320,568],[768,1024],[667,375],[844,390],[568,320],[1366,768]]) {
    const portrait = height > width
    const animate = width === 390 || width === 667 || width === 320
    const p = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true,
      reducedMotion: animate ? 'no-preference' : 'reduce' })
    p.setDefaultTimeout(5000)
    p.on('pageerror', e => errors.push(e.message))
    const tap = id => p.locator('#' + id).tap()
    const visible = selector => p.locator(selector).waitFor({ state: 'visible' })
    const size = selector => p.locator(selector).evaluate(e => [e.offsetWidth, e.offsetHeight])
    const fit = async () => {
      const bad = await p.locator('.desk button:visible').evaluateAll(buttons => buttons.filter(b => {
        if (b.closest('[inert]')) return false
        const r = b.getBoundingClientRect()
        return r.width < 43.9 || r.height < 43.9 || r.top < 0 || r.left < 0 ||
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
    if (portrait && animate) {
      await p.locator('#book').evaluate(book => {
        // Sample the moving cover itself, not just the stationary page below it.
        window.clips = []
        const sample = () => {
          for (const part of book.querySelectorAll('.board, .fly')) {
            const r = part.getBoundingClientRect()
            if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)
              window.clips.push([Math.round(r.left), Math.round(r.right)])
          }
          if (!book.classList.contains('opened')) requestAnimationFrame(sample)
        }
        sample()
      })
    }
    await tap('openBook')
    if (animate) {
      await visible('#book.opening')
      assert.deepEqual(await size('#spread .left'), cover, 'No growing page mid-turn')
    }
    await visible('#book.opened')
    assert.deepEqual(await size('#spread .left'), cover, 'Cover and sheet dimensions')
    if (portrait && animate)
      assert.equal(await p.evaluate(() => clips.length), 0, 'Cover left the screen while opening')
    assert.equal(await p.locator('#spread .right').isVisible(), true)
    const whole = async () => {
      const rect = await p.locator('#spread').boundingBox()
      assert(rect.x > 3 && rect.x + rect.width < width - 3, 'Both page edges are on screen')
      assert(await p.locator('.seam').isVisible())
    }
    await whole()
    await fit()
    const settled = () => p.locator('#book').evaluate(book =>
      Promise.allSettled(book.getAnimations().map(a => a.finished)))
    if (portrait) {
      await p.locator('#spread .print img').tap()
      await settled()
      assert((await p.locator('#spread .left').boundingBox()).width > cover[0] * .95)
      await tap('wholeBook')
      await settled()
      await whole()
      // A tap leaves a touch screen "hovering". The chosen view must not stay lifted out of its bar.
      const heights = await p.locator('.desk nav button').evaluateAll(async buttons => {
        await Promise.allSettled(buttons.flatMap(b => b.getAnimations().map(a => a.finished)))
        return buttons.map(b => Math.round(b.getBoundingClientRect().top))
      })
      assert.equal(new Set(heights).size, 1, 'The view buttons stay level after a tap: ' + heights)
      if (width === 390) {
        const map = await p.locator('#spread .right').boundingBox()
        await p.touchscreen.tap(map.x + map.width / 2, map.y + map.height / 2)
      } else await tap('showMap')
      await settled()
      await visible('#spread .right')
      await p.locator('.turn').waitFor({ state: 'detached' })
      assert.deepEqual(await size('#spread .right'), cover)
      assert((await p.locator('#spread .right').boundingBox()).width > cover[0] * .95)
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
    await visible('#spread:not([inert])')
    if (portrait) {
      await tap('showSketch')
      await settled()
    }
    await visible('#enterRoom')
    await p.locator('.turn').waitFor({ state: 'detached' })
    assert.equal(await p.locator('#spread [data-play]').count(), 1)
    if (width === 390) {
      const client = await p.context().newCDPSession(p)
      const swipe = async (from, to) => {
        for (const [type, x] of [['touchStart', from], ['touchMove', to], ['touchEnd', null]]) {
          await client.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{x, y:410}] : [] })
        }
        await settled()
      }
      await swipe(280, 75)
      await visible('#spread.showMap')
      await swipe(75, 280)
      await visible('#spread:not(.showMap)')
      await p.keyboard.press('ArrowRight')
      await p.keyboard.press('ArrowRight')
      await visible('#spread.showMap:not([inert])')
      await settled()
      assert.equal(await p.locator('#spread [data-play]').count(), 1, 'A repeated key must not skip a spread')
      await p.keyboard.press('ArrowLeft')
      await visible('#spread:not(.showMap):not([inert])')
      await settled()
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
