// GenAI boss level (Detective): the answer was in the documents.
export default {
  id: 'missed-answer',
  title: 'Case: the answer was in the documents',
  module: 'genai',
  minutes: 9,
  brief:
    'Staff keep complaining that the internal assistant says "I could not find that in the documents" for questions it should answer. One example: "How much can I claim for a meal when travelling in Spain?" The handbook has a per diem table that gives the exact figure. The assistant is not hallucinating, and nothing is erroring. Find out why the answer never reaches the model, and how to fix it.',
  evidence: [
    {
      id: 'case',
      title: 'The failing question',
      sub: 'What the trace shows',
      kind: 'rows',
      rows: [
        { id: 'c-q', k: 'Question', v: '"How much can I claim for a meal when travelling in Spain?"' },
        { id: 'c-a', k: 'Answer', v: '"I could not find that in the documents."' },
        { id: 'c-truth', k: 'Where the answer lives', v: 'handbook.pdf p.41, a table of per diem rates by country' },
        { id: 'c-top', k: 'Top retrieval score', v: '0.21 (low)', key: true },
      ],
    },
    {
      id: 'retrieved',
      title: 'What was retrieved',
      sub: 'Top 4 chunks',
      kind: 'code',
      lines: [
        { id: 'r1', text: '[1] handbook.pdf p.39: "Staff travelling abroad must obtain approval from their line manager."' },
        { id: 'r2', text: '[2] handbook.pdf p.40: "Flights should be booked through the approved agent."' },
        { id: 'r3', text: '[3] handbook.pdf p.41: "| Spain | 60 | EUR |"', key: true },
        { id: 'r4', text: '[4] travel-faq.md: "Expenses are reimbursed within 30 days."' },
      ],
    },
    {
      id: 'chunking',
      title: 'How the handbook was chunked',
      sub: 'Indexing configuration',
      kind: 'rows',
      rows: [
        { id: 'ch-size', k: 'Chunk size', v: '180 tokens, fixed, no overlap' },
        { id: 'ch-split', k: 'Splitter', v: 'Cuts every 180 tokens, ignoring document structure', key: true },
        { id: 'ch-table', k: 'Table handling', v: 'Tables are split row by row; the header row became its own chunk', key: true },
        { id: 'ch-header', k: 'Contextual headers', v: 'None: chunks carry no document title or section path', key: true },
      ],
    },
    {
      id: 'queries',
      title: 'Query handling',
      sub: 'What was actually searched',
      kind: 'rows',
      rows: [
        { id: 'q-text', k: 'Query sent to the index', v: 'The user\'s question, verbatim' },
        { id: 'q-rewrite', k: 'Query rewriting', v: 'None' },
        { id: 'q-keyword', k: 'Keyword (BM25) search', v: 'Not used: vector search only', key: true },
        { id: 'q-k', k: 'Candidates retrieved', v: '4, then sent straight to the model with no reranking', key: true },
      ],
    },
    {
      id: 'metrics',
      title: 'Evaluation scores',
      sub: 'On the 80-question set',
      kind: 'bars',
      rows: [
        { id: 'm-r4', k: 'Recall@4 (the figure used in production)', v: 0.52, key: true },
        { id: 'm-r50', k: 'Recall@50 (if 50 candidates were retrieved)', v: 0.94, key: true },
        { id: 'm-faith', k: 'Faithfulness, when the answer was found', v: 0.95 },
      ],
    },
    {
      id: 'ruled-out',
      title: 'Ruled out',
      sub: 'Checks already done',
      kind: 'rows',
      rows: [
        { id: 'x-index', k: 'Is page 41 in the index?', v: 'Yes, as several single-row chunks' },
        { id: 'x-fresh', k: 'Age of the newest indexed document', v: '2 hours' },
        { id: 'x-model', k: 'Query and document embedding model', v: 'The same model and version for both' },
        { id: 'x-filter', k: 'Access filters applied to this user', v: 'None that exclude the handbook' },
      ],
    },
  ],
  keyClues: [
    { id: 'ch-table', why: 'The table was split row by row with the header in a separate chunk, so the chunk holding the answer is just "| Spain | 60 | EUR |", with nothing saying that 60 is a meal allowance.' },
    { id: 'ch-header', why: 'No document title or section path was added, so the chunk carries no hint that it belongs to the travel per diem section.' },
    { id: 'm-r50', why: 'Recall@50 is 0.94 while recall@4 is 0.52, so the right chunk is usually found but is not in the top 4. The pipeline needs more candidates plus reranking.' },
    { id: 'q-keyword', why: 'Vector search alone handles a bare table row poorly. Keyword search would match "Spain" directly.' },
    { id: 'c-top', why: 'A top score of 0.21 is the system telling you it found nothing it considered relevant, which is a signal worth alerting on.' },
  ],
  hints: [
    'Look at chunk [3]. If you read only that chunk, could you tell what the number 60 means?',
    'Compare recall@4 with recall@50. What does the gap say about where the answer is sitting?',
    'Think about what kind of search handles a bare table row containing a country name.',
  ],
  verdict: {
    cause: {
      prompt: 'Why does the assistant fail to answer a question whose answer is in the index?',
      options: [
        { id: 'a', text: 'The table was chunked row by row with its header separated and no section context, so the answer chunk is nearly meaningless on its own. With vector-only search, only 4 candidates and no reranking, it never reaches the top of the results.' },
        { id: 'b', text: 'The handbook page was never indexed, so the content is missing.' },
        { id: 'c', text: 'The model is refusing because of an overly strict safety rule.' },
        { id: 'd', text: 'The query and document embeddings come from different models, so the vectors are incomparable.' },
      ],
      answer: 'a',
      explain: {
        correct: 'Several small decisions compound: a structure-blind splitter destroyed the table, missing headers left the chunk without context, and a 4-candidate vector-only pipeline with no reranking could not surface a weak-looking chunk. The honest refusal is the system working correctly on a context that never contained the answer.',
        wrong: {
          b: 'Page 41 is confirmed in the index, as single-row chunks, and the index is two hours old.',
          c: 'Nothing points to a safety refusal, and faithfulness is 0.95 when the answer is found. It genuinely had no relevant context.',
          d: 'The checks confirm the same model and version is used for both sides.',
        },
      },
    },
    fix: {
      prompt: 'What is the right fix?',
      options: [
        { id: 'a', text: 'Re-chunk with a structure-aware splitter that keeps each table with its header row and prepends the document title and section path, then retrieve about 50 candidates with hybrid vector plus keyword search and rerank down to the best few.' },
        { id: 'b', text: 'Tell the model to try harder and never say "I could not find that".' },
        { id: 'c', text: 'Fine-tune the model on the handbook so it memorises the per diem table.' },
        { id: 'd', text: 'Raise the temperature so the model is more willing to answer.' },
      ],
      answer: 'a',
      explain: {
        correct: 'It fixes both halves of the problem: chunking so the answer chunk is self-describing and retrievable, and retrieval so a weak-looking but correct chunk can still reach the model. Recall@50 of 0.94 shows the candidates are there to be reranked.',
        wrong: {
          b: 'Removing the refusal would turn a correct "not found" into an invented figure, which is worse. The refusal is a symptom, not the disease.',
          c: 'The facts change and must be citable, so they belong in retrieval. Fine-tuning would also not fix the broken chunks.',
          d: 'Randomness cannot supply a number that was never in the context.',
        },
      },
    },
  },
  lesson:
    'An honest "I could not find that" is usually a retrieval bug, not a model bug. Trace it backwards: was the answer chunk retrieved, and would that chunk make sense to someone reading it alone? Tables need their headers, chunks need their section context, and a low top score plus a large gap between recall@4 and recall@50 points straight at too few candidates and no reranking.',
  points: { cause: 35, fix: 35 },
  goDeeper: [
    { label: 'RAG_Techniques: contextual chunk headers (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/contextual_chunk_headers.ipynb' },
    { label: 'Chroma research: evaluating chunking', url: 'https://www.trychroma.com/research/evaluating-chunking' },
  ],
}
