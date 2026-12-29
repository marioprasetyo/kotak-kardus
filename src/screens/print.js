// Two sides of one print. Only the contents move, so the hit area stays still.
import { shuffle } from '../sound/sounds.js'

function layer(parent, name, ...children) {
  const el = document.createElement('span')
  el.className = name
  el.append(...children)
  parent.append(el)
  return el
}

export function photograph(button, flip) {
  const image = button.querySelector('img')
  const note = button.querySelector('.writing')
  const caption = button.querySelector('.legend')
  const tilt = layer(button, 'tilt')
  const rotor = layer(tilt, 'turn')
  const front = layer(rotor, 'front', image, caption)
  const back = layer(rotor, 'back', note)
  if (flip) {
    back.append(caption.cloneNode(true))
    layer(front, 'glass')
    layer(rotor, 'topRail')
    layer(rotor, 'bottomRail')
  }
  const less = matchMedia('(prefers-reduced-motion: reduce)')
  let start, dragged

  function show(reverse) {
    button.setAttribute('aria-pressed', String(reverse))
    front.setAttribute('aria-hidden', String(reverse))
    back.setAttribute('aria-hidden', String(!reverse))
    if (flip) flip.textContent = reverse ? 'See photo' : 'Turn over'
  }

  function turn() {
    show(button.getAttribute('aria-pressed') !== 'true')
    shuffle()
  }

  function rest() {
    tilt.style.removeProperty('transform')
    front.style.removeProperty('--reflection')
  }

  function lean(e) {
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 9) dragged = true
    if (less.matches) return
    const rect = button.getBoundingClientRect()
    const offset = n => Math.max(-1, Math.min(1, 2 * n - 1))
    const x = offset((e.clientX - rect.left) / rect.width)
    const y = offset((e.clientY - rect.top) / rect.height)
    if (button.classList.contains('framed')) front.style.setProperty('--reflection', `${-x * 13 - y * 6}%`)
    tilt.style.transform = `translateY(-1%) rotateX(${y * 9}deg) rotateY(${-x * 12}deg)`
  }

  button.onpointerdown = e => {
    start = { x:e.clientX, y:e.clientY }
    dragged = false
    lean(e)
  }
  button.onpointermove = lean
  button.onpointerleave = button.onpointercancel = () => {
    start = null
    rest()
  }
  button.onpointerup = e => {
    start = null
    if (e.pointerType !== 'mouse') rest()
  }
  button.onclick = e => {
    if (!dragged || e.detail === 0) turn()
  }
  if (flip) flip.onclick = turn
  return () => {
    rest()
    show(false)
  }
}
