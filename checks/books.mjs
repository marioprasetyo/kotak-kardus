// node checks/books.mjs: sorts the books in the bookcase with a real mouse and with a finger. The others must make way,
// the row must stay neat, and no book may go through another one, not in any picture. Name parts to run only those:
// mouse, finger, still (reduced motion), shelf (in the wardrobe, by tapping). Without names two at a time, about a minute.
import { chromium } from 'playwright'
const out = process.env.OUT || '/tmp', url = process.env.URL || 'http://localhost:5173/', b = await chromium.launch({ channel: 'chrome' })
let bad = 0
const BOOKS = [21, 19, 17, 15, 22, 20, 18], UP = 16
const only = process.argv.slice(2), queue = [['mouse', 1366, 768], ['finger', 844, 390], ['still', 1366, 768], ['shelf', 1366, 768]].filter(([n]) => !only.length || only.includes(n))
const play = async ([name, width, height]) => {
  const touch = name === 'finger', c = await b.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1, reducedMotion: name === 'still' ? 'reduce' : 'no-preference' }), p = await c.newPage(), log = []; let told = false
  const ok = (what, v) => { log.push((v ? 'ok   ' : 'FAIL ') + what); if (!v) bad++ }
  p.setDefaultTimeout(9000); p.on('pageerror', (e) => { ok('PAGEERROR ' + e.message, false); if (told) console.log(name + ' FAIL PAGEERROR ' + e.stack.slice(0, 400)) })
  const s = () => p.evaluate(() => roomStats()), wait = (t) => p.waitForTimeout(t), at = (...q) => p.evaluate((q) => roomPoint(...q), q), snap = (m) => p.screenshot({ path: `${out}/books-${name}-${m}.png` })
  const cdp = touch && await c.newCDPSession(p), LIFT = touch ? 58 : 0
  const send = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  let hand = [0, 0]
  const down = async (x, y) => { hand = [x, y]; if (touch) return send('touchStart', x, y); await p.mouse.move(x, y); await p.mouse.down() }
  const move = async (x, y, steps = 10) => { const [a, d] = hand; for (let i = 1; i <= steps; i++) { const q = [a + (x - a) * i / steps, d + (y - d) * i / steps]; touch ? await send('touchMove', ...q) : await p.mouse.move(...q); await wait(12) } hand = [x, y] }
  const up = () => (touch ? send('touchEnd') : p.mouse.up())
  // The row as it stands, from left to right, and the biggest gap in it.
  const row = (z = UP) => p.evaluate((z) => { const r = roomParts.items.filter((t) => t.slot === z && t.book && t.upright).sort((a, b) => a.rest.x - b.rest.x); return { ids: r.map((t) => t.index), x: r.map((t) => t.rest.x), w: r.map((t) => t.w), gap: Math.max(0, ...r.slice(1).map((t, i) => t.rest.x - t.w - r[i].rest.x - r[i].w)) } }, z)
  // Where you see the back of a book, and the place between two of them.
  const spine = async (i) => at(...await p.evaluate((i) => { const t = roomParts.items[i], { x, y, z } = t.obj.position; return [x, y + t.tall / 2, z + t.d] }, i))
  const between = async (r, k) => { const l = k ? r.x[k - 1] + r.w[k - 1] : r.x[0] - r.w[0] - 0.01, q = k < r.x.length ? r.x[k] - r.w[k] : l + 0.012; const [x, y] = await at((l + q) / 2, 1.68, 0.236); return [x, y + LIFT] }
  const hold = async (i) => { await down(...await spine(i)); await wait(40); ok(`  takes book ${i}`, (await s()).selected === i) }
  const same = (a, c) => a.join() === c.join()
  try {
    await p.goto(url); await p.waitForFunction(() => window.roomStats?.().samples.length > 5)
    // Every picture: how deep any two books are inside each other.
    await p.evaluate(() => { window.deep = [0, '']; window.frames = 0; window.worst = {}; const look = () => { frames++; const l = roomParts.items.filter((t) => t.book && t.upright && !t.on && t.slot >= 0 && t.obj.position.y > 1.1); for (const [i, a] of l.entries()) for (const c of l.slice(i + 1)) { const d = Math.min(a.w + c.w - Math.abs(a.obj.position.x - c.obj.position.x), a.d + c.d - Math.abs(a.obj.position.z - c.obj.position.z), Math.min(a.obj.position.y + a.tall, c.obj.position.y + c.tall) - Math.max(a.obj.position.y, c.obj.position.y)); if (d > deep[0]) deep = [d, a.name + ' in ' + c.name]; if (d > 0.003) { const n = (t) => t.name + (t.flight ? ' (in the air ' + t.flight.age.toFixed(2) + ' of ' + t.flight.duration.toFixed(2) + ')' : t.slide[0] || t.part ? ' (slides)' : roomStats().selected === t.index ? ' (in the hand)' : ''), key = [a, c].map((t) => t.flight ? 'air' : t.slide[0] || t.part ? 'slides' : roomStats().selected === t.index ? 'hand' : 'still').sort().join('+'); if (!(worst[key]?.[0] > d)) worst[key] = [d, n(a), n(c)] } } requestAnimationFrame(look) }; look() })
    const box = await p.evaluate(() => { const b = roomParts.boxes[3]; return roomPoint(b.x, b.y + 0.25, b.z) })
    const press = (x, y) => (touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
    await press(...box); await wait(name === 'still' ? 200 : 650); await p.locator('#cut').click(); await p.waitForSelector('#letter[open]'); await p.locator('#saveLetter').click(); await p.waitForFunction(() => roomStats().cartons[3] === 'gone'); await wait(400)
    if (name === 'shelf') {
      // A shelf in the wardrobe with something else on it: books go round it, it never moves. And everything by tapping.
      const to = async (x, y = 1.56) => at(x, y, 0.66), drop = async (i, x) => { await down(...(await s()).screen[i]); await wait(60); await move(...await to(x)); await wait(1300); await move(...await to(x), 3); await wait(250); await up(); await wait(1900) }
      await drop(16, 2.24); let q = await s(); const mug = q.positions[16][0]; ok('pencils stand on the shelf: ' + q.placed[16], q.placed[16] === 9)
      await drop(21, 2.02); await drop(19, 2.06); await drop(17, 2.235)
      q = await s(); const r = await row(9), gap = await p.evaluate(() => { const [m, ...l] = [16, 21, 19, 17].map((i) => roomParts.items[i]); return Math.min(...l.map((t) => Math.abs(t.rest.x - m.rest.x) - t.w - m.dx)) })
      ok(`three books beside the pencils, which did not move: ${r.ids}, ${(gap * 1000).toFixed(1)} mm apart`, r.ids.length === 3 && gap > 0 && q.positions[16][0] === mug); await snap('pencils')
      const first = r.ids[0], other = r.ids[1], [x1, x2] = r.x
      await press(...(await s()).screen[first]); await wait(500); ok('a tap takes a book', (await s()).selected === first)
      await press(...await to(x2 + 0.012, 1.52)); await wait(700); const r2 = await row(9)
      ok(`and a tap puts it on the other side of its neighbour: ${r.ids} became ${r2.ids}`, r2.ids[0] === other && r2.ids[1] === first && x1 < x2)
      await snap('end')
      await press(...(await s()).screen[other]); await wait(200); await p.locator('#info').click(); await p.locator('#again').click(); await wait(700)
      ok('packing everything again leaves nothing behind', await p.evaluate(() => roomParts.items.every((t) => t.slot === -1 && !t.part && !t.slide[0])))
      return
    }
    for (const i of BOOKS) { await press(...(await s()).screen[i]); await wait(50); await p.locator('#shelve').click(); await wait(380) }
    let r = await row(); ok('the button puts all seven in a row, without moving any: ' + r.ids, same(r.ids, BOOKS) && r.gap < 0.003)
    const start = r.x[0] - r.w[0]
    // Far away first: take the second and bring it between the fifth and the sixth. The camera comes closer meanwhile.
    await hold(19); r = await row(); let rest = { x: r.x.filter((_, i) => r.ids[i] !== 19), w: r.w.filter((_, i) => r.ids[i] !== 19), ids: r.ids.filter((i) => i !== 19) }
    await move(...await between(rest, 4)); await wait(1500); await move(...await between(rest, 4), 4); await wait(350)
    let q = await s(); ok('the camera comes closer', q.close === 'bookcase'); await snap('held')
    const open = await p.evaluate((ids) => ids.map((i) => roomParts.items[i].obj.position.x), rest.ids); ok('the others make way while you hold it', open[1] < rest.x[1] - 0.03 && Math.abs(open[4] - rest.x[4]) < 0.001)
    // From here on the camera has to rest.
    let eye = q.eye; for (let i = 0; i < 20; i++) { await wait(100); const e = (await s()).eye; if (Math.hypot(...e.map((n, k) => n - eye[k])) < 1e-5) break; eye = e }
    await up(); await wait(550); r = await row(); ok('it stands there, the row is neat and in its place: ' + r.ids, same(r.ids, [21, 17, 15, 22, 19, 20, 18]) && r.gap < 0.003 && Math.abs(r.x[0] - r.w[0] - start) < 0.002)
    // Sorting on, close by: the camera waits for the next one. By size, the tallest first.
    const tall = await p.evaluate((l) => l.slice().sort((a, b) => roomParts.items[b].book.up[2] - roomParts.items[a].book.up[2]), BOOKS)
    for (const [k, i] of tall.entries()) {
      r = await row(); if (r.ids[k] === i) continue
      await hold(i); const o = r.ids.indexOf(i); rest = { x: r.x.filter((_, n) => n !== o), w: r.w.filter((_, n) => n !== o) }
      await move(...await between(rest, k), 6); await wait(180); await up(); await wait(420)
    }
    r = await row(); ok('sorted by size: ' + r.ids, same(r.ids, tall) && r.gap < 0.003); await snap('sorted')
    q = await s(); { const far = Math.hypot(...q.eye.map((n, i) => n - eye[i])); ok(`the camera stayed still while sorting: ${q.close}, moved ${(far * 1000).toFixed(1)} mm`, q.close === 'bookcase' && far < 0.002) }
    // Changing your mind: everything goes back.
    await hold(tall[3]); await move(...await between(r, 6), 6); await wait(250); await p.keyboard.press('Escape'); await up(); await wait(600)
    const back = await row(), real = await p.evaluate((ids) => ids.map((i) => roomParts.items[i].obj.position.x), back.ids); ok('Escape puts everything back', same(back.ids, r.ids) && real.every((x, i) => Math.abs(x - r.x[i]) < 0.0005))
    // One to the board below: the hole closes.
    await hold(tall[2]); { const [x, y] = await at(-2.3, 1.36, 0.236); await move(x, y + LIFT) } await wait(300); await up(); await wait(650)
    r = await row(); const low = await row(15); ok('one goes to the board below and the hole closes: ' + low.ids + ' / ' + r.ids, same(low.ids, [tall[2]]) && same(r.ids, tall.filter((_, i) => i !== 2)) && r.gap < 0.003)
    await wait(3200); q = await s(); ok('the camera goes back by itself', !q.close)
    const [deep, frames] = await p.evaluate(() => [window.deep, window.frames]); ok(`no book goes through another, in ${frames} pictures: at most ${(deep[0] * 1000).toFixed(1)} mm ${deep[1]}`, deep[0] < 0.003 && frames > 200)
    for (const [k, w] of Object.entries(await p.evaluate(() => worst))) log.push('       ' + k + ': ' + (w[0] * 1000).toFixed(1) + ' mm, ' + w.slice(1).join(' and '))
    await snap('end')
  } catch (e) { ok('STOPPED ' + e.message.split('\n')[0], false); await snap('stopped') }
  finally { await wait(200); told = true; console.log('== ' + name + '\n' + log.join('\n')); await c.close() }
}
await Promise.all([0, 1].map(async () => { while (queue.length) await play(queue.shift()) }))
await b.close(); console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0)
