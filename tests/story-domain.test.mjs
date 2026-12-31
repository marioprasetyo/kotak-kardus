import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('the live game sends players to one secure guest save origin', async () => {
  const config = JSON.parse(readFileSync(new URL('../wrangler.story.json', import.meta.url)))
  assert.equal(config.assets.directory, './.story-preview/dist')
  assert.equal(config.workers_dev, false)
  assert.deepEqual(config.routes.map(r => r.custom_domain && r.pattern), ['lifeinalbums.lol', 'www.lifeinalbums.lol'])
  const worker = (await import('../' + config.main)).default
  const env = { ASSETS: { fetch: () => new Response('LIA') } }
  for (const path of ['/', '/index.html', '/journey', '/journey.html']) {
    assert.ok(config.assets.run_worker_first.includes(path))
    for (const origin of ['http://lifeinalbums.lol', 'https://www.lifeinalbums.lol', 'http://www.lifeinalbums.lol']) {
      const response = await worker.fetch(new Request(origin + path + '?room'), env)
      assert.equal(response.status, 308)
      assert.equal(response.headers.get('location'), 'https://lifeinalbums.lol' + path + '?room')
    }
    assert.equal(await (await worker.fetch(new Request('https://lifeinalbums.lol' + path), env)).text(), 'LIA')
  }
})

test('staging stays on its own HTTPS origin with no production redirects or indexing', async () => {
  const config = JSON.parse(readFileSync(new URL('../wrangler.staging.json', import.meta.url)))
  assert.equal(config.name, 'life-in-albums-staging')
  assert.equal(config.assets.directory, './.story-preview/dist')
  assert.equal(config.workers_dev, false)
  assert.deepEqual(config.routes, [{ pattern: 'staging.lifeinalbums.lol', custom_domain: true }])
  const worker = (await import('../' + config.main)).default
  const env = { ...config.vars, ASSETS: { fetch: () => new Response('LIA') } }
  const domain = config.routes[0].pattern
  const redirected = await worker.fetch(new Request('http://' + domain + '/?room'), env)
  assert.equal(redirected.headers.get('location'), 'https://' + domain + '/?room')
  const page = await worker.fetch(new Request('https://' + domain + '/'), env)
  assert.equal(await page.text(), 'LIA')
  assert.match(page.headers.get('x-robots-tag'), /noindex/)
})
