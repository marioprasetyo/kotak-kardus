// A room is complete only once every required belonging has been deliberately placed.
import { $ } from '../core/page.js'
import { play } from '../core/state.js'
import { ready } from '../room/rating.js'
import { boxes, belongings } from '../world.js'

export const ending = { at: Infinity, framing: false, seen: false }

export function progress() {
  play.changed = true
  const done = ready(belongings, boxes)
  if (!done) ending.seen = false
  ending.framing = false
  ending.at = done && !ending.seen ? performance.now() + 450 : Infinity
  // Only offer a way back to the photo after Keep decorating.
  $('#memory').hidden = !done || !ending.seen
}
