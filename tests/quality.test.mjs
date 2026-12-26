// How the game keeps up on a slow device: it draws less, and takes the nicer picture back when that did not help.
import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'

let touch = false, n = 0, quality, now
globalThis.document = { hidden: false }
globalThis.matchMedia = (q) => ({ matches: q.includes('coarse') ? touch : !touch })
const fresh = async () => { now = 0; ({ quality } = await import('../src/core/quality.js?' + n++)) }
// Plays for some seconds. Every picture takes `ms`, or what the function says for this step.
const play = (seconds, ms) => { let changed = 0; for (const until = now + seconds * 1000; now < until; ) { const one = typeof ms === 'function' ? ms(quality.step) : ms; now += one; if (quality.watch(one, now)) changed++ } return changed }
beforeEach(async () => { touch = false; document.hidden = false; await fresh() })

test('a fast device keeps the best picture', () => { play(20, 16.7); assert.equal(quality.step, 0) })
test('nothing is judged in the first moments, while the game still settles in', () => { play(2.4, 60); assert.equal(quality.step, 0) })
test('a slow device steps down until it keeps up', () => { play(20, (step) => [40, 30, 16, 16][step]); assert.equal(quality.step, 2); assert.equal(quality.scale, 0.85) })
test('it says so when the picture changed size', () => assert.equal(play(20, (step) => [40, 30, 16, 16][step]), 1))
test('when nothing helps, the nicer picture comes back', () => { play(30, 40); assert.equal(quality.step, 0); assert.equal(quality.scale, 1) })
test('a paused tab is not a slow device', () => { play(20, 900); assert.equal(quality.step, 0) })
test('a tab in the background is not a slow device', () => { document.hidden = true; play(20, (step) => [40, 30, 16, 16][step]); assert.equal(quality.step, 0) })
test('a phone starts lighter', async () => { touch = true; await fresh(); assert.equal(quality.shadow, 1024); touch = false; await fresh(); assert.equal(quality.shadow, 2048) })
