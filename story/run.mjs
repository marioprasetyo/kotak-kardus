// The story preview shares the stable room's unchanged models and game code.
// Assemble it in a separate directory so release checks still see their original room.
import { cpSync, mkdirSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { build, createServer, preview } from 'vite'

const repo = fileURLToPath(new URL('../', import.meta.url))
const root = join(repo, '.story-preview')
const mode = process.argv[2]
if (!['dev', 'build', 'preview'].includes(mode)) throw Error('Choose dev, build or preview')
mkdirSync(root, { recursive: true })
if (mode !== 'preview') {
  for (const dir of ['src', 'public', 'supabase/client']) {
    const target = join(root, dir)
    rmSync(target, { recursive: true, force: true })
    cpSync(join(repo, dir), target, { recursive: true })
    if (dir !== 'supabase/client') cpSync(join(repo, 'story', dir), target, { recursive: true })
  }
  for (const file of ['index.html', 'journey.html', 'vite.config.js'])
    cpSync(join(repo, 'story', file), join(root, file))
}
process.chdir(root)
const options = { root, envDir: repo, base: './' }
const http = { host: '127.0.0.1', strictPort: true, port: Number(process.env.PORT || (mode === 'dev' ? 5192 : 5193)) }
if (mode === 'build') {
  await build(options)
} else {
  const server =
    mode === 'dev' ? await createServer({ ...options, server: http }) : await preview({ ...options, preview: http })
  if (mode === 'dev') await server.listen()
  server.printUrls()
}
