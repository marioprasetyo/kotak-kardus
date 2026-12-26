// What each kind of item likes, and what its buttons do. A new kind needs one line here.
import { TABLE, CLOSET, STOOL, RAIL, isDrawer, isShelf, BASKET, FLOOR, isCase, isWall, BED } from '../room/zones.js'

// likes    which places give a star
// fold     it has the button that puts it in a drawer
// foldKey  the F key puts it in a drawer
// shelve   it has the button that puts it on a shelf
// home     the words on the button that puts it where it belongs (hand/quick.js, quickHome)
const surface = (z) => z === TABLE || z === CLOSET || z === STOOL
export const KINDS = {
  toy: {}, // each toy has its own `likes`, in items/toys.js
  clothes: { likes: (z) => z === RAIL || isDrawer(z) || isShelf(z), fold: true, foldKey: true },
  socks: { likes: (z) => isDrawer(z) || isShelf(z) || z === BASKET, fold: true, foldKey: true },
  shoes: { likes: (z) => isShelf(z) || z === CLOSET || z === FLOOR, shelve: true },
  study: { likes: (z) => surface(z) || isShelf(z) || isCase(z), foldKey: true },
  decor: { likes: isWall },
  lamp: { likes: (z) => z === TABLE || z === STOOL || isShelf(z) || isCase(z), home: 'Put on the desk' },
  bedding: { likes: (z) => z === BED, home: 'Put on the bed' },
  linen: { home: 'Put it on', foldKey: true }, // it is home once it is on
}

// Everything has a place somewhere. A star is a bonus for a place it likes, never a condition.
export const isHome=t=>t.worn||(t.slot>=0&&!t.loose&&!t.sealed&&t.kind!=='linen')

export const matched = (t) => t.worn || (isHome(t) && (t.likes ? t.likes.includes(t.slot) : KINDS[t.kind].likes(t.slot)))
