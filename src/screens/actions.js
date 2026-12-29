// The buttons for the thing in your hand. What they do is in hand/quick.js.
import { $ } from '../core/page.js'
import { KINDS } from '../items/kinds.js'

const actions = $('#actions')
// Shows the buttons that fit this item, or none without an item.
export function offer(t) {
  actions.hidden = !t
  if (!t) return
  const { fold, shelve, home } = KINDS[t.kind]
  $('#inspectPrint').hidden = !t.keepsake
  $('#hang').hidden = !t.hung
  $('#hang').title = t.wall ? 'Hang on the wall (H)' : 'Hang on the wardrobe rail (H)'
  $('#fold').hidden = !fold
  $('#fold').textContent = t.hung ? 'Fold into drawer' : 'Put in drawer'
  $('#shelve').hidden = !shelve && !t.book && !home
  $('#shelve').textContent = t.goes ? 'Put on the ' + t.goes.name.toLowerCase() : home || (t.book ? 'Put in bookcase' : 'Put on shelf')
}
