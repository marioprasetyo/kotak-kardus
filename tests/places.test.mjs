// Which place is which, and where each thing feels at home.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as Z from '../src/room/zones.js'
import { KINDS, isHome, matched } from '../src/items/kinds.js'

const all = Array.from({ length: 19 }, (_, i) => i), which = (is) => all.filter(is)

test('every place is of the kind its number says', () => {
  assert.deepEqual(which(Z.isShelf), [8, 9, 10]); assert.deepEqual(which(Z.isDrawer), [7, 11, 12, 13]); assert.deepEqual(which(Z.isCase), [15, 16])
  assert.deepEqual(which(Z.isWall), [17, 18]); assert.deepEqual(which(Z.onGround), [3, 5])
})
test('things hang on the rail and on the walls, nowhere else', () => assert.deepEqual(which(Z.hangs), [6, 17, 18]))
test('nowhere is not a place', () => {
  for (const is of [Z.isShelf, Z.isDrawer, Z.isCase, Z.isWall, Z.hangs, Z.onGround]) assert(!is(-1))
})

const thing = (kind, slot, more) => ({ kind, slot, ...more })
test('a thing is home once it stands somewhere', () => {
  assert(isHome(thing('study', Z.TABLE))); assert(!isHome(thing('study', -1)))
})
test('what still lies loose on the floor is not home', () => assert(!isHome(thing('toy', Z.FLOOR, { loose: true }))))
test('a pillow in its plastic is not home', () => assert(!isHome(thing('bedding', Z.BED, { sealed: true }))))
test('a cover is home when it is on, not when it lies somewhere', () => {
  assert(!isHome(thing('linen', Z.BED))); assert(isHome(thing('linen', -1, { worn: true })))
})
test('a favourite place earns a star, any other place does not', () => {
  assert(matched(thing('clothes', Z.RAIL))); assert(!matched(thing('clothes', Z.FLOOR))); assert(isHome(thing('clothes', Z.FLOOR)))
  assert(matched(thing('study', Z.CASE))); assert(matched(thing('decor', Z.WALL))); assert(!matched(thing('lamp', Z.FLOOR)))
})
test('a toy has favourite places of its own', () => {
  assert(matched(thing('toy', Z.STOOL, { likes: [Z.STOOL] }))); assert(!matched(thing('toy', Z.TABLE, { likes: [Z.STOOL] })))
})
test('every kind can earn its star somewhere', () => {
  for (const [kind, { likes }] of Object.entries(KINDS)) if (!['toy', 'linen'].includes(kind)) assert(all.some(likes), kind)
})
