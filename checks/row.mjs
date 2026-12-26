// node checks/row.mjs: the rules for a row of books, without a browser. Thousands of dice throws.
import assert from 'node:assert/strict'
import { arrange, closeHole } from '../src/hand/row.js'
let n = 777
const dice = () => (n = (n * 1103515245 + 12345) % 2147483648) / 2147483648
const L = -0.354, R = 0.354
const clear = (row) => row.every((b, i) => b.x - b.w >= L - 1e-6 && b.x + b.w <= R + 1e-6 && (!i || b.x - b.w - row[i - 1].x - row[i - 1].w > 0.0019))
const slid = (books, slides) => books.map((b, i) => ({ ...b, x: b.x + slides[i] }))
// A row with gaps, or one that stands together.
const makeRow = (count, neat) => { let x = L + (neat ? 0 : dice() * 0.05); const row = []; for (let i = 0; i < count; i++) { const w = 0.018 + dice() * 0.011; row.push({ x: x + w, w, id: i }); x += 2 * w + 0.002 + (neat || dice() < 0.5 ? 0 : dice() * 0.05) } return row.filter((b) => b.x + b.w <= R) }
let placed = 0, full = 0, still = 0
for (let i = 0; i < 20000; i++) {
  const books = makeRow(Math.floor(dice() * 15), dice() < 0.4), w = 0.018 + dice() * 0.011, x = L + dice() * (R - L), calm = dice() < 0.2
  const got = arrange(books, w, x, L, R, { calm }), need = books.reduce((s, b) => s + 2 * b.w + 0.002, 2 * w)
  if (!got) { full++; assert(need > R - L, 'only a full shelf says no'); continue }
  placed++
  const row = slid(books, got.slides); row.splice(got.at, 0, { x: got.x, w })
  assert(clear(row), 'nothing overlaps, everything stays on the shelf, the order is kept')
  if (!calm) assert.equal(got.at, books.filter((b) => b.x < x).length, 'it goes between the two books you point between')
  if (got.slides.every((s) => !s)) still++
}
assert(placed > 15000 && still > 2000, `${placed} ${still}`)
// Sorting: take any book out of a neat row and put it anywhere. The row stays in its place, neat, with the new order.
for (let i = 0; i < 20000; i++) {
  const all = makeRow(3 + Math.floor(dice() * 6), true), k = Math.floor(dice() * all.length), me = all[k], rest = all.filter((b) => b !== me), end = all.at(-1).x + all.at(-1).w
  const x = L + dice() * (end - L), got = arrange(rest, me.w, x, L, R, { from: me.x }), row = slid(rest, got.slides); row.splice(got.at, 0, { ...me, x: got.x })
  assert(clear(row)); assert(Math.abs(row[0].x - row[0].w - L) < 1e-6 && Math.abs(row.at(-1).x + row.at(-1).w - end) < 1e-6, 'the row stays where it was')
  for (let j = 1; j < row.length; j++) assert(Math.abs(row[j].x - row[j].w - row[j - 1].x - row[j - 1].w - 0.002) < 1e-6, 'no gaps')
  if (got.at === k) assert(got.slides.every((s) => !s) && Math.abs(got.x - me.x) < 1e-9, 'back in its own place nothing moves')
  // Taken away for good: no hole in the middle.
  const left = slid(rest, closeHole(rest, me.w, me.x)); assert(clear(left))
  for (let j = 1; j < left.length; j++) assert(left[j].x - left[j].w - left[j - 1].x - left[j - 1].w < 0.0021, 'the hole closes')
}
// A trembling hand at the middle of a book does not make it jump to and fro.
const three = makeRow(3, true), mid = three[1].x; let was = arrange(three, 0.02, mid + 0.006, L, R).at
for (let i = 0; i < 50; i++) { const got = arrange(three, 0.02, mid + (dice() - 0.5) * 0.006, L, R, { was }); assert.equal(got.at, was); was = got.at }
// Pointing slowly from one end to the other passes every place, one after the other.
const seen = []; was = -1; for (let x = L; x < R; x += 0.001) { const got = arrange(three, 0.02, x, L, R, { was }); if (got.at !== was) seen.push(was = got.at) }
assert.deepEqual(seen, [0, 1, 2, 3])
console.log(`row ok: ${placed} placed, ${still} of them without moving another book, ${full} times full`)
