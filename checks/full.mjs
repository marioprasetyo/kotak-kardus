// Frame times with every box unpacked while the camera keeps moving, while a pack bursts, the bed is made, and the clothes are
// hung up behind moving doors (every picture then redraws the shadows, the heaviest moment there is). 1920x1080.
// node checks/full.mjs 1 runs only the first measure. Run it alone: other programs make the numbers worse.

import { chromium } from 'playwright'
for (const [name, args, slow] of [['no limit', ['--disable-gpu-vsync', '--disable-frame-rate-limit'], 0], ['normal limit, processor 4x slower', [], 4]].slice(0, +process.argv[2] || 2)) {
  const b = await chromium.launch({ channel: 'chrome', args }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
  p.setDefaultTimeout(9000); await p.goto(process.env.URL || 'http://localhost:5173/'); await p.waitForFunction(() => window.roomStats?.().samples.length > 5); await p.waitForTimeout(400)
  for (let i = 0; i < 5; i++) {
    const place = [[.222, .3, 1.81], [-.72, .3, 1.866], [1.166, .3, 1.875], [2.11, .3, 1.735], [-1.95, .8, 1.05]][i]; await p.mouse.click(...await p.evaluate(a => roomPoint(...a), place)); await p.waitForTimeout(700); await p.locator('#cut').click()
    if (!i) { await p.waitForSelector('#letter[open]'); await p.locator('#seePrint').click(); await p.locator('#framePrint').click() }
    await p.waitForFunction(() => !roomStats().cartons.some(s => ['unsealing', 'opening', 'open', 'pouring'].includes(s))); await p.waitForTimeout(300)
  }
  if (slow) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: slow })
  await p.evaluate(() => { window.T = []; let l = performance.now(); const f = t => { T.push(t - l); l = t; requestAnimationFrame(f) }; requestAnimationFrame(f) })
  const report = (what) => p.evaluate((what) => { const a = T.slice(5).sort((x, y) => x - y), s = roomStats(); T.length = 0; return what + ' ' + JSON.stringify({ frames: a.length, median: +a[a.length >> 1].toFixed(1), p99: +a[a.length * .99 | 0].toFixed(1), worst: +a.at(-1).toFixed(1), draws: s.draws, triangles: s.triangles, peakDraws: s.peak[0], peakTriangles: s.peak[1], quality: s.quality }) }, what)
  await p.mouse.move(960, 60); await p.mouse.down(); for (let i = 0; i < 150; i++) { await p.mouse.move(960 + 260 * Math.sin(i / 14), 60 + 30 * Math.sin(i / 9)); await p.waitForTimeout(16) } await p.mouse.up()
  console.log(name + ': ' + await report('looking around'))
  const spot = async i => (await p.evaluate(() => roomStats().screen))[i]
  await p.keyboard.press('r'); await p.waitForTimeout(900)
  for (const i of [23, 24]) { await p.mouse.click(...await spot(i)); await p.waitForTimeout(800); await p.evaluate(() => { T.length = 0 }); await p.locator('#cut').click(); await p.waitForFunction(i => !roomStats().sealed[i], i); await p.waitForTimeout(1500); if (i === 23) console.log('  ' + await report('the pack bursts')); await p.waitForTimeout(900) }
  for (const i of [27, 26, 25]) { await p.mouse.click(...await spot(i)); await p.waitForTimeout(250); await p.evaluate(() => { T.length = 0 }); await p.locator('#shelve').click(); await p.waitForTimeout(1500); if (i === 25) console.log('  ' + await report('the bed is made')) }
  await p.keyboard.press('r'); await p.waitForTimeout(900); await p.evaluate(() => { T.length = 0 })
  for (const i of [5, 6, 7, 8]) { await p.mouse.click(...await spot(i)); await p.waitForTimeout(250); await p.keyboard.press('h'); await p.waitForTimeout(1100) }
  if ((await p.evaluate(() => roomStats().placed.slice(5, 9))).some((x) => x !== 6)) { console.log('FAIL the clothes do not hang'); process.exitCode = 1 }
  console.log('  ' + await report('the clothes are hung')); await b.close()
}
