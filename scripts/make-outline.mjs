// Writes COURSE-OUTLINE.md from src/content/modules.js, marking what is written.   npm run outline
import { existsSync, readdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const { MODULES, BOSSES } = await import(pathToFileURL(join(root, 'src', 'content', 'modules.js')).href)
const have = (dir, id) => existsSync(join(root, 'src', 'content', dir, `${id}.js`))
const total = MODULES.reduce((n, m) => n + m.topics.reduce((k, t) => k + t.lessons.length, 0), 0)

let out = `# AI Engineering Roadmap: course outline\n\n`
out += `${MODULES.length} modules, ${MODULES.reduce((n, m) => n + m.topics.length, 0)} topics, ${total} lessons, ${MODULES.length * 4} boss levels (2 Builder and 2 Detective per module).\n`
out += `Items marked [x] are written. Topics marked *added* were not in the original list and were approved later.\n`
for (const m of MODULES) {
  out += `\n## ${m.num}. ${m.name}\n\n${m.blurb}\n`
  for (const t of m.topics) {
    out += `\n### ${t.name}${t.added ? ' *(added)*' : ''}\n\n`
    for (const l of t.lessons) out += `- [${have('lessons', l.id) ? 'x' : ' '}] ${l.title} (\`${l.id}\`)\n`
  }
  out += `\n### Boss levels\n\n`
  for (const b of BOSSES[m.id].builder) out += `- [${have('builders', b.id) ? 'x' : ' '}] **Builder:** ${b.title}. ${b.blurb}\n`
  for (const b of BOSSES[m.id].detective) out += `- [${have('cases', b.id) ? 'x' : ' '}] **Detective:** ${b.title}. ${b.blurb}\n`
}
writeFileSync(join(root, 'COURSE-OUTLINE.md'), out)
console.log('wrote COURSE-OUTLINE.md')
