import { chromium } from 'playwright'
const b = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const p = await b.newPage({
  viewport: { width: +process.argv[2] || 1366, height: +process.argv[3] || 768 },
})
p.on('console', (m) => console.log(m.text().slice(0, 450)))
p.on('pageerror', (e) => console.log(e))
await p.goto('http://127.0.0.1:5173/')
await p.waitForTimeout(1300)
await p.keyboard.press("c"); await p.keyboard.press("c"); await p.waitForTimeout(1100)
await p.screenshot({ path: '/tmp/kk-wardrobe.png' })
await b.close()
