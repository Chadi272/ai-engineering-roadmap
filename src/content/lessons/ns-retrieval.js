import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict, snippet } from '../kit.js'

const CPC = { label: 'Oord et al. 2018: Contrastive Predictive Coding (PDF in your folder)', local: '02_Machine_Learning/pdfs/Oord_2018_CPC_InfoNCE.pdf' }
const ROBINSON = { label: 'Robinson et al. 2020: Hard Negative Samples (PDF in your folder)', local: '02_Machine_Learning/pdfs/Robinson_2020_Hard_Negative_Samples.pdf' }

export default lesson({
  id: 'ns-retrieval',
  title: 'Negatives in embedding and retrieval training',
  module: 'ml',
  topic: 'negative-sampling',
  minutes: 7,
  pieces: [
    piece(
      'From word vectors to search',
      [
        P('The ideas from this topic are exactly how the **embedding models behind search and RAG** are trained. A retrieval model learns two things at once: to place a **query** near the **documents that answer it**, and **far from documents that do not**. Training data are pairs of (query, relevant passage), and the negatives are other passages.'),
        FLOW(['Query'], ['Embedding model'], ['Query vector'], ['Compare with passage vectors'], ['Relevant passage close, others far']),
      ],
      mc(
        'q1',
        'What does a retrieval embedding model learn to do?',
        ['Map a query close to the passages that answer it, and away from passages that do not', 'This is what makes nearest-neighbour search return relevant passages.'],
        [
          ['Translate every query into English', 'Embedding models place text in a vector space. They do not translate.'],
          ['Count how many words a passage has', 'Length is not what the model optimises.'],
          ['Sort passages alphabetically', 'The goal is semantic closeness, not alphabetical order.'],
        ],
      ),
      { goDeeper: [CPC] },
    ),
    piece(
      'In-batch negatives at scale',
      [
        P('With the InfoNCE loss, each query in a batch uses every other query\'s passage as a negative. A batch of 512 pairs gives each query 511 negatives, without any extra labelling. Training embedding models on large batches is therefore standard.'),
      ],
      predict(
        'q2',
        'A batch has 512 (query, passage) pairs. How many scored pairs are there in the batch in total (each query against every passage)? What does this print?',
        'batch = 512\nprint(batch * batch)',
        ['262144', 'Each of the 512 queries is scored against all 512 passages, which gives 512 × 512 = 262,144 scores, of which only 512 are positives. The rest are free negatives.'],
        [
          ['512', 'That is only the number of positive pairs.'],
          ['1024', 'Each query is scored against every passage, not just two.'],
          ['511', 'That is the number of negatives for one query. The question counts all scored pairs.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Mining hard negatives',
      [
        P('Random in-batch negatives are mostly easy. To teach a retriever the fine differences that matter in real search, teams add **hard negatives**: passages that look relevant to the query but are not. They are typically **mined** by running a first-stage retriever (such as keyword search, or an earlier model) and taking highly ranked results that are not marked relevant.'),
        TABLE(
          ['Source of negatives', 'Difficulty', 'Cost'],
          ['Random in-batch', 'Mostly easy', 'Free'],
          ['Top results from keyword search (minus the answers)', 'Hard', 'One search per query, done once'],
          ['Top results from the previous model', 'Very hard', 'More expensive, and more false negatives'],
        ),
      ],
      mc(
        'q3',
        'A retriever trained only on random negatives keeps ranking passages that are about the right topic but do not answer the question. What would help most?',
        ['Add hard negatives: on-topic passages that do not answer the question', 'The model has only learned to tell topics apart. Hard negatives teach it to tell answers from near-misses.'],
        [
          ['Use an even larger set of random negatives', 'More random negatives are still mostly easy, so the model still does not learn the fine distinction.'],
          ['Remove all negatives', 'Without negatives the model would collapse.'],
          ['Make the passages shorter', 'Length is not the cause. The training signal is.'],
        ],
      ),
    ),
    piece(
      'The false-negative problem in retrieval',
      [
        P('When you mine hard negatives from top search results, some of them may **genuinely answer the query**, since datasets rarely label every relevant passage. Training on them as negatives actively teaches the model that a correct answer is wrong. Typical defences: **filter** negatives that score too close to the positive, check a sample by hand or with a stronger model, and **deduplicate** the data.'),
        NOTE('This is the same trade-off as the β setting in the previous lesson: harder negatives help, but are more likely to be mislabelled.'),
      ],
      mc(
        'q4',
        'Your mined hard negatives include a passage that fully answers the query, but was never labelled as relevant. What happens if you train on it as a negative?',
        ['The model is taught to push a correct answer away from its query, which hurts retrieval quality', 'A mislabelled negative sends a wrong training signal, which is why mined negatives need filtering.'],
        [
          ['Nothing: the model ignores it', 'The loss treats it like any other negative, so it influences training.'],
          ['The model becomes better at recognising correct answers', 'It learns the opposite for that passage.'],
          ['The passage is automatically relabelled as positive', 'Models do not fix labels for you.'],
        ],
      ),
    ),
    piece(
      'Evaluating with recall at k',
      [
        P('A retriever is judged by whether the right passage appears among its **top k** results. **Recall@k** is the share of queries whose relevant passage is in the top `k`. For RAG, this matters directly: if the answer is not retrieved, the language model cannot use it.'),
      ],
      predict(
        'q5',
        'For five queries, the rank of the correct passage in the results is [1, 3, 12, 2, 40]. What does this print for recall@5?',
        'ranks = [1, 3, 12, 2, 40]\nk = 5\nprint(sum(1 for r in ranks if r <= k) / len(ranks))',
        ['0.6', 'The correct passage is in the top 5 for three of the five queries (ranks 1, 3 and 2), so recall@5 is 3 ÷ 5 = 0.6.'],
        [
          ['0.2', 'Only one of the five has rank 1. Recall@5 counts every query whose answer is in the top 5.'],
          ['1.0', 'Two queries have the correct passage at rank 12 and 40, outside the top 5.'],
          ['5', 'Recall is a share between 0 and 1, not a count.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Tuning embeddings on your own data',
      [
        P('General embedding models work well, but a company\'s vocabulary, products and question styles are special. **Fine-tuning** an embedding model on your own (query, passage) pairs, with good negatives, can lift retrieval quality noticeably. If you lack real queries, you can generate synthetic ones with a language model. You will see these choices again in the RAG and fine-tuning lessons.'),
        CODE('# conceptual outline\nfor batch in pairs:\n    q = model.encode(batch.queries)\n    p = model.encode(batch.passages + batch.hard_negatives)\n    loss = info_nce(q, p)'),
      ],
      mc(
        'q6',
        'A legal firm\'s RAG system retrieves poorly because general embeddings do not understand its terminology. What is a sound way to improve retrieval?',
        ['Fine-tune an embedding model on pairs of the firm\'s own questions and the passages that answer them, with hard negatives', 'Training on in-domain pairs teaches the model the firm\'s language, and hard negatives teach it the fine distinctions.'],
        [
          ['Use a shorter chunk size and change nothing else', 'Chunking may help, but cannot teach the embedding model new terminology.'],
          ['Use random vectors instead of embeddings', 'Random vectors carry no meaning, so search would be random.'],
          ['Make the language model larger', 'The retrieval step fails before the language model sees anything.'],
        ],
      ),
    ),
  ],
  summary: [
    'Retrieval embedding models are trained so that queries sit close to relevant passages and far from the rest.',
    'In-batch negatives are free: a batch of B pairs gives B − 1 negatives per query, so large batches are standard.',
    'Mined hard negatives (on-topic, non-answers) teach fine distinctions, but risk false negatives that must be filtered.',
    'Judge a retriever by recall@k, and consider fine-tuning an embedding model on your own query–passage pairs.',
  ],
  goDeeper: [CPC, ROBINSON],
})
