// Two local copies. Never replace a good backup with a damaged save.
const key = 'kotak-room-1995-v1'
const backup = key + '-previous'

export function journal(store, valid) {
  let seen, good
  function decode(raw) {
    try {
      const room = JSON.parse(raw)
      if (room && valid(room)) return room
    } catch {
      // Incomplete or from a different room.
    }
    return null
  }

  return {
    conflict: false,
    recovered: false,
    unavailable: false,
    load() {
      try {
        seen = store.getItem(key)
        const room = decode(seen)
        if (room) {
          good = seen
          return room
        }
        good = store.getItem(backup)
        const previous = decode(good)
        this.recovered = !!previous
        if (!previous) {
          this.unavailable = !!(seen || good)
          good = null
        }
        return previous
      } catch {
        this.unavailable = true
        return null
      }
    },
    save(room) {
      try {
        if (!valid(room)) return false
        if (seen !== store.getItem(key)) {
          this.conflict = true
          return false
        }
        const next = JSON.stringify(room)
        if (good && good !== next) store.setItem(backup, good)
        store.setItem(key, next)
        seen = good = next
        return true
      } catch {
        return false
      }
    },
  }
}
