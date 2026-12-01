import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const WINDOW = { label: 'RAG_Techniques: context enrichment window around a chunk (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/context_enrichment_window_around_chunk.ipynb' }
const COMPRESS = { label: 'RAG_Techniques: contextual compression (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/contextual_compression.ipynb' }
const HEADERS = { label: 'RAG_Techniques: contextual chunk headers (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/contextual_chunk_headers.ipynb' }
const RSE = { label: 'RAG_Techniques: relevant segment extraction (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/relevant_segment_extraction.ipynb' }

export default lesson({
  id: 'rag-context-compression',
  title: 'Context enrichment and compression',
  module: 'genai',
  topic: 'rag-architecture',
  minutes: 7,
  pieces: [
    piece(
      'Two opposite problems',
      [
        P('Once retrieval has found the right chunks, there are two ways the context can still be wrong, and they pull in opposite directions.'),
        TABLE(
          ['Problem', 'Symptom', 'Cure'],
          ['Too little context', 'The chunk mentions "the limit is 20" with no idea what limit, or a sentence whose subject was in the previous paragraph', 'Enrichment: add surrounding text and headings'],
          ['Too much context', 'Eight long chunks of which two sentences matter, so the answer is diluted and the bill is high', 'Compression: cut the irrelevant parts'],
        ),
        P('A good pipeline does both: it **widens** around what matched, then **trims** what does not help.'),
      ],
      mc(
        'q1',
        'A retrieved chunk reads "This must be renewed every 24 months." Which problem is this, and what fixes it?',
        ['Too little context: "this" is undefined, so adding the surrounding text or the section heading would resolve it', 'Enrichment supplies the missing referent.'],
        [
          ['Too much context, so the chunk should be compressed', 'The chunk is already short. It lacks information, rather than having too much.'],
          ['A reranking problem', 'Reranking changes the order, not what each chunk contains.'],
          ['A tokenizer problem', 'The text was split correctly. Its meaning depends on neighbouring text.'],
        ],
      ),
      { goDeeper: [WINDOW, HEADERS] },
    ),
    piece(
      'The context window around a chunk',
      [
        P('The simplest enrichment: when chunk `i` matches, also fetch chunks `i − 1` and `i + 1` from the **same document**, and give the model the three joined together. This works because chunks keep their position in their source, so neighbours are a cheap lookup, with no extra search.'),
        FLOW(['Chunk 7 matches the query'], ['Fetch chunks 6, 7, 8 of that document'], ['Join them in order'], ['Send the joined passage to the model']),
        CODE('neighbours = [c for c in store\n              if c.doc_id == hit.doc_id\n              and abs(c.index - hit.index) <= 1]\npassage = "\\n".join(c.text for c in sorted(neighbours, key=lambda c: c.index))'),
      ],
      predict(
        'q2',
        'Chunk 7 of a 20-chunk document matched, with a window of one chunk on each side. What does this print for the chunk indices sent to the model?',
        'hit, window, n_chunks = 7, 1, 20\nlo = max(0, hit - window)\nhi = min(n_chunks - 1, hit + window)\nprint(list(range(lo, hi + 1)))',
        ['[6, 7, 8]', 'The window covers one chunk either side of the hit, clamped to the document\'s bounds.'],
        [
          ['[7]', 'That is the hit alone, with no window.'],
          ['[6, 8]', 'The matching chunk itself must be included.'],
          ['[5, 6, 7, 8, 9]', 'That is a window of two on each side.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Headers and segments',
      [
        P('Two refinements of the same idea. **Contextual chunk headers** prepend the document title and section path to each chunk ("Travel Policy > Expenses > Meals: ..."), both when embedding and when sending it to the model, so a chunk is never read out of context. **Relevant segment extraction** goes further: rather than fixed neighbours, it notices when **several nearby chunks** all score well, and returns the whole **continuous segment** they form, which is usually the section that genuinely answers the question.'),
        TABLE(
          ['Technique', 'What the model receives'],
          ['Plain chunk', 'The matched text only'],
          ['Contextual header', 'Title and section path, then the text'],
          ['Window', 'The chunk plus fixed neighbours'],
          ['Relevant segment', 'The full run of adjacent high-scoring chunks'],
        ),
      ],
      mc(
        'q3',
        'Chunks 11, 12 and 13 of one document all score highly for a question. What does relevant segment extraction do?',
        ['Return chunks 11 to 13 as one continuous passage, since together they are likely the section that answers the question', 'Adjacent strong hits are a signal that the relevant unit is larger than one chunk.'],
        [
          ['Return only chunk 12, as the middle one', 'That discards relevant neighbouring text.'],
          ['Return the three chunks in random order', 'Order matters: the passage should read as it does in the document.'],
          ['Discard all three as duplicates', 'They are different parts of a section, not duplicates.'],
        ],
      ),
      { goDeeper: [RSE] },
    ),
    piece(
      'Compression: keep only what answers the question',
      [
        P('**Contextual compression** cuts the retrieved text down to the parts that are relevant to **this** question. Three common ways, from cheapest to most thorough:'),
        TABLE(
          ['Method', 'How'],
          ['Sentence filtering', 'Score each sentence against the query with an embedding or a small model, and keep the best'],
          ['Extractive compression', 'Ask a small model to copy out only the sentences that bear on the question'],
          ['Abstractive compression', 'Ask a model to summarise the chunks with respect to the question'],
        ),
        NOTE('Prefer extractive over abstractive when the answer must be quotable and citable. A summary can introduce wording that is not in the source, which breaks faithfulness checks.'),
      ],
      mc(
        'q4',
        'Your RAG answers must quote the policy exactly, and be checkable against the source. Which compression method fits?',
        ['Extractive: keep the original sentences that matter, and drop the rest', 'The text stays verbatim, so quotes and citations remain valid.'],
        [
          ['Abstractive: summarise the chunks in new words', 'A rewrite can no longer be verified word for word against the source.'],
          ['No compression, ever', 'Compression is fine, as long as it preserves the original wording.'],
          ['Compress by deleting every second sentence', 'That is arbitrary and would lose the relevant ones.'],
        ],
      ),
      { goDeeper: [COMPRESS] },
    ),
    piece(
      'What compression buys you',
      [
        P('Compression pays off three ways: **lower cost** (fewer input tokens), **lower latency**, and often **better answers**, because the model is not distracted by irrelevant text. The risk is cutting the sentence that mattered, so measure answer quality, not only the token saving.'),
      ],
      predict(
        'q5',
        'Eight chunks of 500 tokens are compressed to 1,200 tokens in total, at $3 per million input tokens. What does this print for the tokens saved and the cost saved in dollars?',
        'before = 8 * 500\nafter = 1200\nsaved = before - after\nprint(saved, round(saved * 3 / 1_000_000, 6))',
        ['2800 0.0084', 'The context shrinks from 4,000 to 1,200 tokens, saving 2,800 tokens, which is $0.0084 per query. Across a million queries, that is $8,400.'],
        [
          ['1200 0.0036', 'That is the size after compression, not the saving.'],
          ['4000 0.012', 'That is the whole original context, not the difference.'],
          ['2800 0.0028', 'The rate is $3 per million, so 2,800 tokens cost 0.0084 dollars.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Order inside the context',
      [
        P('One more cheap trick. Models attend better to the **start and end** of a long prompt than to the middle. So if you send eight chunks, do not put the best one in position four. Common practice is to place the **strongest chunks first and last**, or simply to send **fewer, better** chunks. Always keep the citation ids attached to each chunk, so the answer can point at the right source whatever the order.'),
      ],
      mc(
        'q6',
        'You must send six chunks. Where should the two highest-ranked ones go?',
        ['At the beginning and the end of the context, because the middle of a long prompt gets the least attention', 'Position matters when the context is long.'],
        [
          ['Both exactly in the middle', 'That is the weakest position.'],
          ['Position does not matter at all', 'Models use the start and end of long contexts more reliably.'],
          ['Hidden inside the system prompt', 'Retrieved content belongs in the context, labelled and citable.'],
        ],
      ),
    ),
  ],
  summary: [
    'Retrieved context can be too thin (undefined references) or too fat (irrelevant text). Fix both: enrich, then compress.',
    'Enrichment adds neighbouring chunks, contextual headers, or the whole continuous segment of adjacent strong hits.',
    'Compression keeps only the query-relevant parts. Extractive compression preserves exact wording, so quotes stay checkable.',
    'Compression cuts cost and latency and often improves answers. Put the strongest chunks at the start and end of the context.',
  ],
  goDeeper: [WINDOW, COMPRESS, HEADERS, RSE],
})
