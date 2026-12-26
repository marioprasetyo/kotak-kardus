// A row of books: where a new one goes, and which others slide aside for it. Only numbers, so it can be tested by itself.
// Every book is { x, w }: its middle and half its width. They stand from left to right on a shelf that is free from l to r.

// Air between two books.
const AIR = 0.002,
  // A gap smaller than this closes by itself, so a row stays neat.
  SNUG = 0.03,
  // You have to pass the middle of a book by this much before it changes places, so a trembling hand changes nothing.
  STAY = 0.004

const touches = (gap) => gap < AIR + 0.0005

// Where a book of half width w goes when you point at x, or null when the shelf is full.
//   from  where it stood in this same row before you took it. The others then close that hole.
//   was   its number in the row in the last answer.
//   calm  take a gap where nobody has to move, if there is one.
// The answer: its middle x, its number in the row, and how far each of the others slides.
export function arrange(books, w, x, l, r, { from = null, was = -1, calm = false } = {}) {
  const n = books.length,
    room = (list) => list.reduce((sum, b) => sum + 2 * b.w + AIR, 0)
  if (room(books) + 2 * w > r - l + 1e-9) return null
  let p = books.map((b) => b.x)
  const slid = () => p.map((o, i) => (Math.abs(o - books[i].x) < 1e-9 ? 0 : o - books[i].x)),
    left = (k) => (k ? p[k - 1] + books[k - 1].w + AIR : l),
    right = (k) => (k < n ? p[k] - books[k].w - AIR : r)
  let at = books.filter((b, i) => x > b.x + (was < 0 ? 0 : i < was ? -STAY : STAY)).length
  if (calm) {
    const away = (k) => Math.abs(Math.min(right(k) - w, Math.max(left(k) + w, x)) - x),
      free = [...p.keys(), n].filter((k) => right(k) - left(k) >= 2 * w - 1e-9)
    if (free.length) at = free.reduce((a, b) => (away(b) < away(a) ? b : a))
  } else if (from !== null) {
    // Everything between the hole and the new place moves up by one, as far as the row holds together.
    const hole = books.filter((b) => b.x < from).length,
      way = Math.sign(at - hole)
    for (let i = way > 0 ? hole : hole - 1, edge = from + way * w; way && (at - i) * way > (way > 0 ? 0 : -1); i += way) {
      if (!touches((p[i] - way * books[i].w - edge) * way)) break
      edge = p[i] + way * books[i].w
      p[i] -= way * (2 * w + AIR)
    }
  }

  const a = left(at),
    b = right(at),
    more = 2 * w - (b - a)
  if (more <= 1e-9) {
    // It fits. It slips against a neighbour or the side when it is almost there.
    const toLeft = x - w - a - (at ? books[at - 1].x - p[at - 1] : 0),
      toRight = b - x - w - (at < n ? p[at] - books[at].x : 0)
    let to = Math.min(toLeft, toRight) < SNUG ? (toLeft <= toRight ? a + w : b - w) : x
    // A sliver that is left between two books closes too.
    if (at && at < n && -more < SNUG) {
      to = a + w
      p = p.map((o, i) => (i >= at && together(books, at, i) ? o + more : o))
    }
    return { x: to, at, slides: slid() }
  }

  // It does not fit, so the books on one side make way, and every book that those would touch.
  const push = (way, far) => {
    const q = p.slice()
    for (let i = way > 0 ? at : at - 1, edge = (way > 0 ? b : a) + way * far; i >= 0 && i < n; i += way) {
      const gone = (edge - (q[i] - way * (books[i].w + AIR))) * way
      if (gone <= 1e-9) break
      q[i] += way * gone
      edge = q[i] + way * books[i].w
    }
    return q
  }
  const air = { [-1]: a - l - room(books.slice(0, at)), 1: r - b - room(books.slice(at)) },
    // The side where the fewest books have to move the least.
    cost = (way) => (air[way] < more ? 9 : 0) + push(way, Math.min(more, air[way])).reduce((sum, o, i) => sum + Math.abs(o - p[i]), 0),
    first = from !== null ? (from < (a + b) / 2 ? -1 : 1) : cost(-1) < cost(1) - 1e-9 ? -1 : 1,
    most = Math.min(more, air[first])
  p = push(first, most)
  p = push(-first, more - most)
  return { x: a + w - (first < 0 ? most : more - most), at, slides: slid() }
}

// Whether the books from number i to number j all touch their neighbours.
const together = (books, i, j) => {
  for (; i < j; i++) if (!touches(books[i + 1].x - books[i + 1].w - books[i].x - books[i].w)) return false
  return true
}

// A book of half width w was taken away from x. When it stood between two others, the smaller half of the row moves
// up to close the hole. The answer: how far each book slides.
export function closeHole(books, w, x) {
  const at = books.filter((b) => b.x < x).length,
    before = books[at - 1],
    after = books[at]
  if (!before || !after || !touches(x - w - before.x - before.w) || !touches(after.x - after.w - x - w)) return books.map(() => 0)
  const all = books.map((b, i) => (i < at ? together(books, i, at - 1) : together(books, at, i))),
    lower = all.filter((yes, i) => yes && i < at).length,
    upper = all.filter((yes, i) => yes && i >= at).length,
    way = lower < upper ? 1 : -1
  return all.map((yes, i) => (yes && (way > 0 ? i < at : i >= at) ? way * (2 * w + AIR) : 0))
}
