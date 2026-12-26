// Records the tune the way the game plays it and measures it: loud enough, never too loud, no clicks, no
// harshness, and quieter than the sound of putting something down. Numbers cannot say if it is nice.
import { chromium } from 'playwright'
import { writeFileSync } from 'node:fs'
const url = process.env.URL || 'http://localhost:5173/', out = process.argv[2]
const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage()
await page.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<p>' }))
await page.goto(url + 'blank')
const got = await page.evaluate(async () => {
  const { createMusic } = await import('/src/sound/music.js')
  const rate = 44100, seconds = 205, ctx = new OfflineAudioContext(2, rate * seconds, rate)
  let seed = 7
  const t0 = performance.now(), m = await createMusic(ctx, ctx.destination, () => ((seed = (seed * 16807) % 2147483647) / 2147483647)), made = performance.now() - t0
  m.start(); m.pump(seconds); m.stop
  const buf = await ctx.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1)
  // Loudness as people hear it, in short windows (K-weighting, ITU BS.1770).
  const weigh = async (b) => {
    const c = new OfflineAudioContext(b.numberOfChannels, b.length, b.sampleRate), s = c.createBufferSource(), hi = c.createBiquadFilter(), lo = c.createBiquadFilter()
    s.buffer = b; hi.type = 'highshelf'; hi.frequency.value = 1500; hi.gain.value = 4; lo.type = 'highpass'; lo.frequency.value = 38; lo.Q.value = -6
    s.connect(hi).connect(lo).connect(c.destination); s.start(); return c.startRendering()
  }
  const w = await weigh(buf), a = w.getChannelData(0), b = w.getChannelData(1), step = rate * 0.4, blocks = []
  for (let i = 0; i + step < a.length; i += step) { let e = 0; for (let j = i; j < i + step; j++) e += a[j] ** 2 + b[j] ** 2; blocks.push(-0.691 + 10 * Math.log10(e / step + 1e-12)) }
  const heard = blocks.filter((v) => v > -60), mean = 10 * Math.log10(heard.reduce((s, v) => s + 10 ** (v / 10), 0) / heard.length)
  let peak = 0, jump = 0, bad = 0
  for (let i = 1; i < L.length; i++) { peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); jump = Math.max(jump, Math.abs(L[i] - L[i - 1])); if (!Number.isFinite(L[i])) bad++ }
  // How much of it sits where sounds turn sharp.
  const band = async (f0, f1) => {
    const c = new OfflineAudioContext(1, buf.length, rate), s = c.createBufferSource(); s.buffer = buf
    let n = s
    for (const [type, f] of [['highpass', f0], ['highpass', f0], ['lowpass', f1], ['lowpass', f1]]) { const q = c.createBiquadFilter(); q.type = type; q.frequency.value = f; n = n.connect(q) }
    n.connect(c.destination); s.start(); const d = (await c.startRendering()).getChannelData(0); let e = 0; for (const v of d) e += v * v; return e
  }
  const all = await band(20, 20000), sharp = (await band(2000, 5000)) / all, small = (await band(300, 5000)) / all
  const pcm = new Int16Array(rate * 60 * 2); for (let i = 0; i < rate * 60; i++) { pcm[2 * i] = L[i] * 32767; pcm[2 * i + 1] = R[i] * 32767 }
  let text = ''; const bytes = new Uint8Array(pcm.buffer); for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return { made: Math.round(made), loudness: mean, loudest: Math.max(...blocks), quietEnd: Math.max(...blocks.slice(-6)), peak: 20 * Math.log10(peak), jump, bad, sharp, small, wav: btoa(text), silent: blocks.slice(2, 460).filter((v) => v < -55).length }
})
await browser.close()
if (out) {
  const data = Buffer.from(got.wav, 'base64'), h = Buffer.alloc(44)
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40)
  writeFileSync(out, Buffer.concat([h, data]))
}
delete got.wav
for (const k in got) got[k] = +got[k].toFixed(3)
console.log(got)
const faults = []
if (got.loudness < -32 || got.loudness > -24) faults.push('average loudness outside -32 to -24')
if (got.peak > -6) faults.push('peaks too high')
if (got.bad) faults.push('broken samples')
if (got.sharp > 0.08) faults.push('too sharp')
if (got.silent) faults.push('unexpected silence')
if (got.jump > 0.12) faults.push('a click')
console.log(faults.length ? 'FAILED: ' + faults.join(', ') : 'music ok (measured, nobody has listened)')
process.exit(faults.length ? 1 : 0)
