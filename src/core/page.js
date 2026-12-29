// The page around the picture: its windows, and whether this person asked for less movement.

export const $ = (s) => document.querySelector(s)
// The window with controls and settings, the letter, and the last page.
export const modal = $('dialog'),
  note = $('#letter'),
  snapshot = $('#snapshot'),
  album = $('#album'),
  finish = $('#finish')
// The name beside the mouse, and the button that cuts tape or tears a pack.
export const hover = $('#hover'),
  cutBtn = $('#cut')
export const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
