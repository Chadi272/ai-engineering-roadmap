// Sample Builder challenge: Generative AI. Scores come from simplified teaching rules, not from real model runs.
const fmt = (n) => Number(n.toFixed(1))
const CLAMP = (n) => Math.max(0, Math.min(100, n))

export const OPTIONS = {
  chunker: [
    { id: 'fixed', label: 'Fixed size', desc: 'Cuts every N characters. Quick and simple, but can slice an idea in half.' },
    { id: 'sentence', label: 'By sentence', desc: 'Cuts at sentence ends, so every sentence stays whole.' },
    { id: 'meaning', label: 'By meaning', desc: 'Groups text that belongs together. Best at keeping ideas intact, but the slowest to prepare.' },
  ],
  embeddings: [
    { id: 'small', label: 'Small embedding model', desc: 'Cheap and quick, with a rougher sense of meaning.' },
    { id: 'large', label: 'Large embedding model', desc: 'Captures meaning better, but costs more and runs slower.' },
  ],
  db: [
    { id: 'exact', label: 'Exact search', desc: 'Compares the question with every stored chunk. Always exact, but slow at millions of chunks.' },
    { id: 'index', label: 'Index search (approximate)', desc: 'Uses an index such as HNSW to find close matches fast. Can occasionally miss the very best one.' },
  ],
  reranker: [
    { id: 'none', label: 'No reranker', desc: 'Use the search results as they come.' },
    { id: 'add', label: 'Add a reranker', desc: 'Re-scores the top results against the question. More accurate, but extra work for every request.' },
  ],
  llm: [
    { id: 'small', label: 'Small language model', desc: 'Fast and cheap, but weaker at pulling an answer out of several passages.' },
    { id: 'large', label: 'Large language model', desc: 'Stronger answers, but slower and more expensive.' },
  ],
}

export const SIZES = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]
export const OVERLAPS = [0, 5, 10, 15, 20, 30, 40]

const find = (list, id) => list.find((o) => o.id === id)

// Returns the three scores plus a line for every part, explaining its effect.
export function evaluate(c) {
  let acc = 40
  let speed = 95
  let cost = 90
  const lines = []
  const add = (slot, text, da, ds, dc) => {
    acc += da
    speed += ds
    cost += dc
    lines.push({ slot, text, d: { accuracy: fmt(da), speed: fmt(ds), cost: fmt(dc) } })
  }

  const ch = {
    fixed: [6, 0, 0, 'Fixed-size cuts are quick and cheap, but they can slice an idea in half.'],
    sentence: [12, 0, -2, 'Cutting at sentence ends keeps each sentence whole.'],
    meaning: [16, -3, -8, 'Grouping by meaning keeps ideas together, at the price of extra processing when the documents are prepared.'],
  }[c.chunker]
  add('Chunker', ch[3], ch[0], ch[1], ch[2])

  const sizePenalty = -Math.min(20, Math.abs(c.size - 400) / 40)
  const sizeCost = -(1000 - c.size) / 200
  const sizeNote =
    c.size > 600
      ? 'Large chunks bury the answer in extra text, which dilutes the match.'
      : c.size < 250
        ? 'Very small chunks lose the context around an answer, and there are many more to store.'
        : 'A medium size keeps enough context without burying the answer.'
  add(`Chunk size (${c.size})`, sizeNote, sizePenalty, 0, sizeCost)

  const o = c.overlap
  const factor = c.chunker === 'meaning' ? 0.5 : 1
  const overlapGain = (Math.min(o, 15) * 0.5 - Math.max(0, o - 25) * 0.3) * factor
  const overlapNote =
    o === 0
      ? 'No overlap: ideas that straddle a boundary can be lost.'
      : o > 25
        ? 'A lot of overlap mostly stores the same text again and adds noise.'
        : c.chunker === 'meaning'
          ? 'By-meaning chunks already respect idea boundaries, so overlap helps less.'
          : 'Some overlap keeps ideas near boundaries intact.'
  add(`Overlap (${o}%)`, overlapNote, overlapGain, 0, -o * 0.2)

  const em = { small: [8, 0, -3, 'A small embedding model is cheap but matches meaning less precisely.'], large: [14, -5, -10, 'A large embedding model matches meaning better, at a higher cost and a little more time.'] }[c.embeddings]
  add('Embeddings', em[3], em[0], em[1], em[2])

  const db = {
    exact: [0, -25, 0, 'Comparing with every one of millions of chunks is exact, but slow.'],
    index: [-1, 0, -2, 'An index finds close matches without checking every chunk. It is fast, and very rarely misses the best one.'],
  }[c.db]
  add('Vector database', db[3], db[0], db[1], db[2])

  const rr = { none: [0, 0, 0, 'Search results are used as they come.'], add: [10, -15, -8, 'The reranker re-reads the top results against the question. Better ordering, but it runs on every request.'] }[c.reranker]
  add('Reranker', rr[3], rr[0], rr[1], rr[2])

  const llm = { small: [6, -5, -8, 'A small model is quick and cheap, but less skilled at combining passages.'], large: [14, -25, -20, 'A large model answers better, and takes more time and money per request.'] }[c.llm]
  add('Language model', llm[3], llm[0], llm[1], llm[2])

  return {
    scores: { accuracy: Math.round(CLAMP(acc)), speed: Math.round(CLAMP(speed)), cost: Math.round(CLAMP(cost)) },
    lines,
  }
}

export default {
  id: 'policy-chatbot',
  title: 'Build: support chatbot',
  module: 'genai',
  minutes: 8,
  brief:
    'A large company wants a support chatbot that answers from its policy and help documents. There are about 5 million chunks, and they are updated every week. Build the RAG pipeline so it meets all three goals.',
  note: 'Scores come from simplified rules written for learning, not from real benchmarks. They follow real trade-offs, so use them to build intuition.',
  baseNote: 'Every score starts from a base (accuracy 40, speed 95, cost savings 90), and each part adds or removes points.',
  // The scores shown above the pipeline, each with the goal the build has to reach.
  metrics: [
    { id: 'accuracy', label: 'Accuracy', goal: 80 },
    { id: 'speed', label: 'Speed', goal: 60 },
    { id: 'cost', label: 'Cost savings', goal: 50 },
  ],
  defaults: { chunker: 'fixed', size: 1000, overlap: 0, embeddings: 'small', db: 'exact', reranker: 'none', llm: 'small' },
  // Each slot is a part of the system. `options` are the choices; `steppers` are numeric settings.
  slots: [
    { id: 'documents', label: 'Documents', fixed: true, value: 'Company policies and help pages, updated weekly' },
    {
      id: 'chunker',
      label: 'Chunker',
      options: OPTIONS.chunker,
      steppers: [
        { key: 'size', label: 'Chunk size (characters)', values: SIZES },
        { key: 'overlap', label: 'Overlap', values: OVERLAPS, suffix: '%' },
      ],
    },
    { id: 'embeddings', label: 'Embeddings', options: OPTIONS.embeddings },
    { id: 'db', label: 'Vector database', options: OPTIONS.db },
    { id: 'reranker', label: 'Reranker', options: OPTIONS.reranker },
    { id: 'llm', label: 'Language model', options: OPTIONS.llm },
  ],
  evaluate,
  slotText(id, c) {
    if (id === 'chunker') return `${find(OPTIONS.chunker, c.chunker).label}, ${c.size} characters, ${c.overlap}% overlap`
    return find(OPTIONS[id], c[id]).label
  },
  // One nudge per metric, shown when that metric misses its goal.
  hints: {
    accuracy: 'Accuracy is below the goal. Look at chunk size and overlap first, then at what happens to the results after the search.',
    speed: 'Speed is below the goal. Which steps compare against every chunk, or do extra work on every request?',
    cost: 'The cost score is below the goal. Bigger models and more overlap raise the bill. Which upgrade gives you the least for its price?',
  },
  reflections: [
    {
      when: (c) => c.reranker === 'add',
      prompt: 'You added a reranker and your speed score dropped. Why?',
      options: [
        { id: 'a', text: 'It re-scores the top results against the question on every request, which is extra work.' },
        { id: 'b', text: 'It rebuilds the whole index each time someone asks a question.' },
        { id: 'c', text: 'It makes the language model larger.' },
        { id: 'd', text: 'A reranker always makes a system slower than the accuracy it adds is worth.' },
      ],
      answer: 'a',
      explain: {
        correct: 'A reranker reads each candidate passage together with the question to judge the match. That is more accurate than comparing stored vectors, but it runs at request time, so it adds time and cost to every question.',
        wrong: {
          b: 'The index is built ahead of time. A reranker only works on the few results returned for each question.',
          c: "A reranker is a separate model. It doesn't change the size of the language model.",
          d: 'Whether it is worth it depends on the goals. Here it can be the difference between passing and failing on accuracy, so it is a trade-off, not a rule.',
        },
      },
    },
    {
      when: (c) => c.overlap > 0,
      prompt: 'Your cost score fell when you added overlap. Why?',
      options: [
        { id: 'a', text: 'Overlap repeats text, so there are more chunks to embed and store.' },
        { id: 'b', text: 'Overlap makes the embedding model charge more per word.' },
        { id: 'c', text: 'Overlap lowers accuracy, so a bigger model is needed.' },
        { id: 'd', text: 'Overlap makes answers longer.' },
      ],
      answer: 'a',
      explain: {
        correct: 'With overlap, the same text appears in several chunks. The system embeds and stores more than it would without overlap, and that costs money.',
        wrong: {
          b: 'The price per word stays the same. The difference is how many words get processed: repeated text is processed repeatedly.',
          c: 'Overlap usually helps accuracy a little. It adds cost through extra stored and embedded text.',
          d: "Overlap changes how documents are stored, not how long the answers are.",
        },
      },
    },
    {
      when: () => true,
      prompt: 'Why can very large chunks hurt retrieval accuracy?',
      options: [
        { id: 'a', text: "Each chunk covers many topics, so its single embedding is a blurry match for any one question, and the answer is buried in extra text." },
        { id: 'b', text: 'Vector databases refuse chunks above a certain size.' },
        { id: 'c', text: 'Large chunks cannot contain overlap.' },
        { id: 'd', text: 'Large chunks make the index approximate.' },
      ],
      answer: 'a',
      explain: {
        correct: 'One embedding has to summarize the whole chunk. When a chunk mixes many topics, it matches no single question well, and the model has to dig the answer out of extra text.',
        wrong: {
          b: 'There is no such rule. Embedding models do have input limits, but the accuracy problem exists well below them.',
          c: 'Large chunks can have overlap. The issue is what one embedding can represent.',
          d: 'Whether the search is exact or approximate depends on the index, not on chunk size.',
        },
      },
    },
  ],
  points: { pass: 40, reflection: 20 },
  goDeeper: [
    { label: 'RAG_Techniques: reranking.ipynb', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/reranking.ipynb' },
    { label: 'HNSW paper (Malkov, 2016)', local: '04_Generative_AI/pdfs/Malkov_2016_HNSW_Graphs.pdf' },
    { label: 'RAG survey (Gao, 2023)', local: '04_Generative_AI/pdfs/Gao_2023_RAG_Survey.pdf' },
  ],
}
