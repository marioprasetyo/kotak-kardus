// Score a submitted layout once. The saved record belongs to a chapter and its inventory.
import { isHome, matched } from '../items/kinds.js'

export const rate = (points, total) => 1 + Math.floor(8 * points / total) / 2

export function ready(items, boxes) {
  return boxes.every(box => box.state === 'gone') && items.every(t => t.keepsake || isHome(t))
}

export function assess(items, boxes) {
  if (!ready(items, boxes) || items.some(t => t.flight || t.transforming)) return null
  const required = items.filter(t => !t.keepsake)
  const total = required.length
  if (!total) return null
  const points = required.filter(matched).length
  return { points, total, stars: rate(points, total) }
}

// Re-read the previous record on submission so another tab's higher result survives.
export function record(chapter, total, storage) {
  const key = 'kotak-best-' + chapter + '-v1-' + total
  let best = 0
  return points => {
    best = Math.max(best, points)
    try {
      const saved = Number(storage.getItem(key))
      if (Number.isInteger(saved) && saved >= 0 && saved <= total) best = Math.max(saved, best)
      if (best !== saved) storage.setItem(key, String(best))
    } catch {
      // Private storage may be unavailable. Keep this visit's record.
    }
    return best
  }
}
