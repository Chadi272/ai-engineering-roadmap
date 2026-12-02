// Builds scripts/render-all.jsx for Node (it imports .jsx and uses
// import.meta.glob, so it needs Vite) and runs it.  Run: npm run check-pieces
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
// Inside the project, so Node resolves react and react-dom from node_modules.
const out = join(root, 'node_modules', '.cache', 'render-all')

await build({
  root,
  logLevel: 'warn',
  plugins: [react()],
  build: {
    ssr: join(here, 'render-all.jsx'),
    outDir: out,
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: 'render-all.mjs' } },
  },
})

const r = spawnSync(process.execPath, [join(out, 'render-all.mjs')], { stdio: 'inherit' })
rmSync(out, { recursive: true, force: true })
process.exit(r.status ?? 1)
