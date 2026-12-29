// Resume the last stable room. Keep up to forty changes in memory for undo and redo.
import { $, finish, note, album, snapshot, modal } from '../core/page.js'
import { play } from '../core/state.js'
import { items } from '../world.js'
import { capture, restore, validRoom } from '../room/layout.js'
import { journal } from '../room/journal.js'
import { say } from './hint.js'

const undo = $('#undo'), redo = $('#redo'), status = $('#saveStatus')
const past = [], future = []
let current, store, warned = false

function buttons() {
  undo.disabled = !past.length
  redo.disabled = !future.length
  $('#history').hidden = undo.disabled && redo.disabled
}

function report(message) {
  status.textContent = message
  if (!warned) say(message, 5500)
  warned = true
}

export function resume() {
  let storage
  try { storage = localStorage } catch { /* The browser may block access. */ }
  store = journal(storage, validRoom)
  current = store.load()
  if (current) {
    restore(current)
    if (store.recovered) report('Recovered your previous save')
    else if (play.read) status.textContent = 'Room saved in this browser'
    if (play.read && !store.recovered) say('Welcome back, Lia', 2600)
  } else {
    current = capture()
    if (store.unavailable) report('Couldn’t read a saved room')
  }
  buttons()
  play.changed = false
}

function save() {
  if (store.save(current)) {
    status.textContent = 'Room saved in this browser'
    warned = false
  } else {
    report(store.conflict ? 'Room changed in another tab. Reload to continue.' : 'Room not saved. Keep this tab open.')
  }
}

const busy = () => play.opening || play.drag || play.active || play.tearing || items.some(t => t.flight)

// Changes signal once. Never serialize the room during ordinary rendering or a drag.
export function checkpoint() {
  if (!play.changed || busy()) return
  play.changed = false
  const next = capture()
  if (JSON.stringify(current.placed) !== JSON.stringify(next.placed)) {
    past.push(current)
    if (past.length > 40) past.shift()
    future.length = 0
    buttons()
  } else if (JSON.stringify(current) === JSON.stringify(next)) return
  current = next
  save()
}

function step(from, to) {
  if (busy()) return
  checkpoint()
  if (!from.length) return
  to.push(current)
  current = { ...from.pop(), evening: current.evening }
  restore(current)
  buttons()
  save()
}

undo.onclick = () => step(past, future)
redo.onclick = () => step(future, past)
window.addEventListener('keydown', e => {
  if (!(e.metaKey || e.ctrlKey) || e.altKey || modal.open || finish.open || album.open || note.open || snapshot.open) return
  const key = e.key.toLowerCase()
  if (key !== 'z' && key !== 'y') return
  e.preventDefault()
  if (!e.repeat) (key === 'y' || e.shiftKey ? redo : undo).click()
})
window.addEventListener('pagehide', checkpoint)
