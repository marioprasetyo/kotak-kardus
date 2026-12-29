// Offer the finish button only after everything has a place. Scoring waits for a press.
import { $ } from '../core/page.js'
import { play } from '../core/state.js'
import { ready } from '../room/rating.js'
import { boxes, belongings } from '../world.js'

export const ending = { at: Infinity }

export function progress() {
  play.changed = true
  ending.at = Infinity
  $('#memory').hidden = !ready(belongings, boxes)
}
