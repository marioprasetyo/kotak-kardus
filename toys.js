import { group, shade, batch, model } from './mesh.js'
import { makeBook } from './books.js'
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
  return [bunny, duck, book, bus, clock].map((obj, i) => {
    if (obj !== book) batch(obj)
    const shadow = shade(obj, 0, 0.003, 0, 0.49, 0.383, 0.48)
    return { obj, shadow, name: ['Bunny', 'Duck', 'Diary', 'Toy bus', 'Clock'][i], slot: -1, book: obj === book ? diary : undefined }
  })
}
