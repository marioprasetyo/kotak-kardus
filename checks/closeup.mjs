// The camera steps closer to the wardrobe or bookcase once, then holds completely still until the drop,
// and goes back by itself. Checked on four screen shapes with a real mouse.
import { chromium } from 'playwright'
const url = process.env.URL || 'http://localhost:5173/', out = process.env.OUT
const b = await chromium.launch({ channel: 'chrome' })
let bad = 0
const far = (a, b) => Math.hypot(...a.map((n, i) => n - b[i]))
const run = async (name, width, height) => {
  const p = await b.newPage({ viewport: { width, height } }), log = []
  const ok = (what, v) => { log.push((v ? 'ok   ' : 'FAIL ') + what); if (!v) bad++ }
  p.setDefaultTimeout(9000)
  p.on('pageerror', (e) => ok('PAGEERROR ' + e.message, false))
  const s = () => p.evaluate(() => { const { eye, close, zone, refused, screen, placed, selected, slides } = roomStats(); return { eye, close, zone, refused, screen, placed, selected, slides } }), wait = (t) => p.waitForTimeout(t), at = (...a) => p.evaluate((a) => roomPoint(...a), a)
  // Records the camera in every single frame.
  const film = () => p.evaluate(() => { window.film = []; const f = () => { if (!window.film) return; const [x, y] = roomPoint(1.6, 1.1, 0.7), [u] = roomPoint(2.6, 1.1, 0.7); film.push([...roomStats().eye, x, y, u]); requestAnimationFrame(f) }; f() })
  const cut = () => p.evaluate(() => { const f = window.film; window.film = null; return f })
  try {
    await p.goto(url); await p.waitForFunction(() => window.roomStats?.().samples.length > 5); await wait(400)
    for (const [i, x] of [[0, 0], [1, -0.66]]) {
      const q = await p.evaluate((i) => roomPoint(...[[0.1, 0.35, 1.9], [-0.75, 0.3, 2.05]][i]), i)
      await p.mouse.click(...q); await wait(650); await p.locator('#cut').click()
      if (!i) { await p.waitForSelector('#letter[open]'); await p.locator('#saveLetter').click() }
      await p.waitForFunction((i) => roomStats().cartons[i] === 'gone', i); await wait(350)
    }
    const home = (await s()).eye
    const grab = async (i) => { const [x, y] = (await s()).screen[i]; await p.mouse.move(x, y); await p.mouse.down(); await wait(60) }
    const corners = [[0.77, 0.12, 0.7], [2.6, 0.12, 0.7], [0.77, 2.12, 0.7], [2.6, 2.12, 0.7], [0.82, 0.14, 1.22], [2.54, 0.14, 1.22]]
    let q
    // From several places, one after another. The shirt goes home each time with Escape.
    for (const [spot, x, y] of [['rail', 1.3, 1.8], ['drawer', 1.3, 0.42], ['shelf', 2.25, 1.5], ['basket', 2.25, 0.7]]) {
      await grab(8); await p.mouse.move(...await at(x, y, 0.72), { steps: 12 }); const before = await at(x, y, 0.72)
      await film(); await wait(1500); const f = await cut(); q = await s()
      ok(spot + ': comes closer', q.close === 'wardrobe' && home[2] - q.eye[2] > 0.8)
      const after = await at(x, y, 0.72), dx = Math.abs(after[0] - before[0]), dy = Math.abs(after[1] - before[1])
      // Where the wardrobe starts half outside the picture, the move also goes sideways. Never up or down: that would change the shelf.
      ok(`  what you point at stays put: ${dx.toFixed(0)} px sideways, ${dy.toFixed(0)} px up or down`, dx < width * 0.12 && dy < height * 0.03)
      const steps = f.slice(1).map((n, i) => n[2] - f[i][2]), back = Math.max(...steps); ok(`  one smooth move, never backwards: ${(back * 1000).toFixed(4)} mm at frame ${steps.indexOf(back)} of ${steps.findLastIndex((n) => n)}`, back < 1e-6)
      const seen = await Promise.all(corners.map((c) => at(...c))); ok('  all of the wardrobe is in view ' + seen.map((n) => n.map(Math.round)).join(' '), seen.every(([x, y]) => x > 0 && x < width && y > 0 && y < height))
      // Wave it all over the screen, also over the edges and far away from the wardrobe.
      await film(); const still = q.eye
      for (const [u, v] of [[0.95, 0.5], [0.99, 0.02], [0.5, 0.02], [0.02, 0.5], [0.3, 0.98], [0.98, 0.98], [0.6, 0.5]]) { await p.mouse.move(u * width, v * height, { steps: 9 }); await wait(120) }
      await wait(450); const g = await cut(), most = Math.max(...g.map((n) => far(n.slice(0, 3), still))), px = Math.max(...g.map((n) => Math.hypot(n[3] - g[0][3], n[4] - g[0][4])))
      ok(`  holds still while you wave it around: ${(most * 1000).toFixed(3)} mm, ${px.toFixed(2)} px in ${g.length} frames`, most < 1e-6 && px < 0.01 && (await s()).close === 'wardrobe')
      if (out && spot !== 'shelf') { await p.mouse.move(...await at(x, y, 0.72), { steps: 6 }); await wait(500); await p.screenshot({ path: `${out}/close-${name}-${spot}.png` }) }
      await p.keyboard.press('Escape'); await p.mouse.up(); await wait(2100); q = await s(); ok('  goes back by itself', !q.close && far(q.eye, home) < 0.002)
    }
    // A real drop.
    await grab(8); await p.mouse.move(...await at(1.3, 0.42, 0.72), { steps: 12 }); await wait(1400); await p.mouse.move(...await at(1.4, 0.42, 1.22), { steps: 5 }); await wait(200); q = await s(); await p.mouse.up(); await wait(400); ok('still close while it lands', (await s()).close === 'wardrobe'); await wait(1700); q = await s()
    ok('lies in a drawer: ' + q.placed[8], [7, 11].includes(q.placed[8])); ok('back to where the camera was', far(q.eye, home) < 0.002)
    // The bookcase, with the diary.
    await grab(2); await p.mouse.move(...await at(-2.35, 1.4, 0.24), { steps: 12 }); await film(); await wait(1500); const f = await cut(); q = await s(); ok('bookcase: comes closer', q.close === 'bookcase' && q.zone === 15); ok('  one smooth move, never backwards', !f.slice(1).filter((n, i) => n[2] > f[i][2] + 1e-6).length)
    const frame = await Promise.all([[-2.76, 1.17, 0.24], [-1.93, 1.17, 0.24], [-2.76, 1.93, 0.24], [-1.93, 1.93, 0.24]].map((c) => at(...c))); ok('  all of the bookcase is in view', frame.every(([x, y]) => x > 0 && x < width && y > 0 && y < height))
    await film(); for (const [u, v] of [[0.02, 0.02], [0.9, 0.5], [0.3, 0.98], [0.2, 0.4]]) { await p.mouse.move(u * width, v * height, { steps: 9 }); await wait(120) }
    const g = await cut(), most = Math.max(...g.map((n) => far(n.slice(0, 3), q.eye))); ok(`  holds still while you wave it around: ${(most * 1000).toFixed(3)} mm`, most < 1e-6)
    if (out) await p.screenshot({ path: `${out}/close-${name}-bookcase.png` })
    await p.mouse.move(...await at(-2.35, 1.4, 0.24), { steps: 6 }); await wait(200); await p.mouse.up(); await wait(2100); q = await s(); ok('  diary stands in it, and the camera is back', q.placed[2] === 15 && !q.close && far(q.eye, home) < 0.002)
    // Passing by, and things too tall for the bookcase.
    await grab(7); await p.mouse.move(...await at(1.6, 0.7, 0.72), { steps: 5 }); await p.mouse.move(...await at(-0.2, 0.02, 2.4), { steps: 5 }); await wait(500); ok('passing by does nothing', !(await s()).close); await p.mouse.up(); await wait(500)
    await grab(0); await p.mouse.move(...await at(-2.3, 1.5, 0.24), { steps: 10 }); await wait(700); ok('Bunny does not zoom to the bookcase', !(await s()).close); await p.keyboard.press('Escape'); await p.mouse.up(); await wait(500)
  } catch (e) { ok('STOPPED ' + e.message.split('\n')[0], false) }
  console.log(`== ${name} ${width}x${height}\n` + log.join('\n')); await p.close()
}
const only = process.argv[2], shapes = [['laptop', 1366, 768], ['phone', 844, 390], ['tablet', 1180, 820], ['wide', 1920, 1080]].filter((n) => !only || n[0] === only)
for (let i = 0; i < shapes.length; i += 2) await Promise.all(shapes.slice(i, i + 2).map((n) => run(...n)))
await b.close()
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0)
