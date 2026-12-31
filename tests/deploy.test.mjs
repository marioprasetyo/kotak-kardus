// A production merge must contain the exact tree that was tested on staging.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

test('pushes to release branches stage the game and main promotes it', () => {
  const workflow = readFileSync('.github/workflows/release.yml', 'utf8')
  assert.match(workflow, /branches: \['release\/\*', main\]/)
  assert.doesNotMatch(workflow, /tags:|pull_request_target/)
  assert.match(workflow, /npm run build:story/)
  assert.match(workflow, /node story\/checks\/assets.mjs/)
  assert.match(workflow, /npm test/)
  assert.match(workflow, /github.ref == 'refs\/heads\/main' && 'production' \|\| 'staging'/)
  assert.ok(workflow.indexOf('verify-staging.mjs') > 0)
  assert.ok(workflow.indexOf('verify-staging.mjs') < workflow.indexOf('secrets.CLOUDFLARE_API_TOKEN'))
})

test('a missing staging result, a different tree or a failed deployment blocks promotion', async () => {
  const { verifyStaging } = await import('../story/checks/verify-staging.mjs')
  const tree = 'b'.repeat(40)
  for (const wrong of [null, {}, { tree: 'c'.repeat(40), tested: true }, { tree, tested: false }])
    assert.throws(() => verifyStaging(wrong, tree))
  assert.throws(() => verifyStaging({ tested: true }, undefined))
  verifyStaging({ tree, tested: true }, tree)
})
