// The words and the verdict of the test coverage report. Only text and numbers, tested in tests/report.test.mjs.
// `files` is { 'src/hand/row.js': { covered, total } }, counted in lines.

// Rounded down: 89.96 is not 90 yet.
export const percent = ({ covered, total }) => (total ? Math.floor((covered / total) * 1000 + 1e-9) / 10 : 100)
const said = (n) => percent(n).toFixed(1) + '%'
const sum = (list) => list.reduce((s, n) => ({ covered: s.covered + n.covered, total: s.total + n.total }), { covered: 0, total: 0 })
export const total = (files) => sum(Object.values(files))

export function byFolder(files) {
  const folders = {}
  for (const [file, n] of Object.entries(files)) (folders[file.split('/').at(-2)] ??= []).push(n)
  return Object.entries(folders).map(([name, list]) => [name, sum(list)]).sort(([, a], [, b]) => percent(a) - percent(b))
}

// Game code that changed while no test did. Sometimes right (a colour, a tidy-up), so it is a warning and not a stop.
export const withoutTests = (changed) => (changed.some((f) => /^(tests|checks)\//.test(f)) ? [] : changed.filter((f) => /^src\/.*\.js$/.test(f)))

export function page({ files, least, players = [], changed = [] }) {
  const all = total(files), enough = percent(all) >= least, bare = withoutTests(changed),
    open = Object.entries(files).filter(([, n]) => percent(n) < 90).sort(([, a], [, b]) => b.total - b.covered - (a.total - a.covered)).slice(0, 8)
  return [
    '## Test coverage', '',
    `**${said(all)} of the game's lines are used by a test** (${all.covered} of ${all.total}). It has to be at least ${least}%. ${enough ? '✅' : '❌'}`, '',
    ...(bare.length ? [`⚠️ Game code changed without a test: ${bare.map((f) => '`' + f + '`').join(', ')}. Write the test first, and see it fail.`, ''] : []),
    '| Folder | Covered |', '| --- | --- |', ...byFolder(files).map(([name, n]) => `| ${name} | ${said(n)} |`), '',
    ...(open.length ? ['<details><summary>Where a new test helps most</summary>', '', '| File | Covered | Lines without a test |', '| --- | --- | --- |', ...open.map(([file, n]) => `| \`${file.replace('src/', '')}\` | ${said(n)} | ${n.total - n.covered} |`), '', '</details>', ''] : []),
    ...(players.length ? ['<details><summary>What was played</summary>', '', ...players.map((p) => `- ${p.ok ? '✅' : '❌'} ${p.name} (${p.time} s${p.again ? ', second try' : ''})`), '', '</details>', ''] : []),
  ].join('\n')
}
