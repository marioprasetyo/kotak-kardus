// What each kind of item likes, and what its buttons do. A new kind needs one line here.
import { TABLE, CLOSET, STOOL, RAIL, DRAWER, LOW, DESK, SHELF, CASE, isShelf, BASKET, FLOOR, isCase, isWall, BED } from '../room/zones.js'

// likes    which places earn one point
// fold     it has the button that puts it in a drawer
// foldKey  the F key puts it in a drawer
// shelve   it has the button that puts it on a shelf
// home     the words on the button that puts it where it belongs (hand/quick.js, quickHome)
// Shared preferences for Lia's room. Placement stays free, including other surfaces.
const shelves = [SHELF, SHELF + 1, SHELF + 2]
const book = [TABLE, CASE, CASE + 1, ...shelves]
export const favorites = {
  folded: [DRAWER, LOW, ...shelves],
  book,
  bag: [CLOSET, STOOL, ...shelves],
  cap: [TABLE, BASKET, ...shelves],
  stationery: [DESK, DESK + 1, ...book],
}
const studySpot = (z) => z === TABLE || z === STOOL || isShelf(z) || isCase(z)
export const KINDS = {
  toy: {}, // each toy has its own `likes`, in items/toys.js
  clothes: { likes: (z) => z === RAIL || favorites.folded.includes(z), fold: true, foldKey: true },
  socks: { likes: (z) => favorites.folded.includes(z) || z === BASKET, fold: true, foldKey: true },
  shoes: { likes: (z) => isShelf(z) || z === CLOSET || z === FLOOR, shelve: true },
  study: { likes: studySpot, foldKey: true },
  decor: { likes: isWall },
  lamp: { likes: studySpot, home: 'Put on the desk' },
  bedding: { likes: (z) => z === BED, home: 'Put on the bed' },
  linen: { home: 'Put it on', foldKey: true }, // it is home once it is on
}

// Everything has a place somewhere. A point is a bonus for a place it likes, never a condition.
export const isHome=t=>t.worn||(t.slot>=0&&!t.loose&&!t.sealed&&t.kind!=='linen')

export const matched = (t) => t.worn || (isHome(t) && (t.likes ? t.likes.includes(t.slot) : KINDS[t.kind].likes(t.slot)))
