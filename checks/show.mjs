// node checks/show.mjs "Clock": photographs one thing of the game for judging it by eye: in its open box, on the floor among the
// others, in the hand, put away, in the evening, and on a phone. Puts them on one sheet, show-<name>.jpg in OUT (or /tmp).
// Needs the dev server. About 25 seconds.
import { chromium } from 'playwright'
const wish = (process.argv[2] || '').toLowerCase(), out = process.env.OUT || '/tmp', url = process.env.URL || 'http://localhost:5173/'
const b = await chromium.launch({ channel: 'chrome' })
const visit = async (phone, fn) => {
  const c = await b.newContext({ reducedMotion: 'reduce', ...(phone ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true } : { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 }) }), p = await c.newPage()
  p.setDefaultTimeout(9000); p.on('pageerror', (e) => { console.log('PAGEERROR', e.message); process.exitCode = 1 })
  await p.route(/\/main\.js(\?|$)/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()) + '\n;window.__room={items,boxes}' }) })
  await p.goto(url); await p.waitForFunction(() => window.__room && roomStats().samples.length > 5); await p.waitForTimeout(400)
  const names = await p.evaluate(() => __room.items.map((t) => t.name)), i = names.findIndex((n) => n.toLowerCase() === wish)
  if (i < 0) { console.log('Say which one: ' + names.join(', ')); process.exitCode = 1; return [] }
  const at = (...a) => p.evaluate((a) => roomPoint(...a), a), s = () => p.evaluate(() => roomStats()), wait = (t) => p.waitForTimeout(t), press = (x, y) => (phone ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
  const pictures = [], t = await p.evaluate((i) => { const { kind, wall, boxId } = __room.items[i]; return { kind, wall, boxId } }, i)
  const shoot = async (name, w, h) => {
    const [x, y] = (await s()).screen[i], v = p.viewportSize()
    pictures.push([name, (await p.screenshot({ type: 'jpeg', quality: 88, ...(w ? { clip: { x: Math.max(0, Math.min(v.width - w, x - w / 2)), y: Math.max(0, Math.min(v.height - h, y - h / 2)), width: w, height: h } } : {}) })).toString('base64')])
  }
  // Its own box last, so that the letter, which comes out of the first one, does not cover it.
  const order = [0, 1, 2, 3, 4].filter((n) => n !== t.boxId).concat(t.boxId)
  for (const [k, n] of order.entries()) {
    await press(...(await p.evaluate((n) => { const b = __room.boxes[n]; return roomPoint(b.x, b.y + 0.29, b.z) }, n))); await wait(700); await p.locator('#cut').click()
    if (!k) { await p.waitForSelector('#letter[open]'); await p.locator('#saveLetter').click() }
    if (k === order.length - 1 && !phone) { await p.waitForFunction((n) => roomStats().cartons[n] === 'open', n).then(() => shoot('in its box'), () => {}) }
    await p.waitForFunction((n) => roomStats().cartons[n] === 'gone', n); await wait(400)
  }
  await p.addStyleTag({ content: '#hint{opacity:0!important}' }); if (!phone) await p.mouse.move(4, 745); await wait(500)
  await shoot(phone ? 'phone, the whole room' : 'the whole room'); await shoot(phone ? 'phone, close' : 'on the floor', phone ? 190 : 420, phone ? 118 : 260)
  const pack = (await s()).sealed[i]
  if (!phone) { await p.keyboard.press('t'); await wait(1700); await shoot('on the floor, evening', 420, 260); await p.keyboard.press('t'); await wait(1700) }
  if (!phone && !pack) {
    await press(...(await s()).screen[i]); await wait(250); await p.mouse.move(...(await at(0.2, 0.9, 1.2)), { steps: 8 }); await wait(500); await shoot('in the hand', 420, 260)
    if (t.wall || t.kind === 'clothes') await p.keyboard.press('h'); else if (t.kind === 'linen' || t.kind === 'lamp') await p.locator('#shelve').click(); else await press(...(await at(-0.5, 0.815, 0.42)))
    await wait(1500)
    if ((await s()).placed[i] !== 1) await shoot('put away', 420, 260)
    else { await p.keyboard.press('r'); for (let k = 0; k < 3; k++) await p.keyboard.press('c'); await wait(1100); await p.mouse.move(4, 745); await shoot('on the desk', 420, 260); await p.keyboard.press('t'); await wait(1700); await shoot('on the desk, evening', 420, 260) }
  }
  await c.close()
  return pictures
}
const all = (await Promise.all([visit(false), visit(true)])).flat()
if (all.length) {
  const p = await b.newPage({ viewport: { width: 1800, height: 400 } }), file = `${out}/show-${wish.replace(/\W+/g, '-')}.jpg`
  await p.setContent('<body style="margin:0;background:#f8e3c0;font:600 15px sans-serif;color:#573a31;display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:10px;box-sizing:border-box">' + all.map(([n, d]) => `<div>${n}<img style="display:block;width:100%;margin-top:4px" src="data:image/jpeg;base64,${d}"></div>`).join(''))
  await p.waitForTimeout(200); await p.screenshot({ path: file, fullPage: true, type: 'jpeg', quality: 88 }); console.log(file)
}
await b.close()
