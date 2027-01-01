// Welcome, opening film and the transition between the sketchbook and the playable room.
import { prepare, account, storyStore } from '../../supabase/client/account.js'
import accountCSS from '../../supabase/client/style.css?inline'
import { pages } from './pages.js'
import css from './story.css?inline'
import { wakeSound, context, speaker, sleepSound } from '../sound/speaker.js'
import { modal, finish, reduced, $ } from '../core/page.js'
const host = document.querySelector('#opening')
const root = host.attachShadow({ mode: 'open' })
const el = (s) => root.querySelector(s)
const roomKey = 'kotak-room-1995-v1'
const read = (k) => {
  try {
    return JSON.parse(storyStore.getItem(k))
  } catch {
    return null
  }
}
const store = (k) => {
  try {
    storyStore.setItem(k, 'true')
  } catch {}
}
let live,
  roomLoading,
  screen = '',
  page = 0,
  busy = false,
  playback,
  notice,
  entered = false
const sound = '<button class="sound small" aria-label="Music" title="Music (M)"></button>'
const spark =
  '<svg class="star" viewBox="0 0 60 14"><path d="M0 7H23M37 7H60M30 0Q30 7 23 7Q30 7 30 14Q30 7 37 7Q30 7 30 0Z"/></svg>'
const house =
  '<svg class="house" viewBox="0 0 260 136"><path d="M5 122Q95 118 254 122M49 119V61L101 23L154 60V119M34 69L101 15L170 69M119 28H182L226 65H165M214 65V119M75 119V78H100V119M116 77H137V98H116ZM126 77V98M116 88H137M173 77H195V98H173ZM183 77V98M173 88H195M170 27V12H185V30M10 116Q-1 96 16 97Q13 79 26 80Q36 80 34 99Q48 96 40 117M23 91V120M221 117Q212 98 230 97Q226 84 238 84Q249 84 244 97Q258 100 249 118M238 97V120M86 55A14 14 0 1 0 114 55A14 14 0 0 0 86 55M100 41V69M86 55H114M210 18Q219 18 221 24Q223 18 233 16"/></svg>'
const time = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms))
function status() {
  const saved = read(roomKey) || read(roomKey + '-previous')
  const done = live?.ending.seen || saved?.seen || read('lia-finished-01')
  if (done) store('lia-finished-01')
  const photo = read('kotak-album-1995-v1')?.image
  return {
    done,
    started: entered || read('lia-entered-01') || saved?.gone?.some?.(Boolean),
    photo: done && typeof photo === 'string' && /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(photo) ? photo : null,
  }
}
function music() {
  const b = el('.sound'),
    on = $('#tune').checked
  b.setAttribute('aria-pressed', on)
  b.innerHTML =
    '<svg viewBox="0 0 24 24"><path d="M9 17V5L20 3V15M9 9L20 7M9 17a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0M20 15a3 2.5 0 1 1-6 0a3 2.5 0 1 1 6 0"/>' +
    (!on ? '<path d="M2 2L22 22"/>' : '') +
    '</svg>'
  b.onclick = () => {
    $('#music').click()
    music()
  }
}
function rustle(duration = 0.32, delay = 0) {
  if (!context || !speaker || !$('#foley').checked) return
  const t = context.currentTime + delay
  const b = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate)
  const v = b.getChannelData(0)
  for (let i = 0; i < v.length; i++) v[i] = (Math.random() - 0.5) * Math.sin((Math.PI * i) / v.length) ** 2
  const src = context.createBufferSource(),
    f = context.createBiquadFilter(),
    g = context.createGain()
  src.buffer = b
  f.type = 'bandpass'
  f.frequency.setValueAtTime(2100, t)
  f.frequency.exponentialRampToValueAtTime(430, t + duration)
  g.gain.value = 0.068
  src.connect(f).connect(g).connect(speaker.objects)
  src.start(t)
}
function show(name, html) {
  screen = name
  root.innerHTML = '<style>' + css + accountCSS + '</style><main class="' + name + '">' + html + sound + '</main>'
  music()
  host.hidden = false
  host.focus({ preventScroll: true })
}
function welcome() {
  const known = status().started
  show(
    'welcome',
    '<div class="pollen"></div><div class="title">' +
      spark +
      '<h1 aria-label="LIA — Life in Albums">LIA<span>Life in Albums</span></h1><div class="buttons">' +
      (known ? '<button id="resumeStory" class="green">Continue &nbsp; →</button>' : '') +
      '<button id="beginStory" class="' +
      (known ? '' : 'green') +
      '">' +
      (known ? 'Replay intro' : 'Begin story &nbsp; →') +
      '</button><button id="library">Sketchbook</button></div></div>',
  )
  if (known) el('#resumeStory').onclick = enter
  el('#beginStory').onclick = film
  el('#library').onclick = () => book(false)
  account(root, welcome)
  const dust = el('.pollen')
  for (let i = 0; i < 19; i++)
    dust.insertAdjacentHTML(
      'beforeend',
      '<i style="left:' + i * 5 + '%;top:' + ((i * 37) % 97) + '%;animation-delay:-' + i * 1.7 + 's"></i>',
    )
}
async function film() {
  wakeSound()
  show(
    'movie',
    '<canvas aria-hidden="true"></canvas><p aria-live="polite">Yogyakarta &nbsp; · &nbsp; July 1995</p><button class="small" id="pauseStory" aria-label="Pause">Ⅱ</button><button id="skipStory">Skip intro &nbsp; →</button>',
  )
  const canvas = el('canvas'),
    p = el('p'),
    pause = el('#pauseStory')
  const token = (playback = { paused: false })
  function stop() {
    if (playback !== token) return
    playback = null
    token.scene?.dispose()
    book(false)
  }
  el('#skipStory').onclick = stop
  pause.onclick = () => {
    token.paused = !token.paused
    pause.textContent = token.paused ? '▶' : 'Ⅱ'
    pause.ariaLabel = token.paused ? 'Play' : 'Pause'
  }
  const { miniature, lines, duration } = await import('./film.js').catch(() => ({}))
  if (!miniature) {
    stop()
    return
  }
  if (!canvas.isConnected) return
  try {
    token.scene = await miniature(canvas)
    if (!playback || playback !== token) {
      token.scene.dispose()
      return
    }
  } catch {
    if (!canvas.isConnected) return
    canvas.style.background = 'center/cover url(./story/map.webp)'
  }
  let seconds = 0,
    previous = 0,
    last = -1
  function tick(now) {
    if (playback !== token) return
    if (previous && !token.paused && !document.hidden) seconds += Math.min(0.08, (now - previous) / 1000)
    previous = now
    if (seconds >= duration) return stop()
    if (!token.paused || last === -1 || token.still === null) {
      const i = lines.findLastIndex(([start]) => start <= seconds)
      if (last !== i) {
        last = i
        p.textContent = lines[i][1]
      }
      const left = (lines[i + 1]?.[0] ?? duration) - seconds,
        u = seconds - lines[i][0]
      if (!reduced || token.still !== i) token.scene?.frame(reduced ? lines[i][0] + 1.4 : seconds)
      token.still = i
      canvas.style.opacity = Math.min(1, u * 6, left * (i === 3 ? 1.4 : 6))
      p.style.opacity = Math.min(1, u * 3, left * 3)
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
const single = matchMedia('(orientation: portrait)')
function keysForPage() {
  el('#showMap').onclick = () => turnLeaf(true)
  el('#showSketch').onclick = () => turnLeaf(false)
  el('#previous').onclick = () => flip(-1)
  el('#next').onclick = () => flip(1)
  const first = el('#today')
  if (first) first.onclick = () => flip(-page, true)
  else {
    el('#enterRoom').onclick = enter
    el('[data-play]').onclick = enter
  }
  for (const pin of root.querySelectorAll('[aria-disabled=true]'))
    pin.onclick = () => {
      const text = el('#lockText')
      text.hidden = false
      text.textContent = 'Chapter ' + pin.querySelector('b').textContent + ' · This page is still being drawn.'
      clearTimeout(notice)
      notice = setTimeout(() => (text.hidden = true), 2300)
    }
}
// A portrait view shows one side at a time. Keep both pages in the same spread
// so that rotating the phone never rebuilds a chapter or loses its place.
function copyPage(section) {
  const copy = section.cloneNode(true)
  copy.inert = true
  copy.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'))
  return copy
}

function focusPage() {
  const spread = el('#spread')
  if (single.matches && spread.classList.contains('showMap')) {
    el(page < 7 ? '#next' : '#previous').focus({ preventScroll: true })
  } else el(page ? '#today' : '#enterRoom').focus({ preventScroll: true })
}

async function turnLeaf(map) {
  if (busy || !single.matches) return
  const spread = el('#spread')
  if (spread.classList.contains('showMap') === map) return
  busy = true
  el('#lockText').hidden = true
  await turnSheet(map, () => spread.classList.toggle('showMap', map))
  focusPage()
  busy = false
}

// Only the temporary sheet moves. The destination is already underneath it,
// including when the viewport changes while the animation is playing.
async function turnSheet(forward, change) {
  const spread = el('#spread')
  if (reduced) return change()
  const portrait = single.matches
  const leaf = document.createElement('div')
  leaf.className = 'turn ' + (portrait ? 'single ' : 'pair ') + (forward ? '' : 'reverse')
  leaf.inert = true
  const visible = () => spread.children[spread.classList.contains('showMap') ? 1 : 0]
  if (portrait) {
    if (forward) leaf.append(copyPage(visible()))
    change()
    if (!forward) leaf.append(copyPage(visible()))
  } else {
    const from = forward ? 1 : 0
    const previous = copyPage(spread.children[1 - from])
    leaf.append(copyPage(spread.children[from]))
    previous.classList.add('under')
    change()
    leaf.append(copyPage(spread.children[1 - from]))
    el('#book').append(previous)
  }
  el('#book').append(leaf)
  spread.inert = true
  rustle(0.46)
  // A rotation can cancel the turn. Release touch input as soon as the
  // sheet is gone instead of waiting out a fixed delay.
  await Promise.allSettled(leaf.getAnimations().map(animation => animation.finished))
  leaf.remove()
  el('.under')?.remove()
  spread.inert = false
}

async function flip(step, today = false) {
  if (busy || page + step < 0 || page + step > 7) return
  busy = true
  el('#lockText').hidden = true
  const spread = el('#spread')
  await turnSheet(step > 0, () => {
    page += step
    spread.classList.toggle('showMap', !today)
    spread.innerHTML = pages(page, status())
  })
  keysForPage()
  busy = false
  if (single.matches) focusPage()
  else el(step > 0 && page < 7 ? '#next' : page ? '#previous' : '#enterRoom').focus({ preventScroll: true })
}
function book(opened) {
  page = 0
  const panel =
    '<div id="book" class="' +
    (opened ? 'opened' : 'closed') +
    '"><div id="spread">' +
    pages(0, status()) +
    '</div><div class="seam"></div></div>'
  show(
    'desk',
    '<button class="small" id="backHome" aria-label="Title screen">←</button>' +
      panel +
      '<output id="lockText" hidden role="status"></output>',
  )
  el('#backHome').onclick = () => {
    if (!busy) welcome()
  }
  keysForPage()
  if (opened) return
  const body = el('#book')
  el('#spread').inert = true
  body.insertAdjacentHTML(
    'beforeend',
    '<div class="fly a"></div><div class="fly b"></div><div class="board"><div class="cover"><div class="foil">' +
      spark +
      '<h1>Lia’s<br>Sketchbook</h1>' +
      house +
      '<button id="openBook">Open sketchbook &nbsp; →</button></div></div><div class="inside"></div></div>',
  )
  el('#openBook').onclick = async () => {
    if (busy) return
    busy = true
    rustle(0.56)
    if (!single.matches) {
      rustle(0.39, 0.31)
      rustle(0.35, 0.53)
    }
    el('.fly.a').append(copyPage(el('#spread .left')))
    el('.board').inert = true
    body.className = 'opening'
    const sheets = [...body.querySelectorAll('.board, .fly, #spread')]
    const moving = sheets.flatMap(sheet => sheet.getAnimations())
    await Promise.allSettled(moving.map(animation => animation.finished))
    body.className = 'opened'
    body.querySelectorAll('.fly,.board').forEach((el) => el.remove())
    el('#spread').inert = false
    el('#enterRoom').focus({ preventScroll: true })
    busy = false
  }
}
async function enter() {
  if (busy || (page && screen === 'desk')) return
  busy = true
  wakeSound()
  rustle()
  el('main').classList.add('leaving')
  if (screen === 'desk') el('#book').classList.add('push')
  await time(420)
  show('arrival', spark + '<small>YOGYAKARTA &nbsp; · &nbsp; JULY 1995</small><h1>My First Room</h1><p>Chapter 01</p>')
  try {
    const [r] = await Promise.all([(roomLoading ??= import('../room-entry.js')), time(entered ? 420 : 1350)])
    const moving = !entered && !status().started && !reduced && innerWidth > innerHeight
    live = r
    if (moving) {
      document.body.classList.add('arriving')
      live.firstLook()
    }
    live.wake()
    entered = true
    store('lia-entered-01')
    document.body.classList.remove('in-story')
    el('main').classList.add('fade')
    await time(moving ? 1790 : 650)
    document.body.classList.remove('arriving')
    host.hidden = true
    root.replaceChildren()
    screen = ''
  } catch {
    el('p').textContent = 'We couldn’t open the room. Reload to try again.'
    el('p').insertAdjacentHTML('afterend', '<button id="retry">Reload</button>')
    el('#retry').onclick = () => location.reload()
  } finally {
    busy = false
  }
}
function back() {
  if (busy) return
  modal.close()
  finish.close()
  live.checkpoint()
  document.body.classList.add('in-story')
  book(true)
}
$('#toBook').onclick = back
$('#endBook').onclick = back
window.addEventListener(
  'keydown',
  (e) => {
    if (!screen) return
    e.stopPropagation()
    if (busy) return
    if (e.key.toLowerCase() === 'm') el('.sound').click()
    if (e.key === 'Escape') {
      if (screen === 'movie') el('#skipStory').click()
      else if (screen === 'desk') welcome()
    }
    if (screen === 'desk' && el('.opened')) {
      const map = single.matches && el('#spread').classList.contains('showMap')
      if (e.key === 'ArrowRight') {
        if (single.matches && !map) turnLeaf(true)
        else flip(1)
      }
      if (e.key === 'ArrowLeft') {
        if (map) turnLeaf(false)
        else flip(-1, single.matches)
      }
    }
  },
  true,
)
single.addEventListener('change', () => {
  if (screen !== 'desk') return
  for (const sheet of root.querySelectorAll('.turn, .opening .board, .opening .fly, .opening #spread')) {
    sheet.getAnimations().forEach(animation => animation.cancel())
  }
  if (!busy && el('.opened')) focusPage()
})
window.addEventListener('resize', () => {
  if (playback?.scene) {
    playback.scene.size()
    playback.still = null
  }
})
document.addEventListener('visibilitychange', () => {
  if (!live) document.hidden ? sleepSound() : wakeSound()
})
await prepare()
welcome()
