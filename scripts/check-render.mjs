// Catches the things that only show up once the content is on screen:
//  - **bold** or `code` markers in a place the app prints raw, where they
//    would appear on screen as literal asterisks and backticks
//  - a marker the renderer cannot pair up, for the same reason
//  - two React children with the same key (duplicate option, heading, label)
//  - two identical answer options, which make a question unanswerable
//  - a diagram name the app cannot draw
// Run:  node scripts/check-render.mjs
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const contentDir = join(here, '..', 'src', 'content')
const problems = []
const bad = (where, msg) => problems.push(`${where}: ${msg}`)

const load = async (dir) => {
  const out = []
  const full = join(contentDir, dir)
  if (!existsSync(full)) return out
  for (const f of readdirSync(full).filter((x) => x.endsWith('.js')).sort()) {
    const m = await import(pathToFileURL(join(full, f)).href)
    out.push({ file: f, def: m.default })
  }
  return out
}

// The diagrams the app can actually draw.
const diagramSrc = readFileSync(join(here, '..', 'src', 'components', 'Diagrams.jsx'), 'utf8')
const namedLine = diagramSrc.match(/const NAMED = \{([^}]*)\}/)
const KNOWN_DIAGRAMS = namedLine ? [...namedLine[1].matchAll(/(\w+)\s*:/g)].map((m) => m[1]) : []

const dupes = (arr) => {
  const seen = new Set()
  const out = new Set()
  for (const x of arr) (seen.has(x) ? out : seen).add(x)
  return [...out]
}
const clip = (s) => String(s).replace(/\s+/g, ' ').slice(0, 64)

// Text the app passes through rich(): any marker it cannot pair up is printed as-is.
// This mirrors rich() exactly, so what is left over here is what the learner would see.
function checkRich(where, text) {
  if (typeof text !== 'string') return
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  for (let i = 0; i < parts.length; i += 2) {
    if (parts[i].includes('**')) bad(where, `a ** marker is left unpaired and would show on screen: "${clip(text)}"`)
    else if (parts[i].includes('`')) bad(where, `a backtick is left unpaired and would show on screen: "${clip(text)}"`)
  }
}

// Text the app prints raw (slot labels, link labels, headings, titles):
// a marker here always reaches the screen as an asterisk or a backtick.
function checkPlain(where, text) {
  if (typeof text !== 'string') return
  if (text.includes('**')) bad(where, `** would show on screen here (this text is not formatted): "${clip(text)}"`)
  if (text.includes('`')) bad(where, `a backtick would show on screen here (this text is not formatted): "${clip(text)}"`)
}

// Code, shown in a <pre> or a monospace option. Markers are meant literally
// here (Python's ** is exponentiation), so there is nothing to check.
const checkCode = () => {}

function checkLinks(where, links) {
  if (!links) return
  for (const d of dupes(links.map((l) => l.label))) bad(where, `two "Go deeper" links share the label "${d}" (same React key)`)
  for (const l of links) checkPlain(`${where} link label`, l.label)
}

function checkExercise(where, ex) {
  if (!ex) return
  checkRich(`${where} prompt`, ex.prompt)
  if (ex.type === 'choice') {
    const texts = (ex.options || []).map((o) => o.text)
    for (const d of dupes(texts)) bad(where, `two options have the same text: "${clip(d)}"`)
    for (const o of ex.options || []) (ex.mono ? checkCode : checkRich)(`${where} option ${o.id}`, o.text)
    if (ex.code) checkCode(`${where} code`, ex.code)
  }
  if (ex.type === 'blank') {
    checkCode(`${where} code`, ex.code)
  }
  if (ex.type === 'snippet') {
    checkCode(`${where} placeholder`, ex.placeholder)
    checkRich(`${where} hint`, ex.hint)
  }
  if (ex.type === 'arrange') {
    for (const d of dupes((ex.lines || []).map((l) => l.text))) bad(where, `two lines to arrange are identical, so the order cannot be checked fairly: "${clip(d)}"`)
    for (const l of ex.lines || []) checkCode(`${where} line`, l.text)
  }
  if (ex.type === 'fixbug') {
    for (const d of dupes((ex.fixes || []).map((f) => f.text))) bad(where, `two fixes have the same text: "${clip(d)}"`)
    for (const l of ex.lines || []) checkCode(`${where} line`, l.text)
    for (const f of ex.fixes || []) checkCode(`${where} fix`, f.text)
  }
  checkRich(`${where} explain.correct`, ex.explain?.correct)
  for (const [k, v] of Object.entries(ex.explain?.wrong || {})) checkRich(`${where} explain.wrong.${k}`, v)
  for (const [k, v] of Object.entries(ex.explain?.wrongLine || {})) checkRich(`${where} explain.wrongLine.${k}`, v)
  checkRich(`${where} explain.wrongDefault`, ex.explain?.wrongDefault)
  checkRich(`${where} explain.wrongLineDefault`, ex.explain?.wrongLineDefault)
}

/* ---------- lessons ---------- */
for (const { file, def } of await load('lessons')) {
  const w = `lessons/${file}`
  checkLinks(w, def.goDeeper)
  checkPlain(`${w} title`, def.title)
  for (const s of def.summary || []) checkRich(`${w} summary`, s)
  ;(def.pieces || []).forEach((p, i) => {
    const pw = `${w} piece ${i + 1}`
    checkLinks(pw, p.teach?.goDeeper)
    checkPlain(`${pw} teach title`, p.teach?.title)
    for (const b of p.teach?.blocks || []) {
      if (b.t === 'p' || b.t === 'callout') checkRich(pw, b.text)
      if (b.t === 'list') {
        for (const it of b.items) checkRich(pw, it)
        for (const d of dupes(b.items)) bad(pw, `a bullet list repeats an item: "${clip(d)}"`)
      }
      if (b.t === 'table') {
        for (const d of dupes(b.head)) bad(pw, `a table repeats the column heading "${d}" (same React key)`)
        for (const h of b.head) checkRich(`${pw} table heading`, h)
        for (const r of b.rows) for (const c of r) checkRich(`${pw} table cell`, c)
      }
      if (b.t === 'flow') {
        for (const s of b.steps) {
          checkRich(`${pw} flow step`, s.title)
          checkRich(`${pw} flow step`, s.sub)
        }
      }
      if (b.t === 'diagram' && !KNOWN_DIAGRAMS.includes(b.name)) bad(pw, `diagram "${b.name}" does not exist, so nothing would be drawn`)
    }
    for (const t of p.teach?.deepDive || []) checkRich(`${pw} deep dive`, t)
    checkExercise(pw, p.exercise)
  })
}

/* ---------- Builder challenges ---------- */
for (const { file, def } of await load('builders')) {
  const w = `builders/${file}`
  checkLinks(w, def.goDeeper)
  checkRich(`${w} brief`, def.brief)
  checkRich(`${w} note`, def.note)
  checkRich(`${w} baseNote`, def.baseNote)
  checkPlain(`${w} title`, def.title)
  for (const d of dupes((def.slots || []).map((s) => s.id))) bad(w, `duplicate slot id "${d}"`)
  for (const d of dupes((def.metrics || []).map((m) => m.id))) bad(w, `duplicate metric id "${d}"`)
  for (const m of def.metrics || []) {
    checkPlain(`${w} metric label`, m.label)
    checkRich(`${w} hint`, def.hints?.[m.id])
  }
  for (const s of def.slots || []) {
    checkPlain(`${w} slot label`, s.label)
    for (const d of dupes((s.options || []).map((o) => o.id))) bad(w, `slot ${s.id} has duplicate option id "${d}"`)
    for (const d of dupes((s.options || []).map((o) => o.label))) bad(w, `slot ${s.id} has two options labelled "${clip(d)}"`)
    for (const o of s.options || []) {
      checkPlain(`${w} slot ${s.id} option label`, o.label)
      checkRich(`${w} slot ${s.id} option desc`, o.desc)
    }
  }
  // The "why you got these scores" table keys its rows by the slot name.
  const start = def.evaluate(def.defaults)
  for (const d of dupes((start.lines || []).map((l) => l.slot))) bad(w, `two result rows are both called "${d}" (same React key)`)
  for (const l of start.lines || []) {
    checkPlain(`${w} result row name`, l.slot)
    checkRich(`${w} result row text`, l.text)
  }
  ;(def.reflections || []).forEach((r, i) => checkExercise(`${w} reflection ${i + 1}`, { type: 'choice', ...r }))
  for (const d of dupes((def.reflections || []).map((r) => r.prompt))) bad(w, `two reflections share the prompt "${clip(d)}" (same React key)`)
}

/* ---------- Detective cases ---------- */
for (const { file, def } of await load('cases')) {
  const w = `cases/${file}`
  checkLinks(w, def.goDeeper)
  checkRich(`${w} brief`, def.brief)
  checkRich(`${w} lesson`, def.lesson)
  checkPlain(`${w} title`, def.title)
  for (const d of dupes((def.evidence || []).map((e) => e.id))) bad(w, `duplicate evidence id "${d}"`)
  for (const d of dupes((def.evidence || []).map((e) => e.title))) bad(w, `two pieces of evidence are both titled "${d}"`)
  for (const ev of def.evidence || []) {
    checkPlain(`${w} evidence title`, ev.title)
    checkPlain(`${w} evidence sub`, ev.sub)
    if (ev.kind === 'table') {
      for (const d of dupes(ev.columns)) bad(w, `evidence ${ev.id} repeats the column "${d}" (same React key)`)
      for (const c of ev.columns) checkPlain(`${w} evidence column`, c)
      for (const r of ev.rows) for (const c of r.cells) checkPlain(`${w} evidence cell`, c)
    }
    for (const r of ev.rows || []) {
      checkPlain(`${w} evidence row`, r.k)
      if (typeof r.v === 'string') checkPlain(`${w} evidence row`, r.v)
    }
    for (const l of ev.lines || []) checkCode(`${w} evidence line`, l.text)
  }
  for (const d of dupes((def.keyClues || []).map((k) => k.id))) bad(w, `keyClues lists "${d}" twice (same React key)`)
  for (const k of def.keyClues || []) checkRich(`${w} keyClue why`, k.why)
  for (const h of def.hints || []) checkRich(`${w} hint`, h)
  for (const part of ['cause', 'fix']) checkExercise(`${w} verdict.${part}`, { type: 'choice', ...def.verdict?.[part] })
}

/* ---------- Library ---------- */
const { GLOSSARY, CHEATSHEETS } = await import(pathToFileURL(join(contentDir, 'library.js')).href)
for (const d of dupes(GLOSSARY.map((g) => g.term))) bad('library.js', `the glossary defines "${d}" twice (same React key)`)
for (const g of GLOSSARY) {
  checkRich(`library.js glossary "${g.term}"`, g.def)
  checkPlain(`library.js glossary term`, g.term)
  if (!g.def || !g.def.trim()) bad('library.js', `glossary term "${g.term}" has no definition`)
}
for (const d of dupes(CHEATSHEETS.map((s) => s.id))) bad('library.js', `duplicate cheat sheet id "${d}"`)
for (const s of CHEATSHEETS) {
  checkPlain(`library.js ${s.id} title`, s.title)
  for (const d of dupes(s.sections.map((x) => x.h))) bad('library.js', `cheat sheet ${s.id} repeats the heading "${d}" (same React key)`)
  for (const sec of s.sections) {
    checkPlain(`library.js ${s.id} heading`, sec.h)
    for (const d of dupes(sec.items)) bad('library.js', `cheat sheet ${s.id} / ${sec.h} repeats "${clip(d)}" (same React key)`)
    for (const it of sec.items) checkRich(`library.js ${s.id}/${sec.h}`, it)
  }
}

/* ---------- report ---------- */
if (problems.length) {
  console.log(`\nRender check: ${problems.length} problem(s)\n  ` + problems.join('\n  '))
  process.exit(1)
}
console.log(`\nRender check passed. ${KNOWN_DIAGRAMS.length} diagrams available: ${KNOWN_DIAGRAMS.join(', ')}`)
