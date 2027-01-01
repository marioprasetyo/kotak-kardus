import { readFileSync, writeFileSync, unlinkSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

export default {
  build: { rollupOptions: { input: ['index.html', 'journey.html'] } },
  plugins: [
    {
      name: 'pack-models',
      apply: 'build',
      writeBundle({ dir }) {
        for (const name of readdirSync(join(dir, 'models'))) {
          if (!name.endsWith('.glb')) continue
          const file = join(dir, 'models', name)
          writeFileSync(file + '.bin', gzipSync(readFileSync(file), { level: 9 }))
          unlinkSync(file)
        }
      },
    },
  ],
}
