// The first thing that runs: can this browser play it, get the objects, then start the game.
import { loadModels } from './core/models.js'

const loading = document.querySelector('#loading')
const cannotPlay = (text) => {
  loading.classList.add('stuck')
  loading.querySelector('p').textContent = text
}
if (!document.createElement('canvas').getContext('webgl2')) {
  cannotPlay('This browser cannot show 3D games. Try the newest Chrome, Safari or Firefox.')
  throw new Error('WebGL 2 is not available')
}
// Decode the same print the letter uses before warming up the room.
await Promise.all([loadModels(), document.querySelector('#snapshot img').decode()]).catch((e) => {
  cannotPlay('Some boxes got lost on the way. Check your connection, then reload the page.')
  throw e
})

// Only now, because the room is built from those objects as soon as the game is read.
await import('./game.js')

export const { ending } = await import('./screens/score.js')
export const { checkpoint } = await import('./screens/continue.js')
export const { firstLook } = await import('./camera/camera.js')
export const { wake } = await import('./core/stage.js')
await new Promise((resolve) => requestAnimationFrame(resolve))
