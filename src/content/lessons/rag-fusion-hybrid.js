import { CODE, FLOW, NOTE, P, TABLE, fixbug, lesson, mc, piece, predict } from '../kit.js'

const FUSION = { label: 'RAG_Techniques: fusion retrieval (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/fusion_retrieval.ipynb' }
const DARTBOARD = { label: 'RAG_Techniques: dartboard retrieval, relevance and diversity (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/dartboard.ipynb' }
const AZURE = { label: 'Azure AI Search documentation: hybrid search and RRF', url: 'https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking' }

export default lesson({
  id: 'rag-fusion-hybrid',
  title: 'Fusion and hybrid retrieval',
  module: 'genai',
  topic: 'rag-architecture',
  minutes: 7,
  pieces: [
    piece(
      'Many retrievers, one ranking',
      [
        P('You have met the pieces separately: vector search finds meaning, keyword search (BM25) finds exact terms, and query transformation can produce several queries. **Fusion** is the step that turns **many ranked lists into one**. It is the backbone of serious retrieval pipelines, because no single retriever is best for every query.'),
        FLOW(['Vector search list'], ['Keyword search list'], ['Lists from extra queries'], ['Fuse into one ranking'], ['Rerank the top candidates']),
      ],
      mc(
        'q1',
        'What problem does fusion solve?',
        ['Several retrievers each return their own ranked list, and fusion combines them into a single ordering', 'Without fusion you would have to pick one list and discard the others.'],
        [
          ['It makes the embedding model more accurate', 'Fusion happens after retrieval, and does not change the model.'],
          ['It removes the need for chunking', 'Chunks are still what gets retrieved.'],
          ['It compresses the chunks', 'Compression is a separate step.'],
        ],
      ),
      { goDeeper: [FUSION, AZURE] },
    ),
    piece(
      'Why you cannot just add the scores',
      [
        P('A BM25 score might be 11.4, and a cosine similarity 0.81. They are on **different scales**, with different distributions, and neither has a fixed maximum. Adding them lets whichever has the larger numbers dominate. Two honest ways out: **normalise** each list\'s scores to a common range first, or ignore the scores and use only the **ranks**.'),
        TABLE(
          ['Method', 'Uses', 'Fragile when'],
          ['Weighted sum after normalisation', 'Scores', 'Score distributions shift between queries'],
          ['Reciprocal rank fusion (RRF)', 'Ranks only', 'A list is long and mostly irrelevant'],
        ),
      ],
      predict(
        'q2',
        'This normalises each list to the range 0 to 1 before combining. What does this print for the normalised keyword scores?',
        'scores = [11.4, 8.0, 2.0]\nlo, hi = min(scores), max(scores)\nprint([round((s - lo) / (hi - lo), 3) for s in scores])',
        ['[1.0, 0.638, 0.0]', 'The highest score maps to 1, the lowest to 0, and 8.0 sits 63.8% of the way up the range.'],
        [
          ['[11.4, 8.0, 2.0]', 'These are the raw scores, before normalisation.'],
          ['[0.0, 0.362, 1.0]', 'The order is inverted. The largest score should map to 1.'],
          ['[0.5, 0.3, 0.2]', 'Min-max normalisation always puts the extremes at 1 and 0.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'RRF: the practical default',
      [
        P('**Reciprocal rank fusion** gives each document `1 / (k + rank)` from every list it appears in, with `k` usually 60, and adds the contributions. It needs no tuning, no normalisation, and no comparable scores. A document that appears reasonably high in **several** lists beats one that is top of a single list, which is usually what you want.'),
        CODE('def rrf(lists, k=60):\n    scores = {}\n    for lst in lists:\n        for rank, doc in enumerate(lst, start=1):\n            scores[doc] = scores.get(doc, 0) + 1 / (k + rank)\n    return sorted(scores, key=scores.get, reverse=True)'),
      ],
      predict(
        'q3',
        'Two lists are fused with RRF (k = 60). What does this print for the top document?',
        'def rrf(lists, k=60):\n    scores = {}\n    for lst in lists:\n        for rank, doc in enumerate(lst, start=1):\n            scores[doc] = scores.get(doc, 0) + 1 / (k + rank)\n    return sorted(scores, key=scores.get, reverse=True)\n\nvector = ["a", "b", "c"]\nkeyword = ["b", "d", "a"]\nprint(rrf([vector, keyword])[0])',
        ['b', 'Document b scores 1/62 + 1/61 = 0.0325, while a scores 1/61 + 1/63 = 0.0323. Appearing second and first beats first and third, so b wins narrowly.'],
        [
          ['a', 'a is first in the vector list, but only third in the keyword list, which gives it slightly less in total.'],
          ['c', 'c appears in only one list, at rank 3.'],
          ['d', 'd appears in only one list, at rank 2.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Weights, when you know something',
      [
        P('If you know your users\' queries lean one way, give the retrievers **weights**: for example 0.7 for vector and 0.3 for keyword in a corpus of flowing prose, or the other way round for a corpus of part numbers and error codes. Weighted fusion needs normalised scores (or weighted RRF contributions), and the weights must be **tuned on your evaluation set**, not guessed once and forgotten.'),
        NOTE('Start with plain RRF. Add weights only when your evaluation set shows that one retriever is consistently better for your queries.'),
      ],
      fixbug(
        'q4',
        'This hybrid search ranks almost identically to keyword search alone, ignoring the vector results. Find the line, then pick the fix.',
        [
          [0, 'vec = vector_search(query)      # cosine scores, 0 to 1'],
          [0, 'kw = keyword_search(query)      # BM25 scores, 0 to 30'],
          [0, 'combined = {d: vec.get(d, 0) + kw.get(d, 0) for d in set(vec) | set(kw)}'],
          [0, 'top = sorted(combined, key=combined.get, reverse=True)[:5]'],
        ],
        3,
        'combined = rrf([rank_order(vec), rank_order(kw)])',
        [
          ['combined = {d: vec.get(d, 0) * kw.get(d, 0) for d in set(vec) | set(kw)}', 'Multiplying makes it worse: any document missing from one list scores zero, so only documents in both survive.'],
          ['combined = {d: kw.get(d, 0) for d in set(kw)}', 'That drops the vector results entirely, which is the symptom, not the cure.'],
          ['top = sorted(combined, key=combined.get)[:5]', 'That reverses the order, returning the worst matches first.'],
        ],
        {
          lineWhy: { 1: 'The vector search itself is fine.', 2: 'The keyword search is fine. The scales differ, which is the next line\'s problem to handle.', 4: 'Sorting by the combined score is right, once the score is computed fairly.' },
          correct: 'Cosine scores reach 1 while BM25 scores reach 30, so a raw sum is dominated by BM25. RRF uses only the ranks, so neither scale can swamp the other. Normalising both lists first would also work.',
          verify: [{ py: 'def rrf(lists, k=60):\n    scores = {}\n    for lst in lists:\n        for rank, doc in enumerate(lst, start=1):\n            scores[doc] = scores.get(doc, 0) + 1 / (k + rank)\n    return sorted(scores, key=scores.get, reverse=True)\nprint(rrf([["a", "b"], ["b", "a"]])[0] in {"a", "b"})', expect: 'True' }],
        },
      ),
    ),
    piece(
      'Diversity: do not return five copies',
      [
        P('Fusion can still hand the model **five near-identical chunks**, especially with overlapping chunks or duplicated documents. That wastes context and hides other relevant material. Two remedies: **deduplicate** by content hash or high mutual similarity, and select for **relevance plus diversity**. Maximal marginal relevance (MMR) and the dartboard method both pick each next chunk by balancing "close to the query" against "different from what I already picked".'),
        TABLE(
          ['Selection', 'Picks'],
          ['Pure relevance', 'The 5 highest scores, which may be 5 versions of one passage'],
          ['Relevance and diversity', 'The best passage, then the best that adds something new, and so on'],
        ),
      ],
      mc(
        'q5',
        'Your top 5 chunks are three overlapping copies of one paragraph plus two others. What does this cost you?',
        ['Context budget is spent on repeated text, and genuinely different relevant passages are pushed out of the top 5', 'Diversity-aware selection would free those slots.'],
        [
          ['Nothing: repetition helps the model remember', 'Repetition does not add information, and crowds out other material.'],
          ['The embedding model becomes less accurate', 'The model is unaffected by what you select.'],
          ['The chunks become longer', 'Their length does not change.'],
        ],
      ),
      { goDeeper: [DARTBOARD] },
    ),
    piece(
      'The shape of a mature pipeline',
      [
        P('Putting this topic together, a well-built retrieval stage usually looks like this. Each step is optional, and each should be justified by measurements.'),
        FLOW(['Rewrite / expand the query'], ['Vector + keyword search, with filters'], ['Fuse with RRF'], ['Deduplicate and diversify'], ['Rerank with a cross-encoder'], ['Top 3-8 chunks to the model']),
        P('Build it in that order, and keep the previous version running so you can compare. Most of the quality in a RAG system is won here, before the language model is involved at all.'),
      ],
      mc(
        'q6',
        'In a mature pipeline, where does fusion sit relative to reranking?',
        ['Fusion merges the retrievers\' lists into one candidate set, and the reranker then orders that set precisely', 'Fusion builds the shortlist, and the reranker refines it.'],
        [
          ['Reranking first, then fusion of the reranked lists', 'Reranking every retriever\'s list separately would cost far more for no gain.'],
          ['Fusion replaces reranking entirely', 'Fusion uses ranks and scores, not a model that reads the question with each chunk.'],
          ['They are the same operation', 'Fusion combines lists. Reranking scores question-and-chunk pairs with a model.'],
        ],
      ),
    ),
  ],
  summary: [
    'Fusion merges several ranked lists (vector, keyword, extra queries) into one candidate set.',
    'Scores from different retrievers are not comparable, so normalise them or use ranks only.',
    'RRF adds 1 / (k + rank) across lists, needs no tuning, and rewards documents that several retrievers agree on.',
    'Deduplicate and select for diversity, then rerank. Most RAG quality is won in the retrieval stage.',
  ],
  goDeeper: [FUSION, DARTBOARD, AZURE],
})
