import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const RERANK = { label: 'RAG_Techniques: reranking (notebook in your folder)', local: '04_Generative_AI/repos/RAG_Techniques/all_rag_techniques/reranking.ipynb' }
const SURVEY = { label: 'Gao et al. 2023: RAG survey (PDF in your folder)', local: '04_Generative_AI/pdfs/Gao_2023_RAG_Survey.pdf' }
const SBERT_CE = { label: 'Sentence Transformers: cross-encoders', url: 'https://www.sbert.net/examples/cross_encoder/applications/README.html' }

export default lesson({
  id: 'rag-retrieval-rerank',
  title: 'Retrieval and reranking',
  module: 'genai',
  topic: 'rag-architecture',
  minutes: 7,
  pieces: [
    piece(
      'The recall versus precision problem in retrieval',
      [
        P('First-stage vector search is **fast but rough**. It is good at pulling a candidate set that contains the right passage somewhere, but its **ordering** is not reliable: the best chunk may sit at rank 7, and the top 3 may be near-misses. If you only pass 3 chunks to the model, you lose the answer. If you pass 20, you drown the model in noise, and pay for tokens.'),
        P('The standard answer is **two stages**: retrieve **many** candidates cheaply (high recall), then **rerank** them with a slower, smarter model, and keep only the best few (high precision).'),
        FLOW(['Vector search: top 50 candidates, fast'], ['Reranker: score each carefully'], ['Keep the top 5'], ['Send to the language model']),
      ],
      mc(
        'q1',
        'Why retrieve 50 candidates and then keep only 5 after reranking?',
        ['The cheap first stage makes sure that the right passage is somewhere in the 50, and the more accurate reranker then puts it at the top, so the model gets a short, precise context', 'It combines high recall with high precision.'],
        [
          ['Because the reranker cannot handle fewer than 50 candidates', 'It works on any number of candidates.'],
          ['Because 5 is the maximum a database can return', 'There is no such limit.'],
          ['To make the answer slower on purpose', 'Speed is a cost to manage, not a goal.'],
        ],
      ),
      { goDeeper: [RERANK, SURVEY] },
    ),
    piece(
      'Bi-encoders and cross-encoders',
      [
        P('Embedding search uses a **bi-encoder**: the question and each chunk are encoded **separately**, so chunk vectors can be computed in advance and compared with one fast operation. A **cross-encoder** reads the **question and a chunk together** in one pass, and outputs a single relevance score. Because it sees both texts, with full attention between them, it is **more accurate**, but it must run once for **every** pair, so it is far too slow for a whole corpus.'),
        TABLE(
          ['', 'Bi-encoder (embeddings)', 'Cross-encoder (reranker)'],
          ['Reads', 'Each text alone', 'Question and chunk together'],
          ['Precompute chunk vectors?', 'Yes', 'No'],
          ['Accuracy', 'Good', 'Higher'],
          ['Speed', 'Very fast', 'Slow, one pass per pair'],
          ['Used for', 'Finding candidates', 'Reordering a short list'],
        ),
      ],
      mc(
        'q2',
        'Why is a cross-encoder used only on a short candidate list, not on the whole document collection?',
        ['It must run a full model pass for every question-and-chunk pair, which is too slow to do for millions of chunks', 'Its accuracy comes at the price of speed, so it is reserved for a small shortlist.'],
        [
          ['It cannot read text', 'It reads the question and chunk together.'],
          ['It produces vectors that cannot be compared', 'It outputs a relevance score, not a vector.'],
          ['It only works on images', 'Text rerankers are standard.'],
        ],
      ),
    ),
    piece(
      'Reranking in code',
      [
        P('A reranker takes the question and the candidate texts, and returns a score per candidate. You then sort by that score and keep the top few.'),
        CODE('pairs = [(question, chunk.text) for chunk in candidates]\nscores = reranker.predict(pairs)\nranked = [c for _, c in sorted(zip(scores, candidates), key=lambda x: -x[0])]\ntop = ranked[:5]'),
      ],
      predict(
        'q3',
        'Candidates were returned in vector order (a, b, c, d). A reranker gave them the scores below. What does this print for the top 2 after reranking?',
        'candidates = ["a", "b", "c", "d"]\nscores = [0.20, 0.35, 0.91, 0.64]\nranked = [c for _, c in sorted(zip(scores, candidates), reverse=True)]\nprint(ranked[:2])',
        ["['c', 'd']", 'Sorted by score, the order is c (0.91), d (0.64), b (0.35), a (0.20). The chunk that was third in the vector order is now first.'],
        [
          ["['a', 'b']", 'That is the original vector order. The reranker changed it.'],
          ["['b', 'c']", 'The scores put c first and d second.'],
          ["['d', 'c']", 'The highest score (c, 0.91) comes first.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Rerankers: models and LLMs',
      [
        P('You can rerank with a **dedicated cross-encoder model** (open models, or hosted rerank APIs), or by asking an **LLM** to score or sort passages. Dedicated models are faster and cheaper per pair. LLM reranking is flexible (you can state custom criteria) but slower and costlier, and may be inconsistent. Either way, give the reranker only what it needs, and cap the candidate list to control latency.'),
        TABLE(
          ['Reranker', 'Strength', 'Watch out for'],
          ['Cross-encoder model', 'Fast, consistent, cheap', 'Fixed notion of relevance'],
          ['Hosted rerank API', 'No hosting work', 'Cost and data leaving your system'],
          ['LLM as a reranker', 'Custom criteria and reasoning', 'Slow, costly, can vary run to run'],
        ),
      ],
      mc(
        'q4',
        'You rerank 100 candidates on every query and latency has become too high. What is a sensible first change?',
        ['Reduce the number of candidates sent to the reranker (for example to 30), and measure whether quality holds', 'Reranking cost grows with the candidate count.'],
        [
          ['Increase the candidates to 1,000 for better recall', 'That would make the delay worse.'],
          ['Remove the vector search stage', 'The first stage is what keeps the reranker\'s workload small.'],
          ['Rerank after sending the answer', 'Reranking must happen before the model answers.'],
        ],
      ),
    ),
    piece(
      'How many to retrieve, how many to keep',
      [
        P('The numbers (often called `k`) are tuning knobs, and the right values depend on your data. A reasonable start is to retrieve **20 to 100** candidates, and keep **3 to 10** after reranking. Measure **recall@k** on the candidate stage (is the answer inside the candidates?) and **precision or answer quality** on the final stage. If recall of the candidate set is low, reranking cannot help: it only reorders what retrieval found.'),
        NOTE('Reranking can only improve the order. If the right chunk is not among the candidates, increase the number of candidates, or fix chunking and query handling first.'),
      ],
      predict(
        'q5',
        'On 4 test questions, the rank of the correct chunk in the first-stage results is [2, 18, 55, 4]. What does this print for the recall of a candidate set of size 20?',
        'ranks = [2, 18, 55, 4]\nk = 20\nprint(sum(r <= k for r in ranks) / len(ranks))',
        ['0.75', 'Three of the four questions have the correct chunk within the top 20. The one at rank 55 is lost, and no reranker can recover it.'],
        [
          ['1.0', 'The chunk at rank 55 is outside the top 20.'],
          ['0.5', 'Ranks 2, 18 and 4 are all within 20.'],
          ['0.25', 'Only one question is outside the candidate set.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Where reranking pays off',
      [
        P('Reranking helps most when queries are **ambiguous or subtle**, the corpus has **many similar passages**, and the model\'s context is **limited or expensive**. It helps less when the corpus is small and distinct. Always compare with and without it on your evaluation set, and include the latency and cost, not just accuracy.'),
      ],
      mc(
        'q6',
        'A reranker raises answer accuracy by 2 points, but adds 400 ms to every query, in a chat product where speed matters. What should you do?',
        ['Weigh the gain against the cost on your own metrics, and decide whether 2 points justify 400 ms, or whether a lighter reranker or fewer candidates fits better', 'Quality, latency and cost have to be balanced, not maximised separately.'],
        [
          ['Always keep it, since any accuracy gain is worth any delay', 'Delay has a real cost for users.'],
          ['Always remove it, since speed is the only thing that matters', 'Accuracy matters too.'],
          ['Ask the reranker whether it is worth it', 'This is a product decision, based on measurements.'],
        ],
      ),
    ),
  ],
  summary: [
    'Two-stage retrieval: a fast first stage gets many candidates (recall), and a reranker picks the best few (precision).',
    'Bi-encoders embed texts separately, which is fast and precomputable. Cross-encoders read the question and chunk together, which is more accurate but slow.',
    'Retrieve roughly 20-100 candidates, keep 3-10. Reranking only reorders, so if the answer is not among the candidates, it cannot help.',
    'Rerank with a cross-encoder model, a hosted API, or an LLM, and weigh gains against added latency and cost.',
  ],
  goDeeper: [RERANK, SURVEY, SBERT_CE],
})
