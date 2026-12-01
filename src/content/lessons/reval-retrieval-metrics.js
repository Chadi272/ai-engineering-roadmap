import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const RAGAS = { label: 'Es et al. 2023: RAGAS (PDF in your folder)', local: '04_Generative_AI/pdfs/Es_2023_RAGAS.pdf' }
const RAGAS_DOCS = { label: 'RAGAS documentation: retrieval metrics', url: 'https://docs.ragas.io/en/stable/' }
const RETRIEVAL = { label: 'RetrievalTutorials (repo in your folder)', local: '04_Generative_AI/repos/RetrievalTutorials' }

export default lesson({
  id: 'reval-retrieval-metrics',
  title: 'Retrieval metrics: precision, recall and MRR',
  module: 'genai',
  topic: 'rag-eval',
  minutes: 8,
  pieces: [
    piece(
      'What you need before you can measure',
      [
        P('To measure retrieval properly you need **labelled data**: a set of questions, and for each one the chunk or chunks that genuinely answer it. That labelling is work, but a set of **30 to 100** questions is enough to compare pipelines, and it pays for itself the first time it stops you shipping a regression.'),
        P('With labels in hand, every metric below is a few lines of arithmetic, and each answers a different question about the top-k results.'),
        TABLE(
          ['Metric', 'Question'],
          ['Recall@k', 'Did we find the answer at all, within k?'],
          ['Precision@k', 'How much of what we returned was useful?'],
          ['MRR', 'How high up was the first correct result?'],
          ['nDCG@k', 'Are the best results near the top, allowing for degrees of relevance?'],
        ),
      ],
      mc(
        'q1',
        'What do you need to compute retrieval metrics such as recall@k?',
        ['A set of questions each labelled with the chunks that genuinely answer it', 'Without ground truth there is nothing to compare the results against.'],
        [
          ['Only the questions, with no labels', 'Then you could not tell whether a returned chunk was correct.'],
          ['Only the answers the model produced', 'That measures generation, not retrieval.'],
          ['A larger embedding model', 'A model is what you are measuring, not what you measure with.'],
        ],
      ),
      { goDeeper: [RAGAS_DOCS, RETRIEVAL] },
    ),
    piece(
      'Recall@k: the one that matters most',
      [
        P('**Recall@k** is the share of relevant chunks that appear in the top k. In RAG it is the **most important retrieval metric**, because if the answer is not in the context, the generator cannot possibly produce it. Everything downstream (reranking, compression, prompting) can only work with what recall delivered.'),
        CODE('recall@k = (relevant chunks found in top k) / (total relevant chunks)'),
      ],
      predict(
        'q2',
        'Three chunks are relevant for a question: {4, 9, 12}. The top 5 results are [1, 4, 7, 12, 3]. What does this print for recall@5?',
        'relevant = {4, 9, 12}\ntop_k = [1, 4, 7, 12, 3]\nprint(round(len(relevant & set(top_k)) / len(relevant), 3))',
        ['0.667', 'Two of the three relevant chunks (4 and 12) are in the top 5, so recall@5 is 2 ÷ 3 = 0.667. Chunk 9 was missed.'],
        [
          ['0.4', 'That is precision@5: two useful chunks out of five returned.'],
          ['1.0', 'Chunk 9 is not among the top 5.'],
          ['2', 'Recall is a share, not a count.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Precision@k: how much noise',
      [
        P('**Precision@k** is the share of the returned chunks that are relevant. It matters because every irrelevant chunk costs **tokens** and can **distract** the model. Note the trade-off: raising k almost always raises recall and **lowers** precision. Reranking is how you get both, by retrieving many (recall) and keeping few good ones (precision).'),
        CODE('precision@k = (relevant chunks in top k) / k'),
      ],
      predict(
        'q3',
        'Using the same results, what does this print for precision@5?',
        'relevant = {4, 9, 12}\ntop_k = [1, 4, 7, 12, 3]\nprint(len(relevant & set(top_k)) / len(top_k))',
        ['0.4', 'Two of the five returned chunks are relevant, so 60% of the context is noise.'],
        [
          ['0.667', 'That is recall@5, which divides by the number of relevant chunks.'],
          ['1.0', 'Three of the five returned chunks are not relevant.'],
          ['0.2', 'Two chunks are relevant, not one.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'MRR: how high was the first hit?',
      [
        P('**Mean reciprocal rank** cares only about the **position of the first correct result**. For each question, score `1 / rank` of the first hit (and 0 if there is none), then average over the questions. It is the right metric when the user needs **one** good answer, and when position matters, as it does for models that attend most to the start of the context.'),
        TABLE(
          ['Rank of first hit', 'Reciprocal rank'],
          ['1', '1.0'],
          ['2', '0.5'],
          ['3', '0.333'],
          ['10', '0.1'],
          ['Not found', '0'],
        ),
      ],
      predict(
        'q4',
        'For four questions, the rank of the first correct chunk was 1, 3, not found, and 2. What does this print for the MRR?',
        'first_hits = [1, 3, None, 2]\nrr = [0 if r is None else 1 / r for r in first_hits]\nprint(round(sum(rr) / len(rr), 3))',
        ['0.458', 'The reciprocal ranks are 1, 0.333, 0 and 0.5, which average to 0.458.'],
        [
          ['0.611', 'That averages over three questions instead of four. The unanswered question counts as 0.'],
          ['1.833', 'That is the sum of the reciprocal ranks, before dividing by the number of questions.'],
          ['2.0', 'That is roughly the average rank, not the mean reciprocal rank.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Writing the reciprocal rank',
      [
        P('The whole metric rests on one expression: the reciprocal of the rank of the first relevant result.'),
      ],
      snippet(
        'q5',
        'Given a positive integer `rank` (the position of the first relevant result), write the expression for its reciprocal rank.',
        {
          placeholder: '1 ...',
          accept: ['1 / rank', '1.0 / rank'],
          hint: 'It is one divided by the rank.',
          near: [[/^rank\/1$/, 'That is the rank itself. The reciprocal is 1 divided by the rank.'], [/^1\/\/rank$/, 'Integer division would give 0 for any rank above 1. Use true division.']],
          correct: 'Yes. Rank 1 gives 1.0, rank 4 gives 0.25, so the metric rewards putting the answer at the very top.',
          wrong: 'Not quite. The reciprocal rank is 1 / rank.',
          verify: [{ py: 'rank = 4\nprint(1 / rank)', expect: '0.25' }],
        },
      ),
    ),
    piece(
      'nDCG: when relevance has degrees',
      [
        P('Sometimes chunks are not simply relevant or not: one answers the question completely, another mentions it in passing. **nDCG@k** (normalised discounted cumulative gain) handles this. Each result contributes its **relevance grade**, **discounted** by how far down the list it sits, and the total is divided by the best possible arrangement, so the score lands between 0 and 1.'),
        CODE('DCG = sum over positions of  gain / log2(position + 1)\nnDCG = DCG / DCG of the ideal ordering'),
        NOTE('Use nDCG when you have graded labels and ordering matters. Use recall@k when you mostly need to know whether the answer made it into the context at all, which is the common case in RAG.'),
      ],
      predict(
        'q6',
        'Two results have gains 3 and 2. What does this print for the DCG, and for the DCG of the ideal order (gains 3 then 2)?',
        'import math\ndcg = lambda gains: sum(g / math.log2(i + 1) for i, g in enumerate(gains, start=1))\nprint(round(dcg([2, 3]), 3), round(dcg([3, 2]), 3))',
        ['3.893 4.262', 'Putting the better result second gives 3.893, while the ideal order gives 4.262, so nDCG would be 3.893 ÷ 4.262 ≈ 0.913.'],
        [
          ['4.262 3.893', 'The values are swapped: the ideal order has the larger gain first.'],
          ['5.0 5.0', 'The discount by position means the order changes the total.'],
          ['3.893 3.893', 'The two orderings give different totals, which is the point of the metric.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Using these in practice',
      [
        P('A workflow that works: pick **recall@k** for your candidate stage and **precision or nDCG** after reranking, record both for every pipeline change, and treat a drop as a bug. Keep the labelled set in version control next to the code, and add every question that a user reports as failing, which is how the set stays relevant.'),
        TABLE(
          ['Stage', 'Watch', 'If it is low'],
          ['First-stage retrieval', 'recall@50', 'Fix chunking, the embedding model, the query, or add keyword search'],
          ['After reranking', 'recall@5 and precision@5', 'Change the reranker, or the number kept'],
          ['Ordering within the context', 'MRR or nDCG', 'Reorder the chunks, or rerank more carefully'],
        ),
      ],
      mc(
        'q7',
        'Recall@50 is 0.95 but recall@5 after reranking is 0.55. Where is the problem?',
        ['The reranker: the answer is almost always among the candidates, but it is not being promoted into the top 5', 'A large gap between the two stages points at the ordering step.'],
        [
          ['First-stage retrieval, which should return more candidates', 'At 0.95, the first stage is doing its job well.'],
          ['The embedding model, which must be replaced', 'Retrieval recall is already high.'],
          ['The language model\'s temperature', 'That has no effect on retrieval metrics.'],
        ],
      ),
    ),
  ],
  summary: [
    'Retrieval metrics need a labelled set of questions with their answering chunks. Thirty to a hundred questions is enough to compare pipelines.',
    'Recall@k (found within k, divided by all relevant) is the key RAG metric, because the generator can only use what was retrieved.',
    'Precision@k measures noise, and rises as recall falls. MRR uses 1 / rank of the first hit, and nDCG handles graded relevance with a position discount.',
    'Track recall at the candidate stage and precision or nDCG after reranking, and compare the two to locate a problem.',
  ],
  goDeeper: [RAGAS, RAGAS_DOCS, RETRIEVAL],
})
