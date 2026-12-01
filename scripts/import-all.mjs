// Try to import every content file, reporting syntax and runtime errors one per file.
import { readdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const roots = ['src/content/lessons', 'src/content/builders', 'src/content/cases']
let bad = 0
let ok = 0

for (const dir of roots) {
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.js')).sort()) {
    const full = path.resolve(dir, file)
    try {
      const mod = await import(pathToFileURL(full).href)
      if (!mod.default) throw new Error('no default export')
      ok++
    } catch (e) {
      bad++
      const msg = String(e && e.message ? e.message : e).split('\n')[0]
      const stack = String(e && e.stack ? e.stack : '')
      const loc = stack.match(/content[\\/][^\s)]+:(\d+)/)
      console.log(`${dir}/${file}${loc ? ':' + loc[1] : ''}  ->  ${msg}`)
    }
  }
}
console.log(`\nimported ok: ${ok}, failed: ${bad}`)
