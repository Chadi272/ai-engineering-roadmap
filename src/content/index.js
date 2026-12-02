// Every file dropped into lessons/, builders/ or cases/ is picked up automatically.
// Its default export must have an `id` that matches the id in modules.js.
const collect = (files) => Object.fromEntries(Object.values(files).map((m) => [m.default.id, m.default]))
export const LESSONS = collect(import.meta.glob('./lessons/*.js', { eager: true }))
export const BUILDERS = collect(import.meta.glob('./builders/*.js', { eager: true }))
export const CASES = collect(import.meta.glob('./cases/*.js', { eager: true }))

// Every lesson question, by id, so the Review page can ask it again later.
export const QUESTIONS = {}
for (const lesson of Object.values(LESSONS)) {
  for (const p of lesson.pieces) QUESTIONS[`${lesson.id}:${p.exercise.id}`] = { lessonId: lesson.id, item: p.exercise }
}
export const qidOf = (lessonId, exercise) => `${lessonId}:${exercise.id}`

// The items of a module that are written so far, and whether the learner finished them.
export function readyItems(moduleId, state) {
  const items = []
  for (const l of Object.values(LESSONS)) {
    if (l.module === moduleId) items.push({ kind: 'lesson', id: l.id, title: l.title, route: `/lesson/${l.id}`, done: !!state.lessons[l.id] })
  }
  for (const b of Object.values(BUILDERS)) {
    if (b.module === moduleId) items.push({ kind: 'builder', id: b.id, title: b.title, route: `/builder/${b.id}`, done: !!state.challenges[b.id]?.done })
  }
  for (const c of Object.values(CASES)) {
    if (c.module === moduleId) items.push({ kind: 'detective', id: c.id, title: c.title, route: `/case/${c.id}`, done: !!state.challenges[c.id]?.done })
  }
  return items
}

// Planned totals for a module (from the outline) against what the learner has done.
export function moduleProgress(m, state, lessonCount, bossIds) {
  const lessonIds = m.topics.flatMap((t) => t.lessons.map((l) => l.id))
  const lessonsDone = lessonIds.filter((id) => state.lessons[id]).length
  const bossesDone = bossIds.filter((id) => state.challenges[id]?.done).length
  return { lessonsDone, lessonsTotal: lessonCount, bossesDone, bossesTotal: bossIds.length }
}

export { GLOSSARY, CHEATSHEETS } from './library.js'
