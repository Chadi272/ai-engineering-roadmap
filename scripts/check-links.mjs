// Extract every external URL from the content and check that it responds.
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'

const roots = ['src/content/lessons', 'src/content/builders', 'src/content/cases']
const urls = new Map() // url -> Set of files

for (const dir of roots) {
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    const text = readFileSync(path.join(dir, file), 'utf8')
    for (const m of text.matchAll(/url:\s*'([^']+)'/g)) {
      if (!urls.has(m[1])) urls.set(m[1], new Set())
      urls.get(m[1]).add(`${dir}/${file}`)
    }
  }
}

console.log(`${urls.size} distinct URLs\n`)

const results = []
const list = [...urls.keys()].sort()
const CONCURRENCY = 6

async function check(url) {
  const opts = {
    redirect: 'follow',
    headers: { 'User-Agent': 'link-check/1.0', Accept: '*/*' },
    signal: AbortSignal.timeout(25000),
  }
  try {
    let r = await fetch(url, { ...opts, method: 'HEAD' })
    if (r.status === 405 || r.status === 403 || r.status === 404) {
      r = await fetch(url, { ...opts, method: 'GET' })
    }
    return { url, status: r.status, finalUrl: r.url }
  } catch (e) {
    return { url, status: 0, error: String(e.message || e).split('\n')[0] }
  }
}

for (let i = 0; i < list.length; i += CONCURRENCY) {
  const batch = list.slice(i, i + CONCURRENCY)
  results.push(...(await Promise.all(batch.map(check))))
  process.stdout.write(`\rchecked ${Math.min(i + CONCURRENCY, list.length)}/${list.length}`)
}
console.log('\n')

const bad = results.filter((r) => r.status === 0 || r.status >= 400)
const redirected = results.filter((r) => r.finalUrl && r.finalUrl !== r.url && r.status < 400)

if (redirected.length) {
  console.log(`Redirected (${redirected.length}):`)
  for (const r of redirected) console.log(`  ${r.url}\n    -> ${r.finalUrl}`)
  console.log('')
}

if (bad.length) {
  console.log(`PROBLEM URLS (${bad.length}):`)
  for (const r of bad) {
    console.log(`  ${r.status || 'ERR'}  ${r.url}`)
    console.log(`        ${r.error || ''}  used in: ${[...urls.get(r.url)].join(', ')}`)
  }
} else {
  console.log('All URLs responded OK.')
}
