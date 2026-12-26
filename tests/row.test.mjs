// A row of books: where a new one goes, and which others slide aside.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { arrange, closeHole } from '../src/hand/row.js'
import { diceFrom } from './dice.mjs'

const L = -0.354, R = 0.354, AIR = 0.002, dice = diceFrom(777)
const gap = (a, b) => b.x - b.w - a.x - a.w, start = (row) => row[0].x - row[0].w, end = (row) => row.at(-1).x + row.at(-1).w
const clear = (row) => row.every((b, i) => b.x - b.w >= L - 1e-6 && b.x + b.w <= R + 1e-6 && (!i || gap(row[i - 1], b) > 0.0019))
const slid = (books, slides) => books.map((b, i) => ({ ...b, x: b.x + slides[i] }))
const put = (books, me, got) => slid(books, got.slides).toSpliced(got.at, 0, { ...me, x: got.x })
// A row that stands together, or one with gaps.
const makeRow = (count, neat) => { let x = L + (neat ? 0 : dice() * 0.05); const row = []; for (let i = 0; i < count; i++) { const w = 0.018 + dice() * 0.011; row.push({ x: x + w, w }); x += 2 * w + AIR + (neat || dice() < 0.5 ? 0 : dice() * 0.05) } return row.filter((b) => b.x + b.w <= R) }

test('on an empty shelf a book goes where you point', () => {
  assert.deepEqual(arrange([], 0.02, 0.1, L, R), { x: 0.1, at: 0, slides: [] })
})
test('a book almost against the side slips against it', () => {
  assert.equal(arrange([], 0.02, L + 0.03, L, R).x, L + 0.02)
})
test('a full shelf says no', () => {
  assert.equal(arrange([{ x: 0, w: 0.35 }], 0.02, 0, L, R), null)
})
test('in 20,000 random rows it goes between the two books you point between, and nothing overlaps', () => {
  let placed = 0, still = 0
  for (let i = 0; i < 20000; i++) {
    const books = makeRow(Math.floor(dice() * 15), dice() < 0.4), me = { w: 0.018 + dice() * 0.011 }, x = L + dice() * (R - L), got = arrange(books, me.w, x, L, R)
    if (!got) { assert(books.reduce((s, b) => s + 2 * b.w + AIR, 2 * me.w) > R - L, 'only a full shelf says no'); continue }
    placed++
    assert(clear(put(books, me, got))); assert.equal(got.at, books.filter((b) => b.x < x).length)
    if (got.slides.every((s) => !s)) still++
  }
  assert(placed > 18000 && still > 2000, `${placed} ${still}`)
})
test('the button looks for a gap where no book has to move', () => {
  const books = [{ x: L + 0.02, w: 0.02 }, { x: L + 0.062, w: 0.02 }, { x: 0.2, w: 0.02 }], got = arrange(books, 0.02, L + 0.03, L, R, { calm: true })
  assert.deepEqual(got.slides, [0, 0, 0]); assert.equal(got.at, 2)
})
test('sorting a neat row keeps it neat and in its place', () => {
  for (let i = 0; i < 20000; i++) {
    const all = makeRow(3 + Math.floor(dice() * 6), true), k = Math.floor(dice() * all.length), me = all[k], rest = all.toSpliced(k, 1), got = arrange(rest, me.w, L + dice() * (end(all) - L), L, R, { from: me.x }), row = put(rest, me, got)
    assert(clear(row) && Math.abs(start(row) - L) < 1e-6 && Math.abs(end(row) - end(all)) < 1e-6, 'in its place')
    for (let j = 1; j < row.length; j++) assert(Math.abs(gap(row[j - 1], row[j]) - AIR) < 1e-6, 'no gaps')
  }
})
test('a book held over its own place moves nothing', () => {
  const all = makeRow(5, true), me = all[2], got = arrange(all.toSpliced(2, 1), me.w, me.x, L, R, { from: me.x })
  assert.deepEqual(got.slides, [0, 0, 0, 0]); assert(Math.abs(got.x - me.x) < 1e-9)
})
test('a trembling hand over the middle of a book changes nothing', () => {
  const row = makeRow(3, true), was = arrange(row, 0.02, row[1].x + 0.006, L, R).at
  for (let i = 0; i < 50; i++) assert.equal(arrange(row, 0.02, row[1].x + (dice() - 0.5) * 0.006, L, R, { was }).at, was)
})
test('pointing slowly along the row passes every place in turn', () => {
  const row = makeRow(3, true), seen = []; let was = -1
  for (let x = L; x < R; x += 0.001) { const { at } = arrange(row, 0.02, x, L, R, { was }); if (at !== was) seen.push((was = at)) }
  assert.deepEqual(seen, [0, 1, 2, 3])
})
test('taking a book away closes the hole', () => {
  for (let i = 0; i < 5000; i++) {
    const all = makeRow(3 + Math.floor(dice() * 6), true), k = Math.floor(dice() * all.length), rest = all.toSpliced(k, 1), row = slid(rest, closeHole(rest, all[k].w, all[k].x))
    assert(clear(row)); for (let j = 1; j < row.length; j++) assert(gap(row[j - 1], row[j]) < 0.0021)
  }
})
test('the smaller half of the row closes the hole', () => {
  const all = makeRow(6, true), moved = (k) => closeHole(all.toSpliced(k, 1), all[k].w, all[k].x).map(Math.sign)
  assert.deepEqual(moved(1), [1, 0, 0, 0, 0]); assert.deepEqual(moved(4), [0, 0, 0, 0, -1])
})
test('taking away the last book moves nothing', () => {
  const all = makeRow(4, true), last = all.at(-1)
  assert.deepEqual(closeHole(all.slice(0, -1), last.w, last.x), [0, 0, 0])
})
