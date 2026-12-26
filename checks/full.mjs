// Frame times with every box unpacked while the camera keeps moving. 1920x1080. node checks/full.mjs 1 runs only the first measure.

import { chromium } from 'playwright'
for (const [name, args, slow] of [['no limit', ['--disable-gpu-vsync', '--disable-frame-rate-limit'], 0], ['normal limit', [], 0], ['normal limit, processor 4x slower', [], 4]].slice(0, +process.argv[2] || 3)) {
  const b = await chromium.launch({ channel: 'chrome', args }), p = await b.newPage({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' })
  p.setDefaultTimeout(9000); await p.goto(process.env.URL || 'http://localhost:5173/'); await p.waitForFunction(() => window.roomStats?.().samples.length > 5); await p.waitForTimeout(400)
  for (let i = 0; i < 4; i++) {
    const [x, y] = [[925, 795], [561, 795], [1258, 795], [1603, 795]][i]; await p.mouse.click(x, y); await p.waitForTimeout(400); await p.locator('#cut').click()
    if (!i) { await p.waitForSelector('#letter[open]'); await p.locator('#saveLetter').click() }
    await p.waitForFunction(() => !roomStats().cartons.some(s => ['unsealing', 'opening', 'open', 'pouring'].includes(s))); await p.waitForTimeout(300)
  }
  if (slow) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: slow })
  await p.evaluate(() => { window.T = []; let l = performance.now(); const f = t => { T.push(t - l); l = t; requestAnimationFrame(f) }; requestAnimationFrame(f) })
  await p.mouse.move(960, 60); await p.mouse.down(); for (let i = 0; i < 150; i++) { await p.mouse.move(960 + 260 * Math.sin(i / 14), 60 + 30 * Math.sin(i / 9)); await p.waitForTimeout(16) } await p.mouse.up()
  console.log(name, JSON.stringify(await p.evaluate(() => { const a = T.slice(5).sort((x, y) => x - y), s = roomStats(); return { frames: a.length, median: +a[a.length >> 1].toFixed(1), p99: +a[a.length * .99 | 0].toFixed(1), draws: s.draws, triangles: s.triangles, quality: s.quality } })))
  await b.close()
}
