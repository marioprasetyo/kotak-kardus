// What has a place, the stars, and whether everything is done.
import * as T from 'three'
import { $ } from '../core/page.js'
import { play } from '../core/state.js'
import { cam } from '../core/stage.js'
import { matched, isHome } from '../items/kinds.js'
import { boxes, belongings as items } from '../world.js'
import { focus } from '../camera/camera.js'

const proj = new T.Vector3()
const dots = boxes.map(() => $('#dots').appendChild(document.createElement('i')))

// Whether everything has a place, and when the last page comes.
export const ending = { done: false, at: Infinity }

export function progress() {
  play.changed = true
  const score = items.filter(matched).length
  $('#stars').textContent = score
  $('#stars').parentElement.setAttribute('aria-label', score + ' out of '+items.length+' stars')
  const n = items.filter(isHome).length
  dots.forEach((d,i)=>{
    const empty=boxes[i].state==='gone'
    d.classList.toggle('done',empty)
    d.title=empty?'Unpacked':'Sealed'
  })
  $('#count').textContent = n + ' / ' + items.length
  if (n === items.length && !ending.done&&boxes.every(b=>b.state==='gone')) {
    ending.done = true
    focus(0);ending.at = performance.now() + 940
  }
}

export function reward(t, award) {
  if (!matched(t) || !award) return
  const star = document.createElement('strong')
  proj.copy(t.rest)
  proj.y += t.height + 0.082
  proj.project(cam)
  star.className = 'earned'
  star.textContent = '★'
  star.style.left = ((1 + proj.x) * innerWidth) / 2 + 'px'
  star.style.top = ((1 - proj.y) * innerHeight) / 2 + 'px'
  document.body.appendChild(star)
  setTimeout(() => star.remove(), 1040)
}
