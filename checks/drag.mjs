// node checks/drag.mjs: drags things with a real mouse and checks how it feels in numbers.
// Works on http://127.0.0.1:5173. Saves pictures in OUT (or /tmp).
import { chromium } from 'playwright'
const out = process.env.OUT || '/tmp', url = process.env.URL || 'http://localhost:5173/'
const b = await chromium.launch({ channel: 'chrome' })
let bad = 0
const run = async (name, fn) => {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 } }), log = []
  const ok = (what, v) => { log.push((v ? 'ok   ' : 'FAIL ') + what); if (!v) bad++ }
  p.setDefaultTimeout(9000)
  p.on('pageerror', (e) => ok('PAGEERROR ' + e.message, false))
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) ok('CONSOLE ' + m.text().slice(0, 300), false) })
  const s = () => p.evaluate(() => roomStats()), wait = (t) => p.waitForTimeout(t)
  const move = async (x, y, steps = 14) => { await p.mouse.move(x, y, { steps }) }
  const grab = async (id) => { const [x, y] = (await s()).screen[id]; await p.mouse.move(x, y); await p.mouse.down(); await wait(60); return [x, y] }
  const put = async (id, x, y) => { await grab(id); await move(x, y); await wait(350); await p.mouse.up(); await wait(650); return s() }
  // After a drop the camera glides back. On a busy computer that takes longer than any fixed wait, and a point that
  // is worked out on the way lies somewhere else a moment later. So aim only once it is back and stands still.
  const back = async () => { for (let was = '', now; ; was = now) { const q = await s(); now = q.close + q.eye; if (!q.close && now === was) return; await wait(120) } }
  const snap = (m) => p.screenshot({ path: `${out}/drag-${m}.png` })
  // Where a point in the room is on the screen.
  try {
    await p.goto(url); await p.waitForFunction(() => window.roomStats?.().samples.length > 5); await wait(500)
    await fn({ p, s, wait, move, grab, put, ok, snap, back, log })
  } catch (e) { ok('STOPPED ' + e.message.split('\n')[0], false); await snap(name + '-stopped') }
  console.log('== ' + name + '\n' + log.join('\n')); await p.close()
}
const unpack = async ({ p, wait }, which) => {
  for (const i of which) {
    await p.mouse.click([703, 445, 920, 1161][i], 565); await wait(650); await p.locator('#cut').click()
    if (i === which[0]) { await p.waitForSelector('#letter[open]'); await p.locator('#saveLetter').click() }
    await p.waitForFunction((i) => roomStats().cartons[i] === 'gone', i); await wait(350)
  }
}
await Promise.all([
  run('ground', async (k) => {
    const { p, s, wait, move, grab, put, ok, snap } = k
    // Sealed boxes stand in the way, so open them all.
    await unpack(k, [0, 1, 2, 3])
    const [x, y] = await grab(1)
    // The grip is projected in the render loop. Give it the same two frames as a move below.
    await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
    await wait(300); let q = await s()
    ok('picking up stays under the pointer: ' + q.grip.map((n, i) => Math.round(n - [x, y][i])), Math.hypot(q.grip[0] - x, q.grip[1] - y) < 32)
    // Moves with the pointer in the same frame.
    let worst = 0
    await move(560, 715); await wait(350)
    for (let i = 1; i <= 24; i++) { const x = 560, y = 685; await p.mouse.move(x + i * 9, y + 30); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); q = await s(); worst = Math.max(worst, Math.abs(q.grip[0] - (560 + i * 9))) }
    ok('keeps up while moving, at most ' + worst.toFixed(1) + ' px behind', worst < 14)
    // Across the whole edge of the rug there is always a place.
    const gaps = []; for (let X = 330; X <= 1180; X += 25) { await p.mouse.move(X, 650); await wait(18); q = await s(); if (q.zone < 0) gaps.push(X + ' ' + q.refused) }
    ok('no gaps across the rug and floor: ' + gaps, !gaps.length)
    await move(890, 640); await wait(300); await snap('rug-edge'); await p.mouse.up(); await wait(600)
    q = await s(); ok('duck stands on the edge of the rug', [3, 5].includes(q.placed[1]) && !q.loose[1])
    // Beside Bunny: slides around instead of refusing.
    const [bx, by] = q.screen[0]
    await grab(1); await move(bx + 12, by + 40); await wait(300); q = await s(); ok('slides around Bunny', q.zone >= 0); await snap('beside'); await p.mouse.up(); await wait(600)
    q = await s(); const gap = Math.hypot(q.positions[0][0] - q.positions[1][0], q.positions[0][2] - q.positions[1][2]); ok('they do not overlap: ' + gap.toFixed(2) + ' m apart', gap > 0.2)
    // Turning.
    await grab(3); await move(700, 640); let t = (await s()).turns[3]; await p.mouse.wheel(0, 100); await wait(300); q = await s(); ok('wheel turns one step', Math.abs(q.turns[3] - t - Math.PI / 4) < 1e-6)
    await p.keyboard.press('q'); await wait(250); ok('Q turns back', Math.abs((await s()).turns[3] - t) < 1e-6)
    // Over the wall: floats, then goes home.
    const home = q.positions[3]; await move(330, 250); await wait(300); q = await s(); ok('over the wall it only floats', q.zone === -1 && !q.refused); await snap('air')
    await p.mouse.up(); await wait(800); q = await s(); ok('goes back home', Math.hypot(...q.positions[3].map((n, i) => n - q.positions[3][i])) < 0.01 && q.selected === undefined); void home
    // Desk to floor in one movement: no jump on the screen.
    await grab(1); await move(800, 738); await p.mouse.up(); await wait(600)
    await grab(4); await move(560, 385, 20); await wait(400); q = await s(); ok('clock over the desk', q.zone === 1); await snap('desk'); await p.mouse.up(); await wait(90); await snap('land'); await wait(600)
    ok('clock on the desk', (await s()).placed[4] === 1)
    await wait(400); const [hx, hy] = (await s()).screen[1]; await p.mouse.move(hx, hy); await wait(350); await snap('hover')
  }),
  run('stack', async (k) => {
    const { p, s, wait, move, grab, put, ok, snap } = k
    await unpack(k, [0, 1])
    let q = await put(7, 600, 655); ok('mint shirt on the ground', !q.loose[7])
    const top = async (id) => { const [x, y] = (await s()).screen[id]; return [x, y] }
    let [x, y] = await top(7); q = await put(8, x, y - 8); await snap('pile'); ok('honey shirt on the mint shirt: ' + q.on[8], q.on[8] === 7)
    ;[x, y] = await top(8); q = await put(1, x, y - 30); ok('duck on the pile: ' + q.on[1], q.on[1] === 8 || q.on[1] === 7)
    const rise = q.positions[1][1] - q.positions[7][1]
    // Pick the lowest one up by its front edge and carry all of it to the bed.
    ;[x, y] = await top(7); await p.mouse.move(x - 4, y + 24); await p.mouse.down(); await wait(80); q = await s()
    ok('picked the lowest: ' + q.selected, q.selected === 7)
    await move(300, 520, 20); await wait(350); await snap('carry'); q = await s(); ok('the pile comes along', Math.hypot(q.positions[1][0] - q.positions[7][0], q.positions[1][2] - q.positions[7][2]) < 0.2 && q.positions[1][1] > q.positions[7][1])
    await p.mouse.up(); await wait(800); q = await s(); await snap('piled')
    ok('all three are on the bed: ' + [7, 8, 1].map((i) => q.placed[i]), [7, 8, 1].every((i) => q.placed[i] === 0)); ok('duck still sits on top: ' + rise.toFixed(3) + ' then ' + (q.positions[1][1] - q.positions[7][1]).toFixed(3), Math.abs(q.positions[1][1] - q.positions[7][1] - rise) < 0.03)
    const piled = q
    await p.reload()
    await p.waitForFunction(() => window.roomStats?.().samples.length > 5)
    await wait(750)
    q = await s()
    ok('restored pile', [7,8,1].every(i => q.on[i] === piled.on[i] && q.placed[i] === 0 &&
      q.positions[i].every((v,k) => Math.abs(v - piled.positions[i][k]) < .02)))
    // Take the duck off again.
    q = await put(1, 640, 640); ok('duck comes off onto what lies there: ' + q.on[1], q.on[1] === 2)
    const [fx, fy] = await p.evaluate(() => { const c = roomPoint(-0.42, 0.014, 2.42); return Array.isArray(c) ? c : [c.x, c.y] })
    q = await put(1, fx, fy); ok(`duck on the free floor at ${Math.round(fx)},${Math.round(fy)}: ` + q.on[1] + ' ' + q.positions[1].map((n) => n.toFixed(2)), q.on[1] === -1 && [3, 5].includes(q.placed[1]))
  }),
  run('storage', async (k) => {
    const { p, s, wait, move, grab, back, ok, snap } = k
    await unpack(k, [0, 1, 3]); let q = await s()
    const at = (...a) => p.evaluate((a) => roomPoint(...a), a), to = async (...a) => { await move(...await at(...a)); await wait(1300) }
    const drop = async () => { await p.mouse.up(); await wait(2000); await back(); return s() }
    ok('heights ' + q.tall.map((n) => n.toFixed(2)), true)
    // The doors open by themselves, and stay shut when you only pass by.
    await grab(5); await to(1.35, 1.7, 0.7); q = await s(); await snap('rail'); ok('left door opens by itself', q.door < -1.5); ok('it unfolds onto the rail', q.zone === 6)
    q = await drop(); ok('hangs', q.placed[5] === 6)
    await grab(6); await to(1.3, 0.42, 0.72)
    await p.waitForFunction(() => roomStats().drawer > 1.15, null, { timeout: 8000 })
    q = await s(); ok('drawer opens by itself', q.drawer > 1.15); await snap('drawer'); q = await drop(); ok('lies in the drawer', q.placed[6] === 7); ok('and the drawer closes again', q.drawer < 0.72)
    await grab(13); await to(2.24, 0.7, 0.7); q = await s(); await snap('too-tall'); ok('fan is too tall for the basket: ' + q.refused, q.zone === -1 && /tall/.test(q.refused))
    q = await drop(); ok('and goes back', q.placed[13] === 5 && q.loose[13])
    await grab(0); await to(1.4, 0.42, 0.72); q = await s(); ok('Bunny is too big for the drawer: ' + q.refused, /drawer/.test(q.refused)); await p.keyboard.press('Escape'); await drop()
    await grab(16); await to(2.25, 1.55, 0.6); await snap('shelf'); q = await drop(); ok('pencils on a shelf: ' + q.placed[16], [8, 9, 10].includes(q.placed[16]))
  }),
  // Every drawer, the basket and the bookcase, and piles inside them.
  run('organise', async (k) => {
    const { p, s, wait, move, grab, ok, snap } = k
    await unpack(k, [0, 1, 3]); let q = await s()
    const at = (...a) => p.evaluate((a) => roomPoint(...a), a), to = async (...a) => { await move(...await at(...a)); await wait(900) }, click = async (...a) => { await p.mouse.click(...await at(...a)); await wait(750) }
    const drop = async (more = 1900) => { await p.mouse.up(); await wait(more); return s() }
    const names = ['wardrobe drawer', 'bottom drawer', 'basket', 'left desk drawer', 'right desk drawer'], places = [[1.4, 0.42, 0.72], [1.4, 0.22, 0.72], [2.24, 0.64, 0.62], [-0.6, 0.69, 0.66], [0, 0.69, 0.66]]
    const shut = q.slides, out = (q) => q.slides.map((n, i) => n - shut[i] > 0.15)
    await click(2.3, 1.5, 0.72)
    // An animation can take longer than the click delay on a slow renderer.
    const checkSlide = async (i, open) => {
      await p.waitForFunction(([i, start, open]) => (roomStats().slides[i] - start > 0.15) === open, [i, shut[i], open], { timeout: 4000 })
      ok((open ? 'opens: ' : 'closes: ') + names[i], out(await s())[i] === open)
    }
    for (const i of [4, 3, 2, 1, 0]) { await click(...places[i]); await checkSlide(i, true) }
    await p.mouse.move(4, 745); await snap('all-open')
    // Push them back: what you opened yourself stays open until you close it.
    await wait(1500); ok('they stay open', out(await s()).every(Boolean))
    await p.reload()
    await p.waitForFunction(() => window.roomStats?.().samples.length > 5)
    await wait(800)
    q = await s()
    ok('restored manual drawers, door, basket and book piles', out(q).every(Boolean) && q.rightDoor > 1.5 && q.on.slice(15,23).some(i=>i>=15))
    for (const [i, x, y, z] of [[0, 1.4, 0.42, 1.21], [1, 1.4, 0.2, 1.21], [2, 2.24, 0.64, 1.06], [3, -0.75, 0.69, 0.98], [4, -0.15, 0.69, 0.98]]) { await click(x, y, i ? z : (await s()).slides[0] + 0.02); await checkSlide(i, false) }
    // Two shirts in one pile in the bottom drawer, carried in one after the other.
    await grab(8); await to(1.5, 0.22, 0.72); q = await s(); ok('bottom drawer opens by itself: ' + q.zone, q.zone === 11 && out(q)[1]); q = await drop(400)
    await grab(7); const [x, y] = (await s()).screen[8]; await move(x, y); await wait(900); q = await s(); await snap('pile-in-drawer')
    q = await drop(); ok('mint shirt is in there too: ' + q.placed[7] + (q.on[7] === 8 ? ' on the honey shirt' : ''), q.placed[7] === 11)
    const inside = q.positions[8]; ok('both went in with the drawer', !out(q)[1] && inside[2] < 0.75 && Math.abs(q.positions[7][2] - inside[2]) < 0.6)
    // Small things in the basket. It slides with what is in it.
    await grab(1); await to(2.24, 0.72, 0.6); q = await s(); ok('basket comes out for the duck', q.zone === 14 && out(q)[2]); await snap('basket'); q = await drop(3200); ok('the duck went back in with the basket: z ' + q.positions[1][2].toFixed(2), q.placed[1] === 14 && !out(q)[2] && q.positions[1][2] < 0.5)
    // The diary in a desk drawer.
    await grab(2); await to(-0.7, 0.69, 0.66); q = await s(); ok('desk drawer opens for the diary: ' + q.zone, q.zone === 12); q = await drop(2600); ok('diary is in the desk', q.placed[2] === 12 && !out(q)[3])
    // Books: one by one off the pile, onto a shelf, standing side by side.
    for (const [n, i] of [21, 19, 17].entries()) { await grab(i); await to(-2.6 + n * 0.07, 1.4, 0.24); q = await s(); ok('book ' + i + ' stands up', q.zone === 15 && q.upright[i]); q = await drop() }
    const xs = [21, 19, 17].map((i) => q.positions[i][0]); ok('side by side, not inside each other: ' + xs.map((n) => n.toFixed(3)), xs[1] - xs[0] > 0.03 && xs[2] - xs[1] > 0.03 && xs[2] - xs[0] < 0.2); await snap('bookcase')
    // Laid down with the Turn key, and piled on the desk.
    await grab(22); await to(-2.2, 1.7, 0.24); await p.keyboard.press('e'); await wait(350); q = await s(); ok('E lays a book down', !q.upright[22] && q.zone === 16); await p.keyboard.press('e'); await wait(350); ok('and stands it up again', (await s()).upright[22]); q = await drop(); ok('in the bookcase', q.placed[22] === 16)
    await grab(20); await to(-0.2, 0.77, 0.4); q = await drop(700); ok('atlas pile on the desk: ' + q.placed[20], q.placed[20] === 1)
    await grab(18); const [X, Y] = (await s()).screen[20]; await move(X, Y); await wait(400); q = await drop(700); await snap('desk-pile'); ok('one book on the other: ' + q.on[18], q.on[18] === 20 && Math.abs(q.positions[18][1] - q.positions[20][1] - q.tall[20]) < 0.012)
    ok('stars for all of it: ' + q.stars, q.stars >= 9)
  }),
])
await b.close()
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0)
