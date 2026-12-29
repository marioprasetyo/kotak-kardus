// The study box: fan, school bag, pencils and schoolbooks.
import { reduced } from '../core/page.js'
import { group, model, batch } from '../look/shapes.js'
import { shade } from '../look/shades.js'
import { favorites } from './kinds.js'
import { makeBook } from './books.js'

const fan = { thing: null, blades: null }
export function study(scene) {
  const things = [],
    fanBase = group(scene),
    satchel = group(scene),
    cup = group(scene)
  fan.blades = group(fanBase, 0, 0.274, 0)
  model(satchel, 'satchel')
  model(fanBase, 'fan')
  model(fan.blades, 'fanBlades')
  model(cup, 'cup')
  batch(fan.blades)
  const add = (obj, name, more) => things.push({ obj, name, kind: 'study', boxId: 3, slot: -1, shadow: shade(scene, 0, 0, 0, 0.5, 0.4), ...more })
  const addBook = (name, i) => {
    const obj = group(scene),
      book = makeBook(obj, 'book' + i)
    add(obj, name, { book, likes: favorites.book, size: [book.flat[0], book.flat[1], book.flat[2] / 2, 31] })
  }
  for (const m of fanBase.children) if (m.isMesh) m.castShadow = m.receiveShadow = true
  batch(satchel)
  batch(cup)
  add(fanBase, 'Desk fan', { size: [0.196, 0.149, 0.207, 28] })
  add(satchel, 'School bag', { likes: favorites.bag, size: [0.185, 0.084, 0.183, 34] })
  addBook('Fairy tales', 0)
  add(cup, 'Pencils', { size: [0.06, 0.06, 0.11, 37] })
  ;['Songbook', 'Atlas', 'Math book', 'Nature book', 'Puzzle book', 'Dictionary'].forEach((name, i) => addBook(name, i + 1))
  fan.thing = things[0]
  return things
}

// The fan turns as soon as it is out of its box. Returns true while it does.
export function tickFan(dt) {
  if (reduced || fan.thing.slot < 0) return false
  fan.blades.rotateZ(-dt * 2.83)
  return true
}
