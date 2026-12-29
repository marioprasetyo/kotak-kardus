// The toy box: bunny, duck, diary, bus and clock.
import { group, model, batch } from '../look/shapes.js'
import { shade } from '../look/shades.js'
import { makeBook } from './books.js'
import { BED, STOOL, CLOSET, MAT, BASKET, TABLE, DESK, CASE, FLOOR } from '../room/zones.js'

export function toys(scene) {
  const bunny = group(scene),
    duck = group(scene),
    book = group(scene),
    bus = group(scene),
    clock = group(scene)
  model(bunny, 'bunny')
  const diary = makeBook(book, 'diary', true)
  model(clock, 'clock')
  model(duck, 'duck')
  model(bus, 'bus')
  const things = [
    { obj: bunny, name: 'Bunny', size: [0.155, 0.13, 0.204, 35], likes: [BED, STOOL], plush: true },
    { obj: duck, name: 'Duck', size: [0.108, 0.148, 0.111, 46], likes: [CLOSET, MAT, BASKET], voice: ['triangle', 760, 1240, 0.03, 0.12] },
    // The schoolbooks stand in their box. The diary lies in its own.
    { obj: book, name: 'Diary', size: [0.115, 0.145, 0.029, 38], likes: [TABLE, CLOSET, DESK, DESK + 1, CASE, CASE + 1], book: diary, packedFlat: true },
    { obj: bus, name: 'Toy bus', size: [0.156, 0.082, 0.096, 32], likes: [MAT, FLOOR, BASKET] },
    { obj: clock, name: 'Clock', size: [0.112, 0.056, 0.119, 28], likes: [TABLE, STOOL, CLOSET, CASE, CASE + 1], voice: ['sine', 2350, 2350, 0.018, 0.5] },
  ]
  for (const t of things) {
    if (!t.book) batch(t.obj)
    Object.assign(t, { kind: 'toy', boxId: 0, slot: -1, shadow: shade(t.obj, 0, 0.003, 0, 0.49, 0.383, 0.48) })
  }
  return things
}
