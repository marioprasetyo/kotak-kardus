// The one line of help at the bottom.
import { $ } from '../core/page.js'

const hint = $('#hint')
let hideAt = performance.now() + 7500
export function say(text, duration = 3500) {
  hint.textContent = text
  hint.style.opacity = 1
  hideAt = performance.now() + duration
}

export const hush = () => {
  hint.style.opacity = 0
}

// Shows the last line again.
export const unhush = () => {
  hint.style.opacity = 1
}

export function tickHint(t) {
  if (hideAt >= t) return
  hush()
  hideAt = Infinity
}
