// Merges and squash merges can have different commit IDs but identical Git trees.
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

export function verifyStaging(build, tree) {
  if (!/^[a-f0-9]{40}$/.test(tree) || build?.tree !== tree || build.tested !== true)
    throw Error('The merged source differs from the tested staging game. Stage this revision first.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { TREE, GITHUB_REPOSITORY } = process.env
  const reply = await fetch('https://staging.lifeinalbums.lol/lia-release.json?tree=' + TREE, {
    redirect: 'error', signal: AbortSignal.timeout(12000)
  })
  if (!reply.ok) throw Error('Staging has no published build receipt.')
  const build = await reply.json()
  verifyStaging(build, TREE)
  if (!/^[a-f0-9]{40}$/.test(build.commit)) throw Error('Invalid staging revision')
  const api = (path) => JSON.parse(execFileSync('gh', ['api', 'repos/' + GITHUB_REPOSITORY + '/' + path]))
  const commit = api('git/commits/' + build.commit)
  verifyStaging({ ...build, tree: commit.tree.sha }, TREE)
  const [deployment] = api('deployments?environment=staging&sha=' + build.commit + '&per_page=1')
  if (!deployment || api('deployments/' + deployment.id + '/statuses')[0]?.state !== 'success')
    throw Error('Staging has not finished successfully. Check the staging run before retrying.')
  console.log('Staging passed for this exact source tree.')
}
