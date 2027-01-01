// Touch-only walkthrough of the story room. Run against the story preview.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const b = await chromium.launch({ channel: 'chrome' })
const width = Number(process.argv[2]) || 844, height = width === 844 ? 390 : 375
const p = await b.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true })
const errors = []
p.on('pageerror', e => errors.push(e.message))
p.setDefaultTimeout(10000)
const client = await p.context().newCDPSession(p)
const swipe = async (x, y, dx, dy = 0, pause = 0) => {
  const send = (type, f) => client.send('Input.dispatchTouchEvent', {
    type, touchPoints: f == null ? [] : [{ x: x + dx * f, y: y + dy * f }],
  })
  await send('touchStart', 0)
  for (let i = 1; i <= 10; i++) await send('touchMove', i / 10)
  if (pause) await p.waitForTimeout(pause)
  await send('touchEnd')
}
const tap = (...point) => p.touchscreen.tap(...point)
const point = (...xyz) => p.evaluate(xyz => roomPoint(...xyz), xyz)
const selected = () => p.evaluate(() => roomStats().selected)
const button = id => p.locator('#' + id).tap()
const rest = () => p.waitForTimeout(650)
const open = async i => {
  await tap(...await p.evaluate(i => {const t = roomParts.boxes[i]; return roomPoint(t.x,t.y+.29,t.z)}, i))
  await button('cut')
  if (!i) {
    await button('seePrint')
    await button('framePrint')
  }
  await p.waitForFunction(i => roomStats().cartons[i] === 'gone', i)
  await rest()
}
try {
  await p.goto(process.env.URL || 'http://127.0.0.1:5193/?room')
  await p.waitForFunction(() => window.roomStats?.().samples.length > 6)
  await rest()
  const origin = await point(0, 1, 0)
  await swipe(width * .52, height * .35, -72)
  await rest()
  assert.ok((await point(0, 1, 0))[0] < origin[0] - 35, 'Swipe the room with one finger')
  await button('home')
  await rest()
  assert.ok(Math.abs((await point(0,1,0))[0]-origin[0]) < 2)
  await open(0)
  const item = i => p.evaluate(i => roomStats().screen[i], i)
  await tap(...await item(1))
  assert.equal(await selected(), 1, 'Pick up duck')
  for (let i=0; i<10; i++) {
    await swipe(width * .52, height * .35, i%2 ? 45 : -45)
    assert.equal(await selected(), 1, 'Swiping while carrying must not drop')
  }
  await rest()
  const span = async () => (await point(1,1,0))[0] - (await point(-1,1,0))[0]
  const before = await span()
  await button('zoomIn')
  await rest()
  assert.ok(await span() > before * 1.1)
  await button('zoomOut')
  await rest()
  assert.ok(Math.abs(await span() - before) < 2)
  await button('home')
  await rest()
  assert.equal(await selected(), 1)
  await button('cancelCarry')
  assert.equal(await selected(), undefined)
  await rest()
  console.log('Camera, ten swipes while carrying, zoom and cancel OK')
  for (const i of [5,6,4,3,2,1]) await open(i)
  assert.equal(await p.evaluate(() => roomStats().placed.filter(i=>i>=0).length),55)
  const socks = await p.evaluate(() => roomParts.items.find(t => t.kind === 'socks' && roomParts.hit(...roomStats().screen[t.index]) === t)?.index)
  assert.ok(socks != null, 'Find a visible pair of socks')
  await tap(...await item(socks))
  assert.equal(await selected(), socks)
  await button('view')
  await button('focusDrawers')
  await rest()
  const aboveFloor = await p.evaluate(i => roomStats().positions[i][1], socks)
  assert.ok(aboveFloor > 0, 'Carried item stays above the floor in a close-up')
  await tap(...await point(1.3,.4,.724))
  await p.waitForFunction(() => roomStats().drawer > 1.15)
  assert.equal(await selected(), socks, 'Open drawer while carrying')
  await rest()
  await tap(...await point(1.55,.43,.99))
  await p.waitForFunction(i => roomStats().placed[i] === 7, socks)
  assert.equal(await selected(), undefined)
  await rest()
  assert.deepEqual(errors, [])
  console.log('Seven boxes, socks into drawer with one finger OK', width)
} finally {
  await p.screenshot({path: '/tmp/lia-phone-' + width + '.png'})
  await b.close()
}
