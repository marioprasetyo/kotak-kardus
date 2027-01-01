// The line of help never covers what you need, goes away once you did what it says, and the help window finds a loose item.
// Run against the story preview, about a minute. Names of sizes as arguments run only those.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const SIZES = {
  phone: { width: 844, height: 390, touch: true },
  small: { width: 667, height: 375, touch: true },
  tablet: { width: 1180, height: 820, touch: true },
  computer: { width: 1280, height: 720 },
  calm: { width: 1440, height: 900, calm: true },
}
const SAVED = 'kotak-room-1995-v1'
const wanted = process.argv.slice(2)
const browser = await chromium.launch({ channel: 'chrome' })

// Which things you could pick up, and which buttons, are behind the line of help.
const behindHelp = () => {
  const r = document.querySelector('#hint').getBoundingClientRect(), found = new Set()
  for (let x = r.left; x <= r.right; x += 6) for (let y = r.top; y <= r.bottom; y += 6) {
    const t = roomParts.hit(x, y)
    if (t?.obj) found.add(t.name)
  }
  for (const e of document.querySelectorAll('button, header .paper')) {
    const q = e.getBoundingClientRect()
    if (q.width && getComputedStyle(e).opacity > 0 && q.left < r.right && r.left < q.right && q.top < r.bottom && r.top < q.bottom) found.add('the button ' + (e.id || e.textContent.trim()))
  }
  if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) found.add('the edge of the screen')
  return [...found].join(', ')
}

// A page with the room in it, and the hands to play with. `room` is a saved room to start from.
async function visit(size, room) {
  const { width, height, touch, calm } = SIZES[size]
  const p = await browser.newPage({ viewport: { width, height }, isMobile: !!touch, hasTouch: !!touch, reducedMotion: calm ? 'reduce' : 'no-preference' })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(15000)
  if (room) await p.addInitScript(([k, text]) => { localStorage[k] = text }, [SAVED, JSON.stringify(room)])
  await p.goto((process.env.URL || 'http://127.0.0.1:5193/') + '?room')
  await p.waitForFunction(() => window.roomStats?.().samples.length > 6)
  const wait = (t) => p.waitForTimeout(t), stats = () => p.evaluate(() => roomStats())
  await wait(600)
  const press = (x, y) => (touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y))
  const button = (id) => (touch ? p.locator('#' + id).tap() : p.locator('#' + id).click())
  const point = (...at) => p.evaluate((at) => roomPoint(...at), at)
  const help = () => p.evaluate(() => { const e = document.querySelector('#hint'); return +getComputedStyle(e).opacity > 0.05 ? e.textContent : '' })
  const clear = async (when) => {
    await wait(calm ? 60 : 320)
    assert.equal(await p.evaluate(behindHelp), '', `${when}: the help must not cover anything`)
  }
  const open = async (i) => {
    await press(...(await p.evaluate((i) => { const b = roomParts.boxes[i]; return roomPoint(b.x, b.y + 0.29, b.z) }, i)))
    await wait(450)
  }
  const empty = async (i) => {
    await button('cut')
    if (i === 0) await button('saveLetter')
    await p.waitForFunction((i) => roomStats().cartons[i] === 'gone', i)
  }
  const indexOf = (name) => p.evaluate((name) => roomParts.items.findIndex((t) => t.name === name), name)
  const take = async (i) => { await press(...(await stats()).screen[i]); await wait(250); assert.equal((await stats()).selected, i, 'take item ' + i) }
  // Waits until the camera stands, and makes sure that it stays there.
  const still = async () => {
    for (let was, i = 0; i < 30; i++) {
      const { eye } = await stats()
      if (was?.every((n, k) => Math.abs(n - eye[k]) < 1e-4)) return eye
      was = eye
      await wait(200)
    }
    assert.fail('the camera never holds still')
  }
  const away = async (from) => Math.hypot(...(await still()).map((n, i) => n - from[i]))
  const finder = async () => { await button('info'); await wait(150); return p.locator('#findLoose').isVisible() }
  const picture = (name) => process.env.OUT && p.screenshot({ path: `${process.env.OUT}/${size}-${name}.png` })
  const leave = async () => { assert.deepEqual(errors, []); await p.close() }
  return { p, width, height, touch, wait, stats, press, button, point, help, clear, open, empty, indexOf, take, still, away, finder, picture, leave }
}

// Empties all seven boxes, for the saved room the other parts start from.
async function unpack() {
  const { p, wait, open, empty, leave } = await visit('calm')
  for (const i of [0, 5, 6, 4, 3, 2, 1]) { await open(i); await empty(i); await wait(200) }
  await p.waitForFunction((k) => JSON.parse(localStorage[k] || '{}').gone?.every(Boolean), SAVED)
  const room = JSON.parse(await p.evaluate((k) => localStorage[k], SAVED)), things = await p.evaluate(() => roomParts.items.map((t) => ({ name: t.name, cover: !!t.goes })))
  await leave()
  // The same room with everything in its place except the things named here. The bed cover waits in a closed drawer.
  const except = (...names) => ({
    ...room,
    placed: room.placed.map((t, i) => {
      const { name, cover } = things[i], left = names.includes(name)
      if (cover && !left) return 'worn'
      if (name === 'Bed cover') return { slot: 7, rest: [1.4, 0.372, 0.9], turn: 0, loose: false, lie: false, on: -1, spot: null }
      const alone = { ...t, on: -1, spot: null }
      return left ? alone : { ...alone, loose: false, ...('sealed' in t ? { sealed: false, torn: 1 } : {}) }
    }),
  })
  return { room, except }
}

// The line of help while you unpack.
async function helpLine(size) {
  const { touch, p, wait, stats, press, button, point, help, clear, open, empty, indexOf, take, finder, leave } = await visit(size)
  assert.equal(await help(), 'Choose a box to open')
  await clear('at the start')
  await open(0)
  assert.equal(await help(), 'Swipe across the tape')
  await clear('at the tape')
  assert.equal(await finder(), false, 'no help with loose items while boxes are closed')
  await button('close')
  await empty(0)
  await wait(200)
  assert.equal(await help(), 'Pick up an item from the floor')
  await clear('after the first box')
  await wait(700)
  const duck = await indexOf('Duck')
  await take(duck)
  assert.match(await help(), touch ? /Tap to place/ : /Duck/)
  await clear('with the duck in hand')
  await press(...(await point(-0.45, 0.795, 0.45)))
  await wait(700)
  assert.ok((await stats()).placed[duck] === 1 && (await stats()).selected === undefined, 'the duck stands on the desk')
  assert.equal(await help(), '', 'the help is gone once it is done')
  await open(5)
  assert.equal(await help(), '', 'what you have done before is not explained again')
  await empty(5)
  await wait(500)
  assert.equal(await help(), '', 'you know how to pick things up by now')
  await open(6)
  await empty(6)
  await wait(500)
  await open(4)
  await empty(4)
  await wait(300)
  assert.equal(await help(), 'Tap a flat pack to tear it open')
  await clear('at the flat pack')
  await leave()
}

// Carrying, with everything on the floor: the small things at the front stay free.
async function carrying(size, { room }) {
  const { p, touch, wait, stats, help, clear, indexOf, take, picture, leave } = await visit(size, room)
  const duck = await indexOf('Duck')
  for (const name of ['School cap', 'Hair tie tin', 'Peach socks']) {
    await take(await indexOf(name))
    await clear('with ' + name + ' in hand')
    await p.keyboard.press('Escape')
    await wait(600)
  }
  // Carry something behind the help: the help moves away, not you.
  const r = await p.evaluate(() => { const t = document.querySelector('#hint').getBoundingClientRect(); return [t.left + t.width / 2, t.top + t.height / 2] })
  const from = (await stats()).screen[duck], lift = touch ? 58 : 0
  const cdp = touch && (await p.context().newCDPSession(p))
  const finger = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  if (touch) await finger('touchStart', ...from)
  else { await p.mouse.move(...from); await p.mouse.down() }
  for (let i = 1; i <= 12; i++) {
    const x = from[0] + ((r[0] - from[0]) * i) / 12, y = from[1] + ((r[1] + lift - from[1]) * i) / 12
    if (touch) await finger('touchMove', x, y)
    else await p.mouse.move(x, y)
    await wait(16)
  }
  await wait(500)
  assert.equal((await stats()).selected, duck, 'the duck is in your hand')
  assert.ok(await help(), 'its name is shown')
  await picture('behind')
  assert.doesNotMatch(await p.evaluate(behindHelp), /Duck|button|edge/, 'the help makes way for the thing in your hand')
  if (touch) await finger('touchEnd')
  else await p.mouse.up()
  await leave()
}

// Presses "Find a loose item" and looks whether the thing is really shown.
function finds({ p, width, height, stats, button, help, still, finder, picture }) {
  const offer = p.locator('#findLoose'), nameOf = (i) => p.evaluate((i) => roomParts.items[i].name, i)
  return async (by = 'tap') => {
    if (!(await offer.isVisible())) assert.equal(await finder(), true)
    if (by === 'keys') { await offer.focus(); await p.keyboard.press('Enter') } else await button('findLoose')
    assert.equal(await p.locator('dialog[open]').count(), 0, 'the window closes')
    const eye = await still(), s = await stats(), i = s.found
    assert.ok(Number.isInteger(i), 'something is pointed out')
    const name = await nameOf(i), [x, y] = s.screen[i]
    assert.ok(x > width * 0.2 && x < width * 0.8 && y > height * 0.2 && y < height * 0.85, `${name} is in the middle of the picture: ${x}, ${y}`)
    // Something that was put on top of it, on purpose, may be there.
    const seen = await p.evaluate(([x, y, i]) => {
      let t = roomParts.hit(x, y)
      while (t?.on && t.index !== i) t = t.on
      return [t?.index, document.elementFromPoint(x, y).tagName]
    }, [x, y, i])
    assert.deepEqual(seen, [i, 'CANVAS'], 'nothing is in front of ' + name)
    const said = await help(), behind = await p.evaluate(behindHelp)
    assert.ok(said.startsWith(name), `its name, ${name}: ${said}`)
    assert.doesNotMatch(said, /\d/, 'no numbers')
    assert.ok(!/button|edge/.test(behind) && !behind.includes(name), 'the help leaves it free: ' + behind)
    await picture('found-' + name.replace(/\W/g, ''))
    return { i, eye, said }
  }
}

async function finding(size, { room }) {
  const v = await visit(size, room), { p, stats, take, away, finder, picture, leave } = v, find = finds(v)
  const home = (await stats()).eye
  assert.equal(await finder(), true, 'offered once every box is empty')
  assert.equal(await p.locator('#findLoose').innerText(), 'Find a loose item')
  assert.ok((await p.locator('#findLoose').boundingBox()).height >= 37 + 7 * !!SIZES[size].touch)
  await picture('offer')
  const first = await find('keys')
  assert.ok((await stats()).loose[first.i], 'something you have not touched yet')
  assert.ok(await away(home) > 1, 'the camera came closer')
  const second = await find()
  assert.notEqual(second.i, first.i, 'asking again shows another one')
  await p.keyboard.press('Escape')
  assert.ok(await away(home) < 0.02, 'Escape goes back to the room')
  assert.equal((await stats()).found, undefined)
  const third = await find()
  await take(third.i)
  assert.ok(await away(home) < 0.02, 'with it in your hand you see the whole room again')
  assert.equal((await stats()).selected, third.i)
  await leave()
}

// Almost everything has a place. What is left is a closed pack, and then the bed cover in a closed drawer.
async function lastOnes(size, { except }) {
  const v = await visit(size, except('Pillow', 'Pillow cover', 'Bed cover'))
  const pillow = await v.indexOf('Pillow'), quilt = await v.indexOf('Bed cover')
  const pack = await finds(v)()
  assert.equal(pack.i, pillow, 'a pack that is still closed')
  assert.match(pack.said, /plastic/)
  await v.press(...(await v.stats()).screen[pillow])
  await v.wait(500)
  assert.equal((await v.stats()).pack, pillow, 'tapping it is how you open it, as always')
  await v.leave()
  const w = await visit(size, except('Bed cover')), last = await finds(w)()
  assert.equal(last.i, quilt, 'a cover that is not on yet')
  assert.ok((await w.stats()).drawer > 1, 'its drawer opened')
  await w.take(quilt)
  await w.still()
  assert.equal(await w.p.locator('#finish[open]').count(), 0)
  await w.press(...(await w.point(-1.96, 0.6, 1.5)))
  await w.p.waitForSelector('#finish[open]')
  await w.p.locator('#keep').click()
  assert.equal(await w.finder(), false, 'nothing left to find')
  await w.button('again')
  await w.wait(500)
  assert.equal(await w.finder(), false, 'and not with every box packed again')
  await w.leave()
}

// Whatever it is, and wherever it fell: you can see it.
async function everyOne(size, { room }, half) {
  const v = await visit(size, room), find = finds({ ...v, picture() {} }), seen = new Set()
  await v.p.evaluate((half) => { for (const t of roomParts.items) if (t.index % 2 === half) Object.assign(t, { loose: false }, t.sealed && { sealed: false }, t.goes && { worn: true }) }, half)
  for (let i = 0; i < 60; i++) {
    const { i: found } = await find()
    if (seen.has(found)) break
    seen.add(found)
    // As if it was put down here, so the next one has its turn.
    await v.p.evaluate((i) => { const t = roomParts.items[i]; t.loose = false; if (t.sealed) t.sealed = false; else if (t.goes) t.worn = true }, found)
    if (!(await v.finder())) break
  }
  console.log(`     ${seen.size} things shown, one after the other`)
  assert.equal(seen.size, 27)
  await v.leave()
}

const alarm = setTimeout(() => { console.log('FAIL stopped after 150 seconds'); process.exit(1) }, 150000)
const start = await unpack(), chosen = (size) => !wanted.length || wanted.includes(size)
const jobs = [['everyOne', everyOne, 'calm', 0], ['everyOne', everyOne, 'calm', 1], ...Object.keys(SIZES).flatMap((size) => [['helpLine', helpLine, size], ['carrying', carrying, size], ['finding', finding, size], ['lastOnes', lastOnes, size]])].filter(([, , size]) => chosen(size))
await Promise.all([0, 1, 2, 3].map(async () => {
  while (jobs.length) {
    const [name, job, size, half] = jobs.shift(), began = Date.now()
    await job(size, start, half).then(
      () => console.log(`ok   ${name} ${size} (${Math.round((Date.now() - began) / 1000)} s)`),
      (e) => { console.log(`FAIL ${name} ${size}: ` + e.message.split('\n').slice(0, 9).join('\n')); process.exitCode = 1 },
    )
  }
}))
clearTimeout(alarm)
await browser.close()
