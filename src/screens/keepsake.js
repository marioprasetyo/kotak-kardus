// Dad's photo can stay with the letter or stand anywhere in the room.
import { $, note, snapshot } from '../core/page.js'
import { play } from '../core/state.js'
import { items, keepsake } from '../world.js'
import { TABLE } from '../room/zones.js'
import { surfaces, lying } from '../room/places.js'
import { block, footprint, standing } from '../items/stacking.js'
import { span, findSpot } from '../hand/place.js'
import { settle } from '../hand/resting.js'
import { drop } from '../hand/hold.js'
import { photograph } from './print.js'

const print = $('#paperPrint')
const resetPrint = photograph(print, $('#flipPrint'))
const message = $('#deskMessage')

function inspect() {
  print.classList.toggle('framed', keepsake.slot >= 0)
  resetPrint()
  message.hidden = true
  $('#framePrint').hidden = keepsake.slot >= 0
  snapshot.showModal()
  snapshot.focus({preventScroll:true})
}

$('#seePrint').onclick = inspect
$('#inspectPrint').onclick = () => {
  drop(-1)
  inspect()
}
$('#closePrint').onclick = () => snapshot.close()

$('#framePrint').onclick = () => {
  const desk = surfaces[TABLE]
  const angle = lying(keepsake, TABLE)
  const [dx, dz] = span(keepsake.w, keepsake.d, angle)
  const bounds = { x0: desk.x0 + dx, x1: desk.x1 - dx, z0: desk.z0 + dz, z1: desk.z1 - dz }
  const spot = findSpot(block(keepsake, .05, .265, angle), bounds, standing(keepsake, TABLE), 1.5)
  if (!spot) {
    message.hidden = false
    return
  }
  items.push(keepsake)
  keepsake.rest.set(spot.x, desk.y, spot.z)
  keepsake.slot = TABLE
  keepsake.obj.visible = true
  footprint(keepsake, desk)
  settle(keepsake)
  play.changed = true
  snapshot.close()
  note.close()
}
