// npm run quality          every check, about 6 minutes. This is what "finished" means.
// npm run quality quick    objects, space, light: about half a minute, for while you work.
// npm run quality play     quick, and playing the whole game on every screen: about 2 minutes.
// npm run quality speed    only the camera and the speed, alone, on a computer with nothing else to do: about 3 minutes.
// Starts the game by itself when it is not running. A check that fails while others run beside it gets one more try alone,
// because a busy computer can make it miss a moment. Pictures and reports go to OUT, or a new temporary folder.
import { spawn } from 'child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import { fileURLToPath } from 'url'
const home = fileURLToPath(new URL('..', import.meta.url)), part = process.argv[2] || 'all'
if (!['all', 'quick', 'play', 'speed'].includes(part)) { console.log('use: npm run quality [quick | play | speed]'); process.exit(1) }
const url = process.env.URL || 'http://localhost:5173/', out = process.env.OUT || mkdtempSync(tmpdir() + '/kotak-')
const reach = () => fetch(url).then((r) => r.ok, () => false)
let server
if (!(await reach())) {
  server = spawn('npx', ['vite', '--port', new URL(url).port || '5173', '--strictPort'], { cwd: home, stdio: 'ignore', detached: true })
  for (let i = 0; i < 40 && !(await reach()); i++) await new Promise((r) => setTimeout(r, 250))
  if (!(await reach())) { console.log('FAIL the game does not start at ' + url); process.exit(1) }
}
const run = (name, args) => new Promise((done) => {
  const began = Date.now(), p = spawn(args[0], args.slice(1), { cwd: home, env: { ...process.env, URL: url, OUT: out } }); let text = ''
  p.stdout.on('data', (d) => (text += d)); p.stderr.on('data', (d) => (text += d))
  const stop = setTimeout(() => { text += '\nSTOPPED after 200 seconds'; p.kill() }, 200000)
  p.on('close', (code) => {
    clearTimeout(stop)
    writeFileSync(`${out}/${name.replace(/\W+/g, '-')}.txt`, text)
    done({ name, args, text, ok: code === 0 && !/^\s*(FAIL|STOPPED|OVERLAP|PAGEERROR|CONSOLE)/m.test(text), time: Math.round((Date.now() - began) / 1000) })
  })
})
mkdirSync(out, { recursive: true })
const js = (file, ...more) => ['node', file, ...more]
const fast = [['code in order', js('checks/code.mjs')], ['objects', js('checks/audit.mjs')], ['fast tests', js('--test', 'tests/*.test.mjs')], ['nothing overlaps in the boxes', js('checks/overlap.mjs')], ['nothing lands inside anything', js('checks/landed.mjs')], ['light and colour', js('checks/look.mjs')]]
const slow = [
  ['whole game, start to finish', js('checks/verify.mjs')], ['bed, covers, walls, lamp', js('checks/bed.mjs')], ['dragging and storing', js('checks/drag.mjs')],
  ['sorting books', js('checks/books.mjs', 'mouse', 'shelf')], ['sorting books by finger', js('checks/books.mjs', 'finger', 'still')],
  ['no freeze the first time', js('checks/late.mjs')], ['small phone', js('checks/touch.mjs', 't', 'small')], ['phone', js('checks/touch.mjs', 't', 'wide')],
  ['tablet upright', js('checks/touch.mjs', 't', 'tablet')], ['tablet sideways', js('checks/touch.mjs', 't', 'tabletWide')], ['pictures of everything', js('checks/items.mjs', 'items')], ['music level', js('checks/music.mjs')], ['framed photo', js('checks/keepsake.mjs')],
]
const alone = [['steady camera', js('checks/closeup.mjs')], ['speed', js('checks/full.mjs')]]
const results = [], show = (r, note = '') => { results.push(r); console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name} (${r.time} s)${note}`); if (!r.ok) console.log(r.text.split('\n').filter((l) => /FAIL|STOPPED|OVERLAP|Error|PAGEERROR|CONSOLE/.test(l)).slice(0, 6).map((l) => '       ' + l.trim().slice(0, 170)).join('\n')) }
// Building first, so the download that is weighed is the one of this moment.
const built = await run('build', ['npx', 'vite', 'build', '--base=./'])
show(built)
const queue = part === 'speed' ? [] : part === 'quick' ? fast : [...slow.slice(0, 3), ...fast, ...slow.slice(3)], again = []
await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const r = await run(...queue.shift()); r.ok ? show(r) : again.push(r) } }))
for (const r of again) show(await run(r.name, r.args), ', second try, alone')
if (part === 'all' || part === 'speed') for (const [n, a] of alone) show(await run(n, a))
// The limits for one picture and for slow frames. Nearly full counts as a warning.
const limit = (name, n, max, unit = '') => { const ok = n <= max; console.log(`${ok ? (n > max * 0.95 ? 'FULL' : 'ok  ') : 'FAIL'} ${name}: ${n} of ${max}${unit}`); if (!ok) results.push({ ok }) }
const speed = results.find((r) => r.name === 'speed')
if (speed) {
  const rows = [...speed.text.matchAll(/^\s*(.*?) (\{.*\})$/gm)].map((m) => [m[1], JSON.parse(m[2])]), most = (k) => Math.max(...rows.map((r) => r[1][k]))
  const draws = most('draws'), triangles = most('triangles'), capped = rows.filter((_, i) => i >= rows.length / 2), late = capped.filter(([, r]) => r.median > 17.5 || r.p99 > 25)
  limit('draw calls', draws, 100); limit('triangles', triangles, 200000)
  // A picture that also redraws the shadows. These two are what the approved room costs: they may go down, never up.
  limit('draw calls with shadows', most('peakDraws'), 230); limit('triangles with shadows', most('peakTriangles'), 600000)
  if (late.length) { results.push({ ok: false }); console.log('FAIL not a steady 60 FPS: ' + late.map(([n, r]) => `${n} ${r.median} / ${r.p99} ms`).join('; ')) } else console.log('ok   a steady 60 FPS, also with the processor four times slower')
}
// Without the speed check: what the room costs with every box open. Clothes on the rail and moving shadows cost more.
const cost = !speed && results.find((r) => r.name === 'nothing lands inside anything')?.text.match(/cost (\d+) (\d+) (\d+) (\d+)/)?.slice(1).map(Number)
if (cost) { limit('draw calls, everything on the floor', cost[0], 100); limit('triangles, everything on the floor', cost[1], 200000) }
const load = results.find((r) => r.name === 'objects')?.text.match(/download ([\d.]+)/)?.[1]
if (load) limit('download', +load, 10, ' MB')
const bad = results.filter((r) => !r.ok).length
console.log(`\n${bad ? bad + ' FAILED' : part === 'all' ? 'ALL OK' : `THE PART "${part}" IS OK, the rest was not checked`}. Pictures to look at: ${out}`)
if (server) process.kill(-server.pid)
process.exitCode = bad ? 1 : 0
