// Guest keys stay unchanged. Each signed-in player has an independent local cache.
export const roomKey = 'kotak-room-1995-v1',
  albumKey = 'kotak-album-1995-v1'
export const bestKey = 'kotak-best-1995-v1-54',
  finished = 'lia-finished-01',
  started = 'lia-entered-01'
export function partition(storage, id) {
  const prefix = id ? 'lia:' + id + ':' : ''
  return {
    getItem: (key) => storage.getItem(prefix + key),
    setItem: (key, value) => storage.setItem(prefix + key, value),
    removeItem: (key) => storage.removeItem(prefix + key),
  }
}
export function decide(local, remote, dirty) {
  if (local > remote || (dirty && local !== remote)) return 'conflict'
  if (dirty) return 'push'
  return remote > local ? 'pull' : 'idle'
}
export function read(store, key) {
  try {
    return JSON.parse(store.getItem(key))
  } catch {
    return null
  }
}
export function compatible(room) {
  return room?.gone?.length === 7 && Array.isArray(room.placed) && [54, 55].includes(room.placed.length)
}
export function guestRoom() {
  const saved = read(localStorage, roomKey)
  return compatible(saved) ? saved : null
}
