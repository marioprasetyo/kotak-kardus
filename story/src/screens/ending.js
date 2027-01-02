import { storyStore } from '../../supabase/client/account.js'
// Let the last item land, pull the camera back, then capture the whole room.
import { chapterMusic } from '../sound/speaker.js'
import { checkpoint } from './continue.js'
import { $, hover, finish, reduced } from '../core/page.js'
import { play } from '../core/state.js'
import { canvas } from '../core/stage.js'
import { matched } from '../items/kinds.js'
import { assess, rate, record } from '../room/rating.js'
import { BED, STOOL } from '../room/zones.js'
import { belongings, boxes, items } from '../world.js'
import { roomView } from '../camera/camera.js'
import { hush } from './hint.js'
import { ending } from './score.js'
import { offerPrint } from './album.js'

const memory = $('#memory')
const best = record('1995', belongings.length, storyStore)

function stars(target, value, label = '') {
  target.setAttribute('aria-label', label + value + ' out of 5 stars')
  target.replaceChildren()
  for (let i = 0; i < 5; i++) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('viewBox', '0 0 32 32')
    svg.setAttribute('aria-hidden', 'true')
    svg.style.setProperty('--order', i)
    const fill = value >= i + 1 ? 'full' : value > i ? 'half' : 'empty'
    svg.classList.add(fill)
    svg.innerHTML = '<path d="M14.3 3.6Q16 .5 17.7 3.6L21.2 10.6 29 11.8Q32 12.3 29.8 14.6L24.1 20.2 25.5 28Q26 31 23.2 29.6L16 25.9 8.8 29.6Q6 31 6.5 28L7.9 20.2 2.2 14.6Q0 12.3 3 11.8L10.8 10.6Z"/>'
    target.append(svg)
  }
}

function firstNight() {
  const bunny = belongings.find(t => t.name === 'Bunny')
  if (bunny?.slot === STOOL) return 'I kept my promise. Bunny got the window seat.'
  if (bunny?.slot === BED) return 'I saved him a corner. He took the whole pillow.'
  return 'Our first night here. I told Bunny all my plans.'
}

const memories = {
  Bunny: 'Bunny likes a window seat or a soft pillow.',
  Duck: 'My duck used to swim across the rug.',
  Diary: 'I wrote in my diary at the desk.',
  'Toy bus': 'My bus needs a road across the floor.',
  Clock: 'I like to see the time from my desk.',
  'Bunny mug': 'I keep my mug on the desk.',
  'School bag': 'My bag fits under my hanging clothes.',
  'Desk fan': 'I like a breeze while I study.',
  Pencils: 'I draw at my desk.',
  lamp: 'I need light to write at my desk.',
  bedding: 'Something is missing from my bed.',
  decor: 'The wall could use a little color.',
}

function clueFor(t) {
  if (memories[t.name] || memories[t.kind]) return memories[t.name] || memories[t.kind]
  if (t.book) return 'I keep “' + t.name + '” with my books.'
  return 'My ' + t.name.toLowerCase() + ' would fit in the wardrobe.'
}

function showRating({ points, total, stars: current }) {
  const high = rate(best(points), total)
  stars($('#rating'), current)
  $('#bestRow').hidden = high <= current
  if (high > current) stars($('#bestRating'), high, 'Chapter best: ')

  const missed = belongings.find(t => !matched(t))
  const ask = $('#askHint'), clue = $('#clue')
  clue.hidden = true
  clue.textContent = ''
  ask.hidden = !missed
  ask.onclick = () => {
    ask.hidden = true
    clue.hidden = false
    clue.textContent = clueFor(missed)
  }
}

export function showMemory() {
  if (!ending.framing) {
    roomView()
    ending.framing = true
    ending.at = performance.now() + (reduced ? 0 : 780)
    return
  }
  ending.at = Infinity
  ending.framing = false
  const result = assess(items, boxes)
  if (!result) return
  showRating(result)
  const photo = $('#photo')
  const scale = Math.min(960 / canvas.width, 720 / canvas.height)
  photo.width = Math.round(canvas.width * scale)
  photo.height = Math.round(canvas.height * scale)
  photo.getContext('2d').drawImage(canvas, 0, 0, photo.width, photo.height)
  $('#memoryText').textContent = firstNight()
  hush()
  hover.hidden = true
  offerPrint()
  const first = !ending.seen
  ending.seen = true
  try {storyStore.setItem('lia-finished-01','true')} catch {}
  memory.hidden = false
  play.changed = true
  checkpoint()
  finish.showModal()
  if (first) chapterMusic(true)
}
memory.onclick = () => {
  if (play.active || play.drag || play.opening || items.some(t => t.flight || t.transforming)) return
  showMemory()
}
finish.addEventListener('close', () => chapterMusic(false))
$('#keep').onclick = () => finish.close()
$('#repack').onclick = () => {
  finish.close()
  $('#again').click()
}
