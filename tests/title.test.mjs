// The title travels with both builds, even when the intro is skipped.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const name = 'LIA — Life in Albums'

test('all game entry points share the official title', () => {
  for (const path of ['index.html', 'story/index.html', 'story/journey.html']) {
    const html = read(path)
    assert.equal(html.match(/<title>(.*?)<\/title>/)?.[1], name, path)
    if (path.endsWith('index.html')) {
      assert.ok(html.includes('<span>' + name + '</span>'), path)
      assert.ok(html.includes('property="og:title" content="' + name + '"'), path)
    }
  }
})

test('both lines of the title are present on the welcome screen', () => {
  const heading = read('story/src/journey/open.js').match(/<h1[^>]*>(.*?)<\/h1>/)?.[1]
  assert.equal(
    heading
      ?.replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
    'LIA Life in Albums',
  )
})

test('game package and project instructions identify the same game', () => {
  assert.equal(JSON.parse(read('package.json')).name, 'life-in-albums')
  for (const path of ['AGENTS.md', 'CLAUDE.md', 'README.md', 'NOTES.md']) {
    assert.ok(read(path).includes(name), path)
  }
})
