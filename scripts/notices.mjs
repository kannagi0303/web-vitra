import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, dirname, join } from 'node:path'

const notices = new Map()
const resolve = createRequire(import.meta.resolve('lit')).resolve
for (const module of ['lit', 'lit-html', 'lit-element', '@lit/reactive-element']) {
  let folder = dirname(resolve(module))
  // Lit can expose node/ and development/ entry points below its package root.
  while (['node', 'development'].includes(basename(folder))) folder = dirname(folder)
  const license = (await readFile(join(folder, 'LICENSE'), 'utf8')).trim()
  const names = notices.get(license) ?? []
  notices.set(license, [...names, module])
}
const license = await readFile('LICENSE-MIT', 'utf8')
const thirdParty = Array.from(notices, ([text, names]) => names.join(', ') + '\n\n' + text)
await writeFile('dist/lib/LICENSE.txt', [license.trim(), ...thirdParty].join('\n\n') + '\n')
