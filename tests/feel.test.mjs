// How things move: springs that behave the same on a slow and on a fast screen.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clamp, ease, glide, sway } from '../src/core/feel.js'

const run = (move, seconds, fps) => { const s = [0, 0], path = []; for (let i = 0; i < seconds * fps; i++) { move(s, 1 / fps); path.push(s[0]) } return { s, path } }
const gliding = (s, dt) => glide(s, 1, 17, dt), swaying = (s, dt) => sway(s, 1, 24, 0.35, dt)

test('clamp keeps a number between its limits', () => {
  assert.equal(clamp(5, 0, 3), 3); assert.equal(clamp(-5, 0, 3), 0); assert.equal(clamp(2, 0, 3), 2)
})
test('ease goes part of the way, and arrives exactly once it is close', () => {
  assert.equal(ease(0, 10, 0.25), 2.5)
  assert.equal(ease(0.9998, 1, 0.25), 1)
})
test('glide arrives without passing its goal', () => {
  const { s, path } = run(gliding, 1, 60)
  assert(Math.abs(s[0] - 1) < 1e-4, 'arrives'); assert(path.every((x) => x <= 1), 'never passes it')
})
test('sway swings past its goal and then settles', () => {
  const { s, path } = run(swaying, 1.5, 60)
  assert(Math.max(...path) > 1.1, 'swings past'); assert(Math.abs(s[0] - 1) < 1e-3, 'settles')
})
for (const [name, move] of [['glide', gliding], ['sway', swaying]]) {
  test(`${name} is in the same place at 30, 60 and 144 pictures a second`, () => {
    const ends = [30, 60, 144].map((fps) => { const s = [0, 0]; move(s, 0.1); for (let i = 0; i < fps / 5; i++) move(s, 1 / fps); return s[0] })
    assert(Math.max(...ends) - Math.min(...ends) < 0.02, String(ends))
  })
  test(`${name} comes to rest from full speed, also with long pictures`, () => {
    const s = [0, 3]; for (let i = 0; i < 100; i++) move(s, 0.05)
    assert(Math.abs(s[0] - 1) < 1e-3 && Math.abs(s[1]) < 1e-3)
  })
}
