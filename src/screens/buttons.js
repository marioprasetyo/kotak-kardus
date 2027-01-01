// The round buttons at the top, and the window with controls and settings.
import { $, modal } from '../core/page.js'
import { play } from '../core/state.js'
import { setEvening, isEvening } from '../look/lights.js'
import { drop, abortGesture } from '../hand/hold.js'
import { roomView, focus, aim, views } from '../camera/camera.js'
import { canFind, find } from '../camera/find.js'
import { clamp } from '../core/feel.js'
import { startOver } from '../start.js'

$('#time').onclick = () => setEvening(!isEvening)
$('#home').onclick = ()=>{if(!play.opening)roomView()}
const view = $('#view'), menu = $('#cameraViews')
const touch = matchMedia('(pointer: coarse)')
function showViews(open) {
  menu.hidden = !open
  view.setAttribute('aria-expanded', String(open))
  if (open) for (const option of menu.children) {
    option.setAttribute('aria-pressed', String(+option.dataset.view === aim.view))
  }
}
view.onclick = () => {
  if (play.opening) return
  if (!touch.matches) return focus((aim.view + 1) % views.length)
  showViews(menu.hidden)
}
if (touch.matches) {
  view.title = 'Choose a view'
  view.setAttribute('aria-label', view.title)
  view.setAttribute('aria-controls', menu.id)
  showViews(false)
}
menu.onclick = e => {
  if (!e.target.hasAttribute('data-view') || play.opening) return
  const index = Number(e.target.dataset.view)
  if (index === 0) roomView()
  else focus(index)
  showViews(false)
}
document.addEventListener('pointerdown', e => {
  if (menu.hidden || view.contains(e.target) || menu.contains(e.target)) return
  showViews(false)
  // Dismissing the menu over the room must not also place a held item.
  if (e.target.tagName === 'CANVAS') e.stopPropagation()
}, true)
document.addEventListener('keydown', e => {
  if (!menu.hidden && e.key === 'Escape') {
    showViews(false)
    e.stopPropagation()
    view.focus()
  }
}, true)
const zoom = amount => {
  if (!play.opening && !play.closeBox && !play.closePack) aim.fov = clamp(aim.fov + amount, 21, 62)
}
$('#zoomIn').onclick = () => zoom(-8)
$('#zoomOut').onclick = () => zoom(8)
$('#cancelCarry').onclick = abortGesture

// Android can also hold the screen sideways once the game is full screen. iPhones cannot.
async function fillScreen() {
  await document.documentElement.requestFullscreen()
  await screen.orientation?.lock?.('landscape').catch(() => {})
}
$('#wide').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : fillScreen())
$('#sideways button').onclick = fillScreen
$('#sideways button').hidden = !document.fullscreenEnabled
if (!document.fullscreenEnabled) $('#wide').style.display = 'none'
$('#close').onclick = () => modal.close()
$('#info').onclick = () => {
  if(play.opening)return
  drop(-1)
  $('#findLoose').hidden = !canFind()
  modal.showModal()
}
$('#findLoose').onclick = () => {
  modal.close()
  find()
}

$('#again').onclick = startOver
$('#meter').onchange = (e) => ($('#fps').hidden = !e.target.checked)
