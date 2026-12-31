import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const muted of [false, true]) {
    const p = await browser.newPage({ reducedMotion: muted ? 'reduce' : 'no-preference' })
    p.setDefaultTimeout(4500)
    p.on('pageerror', (e) => {
      console.error(e)
      process.exitCode = 1
    })
    await p.addInitScript((off) => {
      if (off) localStorage.setItem('kotak-music', 'off')
    }, muted)
    await p.goto(process.env.URL || 'http://127.0.0.1:5192/')
    await p.click('#guestPlay')
    await p.click('#library')
    await p.click('#openBook')
    await p.click('#enterRoom')
    await p.waitForFunction(() => window.roomStats?.().samples.length > 6)
    await p.keyboard.press('Shift')
    await p.evaluate(async () => {
      const get = (file) =>
        import(performance.getEntriesByType('resource').find((e) => e.name.includes('/src/' + file + '.js')).name)
      const { capture, restore, validRoom } = await get('room/layout')
      const { belongings, bed } = await get('world')
      const { progress } = await get('screens/score')
      const music = await get('sound/speaker')
      const r = capture()
      r.gone.fill(true)
      r.placed = belongings.map((t, i) =>
        t.goes
          ? 'worn'
          : {
              slot: 5,
              rest: [-1 + (i % 9) * 0.365, 0.005, 1 + Math.floor(i / 9) * 0.34],
              loose: i === 32,
              turn: 0,
              on: -1,
              spot: null,
              lie: false,
              ...(t.sizes ? { sealed: false, torn: 1, way: 1 } : {}),
            },
      )
      if (!validRoom(r)) throw Error('bad fixture')
      restore(r)
      window.doLast = () => {
        belongings[32].loose = false
        bed.wear(bed.items[2], false)
        progress()
      }
      window.resultMusic = () => music.tune?.celebrating ?? false
      window.checkAgain = progress
    })
    await p.waitForTimeout(1500)
    const open = () => p.locator('#finish[open]').count()
    assert.equal(await open(), 0)
    await p.evaluate(() => doLast())
    await p.waitForTimeout(410)
    assert.equal(await open(), 0, 'wait until the quilt is still')
    await p.waitForSelector('#finish[open]')
    assert.equal(await p.locator('#rating svg').count(), 5)
    assert.equal(await p.evaluate(() => resultMusic()), !muted)
    await p.click('#savePhoto')
    await p.click('#closeAlbum')
    await p.click('#endBook')
    assert((await p.locator('#spread .print img').getAttribute('src')).startsWith('data:image/jpeg;base64,'))
    await p.waitForTimeout(540)
    await p.screenshot({ path: 'MCP/return.png' })
    await p.waitForSelector('#enterRoom')
    assert.equal(
      await p
        .locator('#enterRoom')
        .innerText()
        .then((x) => x.includes('Visit room')),
      true,
    )
    assert.equal(await p.locator('#spread [aria-disabled=true]').count(), 3)
    await p.click('#enterRoom')
    await p.waitForTimeout(360)
    assert.equal(await p.evaluate(() => resultMusic()), false)
    await p.evaluate(() => checkAgain())
    await p.waitForTimeout(1500)
    assert.equal(await open(), 0)
    await p.click('#memory')
    await p.waitForSelector('#finish[open]')
    assert.equal(await p.evaluate(() => resultMusic()), false)
    await p.keyboard.press('Escape')
    await p.reload()
    await p.click('#resumeStory')
    await p.waitForFunction(() => window.roomStats?.().samples.length > 6)
    await p.waitForTimeout(1700)
    assert.equal(await open(), 0)
    assert(await p.locator('#memory').isVisible())
    console.log('OK auto, album, sketchbook, revisit, reload, music muted:', muted)
    await p.close()
  }
} finally {
  await browser.close()
}
