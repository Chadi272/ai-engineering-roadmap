import { CODE, FLOW, NOTE, P, TABLE, lesson, mc, piece, predict } from '../kit.js'

const RETRIEVAL = { label: 'RetrievalTutorials (repo in your folder)', local: '04_Generative_AI/repos/RetrievalTutorials' }
const SBERT = { label: 'Sentence Transformers documentation', url: 'https://www.sbert.net/' }
const CS336 = { label: 'Stanford CS336: Language Modeling from Scratch', url: 'https://cs336.stanford.edu/' }

export default lesson({
  id: 'emb-what',
  title: 'What an embedding is',
  module: 'genai',
  topic: 'embeddings-vectordb',
  minutes: 6,
  pieces: [
    piece(
      'Meaning as a point in space',
      [
        P('An **embedding** is a list of numbers (a **vector**) that represents the **meaning** of a piece of text, such as a word, a sentence, or a paragraph. An embedding model is trained so that texts with **similar meaning** end up as **nearby points**, and unrelated texts end up far apart. A computer cannot compare meanings directly, but it can compare distances between points.'),
        TABLE(
          ['Text', 'Embedding (shortened)'],
          ['"How do I reset my password?"', '[0.12, -0.40, 0.88, ...]'],
          ['"I forgot my login credentials"', '[0.10, -0.38, 0.85, ...] (close to the first)'],
          ['"Our office is closed on Sundays"', '[-0.70, 0.22, 0.05, ...] (far from the first)'],
        ),
      ],
      mc(
        'q1',
        'What property makes embeddings useful for search?',
        ['Texts with similar meaning get nearby vectors, even if they share few or no words', 'Search can then match by meaning instead of exact words.'],
        [
          ['Each word gets its own unique number', 'That is a token id. Embeddings capture meaning, not just identity.'],
          ['They compress text into an encrypted form', 'Embeddings are not encryption. They are learned meaning vectors.'],
          ['They are always exactly 2 numbers long', 'Real embeddings have hundreds or thousands of dimensions.'],
        ],
      ),
      { goDeeper: [SBERT, RETRIEVAL] },
    ),
    piece(
      'Dimensions and shapes',
      [
        P('The length of the vector is the number of **dimensions**. Common sizes are 384, 768, 1024, 1536 and 3072. More dimensions can capture more nuance, but cost more memory and time. An embedding model turns a list of `n` texts into an array of shape `(n, d)`: one row per text.'),
        CODE('vectors = model.encode(["first text", "second text", "third text"])\nprint(vectors.shape)   # (3, 768) for a 768-dimensional model'),
      ],
      predict(
        'q2',
        'You embed 1,000,000 documents with a 768-dimensional model, storing each number as 4 bytes (float32). What does this print for the size in gigabytes (1 GB = 1,000,000,000 bytes)?',
        'n, d, nbytes = 1_000_000, 768, 4\nprint(n * d * nbytes / 1_000_000_000)',
        ['3.072', '1 million × 768 × 4 bytes = 3,072,000,000 bytes, about 3 GB, just for the raw vectors. This is why quantization matters later.'],
        [
          ['0.768', 'That leaves out the 4 bytes per number.'],
          ['30.72', 'That is ten times too large.'],
          ['768.0', 'That is the number of dimensions, not the size in gigabytes.'],
        ],
        { py: true },
      ),
    ),
    piece(
      'How embedding models learn',
      [
        P('Embedding models are usually **transformer encoders** trained with **contrastive learning**, the idea you studied in the negative sampling topic. The training data are pairs that should be close (a question and the passage that answers it, or two paraphrases), and the model learns to pull those pairs together and push other texts apart. The quality of the **negatives** used in training strongly affects the final model.'),
        FLOW(['Pair: question + answering passage'], ['Pull their vectors together'], ['Push unrelated passages away'], ['An embedding space organised by meaning']),
      ],
      mc(
        'q3',
        'How are modern text embedding models typically trained to place related texts close together?',
        ['With contrastive learning on pairs of related texts, pulling matching pairs together and pushing non-matching ones apart', 'This is the idea behind InfoNCE and hard negatives.'],
        [
          ['By counting how often words appear in each text', 'That is a classical keyword method, not how neural embeddings are trained.'],
          ['By asking people to place each text on a map by hand', 'The training is automated, using pairs from large datasets.'],
          ['By copying the spellings of the words', 'Spelling is not meaning.'],
        ],
      ),
    ),
    piece(
      'What embeddings are used for',
      [
        TABLE(
          ['Use', 'How embeddings help'],
          ['Semantic search and RAG', 'Find the passages closest to the question'],
          ['Recommendations', 'Find items near ones a user liked'],
          ['Clustering and topic discovery', 'Group similar texts without labels'],
          ['Duplicate detection', 'Find near-identical texts that are worded differently'],
          ['Classification', 'Use the vector as input features to a simple classifier'],
          ['Anomaly detection', 'Flag points far from the usual cluster'],
        ),
        NOTE('You will use embeddings the most in RAG: embed every chunk of your documents once, embed each question at query time, and return the nearest chunks.'),
      ],
      mc(
        'q4',
        'You have thousands of support tickets and want to discover what topics they cover, with no labels. Which embedding use fits?',
        ['Embed the tickets and cluster the vectors, then read samples from each cluster', 'Clustering groups similar meanings without labels.'],
        [
          ['Sort the tickets alphabetically', 'That groups by spelling, not meaning.'],
          ['Train a classifier with no labels', 'A classifier needs labels. Clustering does not.'],
          ['Ask each customer to pick a topic', 'That needs a manual process the embeddings can replace.'],
        ],
      ),
    ),
    piece(
      'A tiny map in two dimensions',
      [
        P('Real embeddings live in hundreds of dimensions, but the idea is the same in two. Imagine a map where one axis is "food versus technology" and the other "positive versus negative". Words land near related words. Searching means asking which stored points are nearest to a query point.'),
      ],
      predict(
        'q5',
        'Three toy 2-D "embeddings" and a query are below. Which stored item is nearest to the query (smallest straight-line distance)? What does this print?',
        'import math\nitems = {"pizza": (1.0, 0.8), "laptop": (-0.8, 0.1), "pasta": (0.9, 1.0)}\nquery = (1.0, 1.0)\ndist = lambda a, b: math.dist(a, b)\nprint(min(items, key=lambda k: dist(items[k], query)))',
        ['pasta', 'The query (1.0, 1.0) is only 0.1 away from "pasta" at (0.9, 1.0). "Pizza" at (1.0, 0.8) is 0.2 away, and "laptop" is far away.'],
        [
          ['laptop', 'The laptop point is far from the query.'],
          ['pizza', 'Pizza is 0.2 away from the query, while pasta is only 0.1 away.'],
          ['query', 'The query is the point being compared, not a stored item.'],
        ],
      ),
    ),
    piece(
      'Use the same model for both sides',
      [
        P('Vectors from **different models** live in different spaces and **cannot be compared**, even if they have the same number of dimensions. The documents and the queries must be embedded with the **same model** (and the same version). Changing the model means **re-embedding everything**. Some models also expect a short instruction or prefix for queries versus documents, so read the model card.'),
      ],
      mc(
        'q6',
        'You embedded your documents with model A. Later, someone embeds user queries with model B (also 768 dimensions) and searches the stored vectors. What happens?',
        ['The search returns poor or meaningless results, because the two models\' vector spaces are unrelated', 'Equal dimensions do not mean compatible spaces.'],
        [
          ['It works perfectly, since both have 768 dimensions', 'Matching length does not align the meanings.'],
          ['It works better than using the same model', 'Using different models breaks the comparison.'],
          ['The database automatically converts between models', 'Databases do not translate between embedding spaces.'],
        ],
      ),
    ),
  ],
  summary: [
    'An embedding is a vector that places a text as a point in a space where similar meanings are nearby.',
    'Embedding models turn n texts into an (n, d) array. Memory scales with n × d × bytes per number.',
    'They are trained contrastively on pairs of related texts, so the choice of negatives matters.',
    'Use the same model (and version) for documents and queries. Changing models means re-embedding everything.',
  ],
  goDeeper: [SBERT, RETRIEVAL, CS336],
})
