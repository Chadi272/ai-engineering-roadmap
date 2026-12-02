// The test-out check: a short check at the start of a module.
//
// It asks a small, fixed sample of the module's own lesson questions, two per
// topic. Get both right for a topic and you have shown you know it, so those
// lessons are marked as known and you can move on. Boss levels always count,
// and are never skipped.
//
// Reusing real lesson questions means every test-out question has already been
// through the content checker, including the ones whose answers are proven by
// running code.

import { LESSONS, standsAlone } from './index.js'
import { getModule } from './modules.js'

export const PER_TOPIC = 2

// A small deterministic hash, so the same module always produces the same check.
function hash(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// Only questions that stand on their own: a question that says "what does this
// print" with its own code is fine, but one that leans on the paragraph above
// it is not. So we skip the first piece of each lesson, and any question whose
// wording points at something on the lesson page.
function candidatesFor(lesson) {
  return lesson.pieces
    .map((p, i) => ({ i, exercise: p.exercise }))
    .filter(({ i, exercise }) => i > 0 && exercise.type !== 'arrange' && standsAlone(exercise))
}

/**
 * Build the check for one module: a list of topics, each with its questions.
 * Topics whose lessons are not written yet are left out.
 */
export function buildTestOut(moduleId) {
  const m = getModule(moduleId)
  if (!m) return null
  const topics = []

  for (const topic of m.topics) {
    const written = topic.lessons.map((l) => LESSONS[l.id]).filter(Boolean)
    if (written.length === 0) continue

    // Spread the picks across different lessons in the topic where we can.
    const pool = []
    for (const lesson of written) {
      for (const c of candidatesFor(lesson)) pool.push({ lesson, exercise: c.exercise })
    }
    if (pool.length === 0) continue

    const picked = []
    const usedLessons = new Set()
    const ordered = [...pool].sort(
      (a, b) => hash(topic.id + a.lesson.id + a.exercise.id) - hash(topic.id + b.lesson.id + b.exercise.id),
    )
    for (const item of ordered) {
      if (picked.length >= PER_TOPIC) break
      if (usedLessons.has(item.lesson.id) && usedLessons.size < written.length) continue
      usedLessons.add(item.lesson.id)
      picked.push(item)
    }
    // If one lesson is all there is, allow a second question from it.
    for (const item of ordered) {
      if (picked.length >= PER_TOPIC) break
      if (!picked.includes(item)) picked.push(item)
    }

    topics.push({
      id: topic.id,
      name: topic.name,
      lessonIds: written.map((l) => l.id),
      questions: picked.map(({ lesson, exercise }) => ({ lessonId: lesson.id, lessonTitle: lesson.title, exercise })),
    })
  }

  const questionCount = topics.reduce((n, t) => n + t.questions.length, 0)
  return { moduleId, moduleName: m.name, topics, questionCount }
}
