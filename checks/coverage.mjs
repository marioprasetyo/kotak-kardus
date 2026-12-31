// npm run coverage: how much of the game the tests use, the fast tests and the players together. About 4 minutes.
// Writes coverage/lines/index.html (open it to see every line) and coverage/report.md. Fails when a test fails, or when the
// coverage is lower than LEAST. The players paint nothing, see record.mjs, so this also runs without a graphics card.
import { spawn, execFileSync } from 'child_process'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { CoverageReport } from 'monocart-coverage-reports'
import { preview, build } from 'vite'
import { page, percent, total } from './report.mjs'

// Per cent of the lines. When the tests cover clearly more, raise it. It never goes down.
const LEAST = 95
const PLAYERS = [
  ['the whole game, start to finish', 'verify.mjs'], ['dragging and storing', 'drag.mjs'], ['bed, covers, walls, lamp', 'bed.mjs'],
  ['framed photo', 'keepsake.mjs'],
  ['sorting books', 'books.mjs', 'mouse', 'shelf'], ['sorting books by finger', 'books.mjs', 'finger', 'still'],
  ['small phone', 'touch.mjs', 't', 'small'], ['phone', 'touch.mjs', 't', 'wide'], ['tablet upright', 'touch.mjs', 't', 'tablet'], ['tablet sideways', 'touch.mjs', 't', 'tabletWide'],
]
const home = fileURLToPath(new URL('..', import.meta.url)), out = home + 'coverage/', raw = out + 'raw/', PORT = 5174
rmSync(out, { recursive: true, force: true })
for (const d of ['tests', 'players', 'pictures']) mkdirSync(raw + d, { recursive: true })

const run = (name, args, env) => new Promise((done) => {
  const began = Date.now(), p = spawn('node', args, { cwd: home, env: { ...process.env, ...env } }); let text = ''
  p.stdout.on('data', (d) => (text += d)); p.stderr.on('data', (d) => (text += d))
  const stop = setTimeout(() => { text += '\nSTOPPED after 240 seconds'; p.kill() }, 240000)
  p.on('close', (code) => { clearTimeout(stop); done({ name, args, env, text, ok: code === 0 && !/^\s*(FAIL|STOPPED|PAGEERROR|CONSOLE)/m.test(text), time: Math.round((Date.now() - began) / 1000) }) })
})
const show = (r) => { console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name} (${r.time} s${r.again ? ', second try' : ''})`); if (!r.ok) console.log(r.text.split('\n').filter((l) => /FAIL|STOPPED|Error|CONSOLE|not ok|expected|actual|Timeout|checks\/.*mjs:/.test(l)).slice(0, 12).map((l) => '       ' + l.trim().slice(0, 200)).join('\n')); return r }

const results = [show(await run('fast tests', ['--test', 'tests/*.test.mjs'], { NODE_V8_COVERAGE: raw + 'tests' }))]
// The built game, still readable, so every line of it can be traced back.
await build({ root: home, base: './', logLevel: 'error', build: { outDir: raw + 'game', sourcemap: true, minify: false } })
const server = await preview({ root: home, logLevel: 'error', build: { outDir: raw + 'game' }, preview: { port: PORT, strictPort: true } })
const env = { URL: `http://localhost:${PORT}/`, OUT: raw + 'pictures', RECORD: raw + 'players', NODE_OPTIONS: `--import ${new URL('record.mjs', import.meta.url).href}` }
const queue = [...PLAYERS], again = []
await Promise.all([0, 1, 2].map(async () => { while (queue.length) { const [name, file, ...more] = queue.shift(), r = await run(name, ['checks/' + file, ...more], env); r.ok ? results.push(show(r)) : again.push(r) } }))
// A busy computer can make a player miss a moment. One more try, alone.
for (const r of again) results.push(show({ ...(await run(r.name, r.args, r.env)), again: true }))
await server.close()

const report = new CoverageReport({
  name: 'LIA — Life in Albums', outputDir: out + 'lines', baseDir: home, logging: 'error', reports: ['html', 'json-summary', 'lcovonly'],
  entryFilter: (e) => e.url.includes('/assets/') || e.url.startsWith(new URL('../src/', import.meta.url).href),
  sourceFilter: (path) => /(^|\/)src\//.test(path) && !path.includes('node_modules'),
  sourcePath: (path) => path.replace(/^.*?src\//, 'src/').replace(/\?.*$/, ''),
  // Files that no test touches count too.
  all: { dir: home + 'src', filter: '**/*.js' },
})
await report.addFromDir(raw + 'tests')
// With the map from the built game back to the files in src/.
const mapOf = (url) => JSON.parse(readFileSync(`${raw}game/assets/${url.split('/').at(-1)}.map`))
for (const f of readdirSync(raw + 'players')) await report.add(JSON.parse(readFileSync(raw + 'players/' + f)).map((e) => ({ ...e, sourceMap: mapOf(e.url) })))
await report.generate()
const { total: _, ...counts } = JSON.parse(readFileSync(out + 'lines/coverage-summary.json')), files = Object.fromEntries(Object.entries(counts).map(([f, n]) => [f, n.lines]))

// What this branch changes, compared with main.
let changed = []
try { changed = execFileSync('git', ['diff', '--name-only', '--merge-base', 'origin/main'], { cwd: home, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean) } catch { /* no main to compare with */ }
const text = page({ files, least: LEAST, players: results, changed })
writeFileSync(out + 'report.md', text)
const now = percent(total(files)), enough = now >= LEAST, ok = enough && results.every((r) => r.ok)
console.log(`${enough ? 'ok  ' : 'FAIL'} coverage: ${now}% of the lines, at least ${LEAST}%\n\n${ok ? 'ALL OK' : 'FAILED'}. Every line: coverage/lines/index.html`)
process.exitCode = ok ? 0 : 1
