# How course content is written

Content is plain data. Drop a file in the right folder and the app picks it up. No other file needs to change.

| What | Folder | File name |
|---|---|---|
| Lesson | `src/content/lessons/` | `<lesson-id>.js` |
| Builder challenge | `src/content/builders/` | `<boss-id>.js` |
| Detective case | `src/content/cases/` | `<boss-id>.js` |

The ids come from the outline in `src/content/modules.js` (lessons from each topic, boss levels from `BOSSES`). Do not invent ids. The default export's `id` must equal the file name.

After writing anything, run `npm run check-content`. It validates structure and answer keys, tries every Builder setup, and runs any `verify` entries. Then `npm run build`.

## The standards (from the decisions made with Chadi)

- Original wording only. Never copy text from books, papers or sites.
- Sources, in this order: the learning folder, the web links in `WEB_DOCS_AND_BOOKS.md`, then official documentation for gaps. Fast-changing facts (cloud services, tool versions) must be checked against current official docs. Tell Chadi which extra sources were used.
- A lesson is about 5 minutes: 5 to 7 pieces, each a short explanation followed by one question ("learn a bit, then check").
- Every wrong option gets its own explanation. Questions teach, they do not only grade.
- The game never runs code. Typed answers are matched against accepted answers you list. Anything with a verifiable answer (Python output, SQL result) gets a `verify` entry so it is proven by running it here.
- Each lesson has an optional `deepDive` on at least one piece, and `goDeeper` links (online link, or a file in the learning folder by name).
- Fully typed names only when quoting products. Azure AI Foundry is now called Microsoft Foundry; say so.

## Lesson file

```js
export default {
  id: 'chunk-overlap',            // = file name = id in modules.js
  title: 'Why chunks overlap',
  module: 'genai', topic: 'rag-eval', minutes: 6,
  pieces: [
    {
      teach: {
        title: '...',
        blocks: [                 // p, code, diagram, callout, flow, table, list
          { t: 'p', text: 'Plain text with **bold** and `code`.' },
          { t: 'code', code: 'print(1)' },
          { t: 'flow', steps: [{ title: 'Split', sub: 'into chunks' }, { title: 'Embed' }] },
          { t: 'table', head: ['A', 'B'], rows: [['1', '2']] },
          { t: 'list', items: ['one', 'two'] },
          { t: 'callout', text: 'A highlighted note.' },
          { t: 'diagram', name: 'boundary' },   // hand-built, registered in components/Diagrams.jsx
        ],
        deepDive: ['Optional extra detail.'],
        goDeeper: [{ label: 'Docs', url: 'https://...' }, { label: 'Notebook', local: '04_.../file.ipynb' }],
      },
      exercise: { /* one of the six types below */ },
    },
  ],
  summary: ['What you learned, one line each.'],
  goDeeper: [/* same shape */],
}
```

## The six exercise types

```js
// choice (and kind: 'predict' for "what does this print", with mono: true for code-like options)
{ id: 'q1', type: 'choice', prompt, options: [{ id: 'a', text }], answer: 'a',
  explain: { correct, wrong: { b: '...', c: '...' }, wrongDefault } }

// blank: exactly one ___ in code
{ id: 'q2', type: 'blank', prompt, code: 'x = ___ + 1', accept: ['1'], solution: '1',
  explain: { correct, wrongDefault } }

// snippet: accept entries have NO whitespace (the app strips it from the answer)
{ id: 'q3', type: 'snippet', prompt, placeholder: 'step = ...',
  accept: ['step=size-overlap'], solution: 'step = size - overlap', hint: '...',
  nearMiss: [{ match: /size\+overlap/, text: 'specific feedback' }],
  explain: { correct, wrongDefault } }

// arrange: tap lines into order; several valid orders allowed
{ id: 'q4', type: 'arrange', prompt, lines: [{ id, text, indent }], shuffle: [ids], solutions: [[ids], [ids]],
  solution: 'text shown if revealed', explain: { correct, wrongDefault } }

// fixbug: tap the bad line, then pick the fix
{ id: 'q5', type: 'fixbug', prompt, lines: [{ id, text, indent }], buggy: 'c4',
  fixes: [{ id, text }], answer: 'f1', solution: '...',
  explain: { wrongLine: { c1: '...' }, wrongLineDefault, wrong: { f2: '...' }, wrongDefault, correct } }
```

Add `verify: [{ py: '...print(...)', expect: '...' }]` or `verify: [{ sql: { setup, query, expect: [[...]] } }]` to any exercise whose answer can be proven by running code. SQL is checked with SQLite, so say so in the lesson if a feature differs in other databases.

## Builder challenge

See `builders/policy-chatbot.js`. A Builder defines `metrics` (each with a goal), `defaults`, `slots` (with `options` and optional numeric `steppers`), `evaluate(cfg)` returning `{ scores, lines }` where each line explains one part's effect (`d` holds the change per metric), `hints` per metric, `reflections` (one question after a pass; the last must always apply), `points` and `goDeeper`.

Rules the checker enforces: the starting setup must fail, at least one setup must pass, and a pass rate over 25% is flagged as too easy. Scoring rules must follow real trade-offs, and the lesson that precedes the challenge should teach them.

## Detective case

See `cases/leakage-churn.js`. Evidence kinds: `rows` (key and value), `bars` (key and 0 to 1 value), `code` (lines), `table` (columns and rows). Every row or line has a unique `id` across the whole case, and can be pinned. `keyClues` point at the ids that matter, each with a `why`. A case has at least 4 pieces of evidence, at least 2 hints, and a two-part `verdict` (cause, fix) with an explanation for every wrong option.
