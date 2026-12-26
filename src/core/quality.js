// Picks how much work the graphics do. A phone starts lighter, before its first frame. Any device
// that struggles steps down by itself, and goes back up if that did not make the game smoother.
const touchOnly = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches
const steps = [
  { corners: true, scale: 1 },
  { corners: false, scale: 1 },
  { corners: false, scale: 0.85 },
  { corners: false, scale: 0.7 },
]

const slow = 21 // milliseconds a frame; 60 pictures a second needs 16.7
let step = 0,
  speeds = [],
  settled = false,
  time = 0,
  frames = 0,
  waitUntil = 0
export const quality = {
  ...steps[0],
  sharpest: touchOnly ? 1.8 : 1.6,
  shadow: touchOnly ? 1024 : 2048,
  get step() {
    return step
  },
  // Call once a drawn frame. Returns true when the picture size changed.
  watch(ms, now) {
    // A gap over half a second is a paused tab, not a slow frame.
    if (settled || document.hidden || ms <= 0 || ms > 500) return false
    waitUntil ||= now + 2500
    if (now < waitUntil) return false
    // Averages, because a struggling graphics chip often delivers frames in uneven bursts.
    time += ms
    if (++frames < 15 || time < 1200) return false
    const average = time / frames
    time = frames = 0
    if (average <= slow) return false
    speeds[step] = average
    if (step < steps.length - 1) step++
    else {
      // Nothing helped, so something else is the limit, such as a phone saving battery.
      // Take the nicer picture back.
      if (average > speeds[0] * 0.9) step = 0
      settled = true
    }
    waitUntil = now + 700
    const { scale } = quality
    Object.assign(quality, steps[step])
    return scale !== quality.scale
  },
}
