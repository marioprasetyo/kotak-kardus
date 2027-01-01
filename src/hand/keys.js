// The keyboard.
import { modal, finish, note, snapshot, album, $ } from '../core/page.js'
import { play } from '../core/state.js'
import { KINDS } from '../items/kinds.js'
import { DRAWER } from '../room/zones.js'
import { rotateToy, abortGesture } from './hold.js'
import { quickHang, quickStore } from './quick.js'
import { roomView } from '../camera/camera.js'

window.onkeydown = (e) => {
  if (modal.open || finish.open || snapshot.open || album.open || note.open || play.opening) return
  if (e.key.toLowerCase() === 'e') rotateToy()
  if (e.key.toLowerCase() === 'q') rotateToy(-1)
  if(play.active?.hung&&e.key.toLowerCase()==='h')quickHang()
  if(KINDS[play.active?.kind]?.foldKey&&e.key.toLowerCase()==='f')quickStore(DRAWER)
  if (e.key === 'Escape') {
    if (play.closeBox || play.closePack || play.found) roomView()
    abortGesture()
  }
  if (e.key.toLowerCase() === 'c') $('#view').click()
  if (e.key.toLowerCase() === 't') $('#time').click()
  if (e.key.toLowerCase() === 'm') $('#music').click()
  if (e.key.toLowerCase() === 'r') $('#home').click()
}
