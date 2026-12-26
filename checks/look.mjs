// node checks/look.mjs: keeps the light and the colours of every view inside the approved look. Measures the finished picture
// by day and in the evening: average light, contrast, colour strength, warmth, burnt-out whites and dead blacks.
// node checks/look.mjs set writes new numbers. Do that only after the owner has approved a new look. About 10 seconds.
import { chromium } from 'playwright'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import { fileURLToPath } from 'url'
const file = fileURLToPath(new URL('look.json', import.meta.url)), setting = process.argv[2] === 'set', out = process.env.OUT
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' })
p.setDefaultTimeout(9000)
await p.goto(process.env.URL || 'http://localhost:5173/')
await p.waitForFunction(() => window.roomStats?.().samples.length > 5)
await p.addStyleTag({ content: 'body>:not(canvas){visibility:hidden!important}' })
const measure = async (name) => {
  await p.waitForTimeout(900)
  const shot = await p.screenshot(out ? { path: `${out}/look-${name}.png` } : {})
  return p.evaluate(async (data) => {
    const img = await createImageBitmap(await (await fetch('data:image/png;base64,' + data)).blob()), c = new OffscreenCanvas(img.width, img.height), g = c.getContext('2d')
    g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, img.width, img.height).data, light = []
    let strong = 0, warm = 0, burnt = 0, dead = 0
    for (let i = 0; i < d.length; i += 4) {
      const [r, gr, bl] = [d[i], d[i + 1], d[i + 2]], hi = Math.max(r, gr, bl), lo = Math.min(r, gr, bl)
      light.push(0.299 * r + 0.587 * gr + 0.114 * bl); strong += hi ? (hi - lo) / hi : 0; warm += r - bl
      if (lo >= 250) burnt++
      if (hi <= 18) dead++
    }
    light.sort((x, y) => x - y)
    const n = light.length, at = (k) => +light[(n * k) | 0].toFixed(1)
    return { light: +(light.reduce((x, y) => x + y) / n).toFixed(1), dark: at(0.05), bright: at(0.95), colour: +((100 * strong) / n).toFixed(1), warm: +(warm / n).toFixed(1), burnt: +((100 * burnt) / n).toFixed(2), dead: +((100 * dead) / n).toFixed(2) }
  }, shot.toString('base64'))
}
const views = ['room', 'floor', 'wardrobe', 'desk', 'bed'], now = {}
for (const [i, v] of views.entries()) { if (i) await p.keyboard.press('c'); now[v + ' day'] = await measure(v + '-day') }
await p.keyboard.press('r'); await p.keyboard.press('t'); now['room evening'] = await measure('room-evening')
await b.close()
if (setting || !existsSync(file)) { writeFileSync(file, JSON.stringify(now, null, 1) + '\n'); console.log('saved', now) }
else {
  // How far each number may move before it counts as another look.
  const free = { light: 7, dark: 9, bright: 7, colour: 4, warm: 7, burnt: 0.4, dead: 0.4 }, set = JSON.parse(readFileSync(file, 'utf8'))
  let bad = 0
  for (const [view, m] of Object.entries(now)) {
    const off = Object.keys(free).filter((k) => (k === 'burnt' || k === 'dead' ? m[k] - set[view][k] : Math.abs(m[k] - set[view][k])) > free[k])
    if (off.length) { bad++; console.log(`FAIL ${view}: ` + off.map((k) => `${k} ${m[k]}, approved ${set[view][k]}`).join('; ')) } else console.log(`ok   ${view}: light ${m.light}, colour ${m.colour}, burnt ${m.burnt}%`)
  }
  console.log(bad ? 'the look has changed: fix it, or ask the owner before saving new numbers' : 'all ok')
  if (bad) process.exitCode = 1
}
