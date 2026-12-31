import { chromium } from 'playwright'
for (const [name, args, slow] of [['normal limit', [], 0], ['normal limit, processor 4x slower', [], 4]].slice(0, +process.argv[2] || 2)) {
  const b = await chromium.launch({ channel: 'chrome', args }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } })
  p.setDefaultTimeout(9000); await p.goto(process.env.URL || 'http://127.0.0.1:5193/?room'); await p.waitForFunction(() => window.roomStats?.().samples.length > 5); await p.waitForTimeout(400)
  for (const i of [0,5,6,4,3,2,1]) {
    const at=await p.evaluate(i=>{const box=roomParts.boxes[i];return roomPoint(box.x,box.y+.29,box.z)},i)
    await p.mouse.click(...at); await p.waitForTimeout(720); await p.locator('#cut').click()
    if (!i) { await p.waitForSelector('#letter[open]'); await p.locator('#seePrint').click(); await p.locator('#framePrint').click() }
    await p.waitForFunction(i=>roomStats().cartons[i]==='gone',i);await p.waitForTimeout(460)
  }
  // The extra slot is the optional desk frame.
  if (!(await p.evaluate(()=>roomStats().placed.length===55&&roomStats().placed.every(i=>i>=0)))) throw Error('Missing items')
  if (slow) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: slow })
  await p.evaluate(() => { window.T = []; let l = performance.now(); const f = t => { T.push(t - l); l = t; requestAnimationFrame(f) }; requestAnimationFrame(f) })
  const report = (what) => p.evaluate((what) => { const a = T.slice(5).sort((x, y) => x - y), s = roomStats(); T.length = 0; return what + ' ' + JSON.stringify({ frames: a.length, median: +a[a.length >> 1].toFixed(1), p99: +a[a.length * .99 | 0].toFixed(1), worst: +a.at(-1).toFixed(1), draws: s.draws, triangles: s.triangles, peakDraws: s.peak[0], peakTriangles: s.peak[1], quality: s.quality }) }, what)
  await p.mouse.move(960, 60); await p.mouse.down(); for (let i = 0; i < 150; i++) { await p.mouse.move(960 + 260 * Math.sin(i / 14), 60 + 30 * Math.sin(i / 9)); await p.waitForTimeout(16) } await p.mouse.up()
  console.log(name + ': ' + await report('looking around'))
  const spot = async i => (await p.evaluate(() => roomStats().screen))[i]
  await p.keyboard.press('r'); await p.waitForTimeout(900)
  await p.evaluate(()=>{T.length=0})
  for (const i of [32,5,33,6]) {
    await p.mouse.click(...await spot(i)); await p.waitForTimeout(250)
    await p.keyboard.press('h'); await p.waitForTimeout(1150)
    if (!(await p.evaluate(i=>roomStats().placed[i]===6,i))) throw Error('Did not hang '+i)
  }
  console.log(await report('Hanging four shirts'))
  const result = await p.evaluate(() => {const { draws, triangles, peak } = roomStats();return [draws, triangles, ...peak]})
  await b.close()
  if(result.some((value, i) => value > [100, 200000, 230, 600000][i])) throw Error('Room exceeds rendering budget: '+result)

}
