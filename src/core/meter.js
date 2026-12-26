// Counts how long each picture takes and how heavy it is, for the FPS display and the speed check.
import { $ } from './page.js'
import { renderer } from './stage.js'

const meter = $('#fps'),
  samples = new Float32Array(1800)
let total = 0,
  frames = 0,
  sampleStart = 0
// The heaviest picture so far: draw calls and triangles. A picture that also redraws the shadows costs about three times as much.
export const peak = [0, 0]
export const timeFrame = (ms) => (samples[total++ % samples.length] = ms)
export const frameTimes = () => Array.from(samples.slice(0, Math.min(total, samples.length)))
export function weighPicture() {
  peak[0] = Math.max(peak[0], renderer.info.render.calls)
  peak[1] = Math.max(peak[1], renderer.info.render.triangles)
}

export function tickMeter(t) {
  frames++
  if (t - sampleStart <= 650) return
  if (!meter.hidden) meter.value = Math.round((1000 * frames) / (t - sampleStart)) + ' FPS'
  frames = 0
  sampleStart = t
}

export function restartMeter() {
  sampleStart = performance.now()
  frames = 0
}
