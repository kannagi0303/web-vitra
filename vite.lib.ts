import { defineConfig } from 'vite'
import manifest from './package.json' with { type: 'json' }

// Each declared import and type path maps to one source module.
const entry = Object.fromEntries(Object.values(manifest.exports).map(({ types, import: path }) => [
  path.slice('./dist/lib/'.length, -3),
  types.replace('./dist/lib/types/', 'src/').replace(/\.d\.ts$/, '.ts'),
]))

// One ESM graph shares Lit across all entries, including direct browser imports.
export default defineConfig({
  publicDir: false,
  build: {
    outDir: 'dist/lib',
    lib: {
      entry,
      formats: ['es'],
      fileName: (_, name) => `${name}.js`,
    },
  },
})
