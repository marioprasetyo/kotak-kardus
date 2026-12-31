// Background sync runs on stable journal writes, never in the animation loop.
import { albumKey, roomKey, bestKey, finished, started, partition, read, decide, compatible } from './data.js'

const jpeg = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })

export function storySync(client, uid, notify) {
  const local = partition(localStorage, uid)
  const bucket = client.storage.from('lia-album')
  let timer,
    flight,
    remote,
    stopped = false,
    blocked = false,
    attempt = 0
  const rev = () => Number(local.getItem('revision') || 0)
  const dirty = () => local.getItem('dirty')
  const savedStatus = () =>
    local.getItem('photoDirty') ? 'Room saved online · Finish the room to sync your local photo' : 'Saved online'
  const set = (k, value) => local.setItem(k, JSON.stringify(value))
  function schedule(delay) {
    clearTimeout(timer)
    if (!blocked && !stopped) timer = setTimeout(flush, delay)
  }
  function changed(photo = false, immediate = false) {
    if (photo) local.setItem('photoDirty', 'yes')
    local.setItem('dirty', crypto.randomUUID())
    if (!blocked) {
      notify('Pending sync')
      schedule(immediate ? 20 : 6500)
    }
  }
  const storage = {
    ...local,
    setItem(key, value) {
      if (local.getItem(key) === value) return
      local.setItem(key, value)
      if (key === roomKey) changed(false, read(local, roomKey)?.seen)
      if (key === albumKey && read(local, albumKey)?.image) changed(true, true)
    },
  }
  async function identity() {
    const { data, error } = await client.auth.getSession()
    if (stopped || error || data?.session?.user.id !== uid) throw Error('Session changed')
  }
  async function lookup() {
    await identity()
    const { data, error } = await client
      .from('room_saves')
      .select(
        'layout,revision,updated_at,chapter_progress(best_points,completed_at),album_entries(object_path,caption)',
      )
      .eq('player_id', uid)
      .eq('chapter_id', 1)
      .maybeSingle()
    if (error) throw error
    return data
  }
  async function pull(row, force = false) {
    if (!compatible(row?.layout)) throw Error('Incompatible save')
    const photo = row.album_entries
    let album = row.layout.gone.some(Boolean) ? { letter: true } : null
    if (photo) {
      const { data, error } = await bucket.download(photo.object_path)
      if (error) throw error
      album = { letter: true, image: await jpeg(data), words: photo.caption }
    }
    if (!force && dirty()) {
      blocked = true
      notify('Choose a save')
      return
    }
    const old = local.getItem(roomKey)
    if (old) local.setItem(roomKey + '-previous', old)
    // A guest may restart the room after keeping a photo of an earlier completion.
    const waitingPhoto = !photo && local.getItem('photoDirty')
    if (!waitingPhoto) {
      if (album) set(albumKey, album)
      else local.removeItem(albumKey)
      local.removeItem('photoDirty')
    }
    if (photo) local.setItem('photoPath', photo.object_path)
    else local.removeItem('photoPath')
    set(roomKey, row.layout)
    set(started, true)
    set(finished, !!row.chapter_progress?.completed_at)
    set(bestKey, row.chapter_progress?.best_points || 0)
    set('revision', row.revision)
    local.removeItem('dirty')
    if (waitingPhoto && row.layout.seen) changed(true, true)
  }
  async function push() {
    const room = read(local, roomKey)
    if (!compatible(room)) return
    const stamp = dirty(),
      expected = rev(),
      album = read(local, albumKey)
    const photo = room.seen && local.getItem('photoDirty') && album?.image ? uid + '/1/' + stamp + '.jpg' : null
    await identity()
    if (photo) {
      const file = await (await fetch(album.image)).blob()
      const { error } = await bucket.upload(photo, file, { contentType: 'image/jpeg' })
      // Retries reuse the same immutable upload if the previous response was lost.
      if (error && error.error !== 'Duplicate' && error.statusCode !== '409') throw error
    }
    await identity()
    const { data, error } = await client.rpc('save_lia_room', {
      chapter: 1,
      expected,
      room,
      points: read(local, bestKey) || 0,
      photo,
      words: photo ? album.words : null,
    })
    if (error) {
      if (error.code === 'PT409') {
        remote = await lookup()
        if (photo && remote?.album_entries?.object_path !== photo) await bucket.remove([photo])
        blocked = true
        notify('Choose a save')
        return
      }
      throw error
    }
    if (stopped) return
    if (!Number.isInteger(data) || data !== expected + 1) throw Error('Unconfirmed save')
    set('revision', data)
    if (photo) {
      const old = local.getItem('photoPath')
      local.setItem('photoPath', photo)
      if (album.image === read(local, albumKey)?.image) local.removeItem('photoDirty')
      if (old && old !== photo) await bucket.remove([old])
    }
    if (dirty() === stamp) local.removeItem('dirty')
    attempt = 0
    notify(dirty() ? 'Pending sync' : savedStatus())
    if (dirty()) schedule(500)
  }
  function flush() {
    if (blocked || stopped || !dirty()) return
    if (!flight)
      flight = push()
        .catch(() => {
          notify('Saved here · retrying cloud save')
          schedule(Math.min(120000, 5000 * 2 ** attempt++))
        })
        .finally(() => (flight = null))
    return flight
  }
  async function start() {
    try {
      remote = await lookup()
      const action = decide(rev(), remote?.revision || 0, !!dirty())
      if (action === 'conflict' || (action === 'idle' && remote && !compatible(read(local, roomKey)))) {
        blocked = true
        notify('Choose a save')
        return 'conflict'
      }
      if (action === 'pull') {
        await pull(remote)
      }
      if (action === 'push') await flush()
      else if (!blocked) notify(remote ? savedStatus() : 'Google connected')
      return blocked ? 'conflict' : rev() || dirty() ? 'existing' : 'empty'
    } catch {
      notify('Cloud unavailable · saved here')
      if (dirty()) schedule(5000)
      return 'offline'
    }
  }
  async function resolve(useCloud) {
    const latest = await lookup()
    if ((remote?.revision || 0) !== (latest?.revision || 0)) {
      remote = latest
      throw Error('Cloud changed')
    }
    if (useCloud) await pull(latest, true)
    else {
      if (!compatible(read(local, roomKey))) throw Error('No local room')
      set('revision', latest?.revision || 0)
      blocked = false
      changed(!!read(local, albumKey)?.image)
      await flush()
      if (dirty()) throw Error('Pending')
    }
  }
  function importGuest() {
    for (const k of [roomKey, albumKey, bestKey, started, finished]) {
      const raw = localStorage.getItem(k)
      if (raw !== null) local.setItem(k, raw)
    }
    changed(!!read(local, albumKey)?.image, true)
  }
  window.addEventListener('online', flush)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flush()
  })
  return {
    storage,
    start,
    resolve,
    flush,
    importGuest,
    dirty,
    get conflict() {
      return blocked
    },
    get date() {
      return remote?.updated_at
    },
    stop() {
      stopped = true
      clearTimeout(timer)
    },
  }
}
