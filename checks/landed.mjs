// node checks/landed.mjs: opens the boxes and looks at where things land. First all boxes, then each box alone while the others
// are still closed, because a player may start with any of them. Measures, in millimetres, whether things stand inside each other,
// the furniture or a closed box, and tries whether every thing can be seen and picked up. Needs the dev server. About 15 seconds.
import { chromium } from 'playwright'
import { push } from '../place.js'
const b = await chromium.launch({ channel: 'chrome' }), url = process.env.URL || 'http://localhost:5173/', allowed = 6
const ground = (i) => i === 3 || i === 5
let bad = 0
const run = async (name, open) => {
  const p = await b.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' }), log = []
  const fail = (t) => { bad++; log.push(`FAIL ${name}: ${t}`) }
  p.setDefaultTimeout(12000)
  p.on('pageerror', (e) => fail('PAGEERROR ' + e.message))
  await p.route(/\/main\.js(\?|$)/, async (route) => {
    const answer = await route.fetch()
    await route.fulfill({ response: answer, body: (await answer.text()) + '\n;window.__room={boxes,items,obstacles,surfaces,facing,hit,RUG}' })
  })
  let count = 0
  try {
    await p.goto(url)
    await p.waitForFunction(() => window.__room && roomStats().samples.length > 5)
    await p.waitForTimeout(400)
    count = await p.evaluate(() => __room.boxes.length)
    let first = true // the letter comes out of whichever box is opened first
    for (const i of open ?? (await p.evaluate(() => __room.boxes.map((_, i) => i)))) {
      await p.mouse.click(...(await p.evaluate((i) => { const b = __room.boxes[i]; return roomPoint(b.x, b.y + 0.29, b.z) }, i)))
      await p.waitForTimeout(700)
      await p.locator('#cut').click()
      if (first) { await p.waitForSelector('#letter[open]'); await p.locator('#saveLetter').click(); first = false }
      await p.waitForFunction((i) => roomStats().cartons[i] === 'gone', i)
      await p.waitForTimeout(300)
    }
    await p.waitForTimeout(700)
    const { things, closed, fixed, rug } = await p.evaluate(() => {
      // Of 45 points spread over the picture of a thing, the share where pressing would really pick up that thing.
      const reach = (t) => {
        const c = Math.cos(__room.facing(t)), s = Math.sin(__room.facing(t))
        let all = 0, mine = 0
        for (const x of [-0.6, -0.3, 0, 0.3, 0.6]) for (const y of [0.25, 0.55, 0.85]) for (const z of [-0.5, 0, 0.5]) {
          const at = roomPoint(t.rest.x + x * t.w * c + z * t.d * s, t.rest.y + y * t.tall, t.rest.z - x * t.w * s + z * t.d * c), got = at[0] > 0 && at[0] < innerWidth && at[1] > 0 && at[1] < innerHeight && __room.hit(...at)
          all++
          if (got === t || (got && got.on === t)) mine++
        }
        return mine / all
      }
      const middle = (t) => { const got = __room.hit(...roomPoint(t.rest.x, t.rest.y + t.height, t.rest.z)); return got === t || (!!got && got.on === t) }
      return {
        things: __room.items.filter((t) => t.obj.visible).map((t) => ({ name: t.name, slot: t.slot, on: !!t.on, x: t.rest.x, z: t.rest.z, w: t.w, d: t.d, a: __room.facing(t), tall: t.tall, reach: t.slot < 0 ? 0 : reach(t), middle: t.slot >= 0 && middle(t) })),
        closed: __room.boxes.filter((b) => b.state !== 'gone').map((b) => ({ x: b.x, z: b.z, w: 0.36, d: 0.27, a: b.yaw, high: b.y > 0.1 })),
        fixed: __room.obstacles, rug: __room.RUG,
      }
    })
    if (!things.length) fail('nothing came out')
    for (const [i, t] of things.entries()) {
      if (t.slot < 0) { fail(`${t.name} did not land anywhere`); continue }
      if (t.reach < 0.3) fail(`${t.name} is hidden: only ${Math.round(t.reach * 100)}% of it can be pressed`)
      else if (!t.middle) fail(`${t.name} cannot be picked up by its middle: something stands in front of it`)
      if (t.on) continue
      if (t.slot === 3) {
        const c = Math.abs(Math.cos(t.a)), s = Math.abs(Math.sin(t.a)), over = Math.max(Math.abs(t.x - rug.x) + t.w * c + t.d * s - rug.w, Math.abs(t.z - rug.z) + t.w * s + t.d * c - rug.d) * 1000
        if (over > 25) fail(`${t.name} hangs ${over.toFixed(0)} mm over the edge of the rug`)
      }
      const into = (o, what) => { const m = push(t, o), mm = m ? Math.hypot(...m) * 1000 : 0; if (mm > allowed) fail(`${t.name} lands ${mm.toFixed(0)} mm inside ${what}`) }
      for (const o of things.slice(i + 1)) if (!o.on && o.slot >= 0 && (o.slot === t.slot || (ground(o.slot) && ground(t.slot)))) into(o, o.name)
      for (const box of closed) if (box.high ? t.slot === 0 : ground(t.slot)) into(box, 'a closed box')
      for (const [zone, x, z, w, d, a, under] of fixed) if ((zone === t.slot || (ground(zone) && ground(t.slot))) && !(under && t.tall <= under)) into({ x, z, w, d, a }, 'the furniture')
    }
    const cost = await p.evaluate(() => { const s = roomStats(); return [s.draws, s.triangles, ...s.peak] })
    if (!open) log.push(`cost ${cost.join(' ')}`)
    log.push(`${name}: ${things.length} things, hardest to press ${things.map((t) => [t.reach, t.name]).sort((x, y) => x[0] - y[0]).slice(0, 2).map(([n, w]) => `${w} ${Math.round(n * 100)}%`).join(', ')}`)
  } catch (e) { fail('STOPPED ' + e.message.split('\n')[0]) }
  console.log(log.join('\n'))
  await p.close()
  return count
}
const boxes = await run('all boxes')
await Promise.all(Array.from({ length: boxes || 0 }, (_, i) => i).map((i) => run(`only box ${i}`, [i])))
console.log(bad ? bad + ' FAILED' : 'all ok')
if (bad) process.exitCode = 1
await b.close()
