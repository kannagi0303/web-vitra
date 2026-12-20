import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import manifest from '../package.json' with { type: 'json' }

// Count each static ESM dependency once, as a separate HTTP response.
// Entry stubs alone miss almost all of the runtime and shared Lit code.
const chunks = new Map()
async function include(file, visited) {
  if (visited.has(file)) return
  visited.add(file)
  if (!chunks.has(file)) {
    const bytes = await readFile(file)
    const dependencies = Array.from(bytes.toString().matchAll(/\b(?:from|import)\s*['"](\.\/[^'"]+\.js)['"]/g),
      ([, id]) => join(dirname(file), id))
    chunks.set(file, { size: bytes.length, gzip: gzipSync(bytes).length, dependencies })
  }
  for (const dependency of chunks.get(file).dependencies) await include(dependency, visited)
}

const results = {}
for (const [name, target] of Object.entries(manifest.exports)) {
  const modules = new Set()
  await include(join(target.import), modules)
  const sum = key => [...modules].reduce((total, id) => total + chunks.get(id)[key], 0)
  results[name] = { modules: modules.size, bytes: sum('size'), gzip: sum('gzip') }
}
console.table(results)
