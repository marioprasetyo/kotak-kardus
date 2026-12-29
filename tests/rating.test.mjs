import test from 'node:test'
import assert from 'node:assert/strict'
import * as Z from '../src/room/zones.js'
import { favorites } from '../src/items/kinds.js'
import { rate, record, assess } from '../src/room/rating.js'
import { BED, STOOL, FLOOR, DRAWER, RAIL } from '../src/room/zones.js'

test('eight half steps after the first star, only a perfect room earns five', () => {
  for (const total of [32, 54, 55]) {
    const thresholds = Array.from({length:8}, (_, i) => Math.ceil((i+1)*total/8))
    for (let n = 0; n <= total; n++) {
      assert.equal(rate(n,total), 1 + thresholds.filter(x => x <= n).length/2)
    }
  }
  assert.equal(rate(53,54),4.5)
  assert.equal(rate(54,54),5)
})

test('only the submitted layout counts, even after revisiting a favorite place', () => {
  const bunny = {kind:'toy', likes:[BED,STOOL], slot:BED}
  const uniform = {kind:'clothes', slot:RAIL}
  const room = [bunny, uniform, {kind:'linen', worn:true}, {keepsake:true, slot:FLOOR}]
  const boxes = [{state:'gone'}]
  assert.deepEqual(assess(room,boxes), {points:3,total:3,stars:5})
  bunny.slot = FLOOR
  uniform.slot = DRAWER
  assert.deepEqual(assess(room,boxes), {points:2,total:3,stars:3.5})
  bunny.slot = STOOL
  assert.equal(assess(room,boxes).stars,5)
  bunny.slot = FLOOR
  assert.equal(assess(room,boxes).points,2)
})

test('no score until all boxes and belongings are settled', () => {
  const boxes = [{state:'gone'}]
  const t = {kind:'clothes',slot:BED}
  for(const patch of [{loose:true},{sealed:true},{flight:{}},{slot:-1},{kind:'linen'},{transforming:true}])
    assert.equal(assess([{...t,...patch}],boxes), null)
  assert.equal(assess([t],[{state:'pouring'}]), null)
  assert.equal(assess([],boxes),null)
  assert.equal(assess([t],boxes).stars,1)
})

test('best survives a lower result and reload, separated by chapter and roster', () => {
  const values = new Map()
  const storage = {getItem:k=>values.get(k), setItem:(k,v)=>values.set(k,v)}
  const best = record('first',32,storage)
  assert.equal(best(20),20)
  assert.equal(best(32),32)
  assert.equal(record('first',32,storage)(31),32)
  assert.equal(record('first',54,storage)(31),31)
  assert.equal(record('next',32,storage)(10),10)
  const blocked = record('first',32,{getItem(){throw Error()},setItem(){throw Error()}})
  assert.equal(blocked(22),22)
  assert.equal(blocked(19),22)
})

test('the 54-item plan can reach five with the extra 22 pieces in several places', () => {
  const room = []
  const add = (kind, slot, likes) => room.push({kind, slot, likes})
  for (const slot of [BED,Z.MAT,Z.DESK,FLOOR,STOOL]) add('toy',slot,[slot])
  for (const slot of [RAIL,RAIL,DRAWER,Z.SHELF]) add('clothes',slot)
  for (const slot of [Z.SHELF,FLOOR]) add('shoes',slot)
  for (const slot of [Z.LOW,Z.BASKET]) add('socks',slot)
  add('study',Z.TABLE)
  add('study',Z.CLOSET,favorites.bag)
  for (let i=0;i<7;i++) add('study',Z.CASE,favorites.book)
  add('study',Z.TABLE)
  for (let i=0;i<2;i++) add('bedding',BED)
  for (let i=0;i<3;i++) room.push({kind:'linen',worn:true})
  add('decor',Z.WALL)
  add('decor',Z.WALL+1)
  add('lamp',Z.TABLE)
  add('study',STOOL)
  assert.equal(room.length,32)

  for (let i=0;i<4;i++) add('clothes',RAIL)
  for (let i=0;i<10;i++) add('clothes',i%2 ? DRAWER : Z.SHELF, favorites.folded)
  add('study',Z.BASKET,favorites.cap)
  add('socks',Z.BASKET)
  add('shoes',Z.CLOSET)
  add('socks',Z.LOW)
  add('study',Z.CASE,favorites.book)
  for (const slot of [Z.DESK, Z.DESK+1, Z.TABLE]) add('study',slot,favorites.stationery)
  assert.deepEqual(assess(room,[]), {points:54,total:54,stars:5})
  room[36].slot = RAIL
  assert.equal(assess(room,[]).points,53)
  room[32].slot = Z.DESK
  assert.equal(assess(room,[]).points,52)
})

test('wardrobe and study spots follow the object, even on the same piece of furniture', () => {
  const likes = (kind,slot,likes) => assess([{kind,slot,likes}],[]).points
  assert.equal(likes('socks',Z.DESK),0)
  assert.equal(likes('clothes',Z.LOW),1)
  assert.equal(likes('study',Z.CLOSET),0)
  assert.equal(likes('study',Z.CLOSET,favorites.bag),1)
  assert.equal(likes('study',Z.TABLE,favorites.bag),0)
  assert.equal(likes('study',STOOL,favorites.book),0)
  assert.equal(likes('study',STOOL),1)
})
