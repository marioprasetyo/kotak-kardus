import { storyStore } from '../../supabase/client/account.js'
// One spread per chapter. Only an explicit press at the ending replaces the saved bedroom.
import { $, note, album, finish } from '../core/page.js'
import { play } from '../core/state.js'
import { drop } from '../hand/hold.js'
import { photograph } from './print.js'

const key = 'kotak-album-1995-v1'
const open = $('#openAlbum')
const save = $('#savePhoto')
const old = $('#oldPrint')
const room = $('#roomPrint')
const hint = $('#albumHint')
const photo = $('#roomPrint img')
const deskNote = $('#dadNote')
let roomNote = ''

let temporary = false
function remember(value) {
  try {
    storyStore.setItem(key, JSON.stringify(value))
    temporary = false
  } catch {
    temporary = true
  }
}

function mount(image, words) {
  photo.src = image
  roomNote = words
  room.hidden = false
  $('#emptyPage').hidden = true
}

// The letter leaves the first print in the album even if the player never frames it.
note.addEventListener('close', () => {
  if (!open.hidden) return
  open.hidden = false
  remember({ letter: true })
})

photo.onerror = () => {
  room.hidden = true
  $('#emptyPage').hidden = false
  photo.removeAttribute('src')
}

try {
  const page = JSON.parse(storyStore.getItem(key))
  if (page?.letter === true) {
    open.hidden = false
    if (typeof page.image === 'string' && page.image.startsWith('data:image/jpeg;base64,') && typeof page.words === 'string') {
      mount(page.image, page.words)
    }
  }
} catch {
  // A blocked or unreadable album must never stop a move.
}

// The taped prints stay on the page. Only the loose copy in the viewer can move.
const viewer = $('#albumPreview')
const print = $('#previewPrint')
const resetPrint = photograph(print, $('#flipPreview'))
function enlarge(mount) {
  const image = mount.querySelector('img')
  const copy = print.querySelector('img')
  copy.src = image.src
  copy.alt = image.alt
  const writing = print.querySelector('.writing')
  if (mount === old) writing.replaceChildren(...Array.from(deskNote.childNodes, n => n.cloneNode(true)))
  else writing.textContent = roomNote
  const title = mount.querySelector('.legend').textContent
  for (const caption of print.querySelectorAll('.legend')) caption.textContent = title
  viewer.setAttribute('aria-label',title)
  print.classList.toggle('bedroom',mount === room)
  resetPrint()
  viewer.showModal()
  viewer.focus({preventScroll:true})
}
old.onclick = () => enlarge(old)
room.onclick = () => enlarge(room)
$('#closePreview').onclick = () => viewer.close()

function read(added) {
  hint.textContent = temporary ? 'This album will only last until you reload.'
    : added ? 'Saved in this browser. Tap a photo to look closer.' : 'Tap a photo to look closer.'
  album.showModal()
}

open.onclick = () => {
  if (play.opening) return
  drop(-1)
  read(false)
}
$('#closeAlbum').onclick = () => album.close()

// Capture the print already on the completion card, never the room behind the album.
let added = false
export function offerPrint() {
  added = false
  save.textContent = room.hidden ? 'Add to album' : 'Replace album photo'
}

save.onclick = () => {
  if (!finish.open) return
  if (added) return read(false)
  const image = $('#photo').toDataURL('image/jpeg', .9)
  const words = $('#memoryText').textContent
  mount(image, words)
  remember({ letter: true, image, words })
  added = true
  save.textContent = 'View album'
  read(true)
}
