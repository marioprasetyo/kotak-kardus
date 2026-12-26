// node checks/code.mjs: keeps the code in order, so everyone finds their way. Reads files only, takes no time.
// - a file never needs a file that needs it back, and `core/` needs nothing outside `core/`
// - every file starts with a line that says what it is for, is on the map, and stays readable in one go
// - every file and every function the design system names really exists
import { readFileSync, readdirSync, existsSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join, relative } from 'path'
const home = fileURLToPath(new URL('..', import.meta.url)), skill = '.claude/skills/kotak-kardus-design-system/'
const read = (f) => readFileSync(home + f, 'utf8'), all = (d, end) => readdirSync(home + d, { recursive: true }).map((f) => join(d, f)).filter((f) => f.endsWith(end)).sort()
let bad = 0
const fail = (t) => { bad++; console.log('FAIL ' + t) }
const files = all('src', '.js'), needs = new Map(), map = read(skill + 'references/map.md')
const LONGEST = 300 // lines
for (const f of files) {
  const code = read(f), lines = code.trimEnd().split('\n').length
  needs.set(f, [...code.matchAll(/(?:from|import|import\()\s*['"](\.[^'"]+)['"]/g)].map((m) => join(dirname(f), m[1])))
  for (const n of needs.get(f)) {
    if (!existsSync(home + n)) fail(`${f} reads ${n}, which does not exist`)
    if (f.startsWith('src/core/') && !n.startsWith('src/core/')) fail(`${f} needs ${n}. Files in core/ know nothing about the game: hand them what they need, or move the code`)
  }
  if (!code.startsWith('// ')) fail(`${f} does not start with a line that says what it is for`)
  if (lines > LONGEST) fail(`${f} has ${lines} lines, more than ${LONGEST}. Take out the part with its own purpose`)
  if (!map.includes('`' + relative('src', f) + '`')) fail(`${f} is not on the map (${skill}references/map.md)`)
}
const state = new Map()
const visit = (f, way) => {
  if (state.get(f) === 'done') return
  if (state.get(f) === 'busy') return fail('these files need each other in a circle: ' + [...way.slice(way.indexOf(f)), f].map((x) => relative('src', x)).join(' > ') + '. Move what they share to a file of its own')
  state.set(f, 'busy')
  for (const n of needs.get(f) || []) visit(n, [...way, f])
  state.set(f, 'done')
}
for (const f of files) visit(f, [])
// The pages: `folder/file.js` must exist, and so must `functionName()`.
const code = [...files, ...all('checks', '.mjs'), ...all('tests', '.mjs'), ...all('blender', '.py'), ...all('blender', '.sh'), 'index.html'].map(read).join('\n'), later = ['rooms/bedroom.js']
for (const page of [...all(skill, '.md'), 'NOTES.md', 'CLAUDE.md', 'CONTRIBUTING.md']) {
  const text = read(page).replace(/```[\s\S]*?```/g, '')
  for (const [, name] of text.matchAll(/`((?:[\w-]+\/)*[\w-]+\.(?:js|mjs|py|sh|css|html|jpg))`/g))
    if (!later.includes(name) && !['', 'src/', 'checks/', 'tests/', 'blender/', skill + 'references/', skill + 'references/pictures/'].some((d) => existsSync(home + d + name))) fail(`${page} names \`${name}\`, which does not exist. Code is named from src/, like \`hand/place.js\``)
  for (const [, name] of text.matchAll(/`(\w+)\([^`]*\)`/g)) if (!new RegExp(`\\b${name}\\b`).test(code)) fail(`${page} names \`${name}()\`, which does not exist`)
}
console.log(bad ? `${bad} to repair` : `code ok: ${files.length} files, the longest has ${Math.max(...files.map((f) => read(f).trimEnd().split('\n').length))} lines, no circles`)
process.exitCode = bad ? 1 : 0
