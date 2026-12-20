// Keep the same static examples runnable on the source server and under dist/.
// The library package itself only contains dist/lib.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'

for (const name of await readdir('examples', { recursive: true })) {
  if (!/\.(html|css|js|svg)$/.test(name) || /^(vue|react)[\\/]/.test(name)) continue
  const source = await readFile(join('examples', name), 'utf8')
  const destination = join('dist', 'examples', name)
  await mkdir(dirname(destination), { recursive: true })
  await writeFile(destination, source.replaceAll('../dist/lib/', '../lib/'))
}
