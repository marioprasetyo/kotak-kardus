// Keep the direct room link for playtests and measurements.
if (new URLSearchParams(location.search).has('room')) {
  document.body.classList.replace('in-story', 'direct')
  document.querySelector('#opening').hidden = true
  await import('./room-entry.js')
} else {
  await import('./journey/open.js')
}
