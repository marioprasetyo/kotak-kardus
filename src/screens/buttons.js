// The round buttons at the top, and the window with controls and settings.
import { $, modal } from '../core/page.js'
import { play } from '../core/state.js'
import { setEvening, isEvening } from '../look/lights.js'
import { drop } from '../hand/hold.js'
import { roomView, focus, aim, views } from '../camera/camera.js'
import { startOver } from '../start.js'

$('#time').onclick = () => setEvening(!isEvening)
$('#home').onclick = ()=>{if(!play.opening)roomView()}
$('#view').onclick = () => {if(!play.opening)focus((aim.view+1)%views.length)}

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
  modal.showModal()
}

$('#again').onclick = startOver
$('#meter').onchange = (e) => ($('#fps').hidden = !e.target.checked)
