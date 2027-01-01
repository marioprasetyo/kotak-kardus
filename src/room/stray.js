// The one thing to point out when every box is empty and the room is still not finished. Only the rule, no picture.
import { isHome } from '../items/kinds.js'

// What a thing is waiting for: 0 a place, 1 to be unpacked from its plastic, 2 to be put on. Things you put down yourself wait for nothing.
const waitsFor = (t) => (t.sealed ? 1 : t.kind === 'linen' ? 2 : 0)

// Untouched things first, then closed packs, then covers. `last` is what was shown before: asking again shows the next one.
export function stray(items, boxes, last) {
  if (!boxes.every((b) => b.state === 'gone')) return
  const waiting = items.filter((t) => !t.keepsake && !isHome(t)),
    // In a pile only the top one can be taken.
    free = waiting.filter((t) => !waiting.some((o) => o.on === t)),
    order = [0, 1, 2].flatMap((why) => free.filter((t) => waitsFor(t) === why))
  return order[order.indexOf(last) + 1] || order[0]
}
