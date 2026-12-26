// The words and the verdict of the test coverage report. checks/coverage.mjs measures, this part judges.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { percent, byFolder, withoutTests, page } from '../checks/report.mjs'

const lines = (covered, total) => ({ covered, total })
const files = { 'src/hand/row.js': lines(45, 45), 'src/hand/input.js': lines(120, 180), 'src/core/feel.js': lines(20, 20), 'src/start.js': lines(9, 10) }

test('a percentage is rounded down, so 90% is only said when it is true', () => {
  assert.equal(percent(lines(8999, 10000)), 89.9); assert.equal(percent(lines(9, 10)), 90)
})
test('a file with nothing to test counts as covered', () => assert.equal(percent(lines(0, 0)), 100))
test('files are added up by folder, the least covered first', () => {
  assert.deepEqual(byFolder(files), [['hand', lines(165, 225)], ['src', lines(9, 10)], ['core', lines(20, 20)]])
})
test('game code that changed without a test is named', () => {
  assert.deepEqual(withoutTests(['src/hand/row.js', 'README.md']), ['src/hand/row.js'])
})
test('game code that changed together with a test or a playing check is fine', () => {
  assert.deepEqual(withoutTests(['src/hand/row.js', 'tests/row.test.mjs']), []); assert.deepEqual(withoutTests(['src/hand/row.js', 'checks/books.mjs']), [])
})
test('the report says whether there is enough coverage', () => {
  assert.match(page({ files, least: 70 }), /76\.0% .*at least 70%.*✅/s)
  assert.match(page({ files, least: 90 }), /76\.0% .*at least 90%.*❌/s)
})
test('the report names the files that need tests most, and leaves out the finished ones', () => {
  const text = page({ files, least: 70 })
  assert.match(text, /hand\/input\.js.*66\.6%/); assert.doesNotMatch(text, /hand\/row\.js/)
})
test('the report lists the players and says which one failed', () => {
  const text = page({ files, least: 70, players: [{ name: 'sorting books', ok: true, time: 30 }, { name: 'dragging', ok: false, time: 60 }] })
  assert.match(text, /✅ sorting books/); assert.match(text, /❌ dragging/)
})
test('the report says it when a player needed a second try', () => {
  const text = page({ files, least: 70, players: [{ name: 'the bed', ok: true, time: 50, again: true }, { name: 'dragging', ok: true, time: 60 }] })
  assert.match(text, /the bed \(50 s, second try\)/); assert.match(text, /dragging \(60 s\)/)
})
test('the report warns about changed game code without tests', () => {
  assert.match(page({ files, least: 70, changed: ['src/start.js'] }), /⚠️.*start\.js/s); assert.doesNotMatch(page({ files, least: 70, changed: [] }), /⚠️/)
})
