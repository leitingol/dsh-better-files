import { readdir, mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const require = createRequire(import.meta.url)

// Resolve esbuild from the plugin's own dependencies first, then from the DSH
// source tree. The old path via tsx/package.json depended on an unrelated dev
// tool's location and broke whenever that package moved.
async function loadEsbuild() {
  const pluginRoot = import.meta.dirname + '/..'
  try {
    return require(require.resolve('esbuild', { paths: [pluginRoot] }))
  } catch {
    // Fall through to the source tree.
  }
  const source = process.env.DSH_SOURCE_ROOT
  if (source) {
    try {
      return require(require.resolve('esbuild', { paths: [source] }))
    } catch {
      // pnpm keeps packages under .pnpm, which require.resolve from the root
      // cannot see without a direct dependency. Enumerate instead.
      try {
        const store = join(source, 'node_modules', '.pnpm')
        const entries = await readdir(store)
        const candidates = entries.filter(name => name.startsWith('esbuild@'))
          .sort((left, right) => right.localeCompare(left))
        for (const entry of candidates) {
          try {
            return require(require.resolve('esbuild', { paths: [join(store, entry, 'node_modules')] }))
          } catch {
            // Try the next installed version.
          }
        }
      } catch {
        // No pnpm store available.
      }
    }
  }
  throw new Error('esbuild not found: run npm install in the plugin directory or set DSH_SOURCE_ROOT')
}
const { build } = await loadEsbuild()
const { outputFiles } = await build({
  absWorkingDir: import.meta.dirname + '/..',
  entryPoints: ['src/client.jsx'],
  bundle: true,
  format: 'cjs',
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime'],
  loader: { '.css': 'text' },
  platform: 'browser',
  target: 'es2022',
  write: false,
})
const directory = new URL('../lib/', import.meta.url)
await mkdir(directory, { recursive: true })
await writeFile(new URL('client.js', directory), [
  'window.__ModuleLoader__.load({ id: "dsh-better-files", factory(require) {',
  'const module = { exports: {} };',
  outputFiles[0].text,
  'return module.exports;',
  '} });',
].join('\n'))

