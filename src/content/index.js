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

export const GLOSSARY = [
  { term: 'Chunk', def: 'A small piece of a document, cut so that it can be embedded, stored and retrieved on its own.' },
  { term: 'Chunk overlap', def: 'Text repeated at the end of one chunk and the start of the next, so ideas near a boundary stay together in at least one chunk.' },
  { term: 'Embedding', def: 'A list of numbers that represents the meaning of a piece of text, so that texts with similar meaning end up close together.' },
  { term: 'HNSW', def: 'Hierarchical Navigable Small World: a graph-based index that finds approximate nearest neighbours quickly without checking every vector.' },
  { term: 'RAG', def: 'Retrieval-augmented generation: look up relevant passages first, then give them to a language model to write the answer.' },
  { term: 'Reranker', def: 'A model that re-scores the top search results against the question, putting the best matches first.' },
  { term: 'Retrieval', def: 'Finding the stored chunks that best match a question.' },
  { term: 'Data leakage', def: 'When training data contains information that will not be available at prediction time, which inflates test scores.' },
  { term: 'Overfitting', def: 'When a model memorises its training data and performs much worse on data it has not seen.' },
  { term: 'Train/test split', def: 'Dividing data into a part used to teach the model and a separate part used to check it.' },
  { term: 'Baseline', def: 'A very simple prediction, such as always guessing the most common answer, used as a reference point for a real model.' },
]

export const CHEATSHEETS = [
  {
    id: 'rag-pipeline',
    title: 'A RAG pipeline on one page',
    module: 'Generative AI',
    sections: [
      { h: 'Preparing the documents (done ahead of time)', items: ['Split each document into chunks (size and overlap are your main settings).', 'Turn each chunk into an embedding.', 'Store the embeddings in a vector database, with an index for fast search.'] },
      { h: 'Answering a question (done for every request)', items: ['Embed the question.', 'Search the vector database for the closest chunks.', 'Optional: rerank those results against the question.', 'Give the best chunks and the question to a language model, and return its answer.'] },
      { h: 'Where each choice pushes', items: ['Bigger or smarter parts usually raise accuracy, and cost more money and time.', 'More overlap keeps ideas whole, and means more chunks to store.', 'An index trades a tiny accuracy loss for a large speed gain at scale.'] },
    ],
  },
  {
    id: 'leakage',
    title: 'Spotting data leakage',
    module: 'Machine learning',
    sections: [
      { h: 'Warning signs', items: ['Test scores that look too good to be true.', 'A big drop between test results and real-world results.', 'One feature that dominates the feature importance.'] },
      { h: 'Questions to ask of every feature', items: ['Would I know this value at the moment I need the prediction?', 'Is it filled in by something that happens after the outcome?', 'Was it computed using the whole dataset, including the test rows?'] },
      { h: 'The fix', items: ['Remove features that are only known after the outcome.', 'Retrain and re-test. The new score is the honest one.'] },
    ],
  },
]
