// Plays by finger on an upright phone, a sideways phone and a tablet at the same time.


import { chromium } from 'playwright'
const out = (process.env.OUT || '/tmp') + '/', tag = process.argv[2] || 't'
const b = await chromium.launch({ channel: 'chrome' })
const kinds = { small: [667, 375, 2], wide: [844, 390, 3], tablet: [820, 1180, 2], tabletWide: [1180, 820, 2] }
const only = process.argv[3]
await Promise.all(Object.entries(kinds).filter(([n]) => !only || n === only).map(async ([n, [width, height, dpr]]) => {
  const c = await b.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true })
  const p = await c.newPage(); p.setDefaultTimeout(7000)
  const log = [], ok = (name, v) => log.push((v ? 'ok   ' : 'FAIL ') + name)
  p.on('pageerror', e => log.push('PAGEERROR ' + e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) log.push('CONSOLE ' + m.text().slice(0, 200)) })
  const cdp = await c.newCDPSession(p)
  const touch = (type, ...pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id = 0]) => ({ x, y, id })) })
  const swipe = async (x, y, X, Y, hold) => { await touch('touchStart', [x, y]); for (let i = 1; i <= 12; i++) { await touch('touchMove', [x + (X - x) * i / 12, y + (Y - y) * i / 12]); await p.waitForTimeout(16) } if (!hold) await touch('touchEnd') }
  const s = () => p.evaluate(() => roomStats()), wait = t => p.waitForTimeout(t)
  const snap = m => p.screenshot({ path: `${out}${tag}-${n}-${m}.png` })
  try {
    await p.goto(process.env.URL || 'http://localhost:5173/'); await p.waitForFunction(() => window.roomStats?.().samples.length > 8); await wait(700)
    await snap('start')
    if (process.env.DBG) await p.evaluate(() => { window.ev = []; for (const k of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']) addEventListener(k, e => ev.push(k.slice(7) + ':' + e.pointerId + '@' + Math.round(e.clientX) + ',' + Math.round(e.clientY) + ' ' + (e.target.id || e.target.tagName)), true) })
    let q = await s(); log.push(`     picture ${q.width}x${q.height}`)
    const small = await p.evaluate(() => [...document.querySelectorAll('button')].filter(e => e.offsetParent && (e.getBoundingClientRect().width < 44 || e.getBoundingClientRect().height < 44)).map(e => e.id))
    ok('buttons are thumb-sized ' + small, !small.length)
    const cover = await p.evaluate(() => { const r = [...document.querySelectorAll('nav button:not([hidden]),#history,#memory,#wide,header section')].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(e => [e.id || e.tagName, e.getBoundingClientRect()]).filter(([, a]) => a.width); const bad = []; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const [, a] = r[i], [, d] = r[j]; if (a.left < d.right && d.left < a.right && a.top < d.bottom && d.top < a.bottom) bad.push(r[i][0] + '/' + r[j][0]) } return bad.concat(r.filter(([, a]) => a.right > innerWidth + 1 || a.left < -1 || a.bottom > innerHeight + 1).map(([k]) => k + ' off screen')) })
    ok('nothing overlaps ' + cover, !cover.length)
    let [x, y] = q.screen[0]; await p.touchscreen.tap(x, y); await wait(750)
    await snap('box')
    await swipe(width * .2, height * .45, width * .9, height * .45)
    await p.waitForSelector('#letter[open]'); await wait(350); await snap('letter')
    await p.locator('#saveLetter').tap(); await p.waitForFunction(() => roomStats().cartons[0] === 'gone'); await wait(700)
    ok('box opened by swiping', true)
    await snap('spilled')
    q = await s();[x, y] = q.screen[1]
    await p.touchscreen.tap(x + 13, y + 6); await wait(250); q = await s()
    ok('a near miss still picks up the duck', q.selected === 1)
    await snap('held')
    await p.locator('#turn').tap(); await wait(200)
    ok('turn button keeps it held', (await s()).selected === 1)
    await touch('touchStart', [x, y - 40]); await touch('touchCancel'); await wait(450)
    ok('a cancelled touch lets go', (await s()).selected === undefined)
    q = await s();[x, y] = q.screen[0]
    await swipe(x, y, x + 24, y + 26, true); await wait(260); await snap('drag')
    ok('dragging holds Bunny', (await s()).selected === 0)
    if (process.env.DBG) await p.evaluate(() => { ev.length = 0 })
    const before = (await s()).turns[0]; await touch('touchStart', [x + 24, y + 26, 0], [x + 90, y + 60, 1]); await wait(60); await touch('touchEnd', [x + 90, y + 60, 1]); await wait(120)
    q = await s(); if (process.env.DBG) log.push(JSON.stringify([before, q.turns[0], q.selected, await p.evaluate(() => ev)])); ok('second touch neither rotates nor drops', q.selected === 0 && q.turns[0] === before)
    await touch('touchEnd'); await wait(600)
    q = await s(); ok('Bunny lands: ' + q.placed[0], q.placed[0] >= 0 && q.selected === undefined)
    // One finger moves the room. Two fingers and pinch remain optional.
    const seen = async () => JSON.stringify((await s()).screen[2])
    let was = await seen(); await swipe(width * .55, height * .12, width * .25, height * .12); await wait(500)
    ok('one finger moves the camera', was !== await seen())
    await p.locator('#home').tap(); await wait(550)
    const two = async (ax, ay, bx, by, cx, cy, dx, dy) => { await touch('touchStart', [ax, ay, 0], [bx, by, 1]); for (let i = 1; i <= 10; i++) { const f = i / 10; await touch('touchMove', [ax + (cx - ax) * f, ay + (cy - ay) * f, 0], [bx + (dx - bx) * f, by + (dy - by) * f, 1]); await p.waitForTimeout(16) } await touch('touchEnd'); await wait(550) }
    was = await seen(); await two(width * .6, height * .3, width * .7, height * .3, width * .4, height * .3, width * .5, height * .3)
    ok('two fingers look around', was !== await seen()); await snap('looked')
    q = await s(); const [x1, y1] = q.screen[1]; await p.touchscreen.tap(x1, y1); await wait(250)
    if ((await s()).selected === 1) { if (process.env.DBG) await p.evaluate(() => { ev.length = 0 }); was = await seen(); await two(width * .4, height * .3, width * .5, height * .3, width * .5, height * .3, width * .6, height * .3); if (process.env.DBG) log.push(JSON.stringify([(await s()).selected, was, await seen(), await p.evaluate(() => ev.filter(e => !e.startsWith('move')))])); ok('looking around keeps the duck in hand', (await s()).selected === 1 && was !== await seen()) } else log.push('     duck out of view, skipped')
    await p.locator('#home').tap(); await wait(500)
    if (process.env.DBG) await p.evaluate(() => { ev.length = 0 }); was = q = (await s()).screen; await two(width * .45, height * .3, width * .55, height * .3, width * .2, height * .3, width * .8, height * .3); q = (await s()).screen
    if (process.env.DBG) log.push(JSON.stringify([was[0], was[4], q[0], q[4], await p.evaluate(() => ev.filter(e => !e.startsWith('move')))])); ok('pinching zooms', Math.abs(q[0][0] - q[4][0]) > Math.abs(was[0][0] - was[4][0]) * 1.2)
    await p.locator('#home').tap(); await wait(400)
    if (n === 'wide') {
      const pick = async i => p.touchscreen.tap(...(await s()).screen[i])
      if ((await s()).selected !== 1) await pick(1)
      await swipe(width * .52, height * .34, width * .42, height * .34)
      ok('swipe keeps the duck', (await s()).selected === 1)
      await p.locator('#zoomIn').tap(); await wait(400)
      const zoomed = await seen()
      await p.locator('#zoomOut').tap(); await wait(400)
      ok('zoom with buttons while carrying', zoomed !== await seen() && (await s()).selected === 1)
      await p.locator('#view').tap()
      await p.locator('#focusDrawers').tap(); await wait(800)
      await p.touchscreen.tap(...await p.evaluate(() => roomPoint(1.3, .4, .724)))
      await p.waitForFunction(() => roomStats().drawer > 1.15)
      ok('drawer opens without dropping', (await s()).selected === 1)
      await p.locator('#cancelCarry').tap()
      ok('cancel returns the item', (await s()).selected === undefined)
      await p.locator('#home').tap(); await wait(700)
    }
    await p.locator('#time').tap(); await wait(1700); await snap('evening')
    await p.locator('#info').tap(); await wait(300); await snap('help'); await p.locator('#close').tap()
    await p.evaluate(() => new Promise(r => setTimeout(r, 1800)))
  } catch (e) { log.push('STOPPED ' + e.message.split('\n')[0]); await snap('stopped') }
  if (n === 'small') { await p.setViewportSize({ width: 375, height: 667 }); await wait(400); ok('upright phone asks to be turned', await p.locator('#sideways').isVisible()); await snap('upright'); await p.setViewportSize({ width: 667, height: 375 }); await wait(300); ok('card leaves when sideways', !(await p.locator('#sideways').isVisible())) }
  console.log('== ' + n + '\n' + log.join('\n'))
  await c.close()
}))
await b.close()
