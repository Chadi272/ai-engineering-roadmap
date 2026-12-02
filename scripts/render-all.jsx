// Renders every piece of every lesson, and every boss-level question, through
// the real React components. Clicking through the app can only ever reach the
// pieces you answer your way to; this reaches all of them, so a lesson that
// throws on render cannot hide behind a question you did not get right.
//
// Built and run by scripts/render-all.mjs.
import { renderToString } from 'react-dom/server'
import { StoreProvider } from '../src/state.jsx'
import Teach from '../src/components/Teach.jsx'
import { Exercise } from '../src/components/Exercises.jsx'
import { LESSONS, BUILDERS, CASES, GLOSSARY, CHEATSHEETS } from '../src/content/index.js'
import { rich } from '../src/components/ui.jsx'

const problems = []
const bad = (where, e) => problems.push(`${where}: ${e && e.message ? e.message : e}`)

// Rendering happens inside the provider, because the exercises read the sound
// setting from it.
const render = (where, node) => {
  try {
    const html = renderToString(<StoreProvider>{node}</StoreProvider>)
    if (!html || html.length < 20) bad(where, `rendered almost nothing (${html.length} characters)`)
    return html
  } catch (e) {
    bad(where, e)
    return ''
  }
}

let lessons = 0
let pieces = 0
let exercises = 0

for (const lesson of Object.values(LESSONS)) {
  lessons++
  lesson.pieces.forEach((p, i) => {
    pieces++
    exercises++
    render(`lesson ${lesson.id} piece ${i + 1} teach`, <Teach teach={p.teach} />)
    render(`lesson ${lesson.id} piece ${i + 1} exercise (${p.exercise.id})`, <Exercise item={p.exercise} onComplete={() => {}} />)
  })
  // The finish screen's summary goes through rich() too.
  for (const s of lesson.summary || []) {
    try { rich(s) } catch (e) { bad(`lesson ${lesson.id} summary`, e) }
  }
}

let builders = 0
for (const b of Object.values(BUILDERS)) {
  builders++
  try {
    const out = b.evaluate(b.defaults)
    for (const l of out.lines) { rich(l.text) }
  } catch (e) { bad(`builder ${b.id} evaluate`, e) }
  ;(b.reflections || []).forEach((r, i) => {
    exercises++
    render(`builder ${b.id} reflection ${i + 1}`, <Exercise item={{ type: 'choice', ...r }} onComplete={() => {}} />)
  })
}

let cases = 0
for (const c of Object.values(CASES)) {
  cases++
  for (const part of ['cause', 'fix']) {
    exercises++
    render(`case ${c.id} verdict ${part}`, <Exercise item={{ type: 'choice', ...c.verdict[part] }} onComplete={() => {}} />)
  }
}

// The Library is plain text through rich(), so just make sure none of it throws.
for (const g of GLOSSARY) {
  try { rich(g.def) } catch (e) { bad(`glossary ${g.term}`, e) }
}
for (const s of CHEATSHEETS) {
  for (const sec of s.sections) for (const it of sec.items) {
    try { rich(it) } catch (e) { bad(`cheat sheet ${s.id}`, e) }
  }
}

console.log(`\nRendered ${lessons} lessons, ${pieces} pieces, ${exercises} questions, ${builders} Builder challenges, ${cases} Detective cases.`)
if (problems.length) {
  console.log(`\n${problems.length} problem(s):\n  ` + problems.slice(0, 50).join('\n  '))
  process.exit(1)
}
console.log('Every piece rendered.')
