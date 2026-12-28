// The last page: a photo of the room, the stars, and one memory.
import { $, hover, finish } from '../core/page.js'
import { play } from '../core/state.js'
import { canvas } from '../core/stage.js'
import { matched } from '../items/kinds.js'
import { belongings as items } from '../world.js'
import { drop } from '../hand/hold.js'
import { hush } from './hint.js'
import { ending } from './score.js'
import { offerPrint } from './album.js'

const memory = $('#memory')

export function showMemory() {
  ending.at = Infinity
  memory.hidden = false
  const score = items.filter(matched).length
  const photo = $('#photo')
  const scale = Math.min(960 / canvas.width, 720 / canvas.height)
  photo.width = Math.round(canvas.width * scale)
  photo.height = Math.round(canvas.height * scale)
  photo.getContext('2d').drawImage(canvas, 0, 0, photo.width, photo.height)
  const rating = $('#rating')
  rating.innerHTML='<em>★</em> '+score+' / '+items.length+' favorite places'
  rating.setAttribute('aria-label',score+' of '+items.length+' favorite places')
  $('#memoryText').textContent =
    items[0].slot === 0
      ? 'Mom said the bed was big enough for two. I left the whole pillow for Bunny.'
      : 'I could hear the fan ticking and the mango seller calling from the lane. My first evening in a room of my own.'
  hush()
  hover.hidden = true
  offerPrint()
  finish.showModal()
}
memory.onclick = () => {
  if (play.active) drop(-1)
  ending.at = performance.now()
}
$('#keep').onclick = () => finish.close()
$('#repack').onclick = () => {
  finish.close()
  $('#again').click()
}
