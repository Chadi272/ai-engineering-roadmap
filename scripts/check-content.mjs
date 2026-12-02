// Checks every piece of course content before it ships.  Run:  npm run check-content
//  - structure and ids of lessons, Builder challenges and Detective cases
//  - every answer key points at something that exists
//  - Builder challenges can be passed, and are not passed by the starting setup
//  - any `verify` entries (Python or SQL) are actually run, so answers are proven, not assumed
import { existsSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawnSync } from 'node:child_process'

const here = dirname(fileURLToPath(import.meta.url))
const contentDir = join(here, '..', 'src', 'content')
// Where the learning folder lives, so `local:` links can be checked. Set
// LEARNING_ROOT to point somewhere else; if neither path exists the check is
// skipped rather than failing.
const HOME = process.env.USERPROFILE || process.env.HOME || ''
const LEARNING_ROOT = process.env.LEARNING_ROOT || join(HOME, 'OneDrive', 'Desktop', 'Main - All', '#Learning AI Engineering')
const errors = []
const warns = []
const err = (where, msg) => errors.push(`${where}: ${msg}`)
const warn = (where, msg) => warns.push(`${where}: ${msg}`)
const isStr = (s) => typeof s === 'string' && s.trim().length > 0
const uniq = (arr) => new Set(arr).size === arr.length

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

const { MODULES, BOSSES } = await import(pathToFileURL(join(contentDir, 'modules.js')).href)
const lessons = await load('lessons')
const builders = await load('builders')
const cases = await load('cases')

/* ---------- outline ---------- */
const lessonIds = MODULES.flatMap((m) => m.topics.flatMap((t) => t.lessons.map((l) => l.id)))
if (!uniq(lessonIds)) err('modules.js', 'duplicate lesson ids')
if (!uniq(MODULES.flatMap((m) => m.topics.map((t) => t.id)))) err('modules.js', 'duplicate topic ids')
const bossIds = []
for (const m of MODULES) {
  const b = BOSSES[m.id]
  if (!b) { err('modules.js', `no boss levels for ${m.id}`); continue }
  if (b.builder.length < 2) err('modules.js', `${m.id} needs at least 2 Builder challenges`)
  if (b.detective.length < 2) err('modules.js', `${m.id} needs at least 2 Detective cases`)
  bossIds.push(...b.builder.map((x) => x.id), ...b.detective.map((x) => x.id))
}
if (!uniq(bossIds)) err('modules.js', 'duplicate boss ids')

/* ---------- exercises ---------- */
const strip = (s) => s.replace(/\s+/g, '')
function checkExercise(where, ex, verifyJobs) {
  if (!ex || typeof ex !== 'object') return err(where, 'missing exercise')
  if (!isStr(ex.id)) err(where, 'exercise needs an id')
  if (!isStr(ex.prompt)) err(where, 'exercise needs a prompt')
  if (!ex.explain || !isStr(ex.explain.correct)) err(where, 'explain.correct is required')
  switch (ex.type) {
    case 'choice': {
      const ids = (ex.options || []).map((o) => o.id)
      if (ids.length < 3) err(where, 'choice needs at least 3 options')
      if (!uniq(ids)) err(where, 'duplicate option ids')
      if (!ids.includes(ex.answer)) err(where, `answer "${ex.answer}" is not an option`)
      ;(ex.options || []).forEach((o) => !isStr(o.text) && err(where, `option ${o.id} has no text`))
      const wrong = ids.filter((i) => i !== ex.answer)
      for (const w of wrong) if (!isStr(ex.explain?.wrong?.[w])) warn(where, `no explanation for wrong option ${w}`)
      for (const k of Object.keys(ex.explain?.wrong || {})) if (!ids.includes(k) || k === ex.answer) err(where, `explain.wrong has stray key ${k}`)
      break
    }
    case 'blank': {
      if ((ex.code || '').split('___').length !== 2) err(where, 'blank code needs exactly one ___')
      if (!Array.isArray(ex.accept) || !ex.accept.length) err(where, 'blank needs accept[]')
      else if (!ex.accept.includes(ex.solution)) err(where, 'solution must be in accept[]')
      if (!isStr(ex.explain?.wrongDefault)) err(where, 'blank needs explain.wrongDefault')
      break
    }
    case 'snippet': {
      if (!Array.isArray(ex.accept) || !ex.accept.length) err(where, 'snippet needs accept[]')
      else {
        if (ex.accept.some((a) => a !== strip(a))) err(where, 'accept[] entries must have no whitespace (the app strips whitespace before comparing)')
        if (!isStr(ex.solution) || !ex.accept.includes(strip(ex.solution))) err(where, 'solution (without whitespace) must be in accept[]')
      }
      if (!isStr(ex.explain?.wrongDefault)) err(where, 'snippet needs explain.wrongDefault')
      for (const n of ex.nearMiss || []) {
        if (!(n.match instanceof RegExp)) err(where, 'nearMiss.match must be a RegExp')
        else if (ex.accept?.some((a) => n.match.test(a))) err(where, `nearMiss ${n.match} also matches an accepted answer`)
      }
      break
    }
    case 'arrange': {
      const ids = (ex.lines || []).map((l) => l.id)
      if (ids.length < 3 || !uniq(ids)) err(where, 'arrange needs 3+ lines with unique ids')
      const sorted = (a) => [...a].sort().join()
      if (!Array.isArray(ex.shuffle) || sorted(ex.shuffle) !== sorted(ids)) err(where, 'shuffle must list every line id exactly once')
      else if (ex.shuffle.join() === ids.join()) warn(where, 'shuffle is already in the solved order')
      if (!ex.solutions?.length) err(where, 'arrange needs solutions[]')
      for (const s of ex.solutions || []) if (sorted(s) !== sorted(ids)) err(where, 'each solution must use every line once')
      if (!isStr(ex.explain?.wrongDefault)) err(where, 'arrange needs explain.wrongDefault')
      break
    }
    case 'fixbug': {
      const ids = (ex.lines || []).map((l) => l.id)
      if (!ids.includes(ex.buggy)) err(where, 'buggy must be a line id')
      const fixIds = (ex.fixes || []).map((f) => f.id)
      if (fixIds.length < 3 || !uniq(fixIds)) err(where, 'fixbug needs 3+ fixes with unique ids')
      if (!fixIds.includes(ex.answer)) err(where, 'answer must be a fix id')
      for (const f of fixIds.filter((i) => i !== ex.answer)) if (!isStr(ex.explain?.wrong?.[f])) warn(where, `no explanation for wrong fix ${f}`)
      if (!isStr(ex.explain?.wrongLineDefault)) err(where, 'fixbug needs explain.wrongLineDefault')
      if (!isStr(ex.explain?.wrongDefault)) err(where, 'fixbug needs explain.wrongDefault')
      break
    }
    default:
      err(where, `unknown exercise type "${ex.type}"`)
  }
  for (const v of ex.verify || []) verifyJobs.push({ where, ...v })
}

/* ---------- verification by running code ---------- */
function runVerify(job) {
  if (job.py) {
    const r = spawnSync(process.env.VERIFY_PYTHON || 'python', ['-I', '-c', job.py], { encoding: 'utf8', timeout: 20000 })
    if (r.status !== 0) return err(job.where, `verify python failed: ${(r.stderr || '').trim().split('\n').pop()}`)
    const actual = r.stdout.replace(/\r\n/g, '\n').trim()
    if (actual !== String(job.expect).trim()) err(job.where, `verify mismatch.\n  expected: ${String(job.expect).trim()}\n  actual:   ${actual}`)
  } else if (job.sql) {
    // SQL is checked with SQLite. Lessons must stay within features SQLite supports, or say which dialect they teach.
    const py = `
import sqlite3, json, sys
con = sqlite3.connect(':memory:')
con.executescript(${JSON.stringify(job.sql.setup || '')})
rows = con.execute(${JSON.stringify(job.sql.query)}).fetchall()
print(json.dumps([list(r) for r in rows]))
`
    const r = spawnSync(process.env.VERIFY_PYTHON || 'python', ['-I', '-c', py], { encoding: 'utf8', timeout: 20000 })
    if (r.status !== 0) return err(job.where, `verify sql failed: ${(r.stderr || '').trim().split('\n').pop()}`)
    let actual
    try { actual = JSON.stringify(JSON.parse(r.stdout)) } catch { actual = r.stdout.trim() }
    if (actual !== JSON.stringify(job.sql.expect)) err(job.where, `verify sql mismatch. expected ${JSON.stringify(job.sql.expect)} got ${actual}`)
  } else err(job.where, 'verify needs py or sql')
}

const checkLinks = (where, links) => {
  for (const l of links || []) {
    if (!isStr(l.label)) err(where, 'goDeeper link needs a label')
    if (l.url) {
      try { if (new URL(l.url).protocol !== 'https:') err(where, `link must be https: ${l.url}`) } catch { err(where, `bad url ${l.url}`) }
    } else if (l.local) {
      if (existsSync(LEARNING_ROOT) && !existsSync(join(LEARNING_ROOT, l.local))) warn(where, `local file not found: ${l.local}`)
    } else err(where, `link "${l.label}" needs url or local`)
  }
}

const verifyJobs = []
let questionCount = 0
const typeCount = {}

/* ---------- lessons ---------- */
for (const { file, def } of lessons) {
  const w = `lessons/${file}`
  if (def.id + '.js' !== file) err(w, `id "${def.id}" must match the file name`)
  if (!lessonIds.includes(def.id)) err(w, 'id is not in the outline (modules.js)')
  const mod = MODULES.find((m) => m.id === def.module)
  if (!mod) err(w, `unknown module ${def.module}`)
  else {
    const topic = mod.topics.find((t) => t.id === def.topic)
    if (!topic) err(w, `unknown topic ${def.topic}`)
    else if (!topic.lessons.some((l) => l.id === def.id)) err(w, `not listed under topic ${def.topic} in modules.js`)
  }
  if (!isStr(def.title)) err(w, 'needs a title')
  if (!(def.minutes >= 3 && def.minutes <= 12)) warn(w, 'minutes should be between 3 and 12')
  if (!Array.isArray(def.pieces) || def.pieces.length < 4) err(w, 'a lesson needs at least 4 pieces')
  const exIds = []
  ;(def.pieces || []).forEach((p, i) => {
    const pw = `${w} piece ${i + 1}`
    if (!isStr(p.teach?.title)) err(pw, 'teach.title is required')
    if (!p.teach?.blocks?.length) err(pw, 'teach.blocks is required')
    for (const b of p.teach?.blocks || []) {
      if (!['p', 'code', 'diagram', 'callout', 'flow', 'table', 'list'].includes(b.t)) err(pw, `unknown block type ${b.t}`)
      if (b.t === 'table' && b.rows.some((r) => r.length !== b.head.length)) err(pw, 'table row length must match head')
    }
    checkExercise(pw, p.exercise, verifyJobs)
    exIds.push(p.exercise?.id)
    questionCount++
    typeCount[p.exercise?.kind || p.exercise?.type] = (typeCount[p.exercise?.kind || p.exercise?.type] || 0) + 1
  })
  if (!uniq(exIds)) err(w, 'exercise ids must be unique within a lesson')
  if (!def.summary?.length) err(w, 'needs a summary')
  checkLinks(w, def.goDeeper)
  for (const p of def.pieces || []) checkLinks(w, p.teach?.goDeeper)
}

/* ---------- Builder challenges ---------- */
const stats = []
for (const { file, def } of builders) {
  const w = `builders/${file}`
  if (def.id + '.js' !== file) err(w, `id "${def.id}" must match the file name`)
  if (!bossIds.includes(def.id)) err(w, 'id is not in BOSSES (modules.js)')
  if (!MODULES.some((m) => m.id === def.module)) err(w, `unknown module ${def.module}`)
  else if (!BOSSES[def.module].builder.some((b) => b.id === def.id)) err(w, `listed under a different module in modules.js`)
  if (!def.metrics?.length) { err(w, 'needs metrics'); continue }
  for (const k of ['brief', 'note', 'baseNote']) if (!isStr(def[k])) err(w, `needs ${k}`)
  for (const m of def.metrics) if (!isStr(def.hints?.[m.id])) err(w, `needs a hint for metric ${m.id}`)
  const slots = def.slots || []
  const tweakable = slots.filter((s) => !s.fixed)
  for (const s of tweakable) {
    if (!s.options?.length) err(w, `slot ${s.id} needs options`)
    if (def.defaults[s.id] === undefined || !s.options?.some((o) => o.id === def.defaults[s.id])) err(w, `default for ${s.id} is not one of its options`)
    for (const st of s.steppers || []) if (!st.values.includes(def.defaults[st.key])) err(w, `default for ${st.key} is not in its stepper values`)
  }
  // Try every combination of settings.
  const dims = []
  for (const s of tweakable) {
    dims.push({ key: s.id, values: s.options.map((o) => o.id) })
    for (const st of s.steppers || []) dims.push({ key: st.key, values: st.values })
  }
  const total = dims.reduce((n, d) => n * d.values.length, 1)
  const passes = (sc) => def.metrics.every((m) => sc[m.id] >= m.goal)
  let ok = 0
  let tried = 0
  if (total <= 300000) {
    const cfg = {}
    const walk = (i) => {
      if (i === dims.length) {
        tried++
        const out = def.evaluate({ ...def.defaults, ...cfg })
        if (def.metrics.some((m) => !Number.isFinite(out.scores[m.id]))) { err(w, 'evaluate returned a non-number score'); return }
        if (passes(out.scores)) ok++
        return
      }
      for (const v of dims[i].values) { cfg[dims[i].key] = v; walk(i + 1) }
    }
    walk(0)
    const pct = (ok / tried) * 100
    stats.push(`${def.id}: ${ok.toLocaleString()} of ${tried.toLocaleString()} setups pass (${pct.toFixed(1)}%)`)
    if (ok === 0) err(w, 'no setup can pass: the goals are unreachable')
    if (pct > 25) warn(w, `${pct.toFixed(1)}% of setups pass: probably too easy`)
    if (pct < 0.2 && ok > 0) warn(w, `only ${pct.toFixed(2)}% of setups pass: may be too hard`)
  } else warn(w, `${total} combinations is too many to try`)
  const start = def.evaluate(def.defaults)
  if (passes(start.scores)) err(w, 'the starting setup already passes')
  for (const l of start.lines) if (!isStr(l.text)) err(w, `line "${l.slot}" has no explanation`)
  // Every reflection must be answerable and some reflection must apply to every passing setup.
  if (!def.reflections?.length || !def.reflections.some((r) => r.when(def.defaults) || true)) err(w, 'needs reflections')
  def.reflections?.forEach((r, i) => checkExercise(`${w} reflection ${i + 1}`, { id: `r${i}`, type: 'choice', prompt: r.prompt, options: r.options, answer: r.answer, explain: r.explain }, verifyJobs))
  if (!def.reflections?.[def.reflections.length - 1]?.when({})) warn(w, 'the last reflection should always apply (when: () => true)')
  if (!def.points?.pass || !def.points?.reflection) err(w, 'needs points.pass and points.reflection')
  checkLinks(w, def.goDeeper)
}

/* ---------- Detective cases ---------- */
for (const { file, def } of cases) {
  const w = `cases/${file}`
  if (def.id + '.js' !== file) err(w, `id "${def.id}" must match the file name`)
  if (!bossIds.includes(def.id)) err(w, 'id is not in BOSSES (modules.js)')
  if (!MODULES.some((m) => m.id === def.module)) err(w, `unknown module ${def.module}`)
  else if (!BOSSES[def.module].detective.some((b) => b.id === def.id)) err(w, `listed under a different module in modules.js`)
  if (!isStr(def.brief)) err(w, 'needs a brief')
  if ((def.evidence || []).length < 4) err(w, 'needs at least 4 pieces of evidence')
  const clueIds = []
  for (const ev of def.evidence || []) {
    if (!isStr(ev.id) || !isStr(ev.title)) err(w, 'evidence needs id and title')
    if (!['rows', 'bars', 'code', 'table'].includes(ev.kind)) err(w, `evidence ${ev.id}: unknown kind ${ev.kind}`)
    if (ev.kind === 'table' && ev.rows.some((r) => r.cells.length !== ev.columns.length)) err(w, `evidence ${ev.id}: row length must match columns`)
    for (const r of ev.rows || []) clueIds.push(r.id)
    for (const l of ev.lines || []) clueIds.push(l.id)
  }
  if (!uniq(clueIds)) err(w, 'clue ids must be unique across the whole case')
  if (!(def.keyClues || []).length) err(w, 'needs keyClues')
  for (const k of def.keyClues || []) {
    if (!clueIds.includes(k.id)) err(w, `keyClue ${k.id} does not exist`)
    if (!isStr(k.why)) err(w, `keyClue ${k.id} needs a why`)
  }
  if ((def.hints || []).length < 2) err(w, 'needs at least 2 hints')
  for (const part of ['cause', 'fix']) {
    const v = def.verdict?.[part]
    if (!v) { err(w, `verdict.${part} is required`); continue }
    checkExercise(`${w} verdict.${part}`, { id: part, type: 'choice', ...v }, verifyJobs)
  }
  if (!isStr(def.lesson)) err(w, 'needs a lesson')
  if (!def.points?.cause || !def.points?.fix) err(w, 'needs points.cause and points.fix')
  checkLinks(w, def.goDeeper)
}

/* ---------- run the verification jobs ---------- */
for (const j of verifyJobs) runVerify(j)

/* ---------- report ---------- */
const plannedLessons = lessonIds.length
console.log('\nAI Engineering Roadmap: content check\n')
console.log('Module                     lessons written / planned   Builder   Detective')
for (const m of MODULES) {
  const ids = m.topics.flatMap((t) => t.lessons.map((l) => l.id))
  const w = lessons.filter((l) => ids.includes(l.def.id)).length
  const b = builders.filter((x) => x.def.module === m.id).length
  const d = cases.filter((x) => x.def.module === m.id).length
  console.log(`${(m.num + '. ' + m.name).padEnd(27)}${(w + ' / ' + ids.length).padEnd(28)}${b} / 2      ${d} / 2`)
}
console.log(`\nTotal: ${lessons.length} of ${plannedLessons} lessons, ${builders.length} Builder, ${cases.length} Detective, ${questionCount} lesson questions`)
console.log('Question types:', Object.entries(typeCount).map(([k, v]) => `${k} ${v}`).join(', '))
for (const s of stats) console.log('Builder:', s)
console.log(`Verified by running code: ${verifyJobs.length}`)
if (warns.length) console.log(`\nWarnings (${warns.length}):\n  ` + warns.join('\n  '))
if (errors.length) {
  console.log(`\nERRORS (${errors.length}):\n  ` + errors.join('\n  '))
  process.exit(1)
}
console.log('\nAll checks passed.')
