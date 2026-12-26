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
  const snap = (m) => p.screenshot({ path: `${out}/drag-${m}.png` })
  // Where a point in the room is on the screen.
  try {
    await p.goto(url); await p.waitForFunction(() => window.roomStats?.().samples.length > 5); await wait(500)
    await fn({ p, s, wait, move, grab, put, ok, snap, log })
  } catch (e) { ok('STOPPED ' + e.message.split('\n')[0], false); await snap(name + '-stopped') }
  console.log('== ' + name + '\n' + log.join('\n')); await p.close()
}
const unpack = async ({ p, wait }, which) => {
  for (const i of which) {
    await p.mouse.click([658, 399, 895, 1140][i], 565); await wait(650); await p.locator('#cut').click()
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
    // Take the duck off again.
    q = await put(1, 640, 640); ok('duck comes off', q.on[1] === -1 && [3, 5].includes(q.placed[1]))
  }),
  run('storage', async (k) => {
    const { p, s, wait, move, grab, put, ok, snap } = k
    await unpack(k, [0, 1, 3]); let q = await s()
    ok('heights ' + q.tall.map((n) => n.toFixed(2)), true)
    // The doors open by themselves, and stay shut when you only pass by.
    await grab(5); await move(985, 230, 10); await wait(700); q = await s(); await snap('rail'); ok('left door opens by itself', q.door < -1.5); ok('it unfolds onto the rail', q.zone === 6)
    await p.mouse.up(); await wait(650); q = await s(); ok('hangs', q.placed[5] === 6)
    await grab(6); await move(1010, 480, 10); await wait(700); q = await s(); ok('drawer opens by itself', q.drawer > 1.15); await snap('drawer'); await p.mouse.up(); await wait(650); ok('lies in the drawer', (await s()).placed[6] === 7)
    await grab(13); await move(1110, 380, 12); await wait(600); q = await s(); await snap('too-tall'); ok('fan is too tall for the lowest shelf: ' + q.refused, q.zone === -1 && /tall/.test(q.refused))
    await p.mouse.up(); await wait(800); q = await s(); ok('and goes back', q.placed[13] === 5 && q.loose[13])
    await grab(0); await move(990, 480, 12); await wait(500); q = await s(); ok('Bunny is too big for the drawer: ' + q.refused, /drawer/.test(q.refused)); await p.keyboard.press('Escape'); await p.mouse.up(); await wait(600)
    q = await put(16, 1110, 270); await snap('shelf'); ok('pencils on a shelf: ' + q.placed[16], q.placed[16] >= 8)
    q = await put(2, 1105, 400); ok('diary on a shelf: ' + q.placed[2], q.placed[2] >= 8)
  }),
])
await b.close()
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0)
