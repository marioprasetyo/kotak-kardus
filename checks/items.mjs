// node items.mjs <label>: unpacks everything, photographs the floor closely at 2x, then hangs all four garments and opens the drawer.

import { chromium } from 'playwright'
const label = process.argv[2], out = (process.env.OUT || '/tmp')
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2, reducedMotion: 'reduce' })
const seen = new Set(); p.on('console', m => { const t = m.text().slice(0, 500); if (['error', 'warning'].includes(m.type()) && !seen.has(t)) { seen.add(t); console.log(t) } }); p.on('pageerror', e => console.log('PAGEERROR', e.message))
p.setDefaultTimeout(6000)
await p.goto(process.env.URL || 'http://localhost:5173/'); await p.waitForFunction(() => window.roomStats?.().samples.length > 5); await p.waitForTimeout(500)
for (const [i, x] of [658, 399, 895, 1140].entries()) {
  await p.mouse.click(x, 565); await p.waitForTimeout(500); if (i === 1) await p.screenshot({ path: `${out}/${label}-box.png` }); await p.locator('#cut').click()
  if (!i) { await p.waitForSelector('#letter[open]'); await p.locator('#saveLetter').click() }
  await p.waitForFunction(() => !roomStats().cartons.some(s => ['unsealing', 'opening', 'open', 'pouring'].includes(s))); await p.waitForTimeout(500)
}
await p.mouse.move(4, 745); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/${label}-all.png` })
await p.screenshot({ path: `${out}/${label}-floor.png`, clip: { x: 0, y: 440, width: 1366, height: 320 } })
const at = async id => (await p.evaluate(() => roomStats().screen))[id]
for (const [id, to] of [[5, 'hang'], [6, 'hang'], [7, 'hang'], [8, 'hang']]) { const [x, y] = await at(id); await p.mouse.click(x, y); await p.waitForTimeout(150); await p.locator('#' + to).click().catch(e => console.log(id, e.message.slice(0, 80))); await p.waitForTimeout(350) }
await p.keyboard.press('c'); await p.keyboard.press('c'); await p.mouse.move(4, 745); await p.waitForTimeout(900); await p.screenshot({ path: `${out}/${label}-rail.png` })
await p.keyboard.press('t'); await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/${label}-railnight.png` })
console.log(JSON.stringify(await p.evaluate(() => { const s = roomStats(); return { placed: s.placed, draws: s.draws, tris: s.triangles } })))
await b.close()
