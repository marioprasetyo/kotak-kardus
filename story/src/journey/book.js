// The same two physical pages stay mounted when the player moves in for a closer look.
export const portrait = matchMedia('(orientation: portrait)')
const finished = node => Promise.allSettled(node.getAnimations().map(animation => animation.finished))

export function bookCamera(book, busy) {
  const nav = book.nextElementSibling
  const spread = book.querySelector('#spread')
  const controls = {
    sketch: nav.querySelector('#showSketch'),
    whole: nav.querySelector('#wholeBook'),
    map: nav.querySelector('#showMap'),
  }
  let view = 'whole', moving = false, start

  function sync() {
    const current = portrait.matches ? view : 'whole'
    book.dataset.view = current
    spread.classList.toggle('showMap', current === 'map')
    // The map is a single zoom target in the overview. Its individual pins
    // become interactive only at reading size.
    spread.querySelector('.left').inert = current === 'map'
    spread.querySelector('.right').inert = portrait.matches && current !== 'map'
    for (const [key, button] of Object.entries(controls))
      button.setAttribute('aria-pressed', String(current === key))
    start = null
  }
  function focus() {
    const button = spread.classList.contains('showMap')
      ? spread.querySelector('#next:enabled') || spread.querySelector('#previous')
      : spread.querySelector('.green')
    button?.focus({ preventScroll: true })
  }
  async function show(next) {
    view = next
    sync()
    await finished(book)
  }
  async function choose(next) {
    if (!book.classList.contains('opened') || busy() || moving || !portrait.matches || next === view) return
    moving = true
    await show(next)
    moving = false
  }
  for (const key of Object.keys(controls)) controls[key].onclick = () => choose(key)

  book.addEventListener('pointerdown', event => {
    if (!event.isPrimary || busy() || moving || !portrait.matches || !book.classList.contains('opened')) return
    start = { x: event.clientX, y: event.clientY }
  })
  book.addEventListener('pointercancel', () => { start = null })
  book.addEventListener('pointerup', event => {
    if (!event.isPrimary || !start) return
    const dx = event.clientX - start.x, dy = event.clientY - start.y
    start = null
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5)
      choose(dx < 0 ? 'map' : 'sketch')
  })
  book.addEventListener('click', event => {
    if (!portrait.matches || !event.detail || !book.classList.contains('opened')) return
    if (moving) {
      event.stopPropagation()
      return
    }
    if (event.target.closest('button')) return
    const map = event.clientX > book.querySelector('.seam').getBoundingClientRect().x
    const side = map ? 'map' : 'sketch'
    choose(view === side ? 'whole' : side)
  }, true)
  function key(key) {
    if (key === 'ArrowRight' && view !== 'map') choose('map')
    else if (key === 'ArrowLeft' && view !== 'sketch') choose('sketch')
    else return moving
    return true
  }
  sync()
  return { show, focus, sync, key, zoomed: () => view !== 'whole' }
}

export function copyPage(section) {
  const copy = section.cloneNode(true)
  copy.inert = true
  copy.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'))
  return copy
}

// Turn one sheet over the resting pages, with the old page visible below it.
export async function turnSheet(book, forward, reduced, change) {
  if (reduced) return change()
  const spread = book.querySelector('#spread')
  const leaf = document.createElement('div')
  leaf.className = forward ? 'turn' : 'turn reverse'
  leaf.inert = true
  const from = forward ? 1 : 0
  const previous = copyPage(spread.children[1 - from])
  leaf.append(copyPage(spread.children[from]))
  previous.classList.add('under')
  change()
  leaf.append(copyPage(spread.children[1 - from]))
  book.append(previous, leaf)
  await finished(leaf)
  leaf.remove()
  previous.remove()
}
