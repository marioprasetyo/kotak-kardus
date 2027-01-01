// The game: starts everything, then does one small step for every picture. Each part has its own `tick`.
import { $, finish, note, snapshot, modal, album } from './core/page.js'
import { play } from './core/state.js'
import { quality } from './core/quality.js'
import { canvas, renderer, wake, awakeUntil, resize } from './core/stage.js'
import { timeFrame, weighPicture, tickMeter, restartMeter } from './core/meter.js'
import { mood } from './look/surface.js'
import { tickLight, tickLamp, isEvening } from './look/lights.js'
import { rehearse, draw } from './look/picture.js'
import { tickFan } from './items/study.js'
import { puffs, bed, items } from './world.js'
import { tickOpeners } from './room/openers.js'
import { tickBoxes } from './unpacking/opening.js'
import { tickPack, tickSwelling } from './unpacking/packs.js'
import { tickItems } from './hand/moving.js'
import { letGo } from './hand/input.js'
import { tickCamera, arriving } from './camera/camera.js'
import { tickCloseUp } from './camera/closeup.js'
import { sleepSound, wakeSound } from './sound/speaker.js'
import { tickHint } from './screens/hint.js'
import { ending } from './screens/score.js'
import { showMemory } from './screens/ending.js'
import { resume, checkpoint } from './screens/continue.js'
import { begin } from './start.js'

import './report.js'
import './screens/buttons.js'
import './screens/keepsake.js'
import './hand/input.js'
import './hand/keys.js'
import './hand/quick.js'

const loading = $('#loading')
let last = 0
const paused = () => (!loading.isConnected && document.body.classList.contains("in-story")) || finish.open || note.open || snapshot.open || album.open
// Stage resize clears the canvas even when a photo has paused the room.
window.addEventListener('resize', () => {
  if (!paused()) return
  renderer.info.reset()
  draw()
})

function frame(t) {
  // Behind the letter and the last page everything waits.
  if (paused()) {
    last = 0
    return
  }
  const ms = last > 0 ? t - last : 0,
    dt = Math.min(0.05, (t - last) * 0.001),
    a = 1 - Math.exp(-11 * dt)
  if (last > 0) timeFrame(ms)
  last = t
  const opens = tickOpeners(t, a),
    blows = tickFan(dt)
  tickCloseUp(t)
  const looks = arriving(t) || tickCamera(dt, a)
  tickHint(t)
  tickLight(dt)
  tickBoxes(dt)
  tickPack(t, dt)
  const lively = tickItems(dt, looks) | puffs.tick(dt, canvas.height) | bed.tick(dt) | tickLamp(dt)
  tickSwelling()
  checkpoint()
  const busy = lively || looks || opens || blows || play.active || play.drag || play.opening || play.closePack || mood.dusk.value !== +isEvening || renderer.shadowMap.needsUpdate ||
    items.some((i) => i.transforming) || t >= ending.at
  if (busy) wake()
  if (t < awakeUntil) {
    if (loading.isConnected) rehearse()
    renderer.info.reset()
    draw()
    if (!loading.isConnected) weighPicture()
    if (quality.watch(ms, t)) resize()
    if (loading.isConnected) loading.remove()
  }
  if (t >= ending.at && !play.active && !play.drag && !play.opening && !play.tearing &&
      !modal.open && !finish.open && !bed.busy && !items.some(i => i.flight || i.transforming)) showMemory()
  tickMeter(t)
}

function loop(t) {
  frame(t)
  requestAnimationFrame(loop)
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    letGo()
    checkpoint()
    sleepSound()
  } else {
    wakeSound()
    wake()
  }
  last = 0
  restartMeter()
})
begin()
resume()
requestAnimationFrame(loop)
