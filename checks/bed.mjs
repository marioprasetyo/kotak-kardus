// node checks/bed.mjs: the empty room and the bed. Tears the plastic, dresses the pillows, makes the bed, hangs the kite and
// the calendar, moves the lamp, and packs everything again. Needs the dev server. Takes about 20 seconds.
import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome' }), url = process.env.URL || 'http://localhost:5173/'
const [PILLOW, BOLSTER, COVER, CASE, SLEEVE, KITE, CALENDAR, LAMP] = [23, 24, 25, 26, 27, 28, 29, 30]
const run = async (name, options, fn) => {
  const c = await b.newContext({ viewport: { width: 1366, height: 768 }, ...options }), p = await c.newPage(), log = []
  const ok = (what, good) => { log.push((good ? 'ok   ' : 'FAIL ') + what); if (!good) process.exitCode = 1 }
  p.setDefaultTimeout(6000); p.on('pageerror', (e) => ok('PAGEERROR ' + e.message, false)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) ok('CONSOLE ' + m.text().slice(0, 300), false) })
  const wait = (t) => p.waitForTimeout(t), s = () => p.evaluate(() => roomStats()), at = (...q) => p.evaluate((q) => roomPoint(...q), q), hint = () => p.locator('#hint').innerText()
  const drag = async (from, to) => { await p.mouse.move(...from); await p.mouse.down(); await p.mouse.move(...to, { steps: 12 }); await wait(220) }
  const carry = async (i, to) => { await drag((await s()).screen[i], to); const q = await s(); await p.mouse.up(); await wait(750); return q }
  const open = async (i, place, first) => { const spot = await at(...place); await (options.hasTouch ? p.touchscreen.tap(...spot) : p.mouse.click(...spot)); await wait(700); await p.locator('#cut').click(); if (first) { await p.waitForSelector('#letter[open]'); await p.locator('#saveLetter').click() } await p.waitForFunction((i) => roomStats().cartons[i] === 'gone', i); await wait(450) }
  try { await p.goto(url); await p.waitForFunction(() => window.roomStats?.().samples.length > 5); await wait(400); await fn({ p, c, ok, wait, s, at, hint, drag, carry, open }) } catch (e) { ok('STOPPED ' + e.message.split('\n')[0], false); await p.screenshot({ path: `${process.env.OUT || '/tmp'}/bed-${name.replace(/\W/g, '')}.png` }) }
  console.log('== ' + name + '\n' + log.join('\n')); await c.close()
}
const NEW = [-1.95, 0.8, 1.05], SHOES = [1.166, 0.3, 1.875]
await Promise.all([
  run('mouse', {}, async ({ p, ok, wait, s, at, hint, drag, carry, open }) => {
    ok('the room starts with nothing in it', !(await s()).visible.some(Boolean))
    await open(4, NEW, true); await open(2, SHOES)
    let q = await s(); ok('packs, covers, kite and calendar lie on the bare bed', [23, 24, 25, 26, 27, 28, 29].every((i) => q.placed[i] === 0 && q.visible[i]))
    q = await carry(SLEEVE, q.screen[BOLSTER]); ok('a cover does not go over the plastic: ' + q.refused, q.zone < 0 && /plastic/.test(q.refused))
    const flat = (await s()).tall[PILLOW]; q = await s()
    await p.mouse.click(...q.screen[PILLOW]); await wait(850); ok('a tap brings the camera to the pack', (await s()).pack === PILLOW)
    await drag([470, 400], [640, 400]); await p.mouse.up(); q = await s(); ok('half a swipe leaves it half torn: ' + q.torn[PILLOW].toFixed(2), q.torn[PILLOW] > 0.2 && q.torn[PILLOW] < 0.8 && q.sealed[PILLOW])
    await drag([470, 400], [900, 400]); await p.mouse.up(); q = await s(); ok('a second swipe bursts it', !q.sealed[PILLOW]); ok(`it grows from ${(flat * 100).toFixed(0)} to ${(q.tall[PILLOW] * 100).toFixed(0)} cm high`, q.tall[PILLOW] > flat * 3)
    await wait(2500); ok('the camera goes back by itself: ' + await hint(), (await s()).pack === undefined && /pillow cover/.test(await hint()))
    q = await carry(BOLSTER, await at(0.2, 0.014, 2.45)); q = await s(); ok('dragging a pack moves it and tears nothing', [3, 5].includes(q.placed[BOLSTER]) && q.sealed[BOLSTER] && !q.torn[BOLSTER])
    await p.mouse.click(...q.screen[BOLSTER]); await wait(850); await p.keyboard.press('Escape'); await wait(700); q = await s(); ok('Esc leaves the pack alone', q.pack === undefined && q.sealed[BOLSTER])
    await p.mouse.click(...q.screen[BOLSTER]); await wait(850); await p.locator('#cut').click(); await p.waitForFunction((i) => !roomStats().sealed[i], BOLSTER); await wait(2500); ok('the button tears it too', true)
    q = await s(); ok('covers and bare pillows do not count yet: ' + await p.locator('#count').innerText(), [COVER, CASE, SLEEVE].every((i) => !q.worn[i]))
    q = await carry(SLEEVE, (await s()).screen[BOLSTER]); ok('the bolster cover finds the bolster: ' + q.dress, q.dress === 'Bolster'); ok('and is worn', (await s()).worn[SLEEVE])
    q = await carry(CASE, (await s()).screen[PILLOW]); ok('the pillow cover finds the pillow: ' + q.dress, q.dress === 'Pillow'); ok('and is worn', (await s()).worn[CASE])
    q = await carry(COVER, await at(-1.9, 0.57, 1.7)); ok('the bed cover finds the bed: ' + q.dress, q.dress === 'Bed'); await wait(1100)
    q = await s(); ok('things on the bed rise with it: ' + [PILLOW, KITE].map((i) => q.positions[i][1].toFixed(3)), [PILLOW, KITE].every((i) => q.positions[i][1] > 0.58 && q.positions[i][1] < 0.61))
    await carry(KITE, await at(2.742, 2, 1.3)); await carry(CALENDAR, await at(-2.742, 1.9, 1)); q = await s(); ok('kite and calendar hang on the walls: ' + [q.placed[KITE], q.placed[CALENDAR]], q.placed[KITE] === 18 && q.placed[CALENDAR] === 17 && q.forms[KITE] && q.forms[CALENDAR])
    await carry(KITE, await at(1.1, 0.002, 2.2)); q = await s(); ok('a kite can lie on the floor again', !q.forms[KITE] && [3, 5].includes(q.placed[KITE]))
    await carry(KITE, await at(-2.742, 1.9, 1)); q = await s(); const gap = Math.hypot(q.positions[KITE][2] - q.positions[CALENDAR][2], q.positions[KITE][1] - q.positions[CALENDAR][1]); ok('two pictures never cover each other: ' + gap.toFixed(2) + ' m apart', q.placed[KITE] === 17 && gap > 0.55)
    await carry(LAMP, await at(-1, 0.795, 0.3)); ok('the lamp stands on the desk', (await s()).placed[LAMP] === 1)
    await p.mouse.click(...(await s()).screen[LAMP]); await wait(200); ok('a tap switches it on', (await p.locator('#time').getAttribute('aria-pressed')) === 'true' && (await s()).selected === undefined)
    await carry(PILLOW, await at(-1.96, 0.6, 0.7)); q = await s(); ok('the pillow goes to the head of the bed', q.placed[PILLOW] === 0 && q.positions[PILLOW][2] < 0.9)
    await p.keyboard.press('t'); await wait(200); await p.locator('#info').click(); await p.locator('#again').click(); await wait(900); q = await s()
    ok('repacking undoes all of it', q.cartons.every((c) => c === 'sealed') && !q.visible.some(Boolean) && q.sealed[PILLOW] && q.sealed[BOLSTER] && !q.worn.some(Boolean) && q.tall[PILLOW] === flat && await p.locator('#count').innerText() === '0 / ' + q.placed.length)
    await open(4, NEW, true); q = await s(); ok('and the box can be opened again', q.placed[PILLOW] === 0 && q.positions[PILLOW][1] < 0.58)
  }),
  run('phone, one finger', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, async ({ p, c, ok, wait, s, open }) => {
    const cdp = await c.newCDPSession(p), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] })
    const swipe = async (a, d) => { await touch('touchStart', ...a); for (let i = 1; i <= 12; i++) { await touch('touchMove', a[0] + ((d[0] - a[0]) * i) / 12, a[1] + ((d[1] - a[1]) * i) / 12); await wait(14) } await touch('touchEnd') }
    await open(4, NEW, true); let q = await s()
    await p.touchscreen.tap(...q.screen[PILLOW]); await wait(900); ok('a tap brings the camera to the pack', (await s()).pack === PILLOW)
    await swipe([260, 200], [560, 200]); q = await s(); ok('one finger tears it', !q.sealed[PILLOW]); await wait(2500)
    q = await s(); await p.touchscreen.tap(...q.screen[SLEEVE]); await wait(250); ok('a tap picks the top cover up', (await s()).selected === SLEEVE)
    await p.locator('#shelve').click(); await wait(400); ok('its button waits for the plastic: ' + await p.locator('#hint').innerText(), !(await s()).worn[SLEEVE])
    await p.keyboard.press('Escape'); await wait(500)
  }),
])
await b.close()
