// Auth is optional. A guest never loads the Google SDK or talks to Supabase.
import { guestRoom } from './data.js'
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
const loginKey = 'lia-google-session'
const guestOnly = import.meta.env.VITE_GUEST_ONLY === 'true' || !url || !key
const params = new URLSearchParams(location.search)
const guestLabel = 'Guest · Saved only in this browser. Clearing browser data can erase your story.'
let client,
  uid,
  sync,
  mode = 'choose',
  message = '',
  status = guestLabel
const state = document.querySelector('#cloudState')
function note(text) {
  status = text
  if (state) state.textContent = text
  const badge = document.querySelector('#opening')?.shadowRoot?.querySelector('#accountStatus')
  if (badge) badge.textContent = text
}
note(guestLabel)
function guest() {
  mode = 'guest'
  try {
    sessionStorage.setItem('lia-guest', '1')
  } catch {}
}
const local = () => sync?.storage ?? localStorage
export const storyStore = {
  getItem(k) {
    return local().getItem(k)
  },
  setItem(k, v) {
    local().setItem(k, v)
  },
}
async function connect() {
  if (!client) {
    const { createClient } = await import('@supabase/supabase-js')
    client = createClient(url, key, {
      auth: { flowType: 'pkce', storageKey: loginKey, detectSessionInUrl: false },
      global: {
        fetch: (target, options = {}) => {
          if (uid && localStorage.getItem(loginKey) && JSON.parse(localStorage.getItem(loginKey)).user?.id !== uid)
            throw Error('Another account is active')
          return fetch(target, { ...options, signal: options.signal || AbortSignal.timeout(12000) })
        },
      },
    })
  }
  return client
}
async function login() {
  if (!url || !key) throw Error('Google sign-in is not set up here yet. You can still play as a guest.')
  const settings = await fetch(url + '/auth/v1/settings', {
    headers: { apikey: key },
    signal: AbortSignal.timeout(8000),
  })
  if (!settings.ok || !(await settings.json()).external?.google)
    throw Error('Google sign-in is not available yet. You can still play as a guest.')
  await connect()
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: location.origin + location.pathname,
      queryParams: { prompt: 'select_account' },
    },
  })
  if (error) throw Error('Could not open Google. Please try again.')
}
async function leave() {
  await sync?.flush()
  if (sync?.dirty() && !confirm('This room hasn’t synced yet. Keep it on this device and sign out?')) return
  sync?.stop()
  await client.auth.signOut({ scope: 'local' })
  localStorage.removeItem(loginKey)
  sessionStorage.removeItem('lia-guest')
  location.replace(location.pathname)
}
export async function prepare() {
  try {
    if (guestOnly) {
      if (sessionStorage.getItem('lia-guest')) guest()
      return
    }
    const code = params.get('code')
    if (params.get('error')) {
      history.replaceState(null, '', location.pathname)
      message = 'Sign-in cancelled. Your guest story is still here.'
      return
    }
    if (!code && !localStorage.getItem(loginKey)) {
      if (sessionStorage.getItem('lia-guest')) guest()
      return
    }
    await connect()
    if (code) {
      history.replaceState(null, '', location.pathname)
      const { error } = await client.auth.exchangeCodeForSession(code)
      if (error) throw error
    }
    const { data } = await client.auth.getSession()
    const user = data.session?.user
    if (!user || user.app_metadata.provider !== 'google') throw Error('Missing Google session')
    uid = user.id
    sessionStorage.removeItem('lia-guest')
    const { storySync } = await import('./sync.js')
    sync = storySync(client, uid, note)
    mode = 'player'
    const result = await sync.start()
    if (result === 'conflict') mode = 'conflict'
    if (result === 'empty' && guestRoom() && !sync.dirty() && !sync.storage.getItem('skipGuest')) mode = 'import'
    client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || (session && session.user.id !== uid)) {
        sync.stop()
        location.replace(location.pathname)
      }
    })
  } catch {
    sync?.stop()
    uid = sync = undefined
    mode = 'choose'
    message = 'Couldn’t restore Google sign-in. Try again or play as a guest.'
  }
}
export function account(root, refresh) {
  const find = (s) => root.querySelector(s)
  const buttons = find('.buttons')
  const normal = mode === 'guest' || mode === 'player'
  if (!normal) buttons.replaceChildren()
  const label = document.createElement('p')
  label.id = 'accountStatus'
  label.setAttribute('role', 'status')
  const controls = document.createElement('div')
  controls.className = 'profile'
  function action(id, text, run, green = false, container = buttons) {
    const button = document.createElement('button')
    button.id = id
    button.textContent = text
    if (green) button.className = 'green'
    container.append(button)
    button.onclick = async () => {
      button.disabled = true
      try {
        await run()
      } catch (error) {
        label.textContent = error.message.startsWith('Google sign-in')
          ? error.message
          : 'Connection interrupted. Your local story hasn’t been deleted. Please try again.'
        if (!uid && !label.textContent.includes('browser'))
          label.textContent += ' Guest progress can be lost if you clear browser data.'
      } finally {
        button.disabled = false
      }
    }
  }
  if (mode === 'choose') {
    if (!guestOnly) action('googleLogin', 'Continue with Google', login, true)
    action('guestPlay', 'Play as guest', () => {
      guest()
      refresh()
    }, guestOnly)
    label.id = 'guestWarning'
    label.textContent = guestOnly ? 'Your story stays in this browser. Clearing browser data can erase it.' :
      (message || 'Google saves your story online.') +
      ' Guest progress stays in this browser and can be lost if you clear its data.'
  } else if (mode === 'import') {
    label.textContent = 'Bring the guest room on this device into your Google account? Your guest copy will stay here.'
    action(
      'importGuest',
      'Bring my room',
      () => {
        sync.importGuest()
        mode = 'player'
        refresh()
      },
      true,
    )
    action('startNew', 'Start fresh', () => {
      sync.storage.setItem('skipGuest', '1')
      mode = 'player'
      refresh()
    })
  } else if (mode === 'conflict' || sync?.conflict) {
    buttons.replaceChildren()
    label.textContent =
      'Another device changed this room. Choose which copy to keep.' +
      (sync.date ? ' Online save · ' + new Date(sync.date).toLocaleString() : '')
    if (sync.date)
      action(
        'pullSave',
        'Use online room',
        async () => {
          await sync.resolve(true)
          location.reload()
        },
        true,
      )
    action('pushSave', 'Keep this device', async () => {
      await sync.resolve(false)
      location.reload()
    })
  } else label.textContent = status
  if (uid) {
    action('signOut', 'Sign out', leave, false, controls)
    if (normal)
      action(
        'syncNow',
        'Check cloud save',
        async () => {
          await sync.flush()
          location.reload()
        },
        false,
        controls,
      )
  } else if (mode === 'guest' && !guestOnly) {
    action('googleLogin', 'Save with Google', login, false, controls)
  }
  buttons.after(label)
  label.after(controls)
}
