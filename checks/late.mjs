// node checks/late.mjs: looks for freezes that only a first-time player feels. The graphics card must prepare every kind of
// surface while the game loads, never while you play. Opens all boxes, tears, dresses, and switches to evening. About 20 seconds.
import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1366, height: 768 } })
p.setDefaultTimeout(9000)
await p.addInitScript(() => {
  window.late = []; window.phase = 'loading'
  const link = WebGL2RenderingContext.prototype.linkProgram, source = WebGL2RenderingContext.prototype.shaderSource, texts = new WeakMap(), attach = WebGL2RenderingContext.prototype.attachShader, kinds = new WeakMap()
  WebGL2RenderingContext.prototype.shaderSource = function (s, t) { texts.set(s, t); return source.call(this, s, t) }
  WebGL2RenderingContext.prototype.attachShader = function (q, s) { kinds.set(q, (kinds.get(q) || '') + (texts.get(s).match(/#define SHADER_NAME (\S+)/)?.[1] || '?') + ' '); return attach.call(this, q, s) }
  WebGL2RenderingContext.prototype.linkProgram = function (q) { window.late.push([window.phase, kinds.get(q)]); return link.call(this, q) }
})
await p.goto(process.env.URL || 'http://localhost:5173/'); await p.waitForFunction(() => window.roomStats?.().samples.length > 5); await p.waitForTimeout(500)
const now = (n) => p.evaluate((n) => { window.phase = n }, n), at = (a) => p.evaluate((a) => roomPoint(...a), a), spot = async (i) => (await p.evaluate(() => roomStats().screen))[i]
for (const [i, place] of [[.222, .3, 1.81], [-.72, .3, 1.866], [1.166, .3, 1.875], [2.11, .3, 1.735], [-1.95, .8, 1.05]].entries()) {
  await now('box ' + i); await p.mouse.click(...await at(place)); await p.waitForTimeout(700); await p.locator('#cut').click()
  if (!i) { await p.waitForSelector('#letter[open]'); await p.locator('#seePrint').click(); await p.locator('#framePrint').click() }
  await p.waitForFunction((i) => roomStats().cartons[i] === 'gone', i); await p.waitForTimeout(400)
}
for (const i of [23, 24]) { await now('tearing ' + i); await p.mouse.click(...await spot(i)); await p.waitForTimeout(700); await p.locator('#cut').click(); await p.waitForFunction((i) => !roomStats().sealed[i], i); await p.waitForTimeout(2300) }
for (const i of [27, 26, 25]) { await now('cover ' + i); await p.mouse.click(...await spot(i)); await p.waitForTimeout(250); await p.locator('#shelve').click(); await p.waitForTimeout(1200) }
await now('kite'); await p.mouse.click(...await spot(28)); await p.waitForTimeout(250); await p.locator('#hang').click(); await p.waitForTimeout(700)
await now('evening'); await p.keyboard.press('t'); await p.waitForTimeout(1600)
const late = await p.evaluate(() => window.late), bad = late.filter(([w]) => w !== 'loading')
for (const [when, what] of bad) console.log('LATE', when, what)
console.log(`${late.length - bad.length} prepared while loading, ${bad.length} too late`)
if (bad.length) process.exitCode = 1
await b.close()
