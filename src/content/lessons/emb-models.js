import { CODE, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const MTEB = { label: 'MTEB: Massive Text Embedding Benchmark (leaderboard)', url: 'https://huggingface.co/spaces/mteb/leaderboard' }
const SBERT = { label: 'Sentence Transformers: pretrained models', url: 'https://www.sbert.net/docs/sentence_transformer/pretrained_models.html' }
const CHROMA = { label: 'Chroma research: evaluating chunking and retrieval', url: 'https://www.trychroma.com/research/evaluating-chunking' }

export default lesson({
  id: 'emb-models',
  title: 'Choosing an embedding model',
  module: 'genai',
  topic: 'embeddings-vectordb',
  minutes: 6,
  pieces: [
    piece(
      'What to compare',
      [
        P('There are many embedding models, from small open ones you run yourself to large hosted APIs. Compare them on these points, from most to least important for a typical project:'),
        TABLE(
          ['Factor', 'Question'],
          ['Quality on your data', 'Does it retrieve the right passages for your real questions?'],
          ['Languages', 'Does it cover the languages of your users and documents?'],
          ['Maximum input length', 'How many tokens can one chunk hold?'],
          ['Dimensions', 'How big are the vectors (memory, speed, cost)?'],
          ['Cost and latency', 'Price per million tokens, or hardware cost and speed'],
          ['Hosting and privacy', 'Can data leave your environment? Open weights or API only?'],
        ),
        NOTE('Hosted models change over time, and old ones get retired. Check the provider\'s current documentation and deprecation notices before you commit.'),
      ],
      mc(
        'q1',
        'Which factor should weigh most when choosing an embedding model for a company search tool?',
        ['How well it retrieves the right passages for the company\'s own real questions', 'Quality on your own data is what users will experience.'],
        [
          ['How impressive the model\'s name sounds', 'Names do not predict quality on your data.'],
          ['Which one has the most dimensions, always', 'More dimensions help sometimes, but cost memory and do not guarantee better retrieval.'],
          ['Which one was released most recently', 'Newer is not automatically better for your task.'],
        ],
      ),
      { goDeeper: [MTEB, SBERT] },
    ),
    piece(
      'Benchmarks: a starting point, not the answer',
      [
        P('**MTEB** (Massive Text Embedding Benchmark) ranks models over many tasks, such as retrieval, clustering and classification. It is a good way to build a shortlist. But a model that tops the leaderboard may not be the best for your domain, your language, or your document style, and models can be tuned toward public benchmarks. Always confirm with a test on **your own data**.'),
      ],
      mc(
        'q2',
        'A model ranks first on a public benchmark. What is the right next step?',
        ['Add it to a shortlist, and test it against alternatives on a sample of your own documents and questions', 'Public scores guide a shortlist, but your own data decides.'],
        [
          ['Deploy it at once, because the benchmark proves it is best for you', 'The benchmark data may differ greatly from yours.'],
          ['Ignore benchmarks entirely', 'They are a useful way to find candidates.'],
          ['Pick the model with the shortest name', 'Names are irrelevant.'],
        ],
      ),
    ),
    piece(
      'Measure retrieval on your own data',
      [
        P('Build a small evaluation set: **20 to 100 real questions**, each with the passage (or passages) that should be found. Embed your chunks with each candidate model, run the questions, and compute **recall@k**: the share of questions where the right passage appears in the top k.'),
      ],
      predict(
        'q3',
        'Two models were tested on the same 5 questions. The rank of the correct passage for each question is shown. What does this print for recall@3 of each model?',
        'model_a = [1, 2, 5, 1, 9]\nmodel_b = [1, 1, 2, 3, 1]\nrecall = lambda ranks, k: sum(r <= k for r in ranks) / len(ranks)\nprint(recall(model_a, 3), recall(model_b, 3))',
        ['0.6 1.0', 'Model A finds the answer in the top 3 for 3 of 5 questions (0.6). Model B does so for all 5 (1.0), so B is clearly better on this test.'],
        [
          ['1.0 0.6', 'The results are swapped. Model B has all ranks at 3 or better.'],
          ['0.4 0.8', 'Count carefully. Model A has three ranks at 3 or better: 1, 2 and 1.'],
          ['0.6 0.6', 'Model B\'s ranks are all within the top 3.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'Dimensions, cost and shortened vectors',
      [
        P('Vector size is a trade-off. A 3,072-dimensional vector uses four times the memory of a 768-dimensional one, and searches more slowly. Some models are trained with **Matryoshka representation learning**, which packs the most important information into the **first** dimensions, so you can **truncate** the vector (for example from 1,024 to 256 dimensions) and keep most of the quality. This only works for models that support it, so read the model card.'),
        CODE('short = vector[:256]\nshort = short / np.linalg.norm(short)   # re-normalise after truncating'),
      ],
      mc(
        'q4',
        'Why can you cut a Matryoshka-trained embedding down to its first 256 dimensions, while doing the same to an ordinary embedding would damage it?',
        ['Matryoshka training places the most important information in the leading dimensions, so a prefix is still a good embedding', 'Ordinary embeddings spread information across all dimensions, so truncating loses some of it unpredictably.'],
        [
          ['Truncation is always safe for every model', 'It is only safe for models trained to support it.'],
          ['The last dimensions are always zero', 'They carry real information in ordinary models.'],
          ['Matryoshka vectors are stored as images', 'They are ordinary vectors with a special training objective.'],
        ],
      ),
    ),
    piece(
      'Practical details that bite',
      [
        P('Small details cause large quality drops:'),
        TABLE(
          ['Detail', 'Why it matters'],
          ['Query and document prefixes', 'Some models expect "query: ..." and "passage: ..." instructions, and perform worse without them'],
          ['Input length limit', 'Text beyond the limit is silently cut off, so long chunks lose their ends'],
          ['Normalisation', 'Must match the database\'s metric'],
          ['Language mix', 'A mostly-English model may handle other languages poorly'],
          ['Model version', 'Pin it, or results change when the provider updates the model'],
        ),
      ],
      mc(
        'q5',
        'Your chunks average 900 tokens, and the embedding model accepts up to 512 tokens. What is the likely effect?',
        ['The model sees only the first 512 tokens of each chunk, so the end of every chunk is invisible to search', 'Inputs beyond the maximum length are truncated, so choose chunk sizes that fit.'],
        [
          ['The model automatically summarises the long chunk', 'It truncates. It does not summarise.'],
          ['Nothing: all 900 tokens are used', 'The limit is a hard cut-off.'],
          ['The vectors become longer', 'The dimensions are fixed by the model.'],
        ],
      ),
    ),
    piece(
      'Switching models is expensive',
      [
        P('Because document vectors and query vectors must come from the same model, **changing the model means re-embedding your whole collection**. For millions of chunks, that costs time and money, and the old and new indexes should not be mixed. Plan for it: store the model name and version with each vector, build the new index **next to** the old one, test it, and then switch over. Starting with a good evaluation set makes this decision cheap to repeat.'),
      ],
      mc(
        'q6',
        'You want to try a better embedding model on a live system with millions of documents. What is the safest approach?',
        ['Build a second index with the new model beside the old one, evaluate it on your test questions, and switch only when it wins', 'It lets you compare and roll back without mixing incompatible vectors.'],
        [
          ['Replace the query model only, and keep the old document vectors', 'The two spaces would not match.'],
          ['Overwrite the existing vectors one by one while users search', 'A mix of old and new vectors would give unpredictable results during the change.'],
          ['Delete the old index first, then build the new one', 'The system would be down during the rebuild, with no fallback.'],
        ],
      ),
    ),
  ],
  summary: [
    'Compare embedding models on quality for your own data, languages, input length, dimensions, cost and hosting.',
    'Public benchmarks such as MTEB build a shortlist. A small evaluation set of real questions decides, using recall@k.',
    'Some models support shortened (Matryoshka) vectors. Watch prefixes, input length limits and normalisation.',
    'Changing models means re-embedding everything, so build a second index, test it, and then switch.',
  ],
  goDeeper: [MTEB, SBERT, CHROMA],
})
